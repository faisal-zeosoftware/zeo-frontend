/**
 * v1.62.0 payroll – Payroll runs: the monthly payroll workspace. One card per run (month, branches) with its stage
 * (Draft → Calculated → Checked → Sent for approval → Approved → WPS file made → Paid → Posted to accounting), headcount,
 * gross, deductions, net, change against the previous month and who prepared it. "New payroll run" opens a dialog; the run
 * is created and calculated by the existing API (payroll/api/PayrollRun/) exactly as before.
 * API: payroll-plus/api/workspace/runs/?year=   (read-only summary)
 */
import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router, RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { MONTHS, PayStepsComponent, apiUrl, errText, wsUrl } from './pay162';
import { i18nT } from '../shared-ui/i18n.service';
import { PayProgressComponent, progressToken } from './pay-progress.component';   // v1.75.1 calculation progress
import { HttpHeaders } from '@angular/common/http';

@Component({
  selector: 'app-payroll-runs',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, PayStepsComponent, PayProgressComponent],
  styleUrls: ['../leave-policy/leave-policy.css', './pay162.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="py-wrap py-head">
        <div>
          <h1 class="page-title">Payroll runs</h1>
          <p class="lp-desc">Each month's salary from calculation to payment: check the exceptions, send the payslips for approval, make the WPS file, release the payslips and post the journal.</p>
        </div>
        <div class="py-tools">
          <select class="py-sel" [(ngModel)]="year" (ngModelChange)="load()" aria-label="Year" data-py-year>
            <option *ngFor="let y of years" [ngValue]="y">{{ y }}</option>
          </select>
          <!-- v1.73.2 (one branch filter): the runs follow the branches ticked in the top bar (the server narrows the list) – no
               Branch drop-down of its own -->
          <button type="button" class="py-btn primary" *ngIf="canAdd" (click)="openNew()" data-py-new>+ New payroll run</button>
        </div>
      </div>
    </div>

    <div class="com_list mt-4">
      <p class="py-msg" *ngIf="msg" [class.err]="msgErr" role="status">{{ msg }}</p>
      <!-- v1.75.1 calculations running in the background (any user's) – "500 of 5,000 employees" -->
      <div *ngFor="let j of jobs; trackBy: jobKey" data-py-jobs>
        <div class="py-muted" style="margin:0 0 4px"><b>{{ j.label || 'Payroll run' }}</b><span *ngIf="j.by"> · started by {{ j.by }}</span>
          · <a class="py-link" (click)="openId(j.run_id)">Open the run</a></div>
        <py-progress [token]="j.token" (ended)="jobEnded()"></py-progress>
      </div>
      <div class="py-runs" *ngIf="shown().length" data-py-runs>
        <ng-container *ngFor="let r of shown(); let i = index">
          <div class="py-month" *ngIf="i === 0 || shown()[i - 1].period !== r.period">{{ r.period }}</div>
          <button type="button" class="py-run" (click)="open(r)" [attr.data-py-run]="r.id">
            <div>
              <div class="ttl">{{ runTitle(r.name || r.period) }}</div>
              <div class="meta">{{ r.branches.join(' · ') || '–' }}</div>
              <div class="meta"><span class="py-pill" [class.info]="r.kind !== 'regular'">{{ r.kind_label }}</span>
                <span *ngIf="r.payment_date"> · <span>Pay date</span> {{ r.payment_date | date:'dd/MM/yyyy' }}</span></div>
            </div>
            <div class="stg">
              <py-steps [steps]="r.steps" [mini]="true"></py-steps>
              <div class="txt" [class.done]="r.stage === 'done'" data-py-stage>{{ r.calculating ? ('Calculating ' + (r.calculating.done | number) + ' of ' + (r.calculating.total | number) + ' employees') : r.stage_text }}</div>
              <div class="py-muted" *ngIf="r.prepared_by"><span>Prepared by</span> {{ short(r.prepared_by) }}</div>
            </div>
            <div class="fig"><span>Employees</span><b>{{ r.headcount }}</b></div>
            <div class="fig opt"><span>Gross (AED)</span><b>{{ r.gross | number:'1.2-2' }}</b></div>
            <div class="fig opt"><span>Deductions (AED)</span><b>{{ r.deductions | number:'1.2-2' }}</b></div>
            <div class="fig"><span>Net pay (AED)</span><b>{{ r.net | number:'1.2-2' }}</b></div>
            <div class="fig"><span>vs last month</span>
              <b *ngIf="r.change_pct !== null && r.change_pct !== undefined" class="py-chg" [class.up]="r.change_pct > 0" [class.down]="r.change_pct < 0">
                {{ r.change_pct > 0 ? '▲' : r.change_pct < 0 ? '▼' : '' }} {{ (r.change_pct | number:'1.1-1') }} %</b>
              <b *ngIf="r.change_pct === null || r.change_pct === undefined" class="py-muted">{{ r.kind === 'regular' ? 'First month' : 'Off-cycle' }}</b>
              <small class="py-muted" *ngIf="r.previous" style="display:block">{{ r.previous.period }}</small>
            </div>
          </button>
        </ng-container>
      </div>
      <div class="py-empty" *ngIf="!loading && !shown().length">
        <b>No payroll runs for {{ year }}</b>
        <p>Start the month with “New payroll run”: ZEO calculates every payslip from the salaries, attendance, leave, loans and overtime.</p>
      </div>
      <!-- v1.62.10 (item 173): the "Classic pay sheets" link is retired – its address opens this page -->
    </div>
  </div>
</div>

<div class="py-dlg-back" *ngIf="dlg" (click)="calcToken ? closeCalc() : (dlg = false)" data-py-dialog>
  <div class="py-dlg" role="dialog" aria-modal="true" aria-labelledby="pyNewT" (click)="$event.stopPropagation()">
    <header>
      <div><h2 id="pyNewT">New payroll run</h2>
        <p>ZEO calculates the payslips of every active employee who matches – the run opens as soon as it is calculated.</p></div>
      <button type="button" class="py-x" (click)="dlg = false" aria-label="Close">×</button>
    </header>
    <div class="body">
      <p class="py-msg err" *ngIf="dlgErr" role="alert">{{ dlgErr }}</p>
      <py-progress *ngIf="calcToken" [token]="calcToken" (ended)="calcEnded($event)"></py-progress>
      <div class="py-form" *ngIf="!calcToken">
        <label>Month *
          <select [(ngModel)]="f.month" (ngModelChange)="autoName()" data-py-month>
            <option *ngFor="let m of months; let i = index" [ngValue]="i + 1">{{ m }}</option></select></label>
        <label>Year *
          <input type="number" [(ngModel)]="f.year" (ngModelChange)="autoName()" min="2000" max="2100" data-py-fyear></label>
        <label>Payment date
          <input type="text" inputmode="numeric" placeholder="dd/mm/yyyy" maxlength="10" [(ngModel)]="f.pay_txt" (ngModelChange)="payTouched = true; parsePay()" data-py-paydate>
          <span class="hint" [class.py-neg]="payBad">{{ payBad ? 'Enter the date as dd/mm/yyyy' : wpsHint() }}</span></label>
        <label>Name of the run
          <input type="text" [(ngModel)]="f.name" (input)="nameTouched = true" data-py-name>
          <span class="hint">Shown on the payslips and the WPS list.</span></label>
      </div>
      <div class="py-sec" *ngIf="!calcToken">Who is paid</div>
      <div class="py-form four" *ngIf="!calcToken">
        <label>Branch *
          <select multiple [(ngModel)]="f.branches" (ngModelChange)="autoName()" data-py-branches>
            <option *ngFor="let b of opts.branches" [ngValue]="b.id">{{ b.name }}</option></select></label>
        <label>Department
          <select multiple [(ngModel)]="f.departments"><option *ngFor="let x of opts.departments" [ngValue]="x.id">{{ x.name }}</option></select>
          <span class="hint">None chosen = all</span></label>
        <label>Category
          <select multiple [(ngModel)]="f.categories"><option *ngFor="let x of opts.categories" [ngValue]="x.id">{{ x.name }}</option></select>
          <span class="hint">None chosen = all</span></label>
        <label>Designation
          <select multiple [(ngModel)]="f.designations"><option *ngFor="let x of opts.designations" [ngValue]="x.id">{{ x.name }}</option></select>
          <span class="hint">None chosen = all</span></label>
      </div>
    </div>
    <footer>
      <ng-container *ngIf="!calcToken">
      <button type="button" class="py-btn" (click)="dlg = false">Cancel</button>
      <button type="button" class="py-btn primary" [disabled]="busy || payBad || !f.branches.length || !f.month || !f.year" (click)="create()" data-py-create>
        {{ busy ? 'Saving…' : 'Calculate payroll' }}</button></ng-container>
      <ng-container *ngIf="calcToken">
      <button type="button" class="py-btn" (click)="closeCalc()" data-py-calc-close>Close – keep calculating</button>
      <button type="button" class="py-btn primary" (click)="openId(calcRun)" data-py-calc-open>Open the run</button></ng-container>
    </footer>
  </div>
</div>`,
})
export class PayrollRunsComponent implements OnInit, OnDestroy {
  runs: any[] = [];
  years: number[] = [new Date().getFullYear()];
  year = new Date().getFullYear();
  branch = '';
  canAdd = false;
  loading = true;
  msg = ''; msgErr = false;
  opts: any = { branches: [], departments: [], categories: [], designations: [] };
  months = MONTHS;
  /** v1.106.9: the month of a run's name in the user's language ("November 2026" → "نوفمبر 2026"); the name is kept as saved */
  runTitle(n: any): string {
    const s = String(n || '');
    const m = MONTHS.find(x => s === x || s.startsWith(x + ' '));
    return m ? i18nT(m) + s.slice(m.length) : s;
  }
  dlg = false; dlgErr = ''; busy = false; nameTouched = false;
  f: any = this.blank();

  constructor(private http: HttpClient, private router: Router, private cd: ChangeDetectorRef) {}

  ngOnInit(): void { this.load(); }
  ngOnDestroy(): void { if (this.jobTimer) { clearTimeout(this.jobTimer); } this.gone = true; }

  // v1.75.1 background calculation
  calcToken = ''; calcRun: any = null;
  jobs: any[] = []; private jobTimer: any = null; private gone = false;
  jobKey(_i: number, j: any): string { return j.token; }
  async loadJobs(): Promise<void> {
    try {
      const d: any = await firstValueFrom(this.http.get(apiUrl('payroll-plus/api/run-progress/')));
      const run = (d.jobs || []).filter((j: any) => ['queued', 'preparing', 'running', 'finishing'].includes(j.status) && j.token !== this.calcToken);
      const keep = new Set(run.map((j: any) => j.token));
      this.jobs = [...this.jobs.filter(j => keep.has(j.token)), ...run.filter((j: any) => !this.jobs.some(x => x.token === j.token))];
    } catch { /* not shown */ }
    this.cd.markForCheck();
    if (!this.gone) { this.jobTimer = setTimeout(() => this.loadJobs(), this.jobs.length ? 5000 : 15000); }
  }
  jobEnded(): void { this.load(); }
  openId(id: any): void { if (id) { this.dlg = false; this.router.navigate(['/main-sidebar/salary-options/payroll-run', id]); } }
  calcEnded(p: any): void {
    if (p && p.status === 'done') { this.openId(this.calcRun); }
    this.load();
  }
  closeCalc(): void { this.dlg = false; this.calcToken = ''; this.load(); this.loadJobs(); }

  async load(): Promise<void> {
    this.loading = true;
    try {
      const d: any = await firstValueFrom(this.http.get(wsUrl('runs/', `&year=${this.year}`)));
      this.runs = d.runs || []; this.years = d.years || this.years; this.canAdd = !!d.can_add; this.opts = { ...this.opts, ...(d.options || {}) };
    } catch (e) { this.msg = errText(e, 'The payroll runs could not be loaded.'); this.msgErr = true; }
    this.loading = false; this.cd.markForCheck();
    if (!this.jobTimer && !this.gone) { this.loadJobs(); }
  }

  branchNames(): string[] { return Array.from(new Set(this.runs.flatMap(r => r.branches || []))).sort(); }
  shown(): any[] { return this.runs; }   // v1.73.2: the top-bar branches apply on the server
  short(n: string): string { return (n || '').split(' (')[0]; }
  open(r: any): void { this.router.navigate(['/main-sidebar/salary-options/payroll-run', r.id]); }

  blank(): any {
    const d = new Date(); const m = d.getMonth() + 1; const y = d.getFullYear();
    const pay = new Date(y, m - 1, 28);
    return { month: m, year: y, payment_date: `${y}-${String(m).padStart(2, '0')}-${String(pay.getDate()).padStart(2, '0')}`,
      pay_txt: `${String(pay.getDate()).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`, name: '',
      branches: [], departments: [], categories: [], designations: [] };
  }
  openNew(): void {
    this.f = this.blank(); this.nameTouched = false; this.payTouched = false; this.dlgErr = ''; this.calcToken = ''; this.calcRun = null;
    if (this.opts.branches.length === 1) { this.f.branches = [this.opts.branches[0].id]; }
    this.autoName(); this.dlg = true;
  }
  payTouched = false;
  autoName(): void {
    if (!this.payTouched && this.f.month && this.f.year) {   // the 28th of the salary month until the user types a date
      this.f.pay_txt = `28/${String(this.f.month).padStart(2, '0')}/${this.f.year}`; this.parsePay();
    }
    if (this.nameTouched) { return; }
    const names = this.opts.branches.filter((b: any) => this.f.branches.includes(b.id)).map((b: any) => b.name);
    const where = names.length === 1 ? names[0] : names.length > 1 && names.length === this.opts.branches.length ? 'All branches' : names.join(', ');
    this.f.name = `${MONTHS[(this.f.month || 1) - 1]} ${this.f.year}` + (where ? ` – ${where}` : '');
  }
  payBad = false;
  /** dd/mm/yyyy typed → ISO date for the API */
  parsePay(): void {
    let t = (this.f.pay_txt || '').trim();
    // v1.106.9 (bulk test gap 28): a picked or pasted date (yyyy-mm-dd) was refused "Enter the date as dd/mm/yyyy"
    const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(T.*)?$/);
    if (iso) { t = `${iso[3]}/${iso[2]}/${iso[1]}`; this.f.pay_txt = t; }
    const mm = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (!t) { this.f.payment_date = ''; this.payBad = false; return; }
    if (!mm) { this.payBad = t.length >= 8; this.f.payment_date = ''; return; }
    const d = new Date(+mm[3], +mm[2] - 1, +mm[1]);
    this.payBad = d.getDate() !== +mm[1] || d.getMonth() !== +mm[2] - 1;
    this.f.payment_date = this.payBad ? '' : `${mm[3]}-${mm[2].padStart(2, '0')}-${mm[1].padStart(2, '0')}`;
  }
  wpsHint(): string {
    if (!this.f.payment_date || !this.f.month || !this.f.year) { return ''; }
    const end = new Date(this.f.year, this.f.month, 0); const pay = new Date(this.f.payment_date);
    const days = Math.round((pay.getTime() - end.getTime()) / 86400000);
    return days > 15 ? 'later than 15 days after the month – late under WPS' : 'within the WPS deadline';
  }

  async create(): Promise<void> {
    this.busy = true; this.dlgErr = '';
    const body = { name: (this.f.name || '').slice(0, 100), year: Number(this.f.year), month: Number(this.f.month), payment_date: this.f.payment_date || null,
      branch_ids: this.f.branches, department: this.f.departments, category: this.f.categories, designation: this.f.designations, employees: [],
      background: true };   // v1.75.1: the server calculates a run of many employees in the background (a few stay in the request)
    const tok = progressToken();
    try {
      const r: any = await firstValueFrom(this.http.post(apiUrl('payroll/api/PayrollRun/'), body, { headers: new HttpHeaders({ 'X-Zeo-Progress': tok }) }));
      if (r && r.background) { this.calcRun = r.id; this.calcToken = r.progress_token || tok; this.busy = false; this.cd.markForCheck(); return; }
      this.dlg = false;
      this.router.navigate(['/main-sidebar/salary-options/payroll-run', r.id]);
    } catch (e) { this.dlgErr = errText(e, 'The payroll run could not be created.'); }
    this.busy = false; this.cd.markForCheck();
  }
}
