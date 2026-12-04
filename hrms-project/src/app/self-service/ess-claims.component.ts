import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
// v1.62.0 ui: dates dd/MM/yyyy
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { ESS_BASE, EssApiService } from './ess-api.service';
import { COUNTRY_PACK_UI, CountryPackService } from '../shared-ui/country-pack.service';   // v1.14.0
import { zConfirm } from '../shared-ui/z-confirm';   // v1.73.1
import { i18nT } from '../shared-ui/i18n-core';   // v1.73.3: the withdraw question in the user's language

/**
 * v1.13.0 – claims and requests in one list (the dashboard "my requests" feed of every module).
 * v1.67.16 (bug list 11/11 item 12) – the one place an employee asks for anything: "New request" opens the form of the kind here
 * (general request, document / letter, salary advance, loan, asset, air ticket, resignation, late in / early out) – before, most of
 * them sent the employee to the old employee dashboard (/employee-dashboard?tab=…), a second place for the same requests.
 * Each form posts to the same API as before (numbering and approval chains unchanged); the list below shows every request with its
 * status. Leave and receipt claims keep their own pages (linked here).
 */
interface Fld {
  key: string; label: string; type: 'select' | 'number' | 'date' | 'text' | 'textarea' | 'file';
  required?: boolean; help?: string; placeholder?: string; options?: { value: any; label: string }[];
  lookup?: { endpoint: string; label: (r: any) => string; value?: (r: any) => any; query?: Record<string, any> };
  min?: number; step?: number; default?: () => any;
}
interface Kind {
  key: string; icon: string; label: string; hint: string; fields?: Fld[]; endpoint?: string; json?: boolean;
  link?: string; query?: any; ok?: string; body?: (f: any, me: Me) => any; empty?: string;
}
interface Me { emp: number | null; branch: number | null; }

const today = () => zLocalIso();

