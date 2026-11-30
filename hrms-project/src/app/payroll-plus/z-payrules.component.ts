// v1.79.8 (#209): Payroll › Setup › Payroll rules in the new interface (replaces the old pay-structure screen on this address).
/**
 * One row per pay group – who it applies to (branches / departments / categories / designations; the most specific wins),
 * how the salary days are counted, up to which day leave and overtime count (cut-off), whether salary and WPS cover the whole
 * month, and the pay date (same or next month). Each row says in words what it means for the coming months.
 * API: payroll/api/payroll-structure/ (the rule) · payroll-plus/api/pay-rules/ (options + the month in words) ·
 *      payroll-plus/extras/api/rules/ (employees covered)
 */
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { ZPayStarterComponent } from './z-pay-starter.component';   // v1.80.1 (#205)
import { TPipe, i18nT } from '../shared-ui/i18n.service';
import { LV_STYLES } from '../leavers/leavers.styles';
import { zConfirm } from '../shared-ui/z-confirm';

const DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
const DAY_LABEL: Record<string, string> = { MON: 'Mon', TUE: 'Tue', WED: 'Wed', THU: 'Thu', FRI: 'Fri', SAT: 'Sat', SUN: 'Sun' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

@Component({
  selector: 'app-z-payrules',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TPipe, ZPayStarterComponent],
  styles: [LV_STYLES + `
.lv .pr-list{display:flex;flex-direction:column;gap:12px;margin-top:14px}
.lv .pr-row{padding:16px 18px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 16px;align-items:start}
.lv .pr-who{font-size:15px;font-weight:700;color:var(--ink)}
.lv .pr-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.lv .pr-month{grid-column:1 / -1;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px}
.lv .pr-month b{color:var(--ink)}
.lv .pr-form{padding:18px 20px;margin-top:14px;border-top:3px solid var(--acc)}
.lv .pr-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px 18px;margin-top:12px}
.lv .pr-f{display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:var(--mut)}
.lv .pr-f > span:first-child{font-weight:600;color:var(--ink2)}
.lv .pr-f select,.lv .pr-f input[type=number],.lv .pr-f input[type=date]{height:36px;border:1px solid var(--line);border-radius:8px;padding:0 10px;font:inherit;color:var(--ink);background:#fff}
.lv .pr-f select[multiple]{height:96px;padding:4px}
.lv .pr-f .help{font-size:11.5px;line-height:1.45}
.lv .pr-seg{display:flex;flex-wrap:wrap;gap:6px}
.lv .pr-seg label{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:9px;padding:7px 10px;cursor:pointer;background:#fff;color:var(--ink2);font-size:12.5px}
.lv .pr-seg label.on{border-color:var(--acc);background:var(--acc2);color:var(--acc);font-weight:600}
.lv .pr-seg input{margin:0}
.lv .pr-days{display:flex;flex-wrap:wrap;gap:6px}
.lv .pr-days label{display:inline-flex;align-items:center;gap:4px;font-size:12.5px;color:var(--ink2)}
.lv .pr-inline{display:flex;gap:8px;align-items:center}
.lv .pr-inline input[type=number]{width:84px}
.lv .pr-preview{margin-top:16px;background:var(--infobg);color:var(--info);border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.6}
.lv .pr-preview b{color:#123a6b}
.lv .pr-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}
.lv .pr-err{color:var(--bad);font-size:11.5px}
.lv .pr-empty{padding:26px;text-align:center;color:var(--mut)}
@media (max-width:640px){ .lv .pr-row{grid-template-columns:1fr} }
`],
  template: `
<div class="lv" data-payrules>
  <div class="card lv-head">
    <div>
      <h1>{{ 'Payroll rules' | t }}</h1>
      <p>{{ 'How each group of employees is paid: which days the salary counts, up to which day leave and overtime count (the cut-off), and the pay date. Add one rule per group – office staff, labour … – the most specific rule wins: category, department, designation, then branch.' | t }}</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="lv-btn" (click)="starter = true" data-load-defaults><span class="material-icons">playlist_add_check</span>{{ 'Load defaults' | t }}</button>
      <button type="button" class="lv-btn primary" (click)="openNew()" *ngIf="!form" data-pr-new><span class="material-icons">add</span>{{ 'New payroll rule' | t }}</button>
    </div>
  </div>
  <p class="msg" *ngIf="msg" [class.err]="bad" role="status" data-pr-msg>{{ msg }}</p>

  <!-- the form -->
  <div class="card pr-form" *ngIf="form" data-pr-form>
    <h2>{{ (form.id ? 'Change the payroll rule' : 'New payroll rule') | t }}</h2>
    <div class="pr-grid">
      <label class="pr-f"><span>{{ 'Branches' | t }}</span>
        <select multiple [(ngModel)]="form.branch" name="b" data-pr-branch><option *ngFor="let x of lists.branch" [ngValue]="x.id">{{ x.name }}</option></select>
        <span class="help">{{ 'None chosen = every branch.' | t }}</span></label>
      <label class="pr-f"><span>{{ 'Categories' | t }}</span>
        <select multiple [(ngModel)]="form.category" name="c" data-pr-category><option *ngFor="let x of lists.category" [ngValue]="x.id">{{ x.name }}</option></select></label>
      <label class="pr-f"><span>{{ 'Departments' | t }}</span>
        <select multiple [(ngModel)]="form.department" name="d"><option *ngFor="let x of lists.department" [ngValue]="x.id">{{ x.name }}</option></select></label>
      <label class="pr-f"><span>{{ 'Designations' | t }}</span>
        <select multiple [(ngModel)]="form.designation" name="g"><option *ngFor="let x of lists.designation" [ngValue]="x.id">{{ x.name }}</option></select></label>
    </div>

    <div class="pr-grid">
      <div class="pr-f"><span>{{ 'Leave and overtime count' | t }}</span>
        <div class="pr-seg">
          <label [class.on]="form.cycle === 'MONTH'"><input type="radio" name="cy" value="MONTH" [(ngModel)]="form.cycle" data-pr-cycle-month>{{ 'For the calendar month' | t }}</label>
          <label [class.on]="form.cycle === 'CUSTOM'"><input type="radio" name="cy" value="CUSTOM" [(ngModel)]="form.cycle" data-pr-cycle-custom>{{ 'Up to a cut-off day' | t }}</label>
        </div>
        <div class="pr-inline" *ngIf="form.cycle === 'CUSTOM'"><span>{{ 'Cut-off day' | t }}</span>
          <input type="number" min="1" max="31" [(ngModel)]="form.cutoff" name="co" data-pr-cutoff></div>
        <span class="pr-err" *ngIf="errs['cutoff']">{{ errs['cutoff'] }}</span>
      </div>
      <div class="pr-f" *ngIf="form.cycle === 'CUSTOM'"><span>{{ 'Salary and WPS' | t }}</span>
        <div class="pr-seg">
          <label [class.on]="form.salary_period === 'month'"><input type="radio" name="sp" value="month" [(ngModel)]="form.salary_period" data-pr-whole-month>{{ 'The whole month (recommended)' | t }}</label>
          <label [class.on]="form.salary_period === 'window'"><input type="radio" name="sp" value="window" [(ngModel)]="form.salary_period" data-pr-window>{{ 'Only the cut-off period' | t }}</label>
        </div>
        <span class="help">{{ 'The whole month: salary, joiners, leavers and the WPS file cover the 1st to the last day; leave and overtime after the cut-off go to next month\\'s payslip.' | t }}</span>
      </div>
      <div class="pr-f"><span>{{ 'Pay date' | t }}</span>
        <div class="pr-inline"><span>{{ 'Day' | t }}</span><input type="number" min="1" max="31" [(ngModel)]="form.payday" name="pd" data-pr-payday></div>
        <div class="pr-seg">
          <label [class.on]="!form.next"><input type="radio" name="nx" [value]="false" [(ngModel)]="form.next">{{ 'Same month' | t }}</label>
          <label [class.on]="form.next"><input type="radio" name="nx" [value]="true" [(ngModel)]="form.next" data-pr-next>{{ 'Next month' | t }}</label>
        </div>
        <span class="pr-err" *ngIf="errs['payday']">{{ errs['payday'] }}</span>
      </div>
      <label class="pr-f"><span>{{ 'Salary days' | t }}</span>
        <select [(ngModel)]="form.days_basis" name="db" data-pr-days>
          <option value="CALENDAR_DAYS">{{ 'Calendar days of the month' | t }}</option>
          <option value="FIXED_DAYS">{{ 'A fixed number of days (e.g. 30)' | t }}</option>
          <option value="ORGANIZATION_DAYS">{{ 'Working days (from the weekend calendar)' | t }}</option>
        </select>
        <span class="pr-inline" *ngIf="form.days_basis === 'FIXED_DAYS'"><input type="number" min="1" max="31" [(ngModel)]="form.fixed" name="fx"> {{ 'days' | t }}</span>
        <span class="help">{{ 'Used for a day\\'s pay: joiners, leavers and unpaid leave.' | t }}</span></label>
      <div class="pr-f" *ngIf="form.days_basis === 'ORGANIZATION_DAYS'" data-pr-weekend><span>{{ 'Working week' | t }}</span>   <!-- v1.80.2 (#217) -->
        <span class="help">{{ 'From the weekend calendar (Attendance › Weekend calendars) – not set here.' | t }}
          <ng-container *ngIf="form.weekend?.length"> {{ 'Days off' | t }}: <b>{{ form.weekend.join(', ') }}</b></ng-container></span></div>
      <!-- v1.80.2 (#217) pay frequency: monthly, or a pay calendar for the rule's categories -->
      <div class="pr-f" data-pr-freq><span>{{ 'Pay frequency' | t }}</span>
        <select [(ngModel)]="form.frequency" name="fq" data-pr-frequency>
          <option value="monthly">{{ 'Monthly' | t }}</option><option value="weekly">{{ 'Weekly' | t }}</option>
          <option value="biweekly">{{ 'Every two weeks' | t }}</option><option value="semimonthly">{{ 'Twice a month (1–15, 16–end)' | t }}</option></select>
        <ng-container *ngIf="form.frequency !== 'monthly'">
          <span class="pr-inline" *ngIf="form.frequency !== 'semimonthly'"><span>{{ 'First period starts' | t }}</span><input type="date" [(ngModel)]="form.first_start" name="fs" data-pr-first></span>
          <span class="pr-inline"><span>{{ 'Paid' | t }}</span><input type="number" min="0" max="15" [(ngModel)]="form.pay_days_after" name="pda" data-pr-pda> {{ 'days after the period ends' | t }}</span>
          <span class="help">{{ 'For the categories of this rule; the periods are run in Payroll › Pay calendars.' | t }}</span>
        </ng-container>
        <span class="pr-err" *ngIf="errs['frequency']">{{ errs['frequency'] }}</span></div>
      <label class="pr-f"><span>{{ 'Overtime from' | t }}</span>
        <select [(ngModel)]="form.overtime_source" name="ot">
          <option value="ATTENDANCE">{{ 'Attendance' | t }}</option><option value="MANUAL">{{ 'Entered by hand' | t }}</option><option value="COMBINED">{{ 'Both' | t }}</option>
        </select></label>
      <label class="pr-f"><span>{{ 'In use from' | t }}</span>
        <input type="date" [(ngModel)]="form.start" name="st" data-pr-start></label>
    </div>

    <div class="pr-preview" data-pr-preview>
      <ng-container *ngFor="let p of preview()"><div><b>{{ p.month }}:</b> {{ 'salary' | t }} {{ p.salary }} · {{ 'leave and overtime' | t }} {{ p.inputs }}<ng-container *ngIf="p.paid"> · {{ 'paid' | t }} <b class="num">{{ p.paid }}</b></ng-container></div></ng-container>
    </div>
    <div class="pr-actions">
      <button type="button" class="lv-btn" (click)="form = null; errs = {}">{{ 'Cancel' | t }}</button>
      <button type="button" class="lv-btn primary" (click)="save()" [disabled]="busy" data-pr-save>{{ 'Save' | t }}</button>
    </div>
  </div>

  <div class="pr-list" data-pr-list>
    <div class="card pr-empty" *ngIf="loaded && !rows.length">{{ 'No payroll rule yet – every employee is paid for the calendar month on calendar days. Add a rule for a group that needs its own cut-off or pay date.' | t }}</div>
    <div class="card pr-row" *ngFor="let r of rows" [attr.data-pr-row]="r.id">
      <div>
        <div class="pr-who">{{ r.who }}</div>
        <div class="pr-chips">
          <span class="chip acc" *ngIf="r.cycle === 'CUSTOM'">{{ 'Cut-off' | t }}: {{ r.cutoff_day }}</span>
          <span class="chip" *ngIf="r.cycle !== 'CUSTOM'">{{ 'Calendar month' | t }}</span>
          <span class="chip ok" *ngIf="r.cycle !== 'CUSTOM' || r.salary_period === 'month'" data-pr-chip-whole>{{ 'Salary and WPS: whole month' | t }}</span>
          <span class="chip warn" *ngIf="r.cycle === 'CUSTOM' && r.salary_period !== 'month'" data-pr-chip-window>{{ 'Salary and WPS: cut-off period' | t }}</span>
          <span class="chip info" *ngIf="r.payday">{{ 'Paid on the' | t }} {{ r.payday }} · {{ (r.pay_next_month ? 'next month' : 'same month') | t }}</span>
          <span class="chip">{{ daysLabel(r) | t }}</span>
          <span class="chip info" *ngIf="r.frequency && r.frequency !== 'monthly'" data-pr-chip-freq>{{ freqLabel(r.frequency) | t }}</span>
          <span class="chip" *ngIf="cover[r.id] !== undefined">{{ cover[r.id] }} {{ 'employees' | t }}</span>
        </div>
      </div>
      <div style="display:flex;gap:6px">
        <button type="button" class="lv-btn sm" (click)="edit(r)" [attr.data-pr-edit]="r.id"><span class="material-icons">edit</span>{{ 'Change' | t }}</button>
        <button type="button" class="lv-btn sm danger" (click)="remove(r)" [attr.data-pr-del]="r.id"><span class="material-icons">delete</span></button>
      </div>
      <div class="pr-month" *ngIf="r.month as m" data-pr-month>
        <span>{{ monthName(m) }}:</span>
        <span>{{ 'salary' | t }} <b class="num">{{ m.salary_from }} – {{ m.salary_to }}</b></span>
        <span>{{ 'leave and overtime' | t }} <b class="num">{{ m.inputs_from }} – {{ m.inputs_to }}</b></span>
        <span *ngIf="m.pay_date">{{ 'paid' | t }} <b class="num">{{ m.pay_date }}</b></span>
      </div>
    </div>
  </div>
</div>
<z-pay-starter *ngIf="starter" (close)="starter = false; $event && load()"></z-pay-starter>`,
})
export class ZPayRulesComponent implements OnInit {
  starter = false;   // v1.80.1 (#205) Load defaults
  DAYS = DAYS;
  rows: any[] = [];
  cover: Record<number, number> = {};
  lists: { branch: any[]; department: any[]; category: any[]; designation: any[] } = { branch: [], department: [], category: [], designation: [] };
  form: any = null;
  errs: Record<string, string> = {};
  msg = ''; bad = false; busy = false; loaded = false;

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}

  private u(p: string): string {
    const s = encodeURIComponent(localStorage.getItem('selectedSchema') || '');
    return `${environment.apiBaseUrl}${p}${p.includes('?') ? '&' : '?'}schema=${s}`;
  }

  async ngOnInit(): Promise<void> {
    if (new URLSearchParams(location.search).get('defaults') === '1') { this.starter = true; }   // v1.80.1 (#205) from the setup guide
    await Promise.all([this.load(), this.loadLists()]);
  }

  async load(): Promise<void> {
    try { this.rows = (await firstValueFrom(this.http.get<any[]>(this.u('/payroll-plus/api/pay-rules/')))) || []; } catch (e) { this.say(httpErrorText(e), true); }
    try {
      const d: any = await firstValueFrom(this.http.get(this.u('/payroll-plus/extras/api/rules/')));
      this.cover = {}; for (const r of d?.rules || []) { this.cover[r.id] = r.employees; }
    } catch { /* the count is left out */ }
    this.loaded = true; this.cd.markForCheck();
  }

  async loadLists(): Promise<void> {
    const get = async (p: string, f: string) => { try { const d: any = await firstValueFrom(this.http.get(this.u(p))); return (Array.isArray(d) ? d : d?.results || []).map((x: any) => ({ id: x.id, name: x[f] })); } catch { return []; } };
    [this.lists.branch, this.lists.department, this.lists.category, this.lists.designation] = await Promise.all([
      get('/organisation/api/Branch/', 'branch_name'), get('/organisation/api/Department/', 'dept_name'),
      get('/organisation/api/Catogory/', 'ctgry_title'), get('/organisation/api/Designation/', 'desgntn_job_title')]);
    this.cd.markForCheck();
  }

  say(m: string, bad = false): void { this.msg = m; this.bad = bad; this.cd.markForCheck(); }
  dayLabel(d: string): string { return DAY_LABEL[d] || d; }
  monthName(m: any): string { const [, mm, yy] = String(m.salary_from || '').split('/'); return `${i18nT(MONTHS[Number(mm) - 1] || '')} ${yy || ''}`; }
  freqLabel(f: string): string { return ({ weekly: 'Weekly', biweekly: 'Every two weeks', semimonthly: 'Twice a month' } as any)[f] || 'Monthly'; }
  daysLabel(r: any): string { return r.salary_days === 'FIXED_DAYS' ? `${r.fixed_days || 30} ${i18nT('fixed days')}` : r.salary_days === 'ORGANIZATION_DAYS' ? 'Working days' : 'Calendar days'; }

  openNew(): void {
    const d = new Date();
    this.errs = {};
    this.form = { id: null, branch: [], department: [], category: [], designation: [], cycle: 'CUSTOM', cutoff: 25, salary_period: 'month',
                  payday: 28, next: false, days_basis: 'CALENDAR_DAYS', fixed: 30, working_days: ['MON', 'TUE', 'WED', 'THU', 'FRI'],
                  overtime_source: 'ATTENDANCE', start: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`,
                  frequency: 'monthly', first_start: null, pay_days_after: 3, weekend: [] };
    this.msg = '';
  }

  edit(r: any): void {
    this.errs = {}; this.msg = '';
    this.form = { id: r.id, branch: [...(r.branch || [])], department: [...(r.department || [])], category: [...(r.category || [])], designation: [...(r.designation || [])],
                  cycle: r.cycle || 'MONTH', cutoff: r.cutoff_day || 25, salary_period: r.salary_period || 'window', payday: r.payday, next: !!r.pay_next_month,
                  days_basis: r.salary_days || 'CALENDAR_DAYS', fixed: r.fixed_days || 30, working_days: [...(r.working_days || [])],
                  overtime_source: r.overtime_source || 'ATTENDANCE', start: r.start_month,
                  frequency: r.frequency || 'monthly', first_start: r.first_start, pay_days_after: r.pay_days_after ?? 3, weekend: r.weekend || [] };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  toggleDay(d: string): void { const w = this.form.working_days; const i = w.indexOf(d); i >= 0 ? w.splice(i, 1) : w.push(d); }

  /** the next two months in words, worked out here as the server does (PayrollPlus/payrules.py) */
  preview(): any[] {
    const f = this.form; if (!f) { return []; }
    const out = []; const now = new Date();
    const fmt = (d: Date) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    const last = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
    for (let k = 0; k < 2; k++) {
      const y = new Date(now.getFullYear(), now.getMonth() + k, 1).getFullYear(), m = new Date(now.getFullYear(), now.getMonth() + k, 1).getMonth();
      let ia = new Date(y, m, 1), ib = new Date(y, m, last(y, m));
      if (f.cycle === 'CUSTOM' && f.cutoff >= 1 && f.cutoff <= 31) {
        ib = new Date(y, m, Math.min(f.cutoff, last(y, m)));
        const py = m === 0 ? y - 1 : y, pm = m === 0 ? 11 : m - 1;
        ia = new Date(py, pm, Math.min(f.cutoff, last(py, pm)) + 1);
      }
      const whole = f.cycle !== 'CUSTOM' || f.salary_period === 'month';
      const sa = whole ? new Date(y, m, 1) : ia, sb = whole ? new Date(y, m, last(y, m)) : ib;
      let paid = '';
      if (f.payday >= 1 && f.payday <= 31) { const py = f.next ? (m === 11 ? y + 1 : y) : y, pm = f.next ? (m + 1) % 12 : m; paid = fmt(new Date(py, pm, Math.min(f.payday, last(py, pm)))); }
      out.push({ month: `${i18nT(MONTHS[m])} ${y}`, salary: `${fmt(sa)} – ${fmt(sb)}`, inputs: `${fmt(ia)} – ${fmt(ib)}`, paid });
    }
    return out;
  }

  async save(): Promise<void> {
    const f = this.form; this.errs = {};
    if (f.cycle === 'CUSTOM' && !(f.cutoff >= 1 && f.cutoff <= 31)) { this.errs['cutoff'] = i18nT('Enter a day from 1 to 31.'); }
    if (f.payday !== null && f.payday !== undefined && f.payday !== '' && !(f.payday >= 1 && f.payday <= 31)) { this.errs['payday'] = i18nT('Enter a day from 1 to 31.'); }
    if (Object.keys(this.errs).length) { this.cd.markForCheck(); return; }
    const body: any = {
      branch: f.branch, department: f.department, category: f.category, designation: f.designation,
      attendance_cycle_type: f.cycle, cycle_end_day: f.cycle === 'CUSTOM' ? f.cutoff : null,
      cycle_start_day: f.cycle === 'CUSTOM' ? (f.cutoff % 31) + 1 : null, payday: f.payday || null,
      salary_calculation_type: f.days_basis, fixed_working_days: f.days_basis === 'FIXED_DAYS' ? (f.fixed || 30) : (f.days_basis === 'ORGANIZATION_DAYS' ? 26 : null),
      working_days: f.working_days, overtime_source: f.overtime_source, payroll_start_month: f.start || null,
    };
    this.busy = true; this.cd.markForCheck();
    try {
      const r: any = f.id ? await firstValueFrom(this.http.put(this.u(`/payroll/api/payroll-structure/${f.id}/`), body))
                          : await firstValueFrom(this.http.post(this.u('/payroll/api/payroll-structure/'), body));
      const id = f.id || r?.id;
      await firstValueFrom(this.http.put(this.u(`/payroll-plus/api/pay-rules/${id}/options/`), { salary_period: f.cycle === 'CUSTOM' ? f.salary_period : 'month', pay_next_month: !!f.next,
        frequency: f.frequency || 'monthly', first_start: f.first_start || null, pay_days_after: f.pay_days_after ?? 3 }));
      this.form = null; this.say(i18nT('Saved – the payroll rule applies from the next payroll run.'));
      await this.load();
    } catch (e: any) {
      const er = e?.error || {};
      for (const k of ['cycle_end_day', 'payday', 'payroll_start_month', 'fixed_working_days', 'frequency']) { if (er[k]) { this.errs[k === 'cycle_end_day' ? 'cutoff' : k] = String(er[k]); } }
      this.say(httpErrorText(e), true);
    } finally { this.busy = false; this.cd.markForCheck(); }
  }

  async remove(r: any): Promise<void> {
    if (!(await zConfirm(i18nT('Delete this payroll rule? Its employees are then paid by the next matching rule, or for the calendar month.')))) { return; }
    try { await firstValueFrom(this.http.delete(this.u(`/payroll/api/payroll-structure/${r.id}/`))); this.say(i18nT('Deleted.')); await this.load(); }
    catch (e) { this.say(httpErrorText(e), true); }
  }
}
