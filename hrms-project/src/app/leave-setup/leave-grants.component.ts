// v1.73.8: Leave › Setup › Leave grants – HR gives extra days of a leave type to employees (with a reason); the list also shows
// the service anniversary credits. API leave-policy/api/grants/ (each grant is a leave ledger line that moves the balance).
// v1.87.0 (#202): grants by occasion (birthday, wedding, work anniversary, perfect attendance, an event, any employee date) with
// paid / unpaid, who, use within, once a year, approval and notice – API leave-policy/api/occasions/, occasions/run/, occasion-grants/.
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from '../shared-ui/z-record.service';
import { ZListService } from '../shared-ui/z-list.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { TPipe, i18nT } from '../shared-ui/i18n.service';
import { LV_STYLES } from '../leavers/leavers.styles';
import { ZOrgFiltersComponent } from '../shared-ui/z-org-filters.component';

@Component({
  selector: 'app-leave-grants',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TPipe, ZOrgFiltersComponent],
  styles: [LV_STYLES + `
.lv .lg-form{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px 14px;padding:16px 18px}
.lv .lg-emps{grid-column:1/-1}
.lv .lg-emps select{height:140px;width:100%;padding:4px}
.lv .lg-tbl{width:100%;border-collapse:collapse;font-size:13px}
.lv .lg-tbl th{text-align:start;font-size:12px;color:var(--mut);padding:8px 10px;border-bottom:1px solid var(--line)}
.lv .lg-tbl td{padding:8px 10px;border-bottom:1px solid #f0f1f5}
.lv .lg-sec{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:14px 18px 0}
.lv .lg-sec h2{font-size:15px;margin:0}
.lv .lg-multi{height:90px;padding:4px}
.lv .lg-chk{display:flex;align-items:center;gap:8px;font-size:13px}
.lv .lg-err{color:var(--bad);font-size:11.5px;font-weight:500}
`],
  template: `
<div class="lv" data-lg>
  <div class="card lv-head">
    <div><h1>{{ 'Leave grants' | t }}</h1>
      <p>{{ 'Give employees extra days of a leave type – a reward, a special occasion, days owed – with the reason. The days are added to the balance and shown in the leave statement. The service anniversary credits from the leave setup are listed here too.' | t }}</p></div>
    <a class="lv-btn" routerLink="/main-sidebar/leave-options/leave-setup"><span class="material-icons">category</span>{{ 'Leave types' | t }}</a>
  </div>
  <p class="msg" *ngIf="msg" [class.err]="bad" role="status" data-lg-msg>{{ msg }}</p>
  <div class="card" style="margin-top:16px" *ngIf="canGive">
    <div class="lg-form">
      <label class="fl">{{ 'Leave type' | t }}<select class="f" [(ngModel)]="f.leave_type" data-lg-f="leave_type"><option [ngValue]="null">{{ 'Choose' | t }}</option>
        <option *ngFor="let t of types" [ngValue]="t.id">{{ t.name }}</option></select><span class="lg-err">{{ err['leave_type'] }}</span></label>
      <label class="fl">{{ 'Days' | t }}<input class="f" type="number" [(ngModel)]="f.days" data-lg-f="days"><span class="lg-err">{{ err['days'] }}</span></label>
      <label class="fl">{{ 'Date' | t }}<input class="f" type="date" [(ngModel)]="f.date" data-lg-f="date"></label>
      <label class="fl">{{ 'Reason' | t }}<input class="f" [(ngModel)]="f.reason" data-lg-f="reason"><span class="lg-err">{{ err['reason'] }}</span></label>
      <label class="fl">{{ 'Pay' | t }}<select class="f" [(ngModel)]="f.pay" data-lg-f="pay"><option value="type">{{ 'As the leave type' | t }}</option><option value="paid">{{ 'Paid' | t }}</option><option value="unpaid">{{ 'Unpaid' | t }}</option></select></label>
      <label class="fl">{{ 'Use within (days)' | t }}<input class="f" type="number" min="1" [(ngModel)]="f.within_days" [placeholder]="'No limit' | t" data-lg-f="within_days"><span class="lg-err">{{ err['within_days'] }}</span></label>
      <div class="lg-emps">
        <z-org-filters #orgf (changed)="cd.markForCheck()" [show]="['branch', 'category', 'department', 'location']"></z-org-filters>
        <label class="fl" style="margin-top:8px">{{ 'Employees ({0} chosen)' | t:[f.employees.length] }}
          <select multiple class="f" [(ngModel)]="f.employees" data-lg-f="employees"><option *ngFor="let e of emps" [ngValue]="e.id" [hidden]="!orgf.ok(e.id)">{{ e.name }} ({{ e.code }})</option></select>
          <span class="lg-err">{{ err['employees'] }}</span></label>
        <button type="button" class="lv-btn sm" style="margin-top:6px" (click)="pickShown(orgf)">{{ 'Choose all shown' | t }}</button>
      </div>
    </div>
    <div style="display:flex;justify-content:flex-end;padding:0 18px 16px"><button type="button" class="lv-btn primary" (click)="give()" [disabled]="busy" data-lg-give>{{ 'Give the days' | t }}</button></div>
  </div>
  <!-- v1.87.0 (#202) occasions -->
  <div class="card" style="margin-top:16px" data-lg-occ>
    <div class="lg-sec"><h2>{{ 'Occasions' | t }}</h2>
      <div style="display:flex;gap:8px"><button type="button" class="lv-btn sm" (click)="startRun()" data-lg-run>{{ 'Run now' | t }}</button>
        <button type="button" class="lv-btn sm primary" (click)="newOcc()" *ngIf="canGive" data-lg-occ-new>+ {{ 'New occasion' | t }}</button></div></div>
    <p class="ls-help" style="padding:0 18px;font-size:12px;color:var(--mut)">{{ 'Days given by themselves on an occasion – birthday, wedding, work anniversary, a month or quarter without absence or late days, a company or national event, any employee date. Checked every night (the last 7 days, so a missed night is caught up).' | t }}</p>
    <div style="padding:6px 10px;overflow-x:auto">
      <table class="lg-tbl" zPlain>
        <tr><th>{{ 'Occasion' | t }}</th><th>{{ 'When' | t }}</th><th>{{ 'Leave type' | t }}</th><th>{{ 'Days' | t }}</th><th>{{ 'Pay' | t }}</th><th>{{ 'Use within' | t }}</th><th>{{ 'Given' | t }}</th><th></th></tr>
        <tr *ngFor="let o of occs" [attr.data-lg-occ-row]="o.id"><td><b>{{ o.name }}</b> <span class="chip" *ngIf="!o.active">{{ 'off' | t }}</span><span class="chip warn" *ngIf="o.needs_approval">{{ 'HR approves' | t }}</span></td>
          <td>{{ o.kind_label }}<span *ngIf="o.kind === 'event'"> {{ o.event_date | date:'dd/MM/yyyy' }}</span></td><td>{{ o.leave_type }}</td><td class="num">{{ o.days }}</td><td>{{ o.pay_label }}</td>
          <td>{{ o.within === 'month' ? ('The month of the occasion' | t) : o.within === 'days' ? ('{0} days' | t:[o.within_days]) : ('No limit' | t) }}</td><td class="num">{{ o.granted }}</td>
          <td style="white-space:nowrap"><button type="button" class="lv-btn sm" (click)="editOcc(o)" *ngIf="canGive">{{ 'Change' | t }}</button>
            <button type="button" class="lv-btn sm danger" (click)="delOcc(o)" *ngIf="canGive">{{ 'Delete' | t }}</button></td></tr>
        <tr *ngIf="!occs.length"><td colspan="8" class="mut">{{ 'No occasions yet.' | t }}</td></tr>
      </table>
    </div>
    <div *ngIf="occ" style="padding:6px 18px 16px;border-top:1px solid var(--line)" data-lg-occ-form>
      <div class="lg-form" style="padding:12px 0">
        <label class="fl">{{ 'Name' | t }}<input class="f" [(ngModel)]="occ.name" data-lg-o="name"><span class="lg-err">{{ oerr['name'] }}</span></label>
        <label class="fl">{{ 'Occasion' | t }}<select class="f" [(ngModel)]="occ.kind" (ngModelChange)="kindChanged()" data-lg-o="kind"><option *ngFor="let k of opt.kinds" [value]="k.value">{{ k.label }}</option></select></label>
        <label class="fl" *ngIf="occ.kind === 'custom_date' || occ.kind === 'wedding'">{{ 'Employee date' | t }}<select class="f" [(ngModel)]="occ.date_field" data-lg-o="date_field">
          <option *ngFor="let d of opt.date_fields" [value]="d.key">{{ d.label }}</option></select><span class="lg-err">{{ oerr['date_field'] }}</span></label>
        <label class="fl" *ngIf="occ.kind === 'custom_date' || occ.kind === 'wedding'">{{ 'Repeat' | t }}<select class="f" [(ngModel)]="occ.repeat"><option value="yearly">{{ 'Every year' | t }}</option><option value="once">{{ 'Once, on the date' | t }}</option></select></label>
        <label class="fl" *ngIf="occ.kind === 'event'">{{ 'Date of the event' | t }}<input class="f" type="date" [(ngModel)]="occ.event_date" data-lg-o="event_date"><span class="lg-err">{{ oerr['event_date'] }}</span></label>
        <label class="fl" *ngIf="occ.kind === 'perfect_attendance'">{{ 'Without absence or late days for a' | t }}<select class="f" [(ngModel)]="occ.period"><option value="month">{{ 'Month' | t }}</option><option value="quarter">{{ 'Quarter' | t }}</option></select></label>
        <label class="fl">{{ 'Leave type' | t }}<select class="f" [(ngModel)]="occ.leave_type_id" data-lg-o="leave_type_id"><option [ngValue]="null">{{ 'Choose' | t }}</option><option *ngFor="let t of opt.leave_types" [ngValue]="t.id">{{ t.name }}</option></select><span class="lg-err">{{ oerr['leave_type_id'] }}</span></label>
        <label class="fl">{{ 'Days' | t }}<input class="f" type="number" min="0.5" step="0.5" [(ngModel)]="occ.days" data-lg-o="days"><span class="lg-err">{{ oerr['days'] }}</span></label>
        <label class="fl">{{ 'Pay' | t }}<select class="f" [(ngModel)]="occ.pay" data-lg-o="pay"><option *ngFor="let p of opt.pay" [value]="p.value">{{ p.label }}</option></select></label>
        <label class="fl">{{ 'Use within' | t }}<select class="f" [(ngModel)]="occ.within" data-lg-o="within"><option value="none">{{ 'No limit' | t }}</option><option value="month">{{ 'The month of the occasion' | t }}</option><option value="days">{{ 'N days' | t }}</option></select></label>
        <label class="fl" *ngIf="occ.within === 'days'">{{ 'Days to use it in' | t }}<input class="f" type="number" min="1" [(ngModel)]="occ.within_days" data-lg-o="within_days"><span class="lg-err">{{ oerr['within_days'] }}</span></label>
        <label class="fl">{{ 'Categories (empty = all)' | t }}<select multiple class="f lg-multi" [(ngModel)]="occ.category_ids"><option *ngFor="let x of opt.categories" [ngValue]="x.id">{{ x.name }}</option></select></label>
        <label class="fl">{{ 'Departments (empty = all)' | t }}<select multiple class="f lg-multi" [(ngModel)]="occ.department_ids"><option *ngFor="let x of opt.departments" [ngValue]="x.id">{{ x.name }}</option></select></label>
        <label class="fl">{{ 'Branches (empty = all)' | t }}<select multiple class="f lg-multi" [(ngModel)]="occ.branch_ids"><option *ngFor="let x of opt.branches" [ngValue]="x.id">{{ x.name }}</option></select></label>
      </div>
      <div style="display:flex;gap:18px;flex-wrap:wrap">
        <label class="lg-chk"><input type="checkbox" [(ngModel)]="occ.once_a_year"> {{ 'Once a year' | t }}</label>
        <label class="lg-chk"><input type="checkbox" [(ngModel)]="occ.needs_approval" data-lg-o="needs_approval"> {{ 'HR approves each grant first' | t }}</label>
        <label class="lg-chk"><input type="checkbox" [(ngModel)]="occ.notify"> {{ 'Tell the employee' | t }}</label>
        <label class="lg-chk"><input type="checkbox" [(ngModel)]="occ.active"> {{ 'On' | t }}</label>
      </div>
      <p class="ls-help" style="font-size:12px;color:var(--mut)">{{ 'Paid / unpaid: the days taken from this grant are paid or deducted by payroll whatever the leave type is; "As the leave type" follows the type.' | t }}</p>
      <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="lv-btn" (click)="occ = null">{{ 'Cancel' | t }}</button>
        <button type="button" class="lv-btn primary" (click)="saveOcc()" [disabled]="busy" data-lg-o-save>{{ 'Save' | t }}</button></div>
    </div>
    <div *ngIf="runf" style="padding:6px 18px 16px;border-top:1px solid var(--line)" data-lg-runform>
      <div style="display:flex;gap:12px;align-items:flex-end;flex-wrap:wrap;padding-top:10px">
        <label class="fl">{{ 'From' | t }}<input class="f" type="date" [(ngModel)]="runf.from" data-lg-r="from"></label>
        <label class="fl">{{ 'To' | t }}<input class="f" type="date" [(ngModel)]="runf.to" data-lg-r="to"></label>
        <label class="fl">{{ 'Occasion' | t }}<select class="f" [(ngModel)]="runf.occasion"><option [ngValue]="null">{{ 'All' | t }}</option><option *ngFor="let o of occs" [ngValue]="o.id">{{ o.name }}</option></select></label>
        <button type="button" class="lv-btn" (click)="run(true)" [disabled]="busy" data-lg-r-preview>{{ 'See who gets what' | t }}</button>
      </div>
      <ng-container *ngIf="runRows">
        <table class="lg-tbl" zPlain style="margin-top:10px" data-lg-r-list>
          <tr><th>{{ 'Date' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'Occasion' | t }}</th><th>{{ 'Days' | t }}</th><th>{{ 'Pay' | t }}</th><th></th></tr>
          <tr *ngFor="let r of runRows"><td class="num">{{ r.date | date:'dd/MM/yyyy' }}</td><td>{{ r.employee }} <small class="mut">{{ r.code }}</small></td><td>{{ r.occasion }}</td><td class="num">{{ r.days }}</td><td>{{ r.pay }}</td><td>{{ r.status }}</td></tr>
          <tr *ngIf="!runRows.length"><td colspan="6" class="mut">{{ 'Nobody has an occasion in these days that was not given yet.' | t }}</td></tr>
        </table>
        <div style="display:flex;justify-content:flex-end;margin-top:8px" *ngIf="runRows.length"><button type="button" class="lv-btn primary" (click)="run(false)" [disabled]="busy" data-lg-r-go>{{ 'Give them' | t }}</button></div>
      </ng-container>
    </div>
  </div>
  <!-- v1.87.0 (#202) the grants: waiting for approval first, paid / unpaid, used and lapsed days -->
  <div class="card" style="margin-top:16px" data-lg-grants>
    <div class="lg-sec"><h2>{{ 'Grants' | t }} <span class="chip warn" *ngIf="pending">{{ '{0} waiting' | t:[pending] }}</span></h2></div>
    <div style="padding:6px 10px;overflow-x:auto">
      <table class="lg-tbl" zPlain>
        <tr><th>{{ 'Date' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'Occasion' | t }}</th><th>{{ 'Leave type' | t }}</th><th>{{ 'Days' | t }}</th><th>{{ 'Pay' | t }}</th><th>{{ 'Used' | t }}</th><th>{{ 'Lapsed' | t }}</th><th>{{ 'Use by' | t }}</th><th>{{ 'Status' | t }}</th></tr>
        <tr *ngFor="let g of grants" [attr.data-lg-grant]="g.id"><td class="num">{{ g.date | date:'dd/MM/yyyy' }}</td><td>{{ g.employee }}</td><td>{{ g.occasion }}</td><td>{{ g.leave_type }}</td>
          <td class="num">{{ g.days }}</td><td>{{ g.pay }}</td><td class="num">{{ g.used }}</td><td class="num">{{ g.lapsed }}</td><td class="num">{{ g.expires_on ? (g.expires_on | date:'dd/MM/yyyy') : '–' }}</td>
          <td><ng-container *ngIf="g.status === 'pending' && canGive; else st">
            <button type="button" class="lv-btn sm primary" (click)="decide(g, true)" data-lg-approve>{{ 'Approve' | t }}</button>
            <button type="button" class="lv-btn sm" (click)="decide(g, false)" data-lg-reject>{{ 'Reject' | t }}</button></ng-container>
            <ng-template #st><span class="chip" [class.ok]="g.status === 'approved'" [class.warn]="g.status !== 'approved'">{{ g.status_label }}</span></ng-template></td></tr>
        <tr *ngIf="!grants.length"><td colspan="10" class="mut">{{ 'No grants yet.' | t }}</td></tr>
      </table>
    </div>
  </div>
  <div class="card" style="margin-top:16px;padding:8px 10px;overflow-x:auto">
    <h2 style="font-size:15px;margin:8px 8px 4px">{{ 'Balance lines' | t }}</h2>
    <table class="lg-tbl" zPlain data-lg-list>
      <tr><th>{{ 'Date' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'Leave type' | t }}</th><th>{{ 'Entry' | t }}</th><th>{{ 'Days' | t }}</th><th>{{ 'Reason / note' | t }}</th></tr>
      <tr *ngFor="let r of rows" [attr.data-lg-row]="r.id"><td class="num">{{ r.date | date:'dd/MM/yyyy' }}</td><td>{{ r.employee }}</td><td>{{ r.leave_type }}</td>
        <td><span class="chip" [class.acc]="r.kind === 'grant'" [class.ok]="r.kind === 'anniversary'">{{ r.kind_label }}</span></td><td class="num">{{ r.days }}</td><td>{{ r.note }}</td></tr>
      <tr *ngIf="!rows.length"><td colspan="6" class="mut">{{ 'No grants or anniversary credits yet.' | t }}</td></tr>
    </table>
  </div>
</div>`,
})
export class LeaveGrantsComponent implements OnInit {
  rows: any[] = []; types: any[] = []; emps: any[] = []; msg = ''; bad = false; busy = false; canGive = true;
  err: Record<string, string> = {};
  f: any = { leave_type: null, days: null, date: new Date().toISOString().slice(0, 10), reason: '', employees: [], pay: 'type', within_days: null };
  occs: any[] = []; opt: any = { kinds: [], pay: [], date_fields: [], leave_types: [], categories: [], departments: [], branches: [] };
  occ: any = null; oerr: Record<string, string> = {}; runf: any = null; runRows: any[] | null = null; grants: any[] = []; pending = 0;