export const ESS_REQUEST_KINDS: Kind[] = [
  { key: 'general', icon: 'request_quote', label: 'General request', hint: 'Allowance, reimbursement, sponsorship …', endpoint: '/employee/api/general-request/',
    empty: 'HR has not set up the types of general request yet.',
    fields: [
      { key: 'request_type', label: 'Type', type: 'select', required: true, lookup: { endpoint: '/employee/api/request-type/', label: r => r.name } },
      { key: 'total', label: 'Amount (whole AED, if any)', type: 'number', min: 0, step: 1, help: 'Whole dirhams – receipts with fils go to Expenses.' },
      { key: 'reason', label: 'Reason', type: 'textarea', required: true, placeholder: 'What you need and why' },
      { key: 'request_document', label: 'Supporting document (optional)', type: 'file' }] },
  { key: 'document', icon: 'description', label: 'Document or letter', hint: 'Passport release, contract copy … (certificates and NOCs: My letters)',   /* v1.106.10: certificates asked here came without their PDF */ endpoint: '/hr-actions/api/requests/document/', json: true,
    empty: 'HR has not set up the kinds of document yet.',
    fields: [
      { key: 'request_type', label: 'Document', type: 'select', required: true, lookup: { endpoint: '/employee/api/Doc-request-Type/', label: r => r.type_name || r.name } },
      { key: 'reason', label: 'Purpose', type: 'textarea', required: true, placeholder: 'e.g. bank loan, visa application for my family' },
      { key: 'remarks', label: 'Addressed to (optional)', type: 'text', placeholder: 'e.g. Emirates NBD, Al Barsha branch' }] },
  { key: 'advance', icon: 'savings', label: 'Salary advance', hint: 'Part of your salary before pay day', endpoint: '/payroll/api/advance-salary-request/',
    fields: [
      { key: 'requested_amount', label: 'Amount (AED)', type: 'number', required: true, min: 1, step: 1, help: 'Recovered from your next salaries after approval.' },
      { key: 'reason', label: 'Reason', type: 'textarea', required: true },
      { key: 'remarks', label: 'Remarks (optional)', type: 'text' }] },
  { key: 'loan', icon: 'credit_score', label: 'Loan', hint: 'A loan repaid in monthly instalments', endpoint: '/payroll/api/loan-application/',
    empty: 'HR has not set up the loan types yet.',
    fields: [
      { key: 'loan_type', label: 'Loan type', type: 'select', required: true, lookup: { endpoint: '/payroll/api/loan-type/', label: r => `${r.loan_type} (up to ${r.max_amount}, ${r.repayment_period} months)` } },
      { key: 'amount_requested', label: 'Amount (AED)', type: 'number', required: true, min: 1, step: 1 },
      { key: 'repayment_period', label: 'Repay in (months)', type: 'number', required: true, min: 1, step: 1, help: 'The instalment is the amount divided by the months.' }] },
  { key: 'asset', icon: 'devices', label: 'Asset', hint: 'Laptop, phone, access card …', endpoint: '/organisation/api/asset-Request/', json: true,
    empty: 'HR has not set up the asset types yet.',
    body: (f, me) => ({ asset_type: f.asset_type, reason: f.reason, employee: me.emp, branch: me.branch }),
    fields: [
      { key: 'asset_type', label: 'Asset type', type: 'select', required: true, lookup: { endpoint: '/organisation/api/asset-type/', label: r => r.name } },
      { key: 'reason', label: 'Why you need it', type: 'textarea', required: true }] },
  { key: 'air', icon: 'flight', label: 'Air ticket', hint: 'Your home leave ticket or its cash value', endpoint: '/payroll/api/airticket-request/', json: true,
    empty: 'You have no air ticket entitlement yet – HR adds it when you are eligible.',
    body: (f, me) => ({ ...f, employee: me.emp, branch: me.branch, request_date: today() }),
    fields: [
      { key: 'allocation', label: 'Entitlement', type: 'select', required: true,
        lookup: { endpoint: '/payroll-plus/api/air-tickets/mine/', label: r => `${r.policy} – remaining ${r.remaining}`, value: r => r.id } },
      { key: 'request_type', label: 'Ticket or cash', type: 'select', required: true, default: () => 'TICKET',
        options: [{ value: 'TICKET', label: 'Ticket' }, { value: 'ENCASHMENT', label: 'Cash (encashment)' }] },
      { key: 'departure_date', label: 'Departure', type: 'date', help: 'Required for a ticket.' },
      { key: 'return_date', label: 'Return', type: 'date' },
      { key: 'origin', label: 'From', type: 'text', placeholder: 'e.g. Dubai (DXB)' },
      { key: 'destination', label: 'To', type: 'text', placeholder: 'e.g. Kochi (COK)', help: 'Required for a ticket.' }] },
  { key: 'late', icon: 'more_time', label: 'Late in / early out', hint: 'Be excused for arriving late or leaving early', endpoint: '/attendance-plus/api/late-early/', json: true,
    ok: 'Your late in / early out request was sent for approval.',
    fields: [
      { key: 'request_type', label: 'Type', type: 'select', required: true, default: () => 'LATE_IN',
        options: [{ value: 'LATE_IN', label: 'Late in' }, { value: 'EARLY_OUT', label: 'Early out' }] },
      { key: 'date', label: 'Date', type: 'date', required: true, default: today },
      { key: 'reason', label: 'Reason', type: 'textarea', required: true, placeholder: 'e.g. hospital appointment in the morning' }] },
  { key: 'resign', icon: 'logout', label: 'Resignation', hint: 'Hand in your notice', endpoint: '/hr-actions/api/resignations/', json: true,
    ok: 'Your resignation was handed in – your manager and HR are informed.',
    fields: [
      { key: 'resigned_on', label: 'Date of resignation', type: 'date', required: true, default: today },
      { key: 'notice_period', label: 'Notice period (days)', type: 'number', required: true, min: 0, step: 1, default: () => 30,
        help: 'As in your contract; the last working day is worked out from it.' },
      { key: 'reason_for_leaving', label: 'Reason for leaving', type: 'textarea', required: true }] },
  { key: 'leave', icon: 'event_busy', label: 'Leave', hint: 'Apply for leave', link: ESS_BASE + '/leave' },
  { key: 'expense', icon: 'receipt_long', label: 'Expense with receipt', hint: 'Taxi, meals, travel', link: '/main-sidebar/expense-options/expenses', query: { new: 1 } },
];

