// v1.73.8: Leave › Setup › Leave grants – HR gives extra days of a leave type to employees (with a reason); the list also shows
// the service anniversary credits. API leave-policy/api/grants/ (each grant is a leave ledger line that moves the balance).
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
.lv .lg-err{color:var(--bad);font-size:11.5px;font-weight:500}
`],
  template: `
<div class="lv" data-lg>
  <div class="card lv-head">
    <div><h1>{{ 'Leave grants' | t }}</h1>
      <p>{{ 'Give employees extra days of a leave type – a reward, a special occasion, days owed – with the reason. The days are added to the balance and shown in the leave statement. The service anniversary credits from the leave setup are listed here too.' | t }}</p></div>
    <a class="lv-btn" routerLink="/main-sidebar/leave-options/leave-setup"><span class="material-icons">tune</span>{{ 'Leave setup' | t }}</a>
  </div>
  <p class="msg" *ngIf="msg" [class.err]="bad" role="status" data-lg-msg>{{ msg }}</p>
  <div class="card" style="margin-top:16px" *ngIf="canGive">
    <div class="lg-form">
      <label class="fl">{{ 'Leave type' | t }}<select class="f" [(ngModel)]="f.leave_type" data-lg-f="leave_type"><option [ngValue]="null">{{ 'Choose' | t }}</option>
        <option *ngFor="let t of types" [ngValue]="t.id">{{ t.name }}</option></select><span class="lg-err">{{ err['leave_type'] }}</span></label>
      <label class="fl">{{ 'Days' | t }}<input class="f" type="number" [(ngModel)]="f.days" data-lg-f="days"><span class="lg-err">{{ err['days'] }}</span></label>
      <label class="fl">{{ 'Date' | t }}<input class="f" type="date" [(ngModel)]="f.date" data-lg-f="date"></label>
      <label class="fl">{{ 'Reason' | t }}<input class="f" [(ngModel)]="f.reason" data-lg-f="reason"><span class="lg-err">{{ err['reason'] }}</span></label>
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
  <div class="card" style="margin-top:16px;padding:8px 10px;overflow-x:auto">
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
  f: any = { leave_type: null, days: null, date: new Date().toISOString().slice(0, 10), reason: '', employees: [] };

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
    this.cd.markForCheck();
  }
  pickShown(orgf: ZOrgFiltersComponent): void { this.f.employees = this.emps.filter(e => orgf.ok(e.id)).map(e => e.id); this.cd.markForCheck(); }
  async give(): Promise<void> {
    this.busy = true; this.err = {}; this.msg = '';
    try {
      const r = await firstValueFrom(this.http.post<any>(this.u('leave-policy/api/grants/'), this.f));
      this.msg = r.detail || i18nT('Saved.'); this.bad = false;
      this.f = { ...this.f, days: null, reason: '', employees: [] };
      await this.load();
    } catch (e: any) {
      const er = e?.error || {};
      for (const k of Object.keys(er)) { this.err[k] = Array.isArray(er[k]) ? er[k].join(' ') : String(er[k]); }
      if (!Object.keys(this.err).length || er.detail) { this.msg = er.detail || httpErrorText(e); this.bad = true; }
    }
    this.busy = false; this.cd.markForCheck();
  }
}
