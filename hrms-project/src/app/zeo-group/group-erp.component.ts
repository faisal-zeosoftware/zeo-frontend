import { ChangeDetectorRef, Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { TPipe, ZDatePipe, i18nT } from '../shared-ui/i18n.service';
import { zConfirm } from '../shared-ui/z-confirm';

/**
 * v1.106.0 – the group's ERP tabs of the Group view: Finance, Documents, Master data, Inter-company, Assets and recharges,
 * Group approvals, Access. One component, the tab chosen by `view`; every call goes to /group/api/<key>/….
 */
const API = `${environment.apiBaseUrl}/group/api`;
const T = (t: string, ...a: any[]) => i18nT(t, a.length ? a : null);
function errText(e: any, fb: string): string {
  const d = e?.error;
  if (d && typeof d === 'object' && d.detail) { return String(d.detail); }
  return T(fb);
}

@Component({
  selector: 'z-group-erp',
  standalone: true,
  imports: [CommonModule, FormsModule, TPipe, ZDatePipe],
  template: `
<div class="zg-err" *ngIf="error" role="alert">{{ error }}</div>
<div class="zg-ok" *ngIf="ok" role="status">{{ ok }}</div>

<!-- ================= finance -->
<section *ngIf="view === 'finance'" data-group-finance>
  <div class="zg-head"><h1>{{ 'Group finance' | t }}</h1>
    <button type="button" class="zg-btn" (click)="loadFinance(true)" [disabled]="busy">{{ busy ? ('Updating…' | t) : ('Update now' | t) }}</button></div>
  <p class="zg-muted">{{ 'Cash, receivables, payables, stock, revenue and profit of every company from its books, and the group total in {0}.' | t:(fin?.currency || '') }}
    <span *ngIf="fin?.filters && fin.filters.period !== 'this_month'"> {{ 'Balances on {0}; revenue {1} – {2}.' | t:fin.filters.as_at:fin.filters.from:fin.filters.to }}</span>
    <span *ngIf="fin?.missing_rates?.length" class="zg-err-s"> {{ 'No rate for {0} – those companies are not in the total (Payroll in one currency › Rates).' | t:fin.missing_rates.join(', ') }}</span></p>
  <ng-container *ngIf="fin">
    <div class="zg-kpis">
      <div class="zg-kpi click" *ngFor="let k of ['cash_bank','receivables','payables','stock','revenue_year','profit_year']" (click)="drill(k)"><b>{{ money(fin.total[k]) }}</b><span>{{ fin.labels[k] | t }} · {{ fin.currency }}</span></div>
    </div>
    <div class="zg-table zg-fin"><table>
      <thead><tr><th>{{ 'Company' | t }}</th><th *ngFor="let k of fin.keys" class="n">{{ fin.labels[k] | t }}</th></tr></thead>
      <tbody><tr *ngFor="let c of fin.companies">
        <td><button type="button" class="zg-link zg-co" *ngIf="role !== 'viewer'; else plainName" (click)="openCompany(c.schema_name)" [title]="'Open (button)' | t">{{ c.company }}</button>
          <ng-template #plainName><b>{{ c.company }}</b></ng-template><div class="zg-muted">{{ c.currency }}{{ c.accounting ? '' : ' · ' + ('no Accounting' | t) }}</div><div class="zg-err-s" *ngIf="c.error">{{ c.error }}</div></td>
        <td *ngFor="let k of fin.keys" class="n"><a class="zg-dl" (click)="drill(k, c.schema_name)">{{ money(c[k]) }}</a><div class="zg-muted" *ngIf="k === 'open_sales' && c.open_sales_n">{{ '{0} orders' | t:c.open_sales_n }}</div><div class="zg-muted" *ngIf="k === 'open_purchases' && c.open_purchases_n">{{ '{0} orders' | t:c.open_purchases_n }}</div></td></tr></tbody>
      <tfoot><tr><td>{{ 'Group total' | t }} ({{ fin.currency }})</td><td *ngFor="let k of fin.keys" class="n">{{ money(fin.total[k]) }}</td></tr></tfoot>
    </table></div>
  </ng-container>
</section>

<!-- ================= documents -->
<section *ngIf="view === 'documents'" data-group-documents>
  <div class="zg-head"><h1>{{ 'Documents of every company' | t }}</h1></div>
  <div class="zg-filters">
    <select [(ngModel)]="dkind" (ngModelChange)="loadDocs()"><option value="sales_orders">{{ 'Sales orders' | t }}</option><option value="invoices">{{ 'Customer invoices' | t }}</option>
      <option value="purchase_orders">{{ 'Purchase orders' | t }}</option><option value="bills">{{ 'Supplier bills' | t }}</option></select>
    <input type="date" [(ngModel)]="dfrom"><input type="date" [(ngModel)]="dto">
    <input type="search" [(ngModel)]="dq" (keyup.enter)="loadDocs()" [placeholder]="'Number or customer / supplier' | t">
    <button type="button" class="zg-btn" (click)="loadDocs()" [disabled]="busy">{{ 'Show' | t }}</button>
  </div>
  <p class="zg-muted" *ngIf="docs?.not_used_in?.length">{{ 'Not used in: {0}' | t:docs.not_used_in.join(', ') }}</p>
  <div class="zg-table tall" *ngIf="docs"><table>
    <thead><tr><th>{{ 'Company' | t }}</th><th>{{ 'Number' | t }}</th><th>{{ 'Date' | t }}</th><th>{{ (dkind === 'sales_orders' || dkind === 'invoices' ? 'Customer' : 'Supplier') | t }}</th>
      <th *ngIf="dkind === 'invoices' || dkind === 'bills'">{{ 'Order' | t }}</th><th>{{ 'Status' | t }}</th><th class="n">{{ 'Total' | t }}</th></tr></thead>
    <tbody><tr *ngFor="let r of docs.rows"><td>{{ r.company }}</td><td><b>{{ r.number }}</b></td><td>{{ r.date | zdate }}</td><td>{{ r.party }}</td>
      <td *ngIf="dkind === 'invoices' || dkind === 'bills'">{{ r.order }}</td><td>{{ r.status | t }}</td><td class="n">{{ money2(r.total) }} {{ r.currency }}</td></tr>
      <tr *ngIf="!docs.rows.length"><td colspan="7" class="zg-muted">{{ 'Nothing found.' | t }}</td></tr></tbody>
  </table></div>
</section>

<!-- ================= master data and set-up -->
<section *ngIf="view === 'masters'" data-group-masters>
  <div class="zg-head"><h1>{{ 'Master data and set-up' | t }}</h1></div>
  <p class="zg-muted">{{ 'Copy items, customers and suppliers, price lists and the accounting and warehouse set-up from one company to the others. Records are matched by code (customers and suppliers by name); numbers are given by each company.' | t }}</p>
  <div class="zg-cols">
    <div class="zg-card">
      <label class="zg-lab">{{ 'From company' | t }}<select [(ngModel)]="mSource"><option *ngFor="let c of companies" [value]="c.schema_name">{{ c.name }}</option></select></label>
      <span class="zg-lab">{{ 'To companies' | t }}</span>
      <label class="zg-chk" *ngFor="let c of others(mSource)"><input type="checkbox" [(ngModel)]="mTargets[c.schema_name]"> {{ c.name }}</label>
    </div>
    <div class="zg-card">
      <span class="zg-lab">{{ 'Master data' | t }}</span>
      <label class="zg-chk" *ngFor="let k of kindsOf('masters')"><input type="checkbox" [(ngModel)]="mKinds[k.key]" [attr.data-kind]="k.key"> {{ k.title }}</label>
      <span class="zg-lab">{{ 'Set-up' | t }}</span>
      <label class="zg-chk" *ngFor="let k of kindsOf('setup')"><input type="checkbox" [(ngModel)]="mKinds[k.key]" [attr.data-kind]="k.key"> {{ k.title }}</label>
      <label class="zg-chk"><input type="radio" name="mow" [value]="false" [(ngModel)]="mOverwrite"> {{ 'Add missing only (keep theirs)' | t }}</label>
      <label class="zg-chk"><input type="radio" name="mow" [value]="true" [(ngModel)]="mOverwrite"> {{ 'Update them to match' | t }}</label>
    </div>
  </div>
  <div class="zg-act"><button type="button" class="zg-btn pri" (click)="copy()" [disabled]="busy" data-copy>{{ busy ? ('Copying…' | t) : ('Copy' | t) }}</button></div>
  <div class="zg-table" *ngIf="mResult"><table>
    <thead><tr><th>{{ 'Company' | t }}</th><th>{{ 'What' | t }}</th><th class="n">{{ 'Added' | t }}</th><th class="n">{{ 'Updated' | t }}</th><th class="n">{{ 'Kept' | t }}</th><th class="n">{{ 'Skipped' | t }}</th><th>{{ 'Note' | t }}</th></tr></thead>
    <tbody><tr *ngFor="let r of resultRows(mResult.result)"><td>{{ r.company }}</td><td>{{ kindTitle(r.kind) }}</td><td class="n">{{ r.r.made }}</td><td class="n">{{ r.r.changed }}</td>
      <td class="n">{{ r.r.kept }}</td><td class="n">{{ r.r.skipped }}</td><td><span class="zg-err-s">{{ r.r.error || (r.r.problems || []).slice(0, 3).join(' · ') }}</span>{{ r.r.not_used ? ('not used there' | t) : '' }}</td></tr></tbody>
  </table></div>
  <h2 *ngIf="mHistory.length">{{ 'Earlier copies' | t }}</h2>
  <div class="zg-table" *ngIf="mHistory.length"><table><tbody><tr *ngFor="let h of mHistory | slice:0:10"><td>{{ h.at | zdate:'datetime' }}</td><td>{{ h.text }}</td><td>{{ h.by }}</td></tr></tbody></table></div>
</section>

<!-- ================= inter-company -->
<section *ngIf="view === 'ic'" data-group-ic>
  <div class="zg-head"><h1>{{ 'Inter-company' | t }}</h1><button type="button" class="zg-btn" (click)="loadIc()" [disabled]="busy">{{ 'Refresh' | t }}</button></div>
  <p class="zg-muted">{{ 'A sales order to a group company makes its purchase order there; the customer invoice makes its supplier bill. Set up the group companies in Inventory › Setup › Group companies or Accounting › Inter-company companies.' | t }}</p>
  <div class="zg-table" *ngIf="ic"><table>
    <thead><tr><th>{{ 'When' | t }}</th><th>{{ 'What' | t }}</th><th>{{ 'From' | t }}</th><th>{{ 'Document' | t }}</th><th>{{ 'To' | t }}</th><th>{{ 'Made there' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr></thead>
    <tbody><tr *ngFor="let d of ic.docs" [class.zg-bad]="d.status === 'problem'">
      <td>{{ d.at | zdate:'datetime' }}</td><td>{{ d.kind_label | t }}</td><td>{{ d.from }}</td><td><b>{{ d.from_doc }}</b></td><td>{{ d.to }}</td><td><b>{{ d.to_doc || '–' }}</b></td>
      <td>{{ (d.status === 'done' ? 'Made' : 'Problem') | t }}<div class="zg-muted">{{ d.note }}</div></td>
      <td class="r"><button type="button" class="zg-link" *ngIf="d.status === 'problem'" (click)="retry(d)">{{ 'Try again' | t }}</button></td></tr>
      <tr *ngIf="!ic.docs.length"><td colspan="8" class="zg-muted">{{ 'No inter-company document yet.' | t }}</td></tr></tbody>
  </table></div>
  <h2>{{ 'What the companies owe each other' | t }}</h2>
  <div class="zg-table" *ngIf="ic"><table>
    <thead><tr><th>{{ 'Company' | t }}</th><th>{{ 'With' | t }}</th><th class="n">{{ 'It is owed' | t }}</th><th class="n">{{ 'It owes' | t }}</th><th class="n">{{ 'Net' | t }}</th><th class="n">{{ 'Difference to the other side' | t }}</th></tr></thead>
    <tbody><tr *ngFor="let p of ic.positions"><td>{{ p.company }}</td><td>{{ p.other }}</td><td class="n">{{ money2(p.due_from) }}</td><td class="n">{{ money2(p.due_to) }}</td><td class="n"><b>{{ money2(p.net) }}</b></td>
      <td class="n" [class.zg-err-s]="p.difference">{{ money2(p.difference) }}<div class="zg-err-s" *ngIf="p.problem">{{ p.problem }}</div></td></tr>
      <tr *ngIf="!ic.positions.length"><td colspan="6" class="zg-muted">{{ 'No inter-company link in Accounting yet.' | t }}</td></tr></tbody>
  </table></div>
  <div class="zg-cols" *ngIf="can('netting')">
    <div class="zg-card"><b>{{ 'Netting' | t }}</b><p class="zg-muted">{{ 'In both companies what one owes the other and what it is owed are set against each other; only the net stays open.' | t }}</p>
      <label class="zg-lab">{{ 'Company' | t }}<select [(ngModel)]="nA"><option *ngFor="let c of companies" [value]="c.schema_name">{{ c.name }}</option></select></label>
      <label class="zg-lab">{{ 'With' | t }}<select [(ngModel)]="nB"><option *ngFor="let c of others(nA)" [value]="c.schema_name">{{ c.name }}</option></select></label>
      <div class="zg-act"><button type="button" class="zg-btn pri" (click)="netting()" [disabled]="busy || !nA || !nB">{{ 'Net off' | t }}</button></div></div>
    <div class="zg-card"><b>{{ 'Settlement' | t }}</b><p class="zg-muted">{{ 'The payer pays what it owes: its bank to the other company, both books updated.' | t }}</p>
      <div class="zg-grid">
        <label>{{ 'Payer' | t }}<select [(ngModel)]="sPayer"><option *ngFor="let c of companies" [value]="c.schema_name">{{ c.name }}</option></select></label>
        <label>{{ 'Payee' | t }}<select [(ngModel)]="sPayee"><option *ngFor="let c of others(sPayer)" [value]="c.schema_name">{{ c.name }}</option></select></label>
        <label>{{ 'Amount (payer currency)' | t }}<input type="number" min="0" [(ngModel)]="sAmount"></label>
        <label>{{ 'Date' | t }}<input type="date" [(ngModel)]="sDate"></label>
        <label>{{ 'Payer bank account (code)' | t }}<input [(ngModel)]="sPayerBank"></label>
        <label>{{ 'Payee bank account (code)' | t }}<input [(ngModel)]="sPayeeBank"></label>
      </div>
      <div class="zg-act"><button type="button" class="zg-btn pri" (click)="settle()" [disabled]="busy || !sPayer || !sPayee || !sAmount">{{ 'Post the settlement' | t }}</button></div></div>
  </div>
  <div class="zg-table" *ngIf="ic?.history?.length"><table><tbody><tr *ngFor="let h of icHistory()"><td>{{ h.at | zdate:'datetime' }}</td><td>{{ h.text }}</td><td>{{ entries(h.result) }}</td><td>{{ h.by }}</td></tr></tbody></table></div>
</section>

<!-- ================= assets and recharges -->
<section *ngIf="view === 'assets'" data-group-assets>
  <div class="zg-head"><h1>{{ 'Assets and staff costs between companies' | t }}</h1></div>
  <div class="zg-cols">
    <div class="zg-card"><b>{{ 'Move an asset' | t }}</b><p class="zg-muted">{{ 'The asset goes to the sister company at its net book value; its card there keeps the cost and the depreciation so far. With inter-company links both books are posted.' | t }}</p>
      <label class="zg-lab">{{ 'From company' | t }}<select [(ngModel)]="aSource" (ngModelChange)="loadAssets()"><option *ngFor="let c of companies" [value]="c.schema_name">{{ c.name }}</option></select></label>
      <label class="zg-lab">{{ 'Asset' | t }}<select [(ngModel)]="aAsset"><option [ngValue]="null">–</option><option *ngFor="let a of assets" [ngValue]="a.id">{{ a.code }} {{ a.name }} · {{ money2(a.book_value) }}</option></select></label>
      <label class="zg-lab">{{ 'To company' | t }}<select [(ngModel)]="aTarget"><option *ngFor="let c of others(aSource)" [value]="c.schema_name">{{ c.name }}</option></select></label>
      <label class="zg-chk"><input type="checkbox" [(ngModel)]="aBooks"> {{ 'Post it in the books of both companies' | t }}</label>
      <div class="zg-act"><button type="button" class="zg-btn pri" (click)="moveAsset()" [disabled]="busy || !aAsset || !aTarget">{{ 'Move the asset' | t }}</button></div></div>
    <div class="zg-card"><b>{{ 'Recharge staff cost' | t }}</b><p class="zg-muted">{{ 'The payroll cost of an employee for a month (or a part of it) charged to the company the employee worked for – an inter-company charge posted in both companies.' | t }}</p>
      <label class="zg-lab">{{ 'Employer' | t }}<select [(ngModel)]="rSource" (ngModelChange)="loadEmployees()"><option *ngFor="let c of companies" [value]="c.schema_name">{{ c.name }}</option></select></label>
      <label class="zg-lab">{{ 'Employee' | t }}<select [(ngModel)]="rEmp"><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.code }} {{ e.name }}</option></select></label>
      <div class="zg-grid">
        <label>{{ 'Charge to' | t }}<select [(ngModel)]="rTarget"><option *ngFor="let c of others(rSource)" [value]="c.schema_name">{{ c.name }}</option></select></label>
        <label>{{ 'Month' | t }}<input type="month" [(ngModel)]="rMonth"></label>
        <label>{{ 'Share %' | t }}<input type="number" min="1" max="100" [(ngModel)]="rPct"></label>
        <label>{{ 'Income account (employer)' | t }}<input [(ngModel)]="rInc" placeholder="4880"></label>
        <label>{{ 'Expense account (other company)' | t }}<input [(ngModel)]="rExp" placeholder="6880"></label>
      </div>
      <div class="zg-act"><button type="button" class="zg-btn pri" (click)="recharge()" [disabled]="busy || !rEmp || !rTarget || !rMonth">{{ 'Charge' | t }}</button></div></div>
  </div>
  <div class="zg-table" *ngIf="aHistory.length"><table><tbody><tr *ngFor="let h of aHistory | slice:0:15"><td>{{ h.at | zdate:'datetime' }}</td><td>{{ h.text }}</td><td>{{ entries(h.result?.books || h.result) }}</td><td>{{ h.by }}</td></tr></tbody></table></div>
</section>

<!-- ================= group approvals -->
<section *ngIf="view === 'gapprove'" data-group-approvals>
  <div class="zg-head"><h1>{{ 'Group approvals' | t }}</h1><button type="button" class="zg-btn" (click)="loadApprovals()" [disabled]="busy">{{ 'Refresh' | t }}</button></div>
  <p class="zg-muted">{{ 'Purchase orders above the group limit need the group\\'s approval after the company\\'s own approvals.' | t }}</p>
  <div class="zg-table" *ngIf="appr"><table>
    <thead><tr><th>{{ 'Company' | t }}</th><th>{{ 'Purchase order' | t }}</th><th>{{ 'Date' | t }}</th><th>{{ 'Supplier' | t }}</th><th class="n">{{ 'Total' | t }}</th><th></th></tr></thead>
    <tbody><tr *ngFor="let w of appr.waiting"><td>{{ w.company }}</td><td><b>{{ w.number }}</b></td><td>{{ w.date | zdate }}</td><td>{{ w.supplier }}</td><td class="n">{{ money2(w.total) }} {{ w.currency }}</td>
      <td class="r"><button type="button" class="zg-btn pri" *ngIf="!w.earlier" (click)="approve(w)" [disabled]="busy">{{ 'Approve' | t }}</button><span class="zg-muted" *ngIf="w.earlier">{{ 'waiting for the company first' | t }}</span></td></tr>
      <tr *ngIf="!appr.waiting.length"><td colspan="6" class="zg-muted">{{ 'Nothing is waiting for the group.' | t }}</td></tr></tbody>
  </table></div>
  <h2>{{ 'Rules' | t }}</h2>
  <div class="zg-table" *ngIf="appr"><table>
    <thead><tr><th>{{ 'Document' | t }}</th><th>{{ 'Company' | t }}</th><th class="n">{{ 'Above' | t }}</th><th>{{ 'Note' | t }}</th><th></th></tr></thead>
    <tbody><tr *ngFor="let r of appr.rules"><td>{{ r.doc_label | t }}</td><td>{{ r.company }}</td><td class="n">{{ money2(r.min_amount) }}</td><td>{{ r.note }}</td>
      <td class="r"><button type="button" class="zg-link" *ngIf="appr.can_rules" (click)="deleteRule(r)">{{ 'Remove' | t }}</button></td></tr>
      <tr *ngIf="!appr.rules.length"><td colspan="5" class="zg-muted">{{ 'No group approval rule.' | t }}</td></tr></tbody>
  </table></div>
  <div class="zg-card" *ngIf="appr?.can_rules"><div class="zg-grid">
    <label>{{ 'Company' | t }}<select [(ngModel)]="ruleSchema"><option value="">{{ 'Every company' | t }}</option><option *ngFor="let c of companies" [value]="c.schema_name">{{ c.name }}</option></select></label>
    <label>{{ 'Purchase orders above' | t }}<input type="number" min="0" [(ngModel)]="ruleAmount"></label>
    <label>{{ 'Note' | t }}<input [(ngModel)]="ruleNote"></label></div>
    <div class="zg-act"><button type="button" class="zg-btn pri" (click)="addRule()" [disabled]="busy || ruleAmount === null">{{ 'Add the rule' | t }}</button></div></div>
</section>

<!-- ================= access -->
<section *ngIf="view === 'access'" data-group-access>
  <div class="zg-head"><h1>{{ 'Access to the companies' | t }}</h1></div>
  <p class="zg-muted">{{ 'Give a login several companies at once, with the same permission groups in each (or as administrator). The person needs a ZEO login already.' | t }}</p>
  <div class="zg-cols">
    <div class="zg-card">
      <label class="zg-lab">{{ 'Login (e-mail)' | t }}<input type="email" [(ngModel)]="uEmail" list="zg-users"></label>
      <datalist id="zg-users"><option *ngFor="let u of acc?.users" [value]="u.email"></option></datalist>
      <span class="zg-lab">{{ 'Companies' | t }}</span>
      <label class="zg-chk" *ngFor="let c of companies"><input type="checkbox" [(ngModel)]="uComps[c.schema_name]"> {{ c.name }}</label>
    </div>
    <div class="zg-card">
      <label class="zg-chk"><input type="checkbox" [(ngModel)]="uAdmin"> {{ 'Administrator of these companies' | t }}</label>
      <span class="zg-lab" *ngIf="!uAdmin">{{ 'Permission groups' | t }}</span>
      <div class="zg-scroll" *ngIf="!uAdmin"><label class="zg-chk" *ngFor="let g of acc?.groups"><input type="checkbox" [(ngModel)]="uGroups[g]"> {{ g }}</label></div>
      <div class="zg-act"><button type="button" class="zg-btn" (click)="removeAccess()" [disabled]="busy || !uEmail">{{ 'Take away' | t }}</button>
        <button type="button" class="zg-btn pri" (click)="giveAccess()" [disabled]="busy || !uEmail">{{ 'Give access' | t }}</button></div>
    </div>
  </div>
  <div class="zg-table tall" *ngIf="acc"><table>
    <thead><tr><th>{{ 'Login' | t }}</th><th>{{ 'Companies and rights' | t }}</th></tr></thead>
    <tbody><tr *ngFor="let u of acc.users"><td>{{ u.email }}</td><td><span *ngFor="let c of u.companies; let l = last">{{ c.company }}<span class="zg-muted" *ngIf="c.rights"> ({{ c.rights }})</span>{{ l ? '' : ' · ' }}</span></td></tr></tbody>
  </table></div>
</section>
`,
})
export class ZGroupErpComponent implements OnChanges {
  @Input() key = '';
  @Input() view = '';
  @Input() group: any = null;
  @Input() openCompany: (schema: string) => void = () => {};
  @Input() drill: (metric: string, schema?: string) => void = () => {};
  @Input() filterQs = '';   // v1.106.2 the Group page's filters (companies, period, currency …) as a query string   // v1.106.1 the Group page's drill-down panel
  error = ''; ok = ''; busy = false;
  fin: any = null;
  docs: any = null; dkind = 'sales_orders'; dfrom = ''; dto = ''; dq = '';
  kinds: any[] = []; mSource = ''; mTargets: Record<string, boolean> = {}; mKinds: Record<string, boolean> = {}; mOverwrite = false; mResult: any = null; mHistory: any[] = [];
  ic: any = null; icHistory(): any[] { return (this.ic?.history || []).slice(0, 10); } nA = ''; nB = ''; sPayer = ''; sPayee = ''; sAmount: number | null = null; sDate = ''; sPayerBank = ''; sPayeeBank = '';
  assets: any[] = []; aSource = ''; aAsset: any = null; aTarget = ''; aBooks = true; aHistory: any[] = [];
  emps: any[] = []; rSource = ''; rEmp: any = null; rTarget = ''; rMonth = ''; rPct = 100; rInc = ''; rExp = '';
  appr: any = null; ruleSchema = ''; ruleAmount: number | null = null; ruleNote = '';
  acc: any = null; uEmail = ''; uComps: Record<string, boolean> = {}; uGroups: Record<string, boolean> = {}; uAdmin = false;

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}

  get companies(): any[] { return this.group?.companies || []; }
  get role(): string { return this.group?.role || ''; }
  can(r: string): boolean { return (this.group?.rights || []).includes(r); }
  others(s: string): any[] { return this.companies.filter(c => c.schema_name !== s); }
  money(v: any): string { return Number(v || 0).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  money2(v: any): string { return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  entries(r: any): string { return r ? Object.entries(r).filter(([k]) => k !== 'note').map(([k, v]: any) => `${k}: ${typeof v === 'object' ? (v.entry || v.number || '') : v}`).join(' · ') : ''; }

  ngOnChanges(): void {
    this.error = ''; this.ok = '';
    const first = this.companies[0]?.schema_name || '';
    const second = this.companies[1]?.schema_name || '';
    this.mSource = this.mSource || first; this.nA = this.nA || first; this.nB = this.nB || second; this.sPayer = this.sPayer || first; this.sPayee = this.sPayee || second;
    this.aSource = this.aSource || first; this.aTarget = this.aTarget || second; this.rSource = this.rSource || first; this.rTarget = this.rTarget || second;
    const d = new Date();
    this.rMonth = this.rMonth || `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    if (this.view === 'finance') { this.loadFinance(false); }
    if (this.view === 'documents') { this.loadDocs(); }
    if (this.view === 'masters') { this.loadMasters(); }
    if (this.view === 'ic') { this.loadIc(); }
    if (this.view === 'assets') { this.loadAssets(); this.loadEmployees(); }
    if (this.view === 'gapprove') { this.loadApprovals(); }
    if (this.view === 'access') { this.loadAccess(); }
  }

  private call(method: 'get' | 'post' | 'delete', path: string, body: any, done: (r: any) => void, fb: string): void {
    this.busy = true; this.error = '';
    const url = `${API}/${this.key}/${path}`;
    const req = method === 'get' ? this.http.get<any>(url) : method === 'delete' ? this.http.delete<any>(url) : this.http.post<any>(url, body);
    req.subscribe({
      next: r => { this.busy = false; done(r); this.cd.markForCheck(); },
      error: e => { this.busy = false; this.error = errText(e, fb); this.cd.markForCheck(); },
    });
  }

  loadFinance(fresh: boolean): void {
    const q = [fresh ? 'fresh=1' : '', this.filterQs].filter(x => x).join('&');
    this.call('get', `finance/${q ? '?' + q : ''}`, null, r => this.fin = r, 'The figures could not be read.');
  }
  loadDocs(): void {
    const q = new URLSearchParams({ kind: this.dkind, ...(this.dfrom ? { from: this.dfrom } : {}), ...(this.dto ? { to: this.dto } : {}), ...(this.dq ? { q: this.dq } : {}) });
    this.call('get', `documents/?${q}`, null, r => this.docs = r, 'The documents could not be read.');
  }
  loadMasters(): void { this.call('get', 'masters/', null, r => { this.kinds = r.kinds || []; this.mHistory = r.history || []; }, 'Not loaded.'); }
  kindsOf(sec: string): any[] { return this.kinds.filter(k => k.section === sec); }
  kindTitle(k: string): string { return this.kinds.find(x => x.key === k)?.title || k; }
  resultRows(res: any): any[] {
    const out: any[] = [];
    Object.entries(res || {}).forEach(([company, kinds]: any) => {
      if (kinds?.error) { out.push({ company, kind: '', r: { error: kinds.error } }); return; }
      Object.entries(kinds || {}).forEach(([kind, r]: any) => out.push({ company, kind, r }));
    });
    return out;
  }
  copy(): void {
    const targets = Object.keys(this.mTargets).filter(k => this.mTargets[k] && k !== this.mSource);
    const kinds = Object.keys(this.mKinds).filter(k => this.mKinds[k]);
    this.call('post', 'masters/', { source: this.mSource, targets, kinds, overwrite: this.mOverwrite }, r => { this.mResult = r; this.ok = T('Copied.'); this.loadMasters(); }, 'The copy could not be made.');
  }
  loadIc(): void { this.call('get', 'intercompany/', null, r => this.ic = r, 'Not loaded.'); }
  retry(d: any): void { this.call('post', 'intercompany/', { retry: d.id }, r => { this.ok = r.status === 'done' ? T('Made.') : (r.note || ''); this.loadIc(); }, 'Not made.'); }
  async netting(): Promise<void> {
    if (!(await zConfirm(T('Set off what the two companies owe each other in both books?'), { title: T('Net off'), ok: 'Net off' }))) { return; }
    this.call('post', 'intercompany/', { action: 'net', a: this.nA, b: this.nB }, () => { this.ok = T('Netted in both companies.'); this.loadIc(); }, 'Not netted.');
  }
  settle(): void {
    this.call('post', 'intercompany/', { action: 'settle', payer: this.sPayer, payee: this.sPayee, amount: this.sAmount, payer_bank: this.sPayerBank, payee_bank: this.sPayeeBank, date: this.sDate || undefined },
      () => { this.ok = T('Settlement posted in both companies.'); this.loadIc(); }, 'Not posted.');
  }
  loadAssets(): void {
    if (!this.aSource) { return; }
    this.call('get', `assets/?company=${this.aSource}`, null, r => { this.assets = r.assets || []; this.aHistory = r.history || []; }, 'Not loaded.');
  }
  loadEmployees(): void { if (this.rSource) { this.http.get<any>(`${API}/${this.key}/assets/?employees=${this.rSource}`).subscribe({ next: r => { this.emps = r.employees || []; this.cd.markForCheck(); } }); } }
  async moveAsset(): Promise<void> {
    if (!(await zConfirm(T('Move the asset to the other company at its net book value?'), { title: T('Move the asset'), ok: 'Move' }))) { return; }
    this.call('post', 'assets/', { source: this.aSource, asset: this.aAsset, target: this.aTarget, books: this.aBooks },
      r => { this.ok = T('Moved – {0} there.', r.target?.code || ''); this.aAsset = null; this.loadAssets(); }, 'The asset could not be moved.');
  }
  recharge(): void {
    this.call('post', 'assets/', { action: 'recharge', source: this.rSource, target: this.rTarget, employee: this.rEmp, month: this.rMonth, percent: this.rPct, income_account: this.rInc, their_account: this.rExp },
      r => { this.ok = T('Charge {0}: {1} posted in both companies.', r.charge, this.money2(r.amount)); this.loadAssets(); }, 'Not charged.');
  }
  loadApprovals(): void { this.call('get', 'approvals/', null, r => this.appr = r, 'Not loaded.'); }
  approve(w: any): void { this.call('post', 'approvals/', { approve: w.id, company: w.schema }, r => { this.ok = T('{0}: {1}', r.number, r.status_label); this.loadApprovals(); }, 'Not approved.'); }
  addRule(): void {
    this.call('post', 'approvals/', { schema: this.ruleSchema, min_amount: this.ruleAmount, note: this.ruleNote }, () => { this.ruleAmount = null; this.ruleNote = ''; this.loadApprovals(); }, 'Not saved.');
  }
  deleteRule(r: any): void { this.call('delete', `approvals/?id=${r.id}`, null, () => this.loadApprovals(), 'Not removed.'); }
  loadAccess(): void { this.call('get', 'access/', null, r => this.acc = r, 'Not loaded.'); }
  giveAccess(): void {
    const companies = Object.keys(this.uComps).filter(k => this.uComps[k]);
    const groups = Object.keys(this.uGroups).filter(k => this.uGroups[k]);
    this.call('post', 'access/', { email: this.uEmail, companies, groups, admin: this.uAdmin }, r => { this.ok = Object.entries(r).map(([k, v]) => `${k}: ${v}`).join(' · '); this.loadAccess(); }, 'Not given.');
  }
  async removeAccess(): Promise<void> {
    const companies = Object.keys(this.uComps).filter(k => this.uComps[k]);
    if (!(await zConfirm(T("Take away {0}'s access to the chosen companies?", this.uEmail), { title: T('Take away access'), ok: 'Take away', danger: true }))) { return; }
    this.call('post', 'access/', { email: this.uEmail, companies, remove: true }, () => { this.ok = T('Access taken away.'); this.loadAccess(); }, 'Not changed.');
  }
}