@Component({
  selector: 'app-ess-claims',
  standalone: true,
  imports: [ZQuickCreateDirective, ...COUNTRY_PACK_UI, CommonModule, FormsModule, MatIconModule],
  styleUrls: ['./ess.css'],
  styles: [`
    .rq-kinds { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 10px; margin: 6px 0 18px; }
    .rq-kind { display: flex; gap: 10px; align-items: flex-start; text-align: start; border: 1px solid #e3e5ef; border-radius: 10px; background: #fff;
      padding: 11px 12px; cursor: pointer; font: inherit; }
    .rq-kind:hover, .rq-kind:focus-visible { border-color: #6c5ce7; box-shadow: 0 1px 6px rgba(80, 60, 200, .12); outline: none; }
    .rq-kind mat-icon { color: #5b4be5; flex: none; }
    .rq-kind b { display: block; font-size: 13.5px; color: #1b1640; }
    .rq-kind small { display: block; font-size: 12px; color: #6b7185; margin-top: 2px; }
    .rq-h { font-size: 15px; font-weight: 700; color: #1b1640; margin: 4px 0 8px; }
    .es-form .help { display: block; font-size: 11.5px; color: #6b7185; margin-top: 3px; }
    .es-form .bad { border-color: #c62828 !important; }
    .es-form .ferr { display: block; font-size: 11.5px; color: #c62828; margin-top: 3px; }
  `],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="es-head">
        <div>
          <h1 class="page-title">My requests</h1>
          <p class="es-desc">Ask for anything here and follow it: each request goes to its approvers and shows its status below.</p>
        </div>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="es-msg" *ngIf="ok" role="status">{{ ok }}</p>
      <p class="es-msg err" *ngIf="msg">{{ msg }}</p>
      <h2 class="rq-h">New request</h2>
      <div class="rq-kinds" data-rq-kinds>
        <button type="button" class="rq-kind" *ngFor="let k of kinds" (click)="start(k)" [attr.data-rq-kind]="k.key">
          <mat-icon>{{ k.icon }}</mat-icon><span><b>{{ k.label }}</b><small>{{ k.hint }}</small></span>
        </button>
      </div>
      <h2 class="rq-h">My requests</h2>
      <div class="es-tabs">
        <button type="button" class="es-tab" [class.on]="!module" (click)="module = ''">All</button>
        <button type="button" class="es-tab" *ngFor="let m of modules(); trackBy: trackMod" [class.on]="module === m.key" (click)="module = m.key">{{ m.label }}</button>
      </div>
      <div class="es-rows" data-rq-list>
        <div class="es-row" *ngFor="let r of filtered()">
          <div class="main"><div class="t">{{ r.module_label }}<ng-container *ngIf="r.document_number || r.number"> · {{ r.document_number || r.number }}</ng-container></div><div class="s">{{ r.summary }} · {{ r.date | date:'dd/MM/yyyy' }}</div><div class="s" *ngIf="r.why" data-rq-why><b>Reason:</b> {{ r.why }}</div></div>
          <div class="r"><span class="es-tag" [ngClass]="r.status_key">{{ cap(r.status) }}</span>
            <!-- v1.73.1 (ESS test B7) withdraw a request nobody has acted on yet -->
            <button type="button" class="es-btn sm danger" *ngIf="r.can_withdraw" [disabled]="busy" (click)="withdraw(r)" data-rq-withdraw>Withdraw</button></div>
        </div>
        <p class="es-muted" *ngIf="loading">Loading…</p>
        <p class="es-muted" *ngIf="!loading && !rows.length">You have no requests yet.</p>
      </div>
    </div>
  </div>
</div>

<div class="es-backdrop" *ngIf="kind" (click)="close()">
  <div class="es-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" [attr.data-rq-form]="kind.key">
    <h3>{{ kind.label }}</h3>
    <p class="es-muted">{{ kind.hint }}</p>
    <p class="es-msg err" *ngIf="ferr" role="alert">{{ ferr }}</p>
    <p class="es-muted" *ngIf="emptyLookup" data-rq-empty>{{ kind.empty }}</p>
    <div class="es-form" *ngIf="!emptyLookup">
      <div *ngFor="let fl of kind.fields" [class.wide]="fl.type === 'textarea' || fl.type === 'file' || fl.type === 'select'" [attr.data-rq-field]="fl.key">
        <label>{{ fl.label }}<span *ngIf="fl.required" style="color:#c62828"> *</span></label>
        <select *ngIf="fl.type === 'select'" [(ngModel)]="f[fl.key]" [class.bad]="errs[fl.key]">
          <option [ngValue]="null">Choose…</option>
          <option *ngFor="let o of opts[fl.key] || []" [ngValue]="o.value">{{ o.label }}</option>
        </select>
        <input *ngIf="fl.type === 'number'" type="number" [attr.min]="fl.min" [attr.step]="fl.step || 'any'" [(ngModel)]="f[fl.key]" [class.bad]="errs[fl.key]" [placeholder]="fl.placeholder || ''">
        <input *ngIf="fl.type === 'date'" type="date" [(ngModel)]="f[fl.key]" [class.bad]="errs[fl.key]">
        <input *ngIf="fl.type === 'text'" type="text" maxlength="200" [(ngModel)]="f[fl.key]" [class.bad]="errs[fl.key]" [placeholder]="fl.placeholder || ''">
        <textarea *ngIf="fl.type === 'textarea'" maxlength="1000" [(ngModel)]="f[fl.key]" [class.bad]="errs[fl.key]" [placeholder]="fl.placeholder || ''"></textarea>
        <input *ngIf="fl.type === 'file'" type="file" (change)="file = $any($event.target).files?.[0] || null">
        <small class="ferr" *ngIf="errs[fl.key]">{{ errs[fl.key] }}</small>
        <small class="help" *ngIf="fl.help && !errs[fl.key]">{{ fl.help }}</small>
      </div>
    </div>
    <div class="foot">
      <button type="button" class="es-btn" (click)="close()">Cancel</button>
      <button type="button" class="es-btn primary" *ngIf="!emptyLookup" [disabled]="busy" (click)="save()" data-rq-send>{{ busy ? 'Sending…' : 'Send for approval' }}</button>
    </div>
  </div>
</div>`,
})
export class EssClaimsComponent implements OnInit {
  /** v1.62.0 people: one casing for status words (REJECTED / approved → Rejected / Approved) */
  cap(v: any): string {   // v1.106.9 (ESS check): a status that is already a sentence keeps its capitals ("Waiting for HR" became "Waiting for hr")
    const raw = String(v ?? '').replace(/_/g, ' ').trim();
    if (/\s/.test(raw) && raw !== raw.toUpperCase()) { return raw.charAt(0).toUpperCase() + raw.slice(1); }
    const t = raw.toLowerCase(); return t ? t.charAt(0).toUpperCase() + t.slice(1) : '';
  }
  kinds = ESS_REQUEST_KINDS;
  rows: any[] = []; module = ''; loading = false; busy = false; msg = ''; ok = ''; ferr = '';
  kind: Kind | null = null; f: any = {}; errs: Record<string, string> = {}; opts: Record<string, { value: any; label: string }[]> = {};
  emptyLookup = false; file: File | null = null; me: Me = { emp: null, branch: null };

  constructor(private api: EssApiService, public router: Router, private route: ActivatedRoute, private cd: ChangeDetectorRef, public cp: CountryPackService) {}

  async ngOnInit(): Promise<void> {
    try {
      const p: any = await this.api.get('profile/');
      this.me.emp = p.employee_id;
      this.me.branch = (p.groups.find((g: any) => g.key === 'org')?.fields || []).find((x: any) => x.key === 'emp_branch_id')?.value ?? null;
    } catch { /* shown by load */ }
    await this.load();
    const want = this.route.snapshot.queryParamMap.get('new');   // e.g. My air ticket › Request a ticket → ?new=air
    const k = want ? this.kinds.find(x => x.key === want) : null;
    if (k) { await this.start(k); }
  }

  trackMod(_i: number, m: { key: string }): string { return m.key; }   // v1.62.1: new objects each check – the tab click was lost
  modules(): { key: string; label: string }[] {
    const seen = new Map<string, string>();
    this.rows.forEach(r => seen.set(r.module, r.module_label));
    return Array.from(seen.entries()).map(([key, label]) => ({ key, label }));
  }
  filtered(): any[] { return this.module ? this.rows.filter(r => r.module === this.module) : this.rows; }

  async load(): Promise<void> {
    this.loading = true;
    try { const r: any = await this.api.get('/dashboard/api/drill/', { metric: 'my_requests' }); this.rows = r.rows || []; this.msg = ''; }
    catch (e: any) { this.msg = EssApiService.error(e, 'Could not load your requests.'); }
    this.loading = false; this.cd.detectChanges();
  }

  async start(k: Kind): Promise<void> {
    if (k.link) { this.router.navigate([k.link], { queryParams: k.query || {} }); return; }
    this.kind = k; this.f = {}; this.errs = {}; this.ferr = ''; this.file = null; this.emptyLookup = false; this.ok = '';
    (k.fields || []).forEach(fl => { this.f[fl.key] = fl.default ? fl.default() : null; if (fl.options) { this.opts[fl.key] = fl.options; } });
    this.cd.detectChanges();
    for (const fl of (k.fields || []).filter(x => x.lookup)) {
      try {
        const r: any = await this.api.get(fl.lookup!.endpoint, fl.lookup!.query || {});
        let list: any[] = Array.isArray(r) ? r : (r?.results || r?.allocations || []);
        if (fl.lookup!.endpoint.includes('air-tickets/mine')) { list = (r?.allocations || []).filter((a: any) => a.state !== 'expired'); }
        this.opts[fl.key] = list.map(x => ({ value: fl.lookup!.value ? fl.lookup!.value(x) : x.id, label: fl.lookup!.label(x) }));
      } catch { this.opts[fl.key] = []; }
      if (fl.required && !this.opts[fl.key].length) { this.emptyLookup = true; }
      if (this.opts[fl.key].length === 1 && fl.required) { this.f[fl.key] = this.opts[fl.key][0].value; }
    }
    this.cd.detectChanges();
  }
  close(): void { if (!this.busy) { this.kind = null; } }

  /** v1.73.1 (ESS test B7) – before, a wrong request stayed until an approver rejected it */
  async withdraw(r: any): Promise<void> {
    if (!(await zConfirm(i18nT('Withdraw {0} {1}?', [i18nT(r.module_label || ''), r.document_number || ''])))) { return; }
    this.busy = true; this.ok = ''; this.msg = ''; this.cd.detectChanges();
    try {
      const x: any = await this.api.post('requests/withdraw/', { module: r.module, id: r.id });
      this.ok = x?.detail || 'Request withdrawn.';
      await this.load();
    } catch (e: any) { this.msg = EssApiService.error(e, 'The request could not be withdrawn.'); }
    this.busy = false; this.cd.detectChanges();
  }

  async save(): Promise<void> {
    const k = this.kind; if (!k) { return; }
    this.errs = {}; this.ferr = '';
    for (const fl of k.fields || []) {
      const v = this.f[fl.key];
      if (fl.required && (v === null || v === undefined || String(v).trim() === '')) { this.errs[fl.key] = `${fl.label} is required.`; }
      else if (fl.type === 'number' && v !== null && v !== '' && fl.min !== undefined && Number(v) < fl.min) { this.errs[fl.key] = `At least ${fl.min}.`; }
      else if (fl.type === 'number' && v !== null && v !== '' && fl.step === 1 && !Number.isInteger(Number(v))) { this.errs[fl.key] = 'A whole number, please.'; }
    }
    if (k.key === 'air' && this.f.departure_date && this.f.return_date && this.f.return_date < this.f.departure_date) { this.errs['return_date'] = 'The return is before the departure.'; }
    if (k.key === 'air' && this.f.request_type === 'TICKET') {   // v1.73.1 (ESS test B8) an empty ticket request used up the entitlement
      if (!this.f.departure_date) { this.errs['departure_date'] = 'The departure date is required for a ticket.'; }
      if (!String(this.f.destination || '').trim()) { this.errs['destination'] = 'The destination is required for a ticket.'; }
    }
    if (Object.keys(this.errs).length) { this.cd.detectChanges(); return; }
    if (!this.me.emp) { this.ferr = 'Your login is not linked to an employee – ask HR to link it.'; return; }
    let body: any;
    if (k.body) { body = k.body(this.f, this.me); }
    else { body = { ...this.f, employee: this.me.emp }; if (this.me.branch && k.key !== 'late') { body.branch = this.me.branch; } }
    Object.keys(body).forEach(x => { if (body[x] === null || body[x] === '' || body[x] === undefined) { delete body[x]; } });
    if (!k.json) {
      const fd = new FormData();
      Object.entries(body).forEach(([x, v]) => fd.append(x, String(v)));
      if (this.file) { fd.append('request_document', this.file, this.file.name); }
      body = fd;
    }
    this.busy = true; this.cd.detectChanges();
    try {
      const r: any = await this.api.post(k.endpoint!, body);
      this.ok = k.ok || (r?.detail && typeof r.detail === 'string' ? r.detail : `Your ${k.label.toLowerCase().replace(/ request$/, '')} request was sent for approval.`   /* v1.106.10: "Your general request request …" */);
      // v1.106.11 (ESS retest): approved as it was made (no approval set up) – it said "sent for approval"
      if (/^approved$/i.test(String(r?.status || r?.approval_status || ''))) { this.ok = `Your ${k.label.toLowerCase().replace(/ request$/, '')} request was approved – no approval is needed for it.`; }
      this.busy = false; this.kind = null; await this.load();
    } catch (e: any) {
      this.busy = false;
      const b = e?.error;
      if (b && typeof b === 'object' && !Array.isArray(b)) {
        for (const fl of k.fields || []) { if (b[fl.key]) { this.errs[fl.key] = Array.isArray(b[fl.key]) ? b[fl.key].join(' ') : String(b[fl.key]); } }
      }
      this.ferr = Object.keys(this.errs).length ? 'Check the fields marked in red.' : EssApiService.error(e, 'The request could not be sent.');
    }
    this.cd.detectChanges();
  }
}