  constructor(private http: HttpClient, private rec: ZRecordService, private z: ZListService, public cd: ChangeDetectorRef) {}
  private u(path: string): string { return `${this.rec.api}/${path}?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; }

  async ngOnInit(): Promise<void> {
    this.z.directory().subscribe(d => { this.emps = [...d].sort((a: any, b: any) => String(a.name).localeCompare(String(b.name))); this.cd.markForCheck(); });
    try { const s = await firstValueFrom(this.http.get<any>(this.u('leave-policy/api/setup/'))); this.types = s.types || []; } catch { this.types = []; }
    await this.load();
  }
  async load(): Promise<void> {
    try { this.rows = await firstValueFrom(this.http.get<any[]>(this.u('leave-policy/api/grants/'))); }
    catch (e) { this.msg = httpErrorText(e); this.bad = true; }
    try {
      const o = await firstValueFrom(this.http.get<any>(this.u('leave-policy/api/occasions/')));
      this.occs = o.occasions || []; this.opt = o.options || this.opt; this.pending = o.pending || 0;
      this.grants = await firstValueFrom(this.http.get<any[]>(this.u('leave-policy/api/occasion-grants/')));
    } catch { /* older server */ }
    this.cd.markForCheck();
  }
  private today(): string { return new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
  newOcc(): void {
    this.oerr = {}; this.runf = null;
    this.occ = { name: '', kind: 'birthday', leave_type_id: null, days: 1, pay: 'type', date_field: '', repeat: 'yearly', event_date: null, period: 'month',
      category_ids: [], department_ids: [], branch_ids: [], within: 'month', within_days: null, once_a_year: true, needs_approval: false, notify: true, active: true };
    this.kindChanged(); this.cd.markForCheck();
  }
  editOcc(o: any): void { this.oerr = {}; this.runf = null; this.occ = { ...o, category_ids: [...(o.category_ids || [])], department_ids: [...(o.department_ids || [])], branch_ids: [...(o.branch_ids || [])] }; }
  kindChanged(): void {
    const o = this.occ; if (!o) { return; }
    const names: Record<string, string> = { birthday: 'Birthday leave', wedding: 'Wedding leave', work_anniversary: 'Work anniversary leave',
      perfect_attendance: 'Perfect attendance leave', event: 'National Day', custom_date: '' };
    if (!o.id && (!o.name || Object.values(names).map(x => i18nT(x)).includes(o.name))) { o.name = names[o.kind] ? i18nT(names[o.kind]) : ''; }
    if (o.kind === 'wedding') { o.repeat = 'once'; o.within = o.id ? o.within : 'none'; o.date_field = o.date_field || (this.opt.date_fields.find((d: any) => /marriage|wedding/i.test(d.label))?.key || ''); }
    if (o.kind === 'custom_date' && !o.date_field) { o.date_field = this.opt.date_fields[0]?.key || ''; }
  }
  async saveOcc(): Promise<void> {
    this.busy = true; this.oerr = {};
    try {
      const body = { ...this.occ, within_days: this.occ.within === 'days' ? this.occ.within_days : null };
      if (this.occ.id) { await firstValueFrom(this.http.put<any>(this.u(`leave-policy/api/occasions/${this.occ.id}/`), body)); }
      else { await firstValueFrom(this.http.post<any>(this.u('leave-policy/api/occasions/'), body)); }
      this.occ = null; this.msg = i18nT('Occasion saved.'); this.bad = false; await this.load();
    } catch (e: any) {
      const er = e?.error || {};
      for (const k of Object.keys(er)) { this.oerr[k] = Array.isArray(er[k]) ? er[k].join(' ') : String(er[k]); }
      if (er.detail || !Object.keys(this.oerr).length) { this.msg = er.detail || httpErrorText(e); this.bad = true; }
    }
    this.busy = false; this.cd.markForCheck();
  }
  async delOcc(o: any): Promise<void> {
    if (!confirm(i18nT('Delete the occasion {0}? The days already given stay.', [o.name]))) { return; }
    try { await firstValueFrom(this.http.delete(this.u(`leave-policy/api/occasions/${o.id}/`))); await this.load(); }
    catch (e) { this.msg = httpErrorText(e); this.bad = true; }
    this.cd.markForCheck();
  }
  startRun(): void { this.occ = null; this.runRows = null; this.runf = { from: this.today(), to: this.today(), occasion: null }; }
  async run(preview: boolean): Promise<void> {
    this.busy = true;
    try {
      const r = await firstValueFrom(this.http.post<any>(this.u('leave-policy/api/occasions/run/'), { ...this.runf, preview }));
      if (preview) { this.runRows = r.rows || []; }
      else { this.msg = i18nT('{0} grant(s) given.', [r.count]); this.bad = false; this.runf = null; this.runRows = null; await this.load(); }
    } catch (e: any) { this.msg = e?.error?.detail || httpErrorText(e); this.bad = true; }
    this.busy = false; this.cd.markForCheck();
  }
  async decide(g: any, ok: boolean): Promise<void> {
    this.busy = true;
    try { await firstValueFrom(this.http.post<any>(this.u(`leave-policy/api/occasion-grants/${g.id}/`), { approve: ok })); this.msg = ok ? i18nT('Approved – the days are in the balance.') : i18nT('Not approved.'); this.bad = false; await this.load(); }
    catch (e: any) { this.msg = e?.error?.detail || httpErrorText(e); this.bad = true; }
    this.busy = false; this.cd.markForCheck();
  }
  pickShown(orgf: ZOrgFiltersComponent): void { this.f.employees = this.emps.filter(e => orgf.ok(e.id)).map(e => e.id); this.cd.markForCheck(); }
  async give(): Promise<void> {
    this.busy = true; this.err = {}; this.msg = '';
    try {
      const r = await firstValueFrom(this.http.post<any>(this.u('leave-policy/api/grants/'), this.f));
      this.msg = r.detail || i18nT('Saved.'); this.bad = false;
      this.f = { ...this.f, days: null, reason: '', employees: [], pay: 'type', within_days: null };
      await this.load();
    } catch (e: any) {
      const er = e?.error || {};
      for (const k of Object.keys(er)) { this.err[k] = Array.isArray(er[k]) ? er[k].join(' ') : String(er[k]); }
      if (!Object.keys(this.err).length || er.detail) { this.msg = er.detail || httpErrorText(e); this.bad = true; }
    }
    this.busy = false; this.cd.markForCheck();
  }
}
