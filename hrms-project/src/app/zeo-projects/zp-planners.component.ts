import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { zConfirm } from '../shared-ui/z-confirm';   // v1.67.24
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ZP_BASE, ZpApiService, csv, day, money, today } from './zp-api.service';
import { ZpServiceReportComponent } from './zp-field.component';   // v1.67.14

const plus = (d: string, n: number): string => { const x = new Date(d + 'T00:00:00'); x.setDate(x.getDate() + n); return zLocalIso(x); };
const monday = (d = today()): string => { const x = new Date(d + 'T00:00:00'); const w = (x.getDay() + 6) % 7; x.setDate(x.getDate() - w); return zLocalIso(x); };

/** v1.67.13 (collections) – Collection planner: opening balances, CRM, projects and AMC; follow-ups in the To-do list; report. */
@Component({
  selector: 'app-zp-collection-planner',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head">
        <div><h1 class="page-title">Collection planner</h1>
          <p class="ex-desc">What will be collected and when: opening balances, CRM deals, project milestones and AMC billing. Each follow-up date goes to the To-do list.</p></div>
        <div class="ex-actions" *ngIf="edit">
          <button type="button" class="ex-btn" (click)="planBilling()" title="Add a line for every milestone / AMC line in billing that has nothing planned">Plan open billing</button>
          <button type="button" class="ex-btn primary" (click)="startNew()" data-zp-new-collection>+ Add collection</button>
        </div>
      </div>
      <div class="ex-tabs" style="padding-left:0">
        <button type="button" [class.on]="tab === 'plan'" (click)="tab = 'plan'; load()">Planner</button>
        <button type="button" [class.on]="tab === 'report'" (click)="tab = 'report'; loadReport()" data-zp-tab-report>Report</button>
      </div>
      <div class="zp-filters">
        <input type="search" [(ngModel)]="q" (ngModelChange)="soon()" placeholder="Search customer, reference, comment…" aria-label="Search">
        <select [(ngModel)]="source" (ngModelChange)="reload()" aria-label="Source"><option value="">All sources</option>
          <option value="opening">Opening balance</option><option value="crm">CRM</option><option value="project">Projects</option><option value="amc">AMC</option><option value="other">Other</option></select>
        <label class="zp-muted zp-inl">From <input type="date" [(ngModel)]="from" (ngModelChange)="reload()"></label>
        <label class="zp-muted zp-inl">To <input type="date" [(ngModel)]="to" (ngModelChange)="reload()"></label>
        <select *ngIf="tab === 'plan'" [(ngModel)]="view" (ngModelChange)="load()" aria-label="Which lines">
          <option value="open">Open</option><option value="due">Follow-up due / overdue</option><option value="mine">Assigned to me – open</option><option value="all">All, also collected</option></select>
        <button type="button" class="ex-btn sm" *ngIf="line" (click)="clearLine()">Show all lines</button>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>

      <ng-container *ngIf="tab === 'plan' && d">
        <div class="ex-tiles">
          <div class="ex-tile"><div class="lbl">Expected</div><div class="num" style="font-size:20px">{{ m(d.totals.expected) }}</div></div>
          <div class="ex-tile t3"><div class="lbl">Collected</div><div class="num" style="font-size:20px">{{ m(d.totals.collected) }}</div></div>
          <div class="ex-tile t2"><div class="lbl">Balance</div><div class="num" style="font-size:20px">{{ m(d.totals.balance) }}</div></div>
          <div class="ex-tile bad" style="border-top-color:#d92d20"><div class="lbl">Overdue</div><div class="num" style="font-size:20px">{{ m(d.totals.overdue) }}</div>
            <div class="amt">{{ d.totals.followup_due }} follow-ups due</div></div>
        </div>
        <div class="zp-scroll"><table class="zp-table" zPlain data-zp-plan-lines>
          <tr><th>Customer</th><th>Source</th><th>Reference</th><th>Expected date</th><th class="r">Expected</th><th class="r">Collected</th><th class="r">Balance</th><th>Status</th><th>Next follow-up</th><th>Last comment</th><th>Assigned</th><th></th></tr>
          <tr *ngFor="let r of d.lines" [class.zp-hl]="+line === r.id" [attr.data-line]="r.id">
            <td><b>{{ r.customer_name }}</b></td><td><span class="ex-tag" [ngClass]="'src-' + r.source" data-translate>{{ r.source_label }}</span></td>
            <td><a href="javascript:void(0)" *ngIf="r.link" (click)="openLink(r)">{{ r.reference }}</a><span *ngIf="!r.link">{{ r.reference }}</span><div class="zp-muted">{{ r.description }}</div></td>
            <td>{{ dd(r.expected_date) }}<div *ngIf="r.overdue_days" style="color:#b42318;font-size:12px">{{ r.overdue_days }} days overdue</div></td>
            <td class="r">{{ m(r.expected_amount) }}</td><td class="r">{{ m(r.collected_amount) }}</td>
            <td class="r" [style.color]="+r.balance > 0 ? '#b42318' : '#1f7a4d'">{{ m(r.balance) }}</td>
            <td><span class="ex-tag" [ngClass]="'cs-' + r.status" data-translate>{{ r.status_label }}</span></td>
            <td [style.color]="r.followup_due ? '#b42318' : null">{{ dd(r.next_followup) }}</td>
            <td class="zp-clip" [title]="r.last_comment">{{ r.last_comment }}</td><td>{{ r.assigned_name }}</td>
            <td class="zp-acts"><button type="button" class="ex-btn sm" *ngIf="edit" (click)="openLine(r)" data-zp-update-line>Update</button></td>
          </tr>
        </table></div>
        <p class="zp-empty" *ngIf="!d.lines.length">Nothing planned in this view. Add a collection or press "Plan open billing".</p>
      </ng-container>

      <ng-container *ngIf="tab === 'report' && rp">
        <div class="ex-panel" data-zp-collection-report>
          <div class="ex-h">Collection summary {{ from || to ? '(' + (dd(from) || '…') + ' – ' + (dd(to) || '…') + ')' : '' }}
            <button type="button" class="ex-btn sm" (click)="exportReport()">Excel (CSV)</button></div>
          <table class="zp-table" zPlain>
            <tr><th></th><th class="r">Lines</th><th class="r">Planned</th><th class="r">Collected</th><th class="r">Balance</th><th class="r">Overdue</th></tr>
            <tr *ngFor="let x of rp.by_source"><td data-translate>{{ x.label }}</td><td class="r">{{ x.count }}</td><td class="r">{{ m(x.planned) }}</td>
              <td class="r">{{ m(x.collected) }}</td><td class="r">{{ m(x.balance) }}</td><td class="r">{{ m(x.overdue) }}</td></tr>
            <tr class="zp-total"><td><b>Total</b></td><td class="r"><b>{{ rp.total.count }}</b></td><td class="r"><b>{{ m(rp.total.planned) }}</b></td>
              <td class="r"><b>{{ m(rp.total.collected) }}</b></td><td class="r"><b>{{ m(rp.total.balance) }}</b></td><td class="r"><b>{{ m(rp.total.overdue) }}</b></td></tr>
          </table>
        </div>
        <div class="ex-grid2" style="margin-top:16px">
          <div class="ex-panel"><div class="ex-h">By month (planned)</div>
            <div class="zp-scroll"><table class="zp-table zp-nowrap" zPlain>
              <tr><th>Month</th><th class="r">Opening</th><th class="r">CRM</th><th class="r">Projects</th><th class="r">AMC</th><th class="r">Other</th><th class="r">Total</th><th class="r">Collected</th></tr>
              <tr *ngFor="let x of rp.months"><td>{{ x.month }}</td><td class="r">{{ m(x.opening) }}</td><td class="r">{{ m(x.crm) }}</td><td class="r">{{ m(x.project) }}</td>
                <td class="r">{{ m(x.amc) }}</td><td class="r">{{ m(x.other) }}</td><td class="r"><b>{{ m(x.total) }}</b></td><td class="r">{{ m(x.collected) }}</td></tr>
            </table></div></div>
          <div class="ex-panel"><div class="ex-h">By customer</div>
            <div class="zp-scroll"><table class="zp-table zp-nowrap" zPlain>
              <tr><th>Customer</th><th class="r">Planned</th><th class="r">Collected</th><th class="r">Balance</th><th class="r">Overdue</th></tr>
              <tr *ngFor="let x of rp.customers"><td>{{ x.customer_name }}</td><td class="r">{{ m(x.planned) }}</td><td class="r">{{ m(x.collected) }}</td>
                <td class="r">{{ m(x.balance) }}</td><td class="r">{{ m(x.overdue) }}</td></tr>
            </table></div></div>
        </div>
      </ng-container>
    </div>
  </div>
</div>

<div class="ex-back" *ngIf="f" (click)="f = null">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(760px,100%)" data-zp-collection-form>
    <header><h2>{{ f.id ? 'Update collection' : 'Add collection' }}</h2><button type="button" (click)="f = null" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="ferr">{{ ferr }}</p>
      <div class="ex-form">
        <label *ngIf="!f.id">From<select [(ngModel)]="f.source" (ngModelChange)="pickList()" name="src">
          <option value="opening">Opening balance</option><option value="crm">CRM opportunity / sales order</option><option value="project">Project milestone</option>
          <option value="amc">AMC billing line</option><option value="other">Other</option></select></label>
        <label *ngIf="f.id">From<input [value]="f.source_label" disabled></label>
        <ng-container *ngIf="!f.id && (f.source === 'crm' || f.source === 'project' || f.source === 'amc')">
          <label>Search<input [(ngModel)]="pq" (ngModelChange)="pickList()" name="pq" placeholder="Number, name, customer…"></label>
          <label class="wide">{{ f.source === 'crm' ? 'CRM record' : 'Item' }} *<select [(ngModel)]="pick" (ngModelChange)="picked()" name="pick">
            <option [ngValue]="null">–</option>
            <option *ngFor="let x of picks" [ngValue]="x">{{ x.reference || x.label }} – {{ x.customer_name }} – {{ m(x.amount || x.expected) }}{{ x.planned && +x.planned ? ' (planned ' + m(x.planned) + ')' : '' }}</option></select></label>
        </ng-container>
        <ng-container *ngIf="f.source === 'opening' || f.source === 'other'">
          <label>Customer *<input [(ngModel)]="f.customer_name" name="cname" list="zp-custs"></label>
          <datalist id="zp-custs"><option *ngFor="let c of lk.customers || []" [value]="c.name"></option></datalist>
          <label>Reference<input [(ngModel)]="f.reference" name="ref"></label>
        </ng-container>
        <label *ngIf="f.id && f.source !== 'opening' && f.source !== 'other'" class="wide">Customer / reference<input [value]="f.customer_name + ' · ' + (f.reference || '')" disabled></label>
        <label>Amount expected *<input [(ngModel)]="f.expected_amount" name="amt" inputmode="decimal"></label>
        <label>Expected collection date *<input type="date" [(ngModel)]="f.expected_date" name="edate"></label>
        <label *ngIf="f.source !== 'project' && f.source !== 'amc'">Amount collected<input [(ngModel)]="f.collected_amount" name="camt" inputmode="decimal"></label>
        <label *ngIf="f.source !== 'project' && f.source !== 'amc'">Collected on<input type="date" [(ngModel)]="f.collected_date" name="cdate"></label>
        <p class="zp-muted wide" *ngIf="f.source === 'project' || f.source === 'amc'">The amount collected comes from the payments recorded in Billing and collections.</p>
        <label>Next follow-up<input type="date" [(ngModel)]="f.next_followup" name="next"></label>
        <label>Assigned to<select [(ngModel)]="f.assigned_to" name="assigned"><option [ngValue]="null">Billing user / me</option>
          <option *ngFor="let u of users" [ngValue]="u.id">{{ u.name }}</option></select></label>
        <label class="wide">Comment<textarea [(ngModel)]="f.comment" name="comment" placeholder="What the customer said, what is next"></textarea></label>
        <label class="wide">Description<input [(ngModel)]="f.description" name="desc"></label>
      </div>
      <div class="ex-actions" style="margin-top:10px">
        <button type="button" class="ex-btn primary" (click)="save()" data-zp-save-collection>Save</button>
        <button type="button" class="ex-btn danger" *ngIf="f.id && f.status !== 'cancelled'" (click)="cancelLine()">Cancel this line</button>
        <button type="button" class="ex-btn" (click)="f = null">Close</button>
      </div>
      <div class="ex-panel" style="margin-top:14px" *ngIf="f.notes?.length">
        <div class="ex-h">Comments</div>
        <div class="zp-fu" *ngFor="let n of f.notes">{{ dd(n.date) }} · {{ n.by }}<span *ngIf="n.next_followup"> · next {{ dd(n.next_followup) }}</span>
          <span *ngIf="n.collected_amount"> · collected {{ m(n.collected_amount) }}</span><div>{{ n.comment }}</div></div>
      </div>
    </div>
  </div>
</div>`,
})
export class ZpCollectionPlannerComponent implements OnInit {
  tab = 'plan';
  d: any = null; rp: any = null; lk: any = {}; users: any[] = [];
  q = ''; source = ''; from = ''; to = ''; view = 'open'; line: any = '';
  edit = false;
  f: any = null; ferr = ''; pq = ''; picks: any[] = []; pick: any = null;
  msg = ''; info = '';
  private t: any;
  constructor(private api: ZpApiService, private route: ActivatedRoute, private router: Router) {}
  async ngOnInit(): Promise<void> {
    const qp = this.route.snapshot.queryParamMap;
    this.line = qp.get('line') || '';
    if (qp.get('view')) this.view = qp.get('view')!;
    if (qp.get('tab') === 'report') this.tab = 'report';
    this.lk = await this.api.lookups().catch(() => ({}));
    this.users = await this.api.get('billing/users/').catch(() => []);
    if (this.tab === 'report') await this.loadReport(); else await this.load();
    if (this.line && this.d?.lines?.length === 1) this.openLine(this.d.lines[0]);
  }
  query(): any {
    const q: any = { q: this.q, source: this.source, from: this.from, to: this.to, line: this.line };
    if (this.view === 'all') q.all = 1;
    if (this.view === 'due') q.due = 1;
    if (this.view === 'mine') q.mine = 1;
    return q;
  }
  async load(): Promise<void> {
    try {
      this.d = await this.api.get('collections/', this.query()); this.edit = !!this.d.rights?.billing_edit; this.msg = '';
    } catch (e) { this.msg = ZpApiService.error(e); }
  }
  async loadReport(): Promise<void> {
    try { this.rp = await this.api.get('collections/report/', { source: this.source, from: this.from, to: this.to, q: this.q }); this.msg = ''; }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  reload(): void { this.tab === 'report' ? this.loadReport() : this.load(); }
  soon(): void { clearTimeout(this.t); this.t = setTimeout(() => this.reload(), 350); }
  clearLine(): void { this.line = ''; this.router.navigate([ZP_BASE, 'collection-planner']); this.load(); }
  startNew(): void {
    this.ferr = ''; this.pick = null; this.pq = ''; this.picks = [];
    this.f = { source: 'crm', expected_amount: '', expected_date: today(), next_followup: plus(today(), 3), assigned_to: null, comment: '', description: '', customer_name: '', reference: '' };
    this.pickList();
  }
  async pickList(): Promise<void> {
    if (!this.f || this.f.id) return;
    try {
      if (this.f.source === 'crm') this.picks = await this.api.get('collections/sources/', { kind: 'crm', q: this.pq });
      else if (this.f.source === 'project' || this.f.source === 'amc') this.picks = (await this.api.get('collections/sources/', { kind: 'billing', q: this.pq })).filter((x: any) => x.kind === this.f.source);
      else this.picks = [];
    } catch (e) { this.ferr = ZpApiService.error(e); }
  }
  picked(): void {
    const x = this.pick; if (!x) return;
    const amt = x.amount ?? (Number(x.expected) - Number(x.planned || 0)).toFixed(2);
    this.f.expected_amount = amt; if (x.date) this.f.expected_date = x.date;
  }
  async openLine(r: any): Promise<void> {
    this.ferr = '';
    try { const x: any = await this.api.get(`collections/${r.id}/`); this.f = { ...x, comment: '' }; } catch (e) { this.msg = ZpApiService.error(e); }
  }
  async save(): Promise<void> {
    try {
      if (this.f.id) {
        const body: any = { expected_amount: this.f.expected_amount, expected_date: this.f.expected_date, next_followup: this.f.next_followup || '',
                            assigned_to: this.f.assigned_to, comment: this.f.comment, description: this.f.description };
        if (!this.f.auto_collected) { body.collected_amount = this.f.collected_amount; body.collected_date = this.f.collected_date; }
        const x: any = await this.api.patch(`collections/${this.f.id}/`, body);
        this.f = { ...x, comment: '' }; this.info = 'Saved – the follow-up is in the To-do list on its date.';
      } else {
        const body: any = { ...this.f };
        if (this.pick) { if (this.f.source === 'crm') { body.crm_kind = this.pick.kind; body.crm_id = this.pick.id; } else body.item_id = this.pick.id; }
        await this.api.post('collections/', body);
        this.f = null; this.info = 'Collection added – its follow-up is in the To-do list.';
      }
      this.ferr = ''; await this.load();
    } catch (e) { this.ferr = ZpApiService.error(e); }
  }
  async cancelLine(): Promise<void> {
    if (!(await zConfirm('Cancel this planned collection?', { danger: true }))) return;   // v1.67.24
    try { await this.api.patch(`collections/${this.f.id}/`, { status: 'cancelled', comment: this.f.comment || 'Cancelled' }); this.f = null; await this.load(); }
    catch (e) { this.ferr = ZpApiService.error(e); }
  }
  async planBilling(): Promise<void> {
    try { const r: any = await this.api.post('collections/', { action: 'plan-billing' }); this.info = `${r.added} line(s) added from billing.`; await this.load(); }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  openLink(r: any): void {
    const l = r.link;
    if (l.kind === 'milestone') this.router.navigate([ZP_BASE, 'projects', l.project_id]);
    else if (l.kind === 'amc') this.router.navigate([ZP_BASE, 'contracts', l.contract]);
    else if (l.kind === 'opportunity') this.router.navigateByUrl(`/main-sidebar/zeo-crm/r/opportunity/${l.id}`);
    else if (l.kind === 'sales_order') this.router.navigateByUrl(`/main-sidebar/zeo-crm/r/sales_order/${l.id}`);
  }
  exportReport(): void {
    const rows = [...this.rp.by_source.map((x: any) => ({ ...x })), { label: 'Total', ...this.rp.total }];
    csv('collection-summary', ['label', 'count', 'planned', 'collected', 'balance', 'overdue'], rows);
  }
  m(v: any): string { return money(v, this.d?.currency || this.rp?.currency); }
  dd(v: any): string { return v ? day(v) : ''; }
}

/** v1.67.13 (support planner) – plan support jobs per person and day; allocating creates / assigns the ticket and notifies. */
@Component({
  selector: 'app-zp-support-planner',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZpServiceReportComponent],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head">
        <div><h1 class="page-title">Support planner</h1>
          <p class="ex-desc">Plan support jobs by day and person. Allocating a job creates the ticket for that person, notifies them, and lets them open everything about the job until it is closed.</p></div>
        <div class="ex-actions"><button type="button" class="ex-btn primary" *ngIf="d?.manager" (click)="newJob()" data-zp-allocate>+ Allocate job</button></div>
      </div>
      <div class="zp-filters">
        <button type="button" class="ex-btn sm" (click)="move(-7)" aria-label="Previous week">‹</button>
        <b>{{ dd(from) }} – {{ dd(plus(from, 6)) }}</b>
        <button type="button" class="ex-btn sm" (click)="move(7)" aria-label="Next week">›</button>
        <button type="button" class="ex-btn sm" (click)="from = mon(); load()">This week</button>
        <label class="zp-muted zp-inl" *ngIf="d?.manager"><input type="checkbox" [(ngModel)]="mine" (ngModelChange)="load()"> My jobs only</label>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>
      <div class="zp-scroll" *ngIf="d"><table class="zp-table zp-plan" zPlain data-zp-support-grid>
        <tr><th>Person</th><th *ngFor="let x of days" [class.zp-today]="x === td">{{ wd(x) }}<div class="zp-muted">{{ dd(x) }}</div></th></tr>
        <tr *ngFor="let p of d.people">
          <td><b>{{ p.name }}</b><div class="zp-muted" *ngIf="!p.has_login">no login – cannot be notified</div></td>
          <td *ngFor="let x of days" [class.zp-today]="x === td" (dblclick)="d.manager && newJob(p.id, x)">
            <div class="zp-load" *ngIf="d.load[p.id + '|' + x]" [class.over]="+d.load[p.id + '|' + x] > 8">{{ d.load[p.id + '|' + x] * 1 }} h</div>
            <button type="button" class="zp-job" *ngFor="let a of cell(p.id, x)" [ngClass]="'pr-' + a.priority + ' js-' + a.status" (click)="openJob(a)" [attr.data-job]="a.id">
              <b>{{ a.start_time || '' }} {{ a.ticket_number }}</b><span>{{ a.customer_name }}</span><span>{{ a.subject }}</span>
              <span class="zp-muted" data-translate>{{ a.status_label }}</span></button>
          </td>
        </tr>
      </table></div>
      <p class="zp-empty" *ngIf="d && !d.people.length">No support people yet – add members to the support teams.</p>
      <div class="ex-panel" style="margin-top:16px" *ngIf="d?.manager && d.unallocated?.length">
        <div class="ex-h">Open tickets not planned yet ({{ d.unallocated.length }})</div>
        <div class="zp-scroll"><table class="zp-table" zPlain data-zp-unallocated>
          <tr><th>Ticket</th><th>Customer / site</th><th>Priority</th><th>Assigned</th><th>Resolve by</th><th></th></tr>
          <tr *ngFor="let t of d.unallocated"><td><a href="javascript:void(0)" (click)="go(['tickets', t.id])">{{ t.number }}</a><div>{{ t.subject }}</div></td>
            <td>{{ t.customer_name }}<div class="zp-muted">{{ t.site_name }}</div></td><td><span [ngClass]="'pr-' + t.priority" data-translate>{{ t.priority_label }}</span></td>
            <td>{{ t.assigned_name }}</td><td>{{ dd(t.resolution_due) }}</td>
            <td><button type="button" class="ex-btn sm" (click)="newJob(null, td, t)">Plan</button></td></tr>
        </table></div>
      </div>
    </div>
  </div>
</div>

<div class="ex-back" *ngIf="f" (click)="f = null">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(760px,100%)" data-zp-allocation-form>
    <header><h2>{{ f.id ? 'Change job ' + f.ticket_number : (f.ticket ? 'Plan ticket ' + f.ticket_number : 'Allocate a support job') }}</h2><button type="button" (click)="f = null" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="ferr">{{ ferr }}</p>
      <div class="ex-form">
        <label>Person *<select [(ngModel)]="f.employee" name="emp"><option [ngValue]="null">–</option><option *ngFor="let p of d.people" [ngValue]="p.id">{{ p.name }}</option></select></label>
        <label>Date *<input type="date" [(ngModel)]="f.planned_date" name="date"></label>
        <label>Start time<input type="time" [(ngModel)]="f.start_time" name="time"></label>
        <label>Hours<input [(ngModel)]="f.hours" name="hours" inputmode="decimal"></label>
        <ng-container *ngIf="!f.id && !f.ticket">
          <label>Customer<select [(ngModel)]="f.customer" (ngModelChange)="loadSites()" name="cust"><option [ngValue]="null">Internal</option>
            <option *ngFor="let c of lk.customers || []" [ngValue]="c.id">{{ c.name }}</option></select></label>
          <label>Site<select [(ngModel)]="f.site" (ngModelChange)="loadEquipment()" name="site"><option [ngValue]="null">–</option><option *ngFor="let s of sites" [ngValue]="s.id">{{ s.name }}</option></select></label>
          <label>Equipment<select [(ngModel)]="f.equipment" name="eq"><option [ngValue]="null">–</option><option *ngFor="let e of equipment" [ngValue]="e.id">{{ e.name }} {{ e.serial_no ? '· ' + e.serial_no : '' }}</option></select></label>
          <label>Kind of work<select [(ngModel)]="f.kind" name="kind"><option value="visit">Visit</option><option value="callout">Call-out</option><option value="request">Request</option></select></label>
          <label>Priority<select [(ngModel)]="f.priority" name="prio"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label>
          <label class="wide">Subject *<input [(ngModel)]="f.subject" name="subject"></label>
          <label class="wide">Description<textarea [(ngModel)]="f.description" name="desc"></textarea></label>
        </ng-container>
        <label class="wide">Instructions for the person<textarea [(ngModel)]="f.instructions" name="instr"></textarea></label>
      </div>
      <p class="zp-muted">The person gets an e-mail and a to-do on the job day, and can open the customer, site, equipment, AMC and ticket history of this job until the ticket is closed.</p>
      <div class="ex-actions" style="margin-top:10px">
        <button type="button" class="ex-btn primary" (click)="saveJob()" data-zp-save-allocation>{{ f.id ? 'Save and notify' : 'Allocate and notify' }}</button>
        <button type="button" class="ex-btn danger" *ngIf="f.id && f.status !== 'cancelled' && f.status !== 'done'" (click)="cancelJob()">Cancel job</button>
        <button type="button" class="ex-btn" *ngIf="f.id" (click)="viewJob(f.id)">Open job</button>
        <button type="button" class="ex-btn" (click)="f = null">Close</button>
      </div>
    </div>
  </div>
</div>

<div class="ex-back" *ngIf="job" (click)="job = null">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(900px,100%)" data-zp-job>
    <header><h2><span>Job</span> {{ job.ticket.number }} – {{ job.ticket.subject }}</h2><button type="button" (click)="job = null" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note info" *ngIf="job.read_only">This job is closed – shown as history.</p>
      <div class="zp-bill-head">
        <div><div class="zp-muted">When</div><b>{{ dd(job.allocation.planned_date) }} {{ job.allocation.start_time }}</b> · {{ job.allocation.hours * 1 }} <span>h</span></div>
        <div><div class="zp-muted">Person</div>{{ job.allocation.employee_name }}</div>
        <div><div class="zp-muted">Ticket</div><a href="javascript:void(0)" (click)="job = null; go(['tickets', job.ticket.id])">{{ job.ticket.number }}</a> · <span data-translate>{{ job.ticket.stage_label }}</span></div>
        <div><div class="zp-muted">Priority</div><span data-translate>{{ job.ticket.priority_label }}</span></div>
      </div>
      <div class="zp-note" *ngIf="job.allocation.instructions"><b>Instructions:</b> {{ job.allocation.instructions }}</div>
      <div class="ex-grid2">
        <div class="ex-panel" *ngIf="job.customer"><div class="ex-h">Customer</div>
          <b>{{ job.customer.name }}</b><div>{{ job.customer.address }} {{ job.customer.city }}</div><div class="zp-muted">{{ job.customer.phone }} {{ job.customer.email }}</div>
          <div class="zp-fu" *ngFor="let c of job.customer.contacts">{{ c.name }}<span class="zp-muted"> · {{ c.role }} · {{ c.phone }} · {{ c.email }}</span></div></div>
        <div class="ex-panel" *ngIf="job.site"><div class="ex-h">Site</div>
          <b>{{ job.site.name }}</b><div>{{ job.site.address }} {{ job.site.area }} {{ job.site.city }}</div>
          <div *ngIf="job.site.access_notes"><b>Access:</b> {{ job.site.access_notes }}</div><div *ngIf="job.site.working_hours"><b>Hours:</b> {{ job.site.working_hours }}</div>
          <a *ngIf="job.site.latitude && job.site.longitude" [href]="'https://www.google.com/maps?q=' + job.site.latitude + ',' + job.site.longitude" target="_blank" rel="noopener">Open map</a></div>
        <div class="ex-panel" *ngIf="job.equipment"><div class="ex-h">Equipment</div>
          <b>{{ job.equipment.name }}</b><div class="zp-muted">{{ job.equipment.make }} {{ job.equipment.model_no }} · S/N {{ job.equipment.serial_no }}</div>
          <div *ngIf="job.equipment.warranty_end">Warranty until {{ dd(job.equipment.warranty_end) }}</div>
          <div class="zp-fu" *ngFor="let h of job.equipment_history">{{ h.number }} · {{ h.subject }} <span class="zp-muted">· {{ h.stage_label }} · {{ dd(h.created_at) }}</span></div></div>
        <div class="ex-panel"><div class="ex-h">Coverage</div>
          <div *ngIf="job.contract">AMC {{ job.contract.number }} · {{ job.contract.type }} · until {{ dd(job.contract.end_date) }}</div>
          <div>{{ job.coverage.note || job.coverage.billable }}</div><div *ngIf="job.coverage.parts_chargeable" style="color:#9a5b00">Parts are chargeable</div></div>
      </div>
      <div class="ex-panel" style="margin-top:14px"><div class="ex-h">Ticket</div><div style="white-space:pre-wrap">{{ job.ticket.description }}</div>
        <div class="zp-fu" *ngFor="let e of job.events">{{ e.at }} · {{ e.user }} – {{ e.text }}</div></div>
      <!-- v1.67.14 (service release 3): the service report of the job -->
      <zp-service-report [allocId]="job.allocation.id" [readOnly]="job.read_only" (changed)="load()"></zp-service-report>
    </div>
  </div>
</div>`,
})
export class ZpSupportPlannerComponent implements OnInit {
  d: any = null; lk: any = {};
  from = monday(); mine = false; days: string[] = []; td = today();
  f: any = null; ferr = ''; sites: any[] = []; equipment: any[] = [];
  job: any = null;
  msg = ''; info = '';
  plus = plus; mon = monday;
  constructor(private api: ZpApiService, private route: ActivatedRoute, private router: Router) {}
  async ngOnInit(): Promise<void> {
    if (this.route.snapshot.data['mine']) this.mine = true;   // Projects › My work › My support jobs
    this.lk = await this.api.lookups().catch(() => ({}));
    await this.load();
    const j = this.route.snapshot.queryParamMap.get('job');
    if (j) await this.viewJob(+j);
  }
  async load(): Promise<void> {
    this.days = Array.from({ length: 7 }, (_, i) => plus(this.from, i));
    try { this.d = await this.api.get('support-planner/', { from: this.from, to: plus(this.from, 6), mine: this.mine ? 1 : '' }); this.msg = ''; }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  move(n: number): void { this.from = plus(this.from, n); this.load(); }
  cell(emp: number, x: string): any[] { return (this.d?.allocations || []).filter((a: any) => a.employee === emp && a.planned_date === x); }
  wd(x: string): string { return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date(x + 'T00:00:00').getDay()]; }
  newJob(emp: number | null = null, x: string = today(), t: any = null): void {
    this.ferr = ''; this.sites = []; this.equipment = [];
    this.f = { employee: emp, planned_date: x, start_time: '09:00', hours: '2', customer: null, site: null, equipment: null, kind: 'visit', priority: 'medium',
               subject: '', description: '', instructions: '', ticket: t?.id || null, ticket_number: t?.number || '' };
  }
  async loadSites(): Promise<void> {
    this.f.site = null; this.f.equipment = null; this.equipment = [];
    if (!this.f.customer) { this.sites = []; return; }
    const r: any = await this.api.get('sites/', { customer: this.f.customer, active: 1, limit: 200 }).catch(() => ({ results: [] }));
    this.sites = r.results || r || [];
  }
  async loadEquipment(): Promise<void> {
    this.f.equipment = null;
    if (!this.f.site) { this.equipment = []; return; }
    const r: any = await this.api.get('equipment/', { site: this.f.site, active: 1, limit: 300 }).catch(() => ({ results: [] }));
    this.equipment = r.results || r || [];
  }
  openJob(a: any): void {
    if (this.d.manager) { this.ferr = ''; this.f = { ...a }; } else this.viewJob(a.id);
  }
  async viewJob(id: number): Promise<void> {
    try { this.job = await this.api.get(`support-planner/${id}/job/`); this.f = null; } catch (e) { this.msg = ZpApiService.error(e, 'This job cannot be opened.'); }
  }
  async saveJob(): Promise<void> {
    try {
      if (this.f.id) {
        await this.api.patch(`support-planner/${this.f.id}/`, { employee: this.f.employee, planned_date: this.f.planned_date, start_time: this.f.start_time,
                                                                hours: this.f.hours, instructions: this.f.instructions });
        this.info = 'Saved – the person is notified.';
      } else {
        const r: any = await this.api.post('support-planner/', this.f);
        this.info = `Ticket ${r.ticket_number} allocated – the person is notified.`;
      }
      this.f = null; this.ferr = ''; await this.load();
    } catch (e) { this.ferr = ZpApiService.error(e); }
  }
  async cancelJob(): Promise<void> {
    if (!(await zConfirm('Cancel this job? The ticket stays open.', { danger: true }))) return;   // v1.67.24
    try { await this.api.patch(`support-planner/${this.f.id}/`, { status: 'cancelled' }); this.f = null; await this.load(); } catch (e) { this.ferr = ZpApiService.error(e); }
  }
  go(path: any[]): void { this.router.navigate([ZP_BASE, ...path]); }
  dd(v: any): string { return v ? day(v) : ''; }
}
