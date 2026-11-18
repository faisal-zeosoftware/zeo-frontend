import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { zConfirm } from '../shared-ui/z-confirm';   // v1.67.24
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ZP_BASE, ZpApiService, day, money, today } from './zp-api.service';

// v1.67.13 (billing) – Billing & collections for project milestones and AMC billing lines:
// stages (PI to create → PI created → PI sent → Invoice to create → Invoiced → Partly paid → Paid), proforma invoices,
// tax invoices (VAT), payments, follow-ups (each makes a to-do in the user's To-do list).

const STAGE_HELP: Record<string, string> = {
  planned: 'Work not finished yet', pi_to_create: 'Finished – the PI is to be made', pi_created: 'PI made – send it to the customer',
  pi_sent: 'PI sent – waiting for the customer', to_invoice: 'Customer agreed – make the tax invoice', invoiced: 'Invoiced – waiting for payment',
  partly_paid: 'Part of it received', paid: 'Received in full', cancelled: 'Not billed',
};

/** A proforma invoice or tax invoice: lines with VAT, totals, PDF, e-mail, accept, convert, payments, cancel. */
@Component({
  selector: 'app-zp-bill-doc',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="ex-back" (click)="closed.emit()">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(980px,100%)" data-zp-bill-doc>
    <header><h2>{{ title() }}</h2><button type="button" (click)="closed.emit()" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="err">{{ err }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>
      <ng-container *ngIf="d">
        <div class="zp-bill-head">
          <div><div class="zp-muted">Customer</div><b>{{ d.customer_name }}</b><div class="zp-muted" *ngIf="d.customer_trn">TRN {{ d.customer_trn }}</div></div>
          <div><div class="zp-muted">Status</div><span class="ex-tag" [ngClass]="'bd-' + d.status" data-translate>{{ d.status_label }}</span>
            <span class="ex-tag" *ngIf="d.overdue" style="background:#fff0f0;color:#b42318" data-translate>Overdue</span></div>
          <div><div class="zp-muted">Date</div>{{ dd(d.date) }}</div>
          <div *ngIf="d.kind === 'invoice'"><div class="zp-muted">Due date</div>{{ dd(d.due_date) }}</div>
          <div *ngIf="d.from_pi_number"><div class="zp-muted">From PI</div>{{ d.from_pi_number }}</div>
          <div *ngIf="d.sent_at"><div class="zp-muted">Sent</div>{{ dd(d.sent_at) }}<div class="zp-muted">{{ d.sent_to }}</div></div>
        </div>
        <div class="ex-form" style="margin:10px 0" *ngIf="d.editable">
          <label>Date<input type="date" [(ngModel)]="d.date" name="date"></label>
          <label>Client PO / approval reference<input [(ngModel)]="d.client_ref" name="client_ref" maxlength="100"></label>
          <label class="wide">Notes (printed)<textarea [(ngModel)]="d.notes" name="notes"></textarea></label>
        </div>
        <div class="zp-muted" *ngIf="!d.editable && d.client_ref">Client reference: {{ d.client_ref }}</div>
        <!-- v1.67.14 (billing connectors) -->
        <div class="zp-muted" *ngIf="d.kind === 'invoice' && !d.external" data-zp-sync>In accounting:
          <span class="zp-b" [class.st-done]="d.sync_status === 'synced' || d.sync_status === 'exported'" [class.st-bad]="d.sync_status === 'failed'" [class.st-work]="d.sync_status === 'ready'">{{ (syncLabel[d.sync_status] || 'Not sent') }}</span>
          <span *ngIf="d.sync_ref"> {{ d.sync_ref }}</span></div>
        <div class="zp-scroll"><table class="zp-table" zPlain data-zp-bill-lines>
          <tr><th>#</th><th>Description</th><th class="r">Qty</th><th class="r">Unit price</th><th>VAT</th><th class="r">Amount</th><th class="r">VAT amount</th><th></th></tr>
          <tr *ngFor="let l of d.lines; let i = index">
            <td>{{ i + 1 }}</td>
            <td><input *ngIf="d.editable; else dsc" [(ngModel)]="l.description" [name]="'ds' + i" style="width:100%"><ng-template #dsc>{{ l.description }}</ng-template></td>
            <td class="r"><input *ngIf="d.editable; else qt" [(ngModel)]="l.quantity" [name]="'q' + i" inputmode="decimal" style="width:70px;text-align:right" (ngModelChange)="calc()"><ng-template #qt>{{ l.quantity * 1 }}</ng-template></td>
            <td class="r"><input *ngIf="d.editable; else up" [(ngModel)]="l.unit_price" [name]="'u' + i" inputmode="decimal" style="width:110px;text-align:right" (ngModelChange)="calc()"><ng-template #up>{{ m(l.unit_price) }}</ng-template></td>
            <td><select *ngIf="d.editable; else vt" [(ngModel)]="l.vat_type" [name]="'v' + i" (ngModelChange)="calc()">
                <option value="standard">Standard {{ rate }}%</option><option value="zero">Zero-rated</option><option value="exempt">Exempt</option></select>
              <ng-template #vt><span data-translate>{{ vatLabel(l) }}</span></ng-template></td>
            <td class="r">{{ m(l.amount) }}</td><td class="r">{{ m(l.vat_amount) }}</td>
            <td><button type="button" class="ex-btn sm danger" *ngIf="d.editable && d.lines.length > 1" (click)="d.lines.splice(i, 1); calc()" aria-label="Remove line">×</button></td>
          </tr>
        </table></div>
        <button type="button" class="ex-btn sm" *ngIf="d.editable" (click)="addLine()">+ Line</button>
        <div class="zp-bill-tot">
          <div><span>Total before VAT</span><b>{{ m(d.subtotal, d.currency) }}</b></div>
          <div><span>VAT</span><b>{{ m(d.vat_amount, d.currency) }}</b></div>
          <div class="big"><span>Total</span><b>{{ m(d.total, d.currency) }}</b></div>
          <ng-container *ngIf="d.kind === 'invoice'"><div><span>Received</span><b>{{ m(d.paid_amount, d.currency) }}</b></div>
            <div class="big"><span>Balance</span><b>{{ m(d.balance, d.currency) }}</b></div></ng-container>
        </div>
        <p class="zp-muted" *ngIf="d.cancel_reason">Cancelled: {{ d.cancel_reason }}</p>

        <!-- actions -->
        <div class="ex-actions" style="margin-top:12px;flex-wrap:wrap" *ngIf="!act">
          <button type="button" class="ex-btn primary" *ngIf="d.editable && edit" (click)="save()" data-zp-save-doc>Save changes</button>
          <button type="button" class="ex-btn" (click)="pdf()">PDF</button>
          <ng-container *ngIf="edit && d.status !== 'cancelled' && d.status !== 'converted'">
            <button type="button" class="ex-btn" (click)="act = 'send'; to = d.customer_email || ''">Send by e-mail</button>
            <button type="button" class="ex-btn" *ngIf="d.kind === 'pi' && d.status === 'draft'" (click)="run('mark-sent', {})">Mark as sent</button>
            <button type="button" class="ex-btn green" *ngIf="d.kind === 'pi' && (d.status === 'draft' || d.status === 'sent')" (click)="act = 'accept'; ref = d.client_ref">Customer accepted</button>
            <button type="button" class="ex-btn primary" *ngIf="d.kind === 'pi' && d.status !== 'cancelled'" (click)="act = 'invoice'" data-zp-make-invoice>Create tax invoice</button>
            <button type="button" class="ex-btn green" *ngIf="d.kind === 'invoice' && +d.balance > 0" (click)="act = 'pay'; pay = { date: td(), amount: d.balance, method: 'transfer', reference: '' }" data-zp-record-payment>Record payment</button>
            <button type="button" class="ex-btn" *ngIf="d.kind === 'invoice' && !d.external && d.sync_status !== 'synced'" (click)="run('accounting', {})" data-zp-to-accounting>Send to accounting</button>
            <button type="button" class="ex-btn danger" (click)="act = 'cancel'; reason = ''">Cancel {{ d.kind === 'pi' ? 'PI' : 'invoice' }}</button>
          </ng-container>
        </div>
        <div class="ex-panel" *ngIf="act === 'send'" style="margin-top:12px">
          <div class="ex-form"><label class="wide">To (comma separated)<input [(ngModel)]="to" name="to"></label>
            <label class="wide">Message (empty = standard text)<textarea [(ngModel)]="message" name="message"></textarea></label></div>
          <div class="ex-actions" style="margin-top:8px"><button type="button" class="ex-btn primary" (click)="run('send', { to: to, message: message })">Send with the PDF</button>
            <button type="button" class="ex-btn" (click)="act = ''">Close</button></div>
        </div>
        <div class="ex-panel" *ngIf="act === 'accept'" style="margin-top:12px">
          <div class="ex-form"><label>Client PO / approval reference<input [(ngModel)]="ref" name="ref"></label></div>
          <div class="ex-actions" style="margin-top:8px"><button type="button" class="ex-btn green" (click)="run('accept', { client_ref: ref })">Save – invoice to create</button>
            <button type="button" class="ex-btn" (click)="act = ''">Close</button></div>
        </div>
        <div class="ex-panel" *ngIf="act === 'invoice'" style="margin-top:12px" data-zp-invoice-form>
          <div class="ex-form">
            <label>Invoice date<input type="date" [(ngModel)]="inv.date" name="idate"></label>
            <label>Date of supply (if different)<input type="date" [(ngModel)]="inv.supply_date" name="isupply"></label>
            <label class="wide" *ngIf="madeIn === 'external' || inv.ext">Invoice number from your accounting system<input [(ngModel)]="inv.external_no" name="iext" maxlength="40"></label>
            <label class="ck wide" *ngIf="madeIn !== 'external'"><input type="checkbox" [(ngModel)]="inv.ext" name="iextck"> The invoice was made in the accounting system (keep its number)</label>
          </div>
          <p class="zp-muted">The lines and VAT of this PI are copied. A tax invoice cannot be changed after it is made.</p>
          <div class="ex-actions" style="margin-top:8px"><button type="button" class="ex-btn primary" (click)="makeInvoice()">Create tax invoice</button>
            <button type="button" class="ex-btn" (click)="act = ''">Close</button></div>
        </div>
        <div class="ex-panel" *ngIf="act === 'pay'" style="margin-top:12px" data-zp-pay-form>
          <div class="ex-form">
            <label>Date<input type="date" [(ngModel)]="pay.date" name="pdate"></label>
            <label>Amount received (VAT included)<input [(ngModel)]="pay.amount" name="pamount" inputmode="decimal"></label>
            <label>Method<select [(ngModel)]="pay.method" name="pmethod"><option *ngFor="let x of opt.pay_methods || []" [value]="x[0]">{{ x[1] }}</option></select></label>
            <label>Reference (cheque / transfer no.)<input [(ngModel)]="pay.reference" name="pref"></label>
            <label class="wide">Note<input [(ngModel)]="pay.note" name="pnote"></label>
          </div>
          <div class="ex-actions" style="margin-top:8px"><button type="button" class="ex-btn green" (click)="addPayment()">Save payment</button>
            <button type="button" class="ex-btn" (click)="act = ''">Close</button></div>
        </div>
        <div class="ex-panel" *ngIf="act === 'cancel'" style="margin-top:12px">
          <div class="ex-form"><label class="wide">Reason *<input [(ngModel)]="reason" name="reason"></label></div>
          <div class="ex-actions" style="margin-top:8px"><button type="button" class="ex-btn danger" (click)="run('cancel', { reason: reason })">Cancel it</button>
            <button type="button" class="ex-btn" (click)="act = ''">Close</button></div>
        </div>

        <div class="ex-panel" *ngIf="d.kind === 'invoice'" style="margin-top:14px">
          <div class="ex-h">Payments</div>
          <table class="zp-table" zPlain *ngIf="d.payments.length">
            <tr><th>Date</th><th class="r">Amount</th><th>Method</th><th>Reference</th><th>By</th><th></th></tr>
            <tr *ngFor="let p of d.payments"><td>{{ dd(p.date) }}</td><td class="r">{{ m(p.amount, d.currency) }}</td><td data-translate>{{ p.method_label }}</td>
              <td>{{ p.reference }}<div class="zp-muted">{{ p.note }}</div></td><td>{{ p.by }}</td>
              <td><button type="button" class="ex-btn sm danger" *ngIf="edit" (click)="delPayment(p)">Delete</button></td></tr>
          </table>
          <p class="zp-empty" *ngIf="!d.payments.length">No payment yet.</p>
        </div>
        <div class="ex-panel" *ngIf="d.followups?.length" style="margin-top:14px">
          <div class="ex-h">Follow-ups</div>
          <div *ngFor="let f of d.followups" class="zp-fu"><b data-translate>{{ f.kind_label }}</b> · {{ dd(f.date) }} · <span data-translate>{{ f.method_label }}</span>
            <span *ngIf="f.contact"> · {{ f.contact }}</span><div>{{ f.note }}</div></div>
        </div>
      </ng-container>
    </div>
  </div>
</div>`,
})
export class ZpBillDocComponent implements OnInit {
  @Input() id: number | null = null;
  @Input() edit = false;
  @Input() madeIn = 'zeo';
  @Input() opt: any = {};
  @Output() closed = new EventEmitter<void>();
  @Output() changed = new EventEmitter<any>();
  @Output() open = new EventEmitter<number>();
  d: any = null;
  err = ''; info = '';
  act = '';
  to = ''; message = ''; ref = ''; reason = '';
  inv: any = { date: today(), supply_date: '', external_no: '', ext: false };
  pay: any = {};
  rate = '5';
  constructor(private api: ZpApiService) {}
  async ngOnInit(): Promise<void> { this.rate = String(Number(this.opt.default_vat_rate || 5)); await this.load(); }
  async load(): Promise<void> {
    try { this.d = await this.api.get(`billing/documents/${this.id}/`); this.err = ''; } catch (e) { this.err = ZpApiService.error(e); }
  }
  title(): string { return this.d ? `${this.d.kind === 'pi' ? 'Proforma invoice' : 'Tax invoice'} ${this.d.number}` : ''; }
  vatLabel(l: any): string { return l.vat_type === 'standard' ? `${Number(l.vat_rate)}%` : (l.vat_type === 'zero' ? 'Zero-rated' : 'Exempt'); }
  addLine(): void { this.d.lines.push({ description: '', quantity: '1', unit_price: '0', vat_type: 'standard', vat_rate: this.rate, amount: '0', vat_amount: '0' }); }
  calc(): void {
    let sub = 0, vat = 0;
    for (const l of this.d.lines) {
      const a = Math.round(Number(l.quantity || 0) * Number(l.unit_price || 0) * 100) / 100;
      const r = l.vat_type === 'standard' ? Number(l.vat_rate || this.rate) : 0;
      if (l.vat_type === 'standard' && !l.vat_rate) l.vat_rate = this.rate;
      l.amount = a.toFixed(2); l.vat_amount = (Math.round(a * r) / 100).toFixed(2);
      sub += a; vat += Number(l.vat_amount);
    }
    this.d.subtotal = sub.toFixed(2); this.d.vat_amount = vat.toFixed(2); this.d.total = (sub + vat).toFixed(2);
  }
  async save(): Promise<void> {
    try {
      this.d = await this.api.patch(`billing/documents/${this.d.id}/`, { lines: this.d.lines, client_ref: this.d.client_ref, notes: this.d.notes, date: this.d.date });
      this.info = 'Saved.'; this.err = ''; this.changed.emit(this.d);
    } catch (e) { this.err = ZpApiService.error(e); this.info = ''; }
  }
  syncLabel: Record<string, string> = { draft: 'Journal to check', ready: 'Journal ready in ZEO Accounting', sending: 'Sending', synced: 'Synced',
    exported: 'Exported', failed: 'Failed – retried every hour', reversed: 'Reversed', cancelled: 'Journal cancelled' };   // v1.67.14
  async run(action: string, body: any): Promise<void> {
    try {
      this.d = await this.api.post(`billing/documents/${this.d.id}/${action}/`, body);
      this.act = ''; this.err = '';
      this.info = action === 'send' ? 'Sent.' : action === 'accept' ? 'Saved – the invoice can be made now.' : action === 'cancel' ? 'Cancelled.' : action === 'accounting' ? 'Sent to accounting.' : 'Saved.';
      this.changed.emit(this.d);
    } catch (e) { this.err = ZpApiService.error(e); this.info = ''; }
  }
  async makeInvoice(): Promise<void> {
    try {
      const body: any = { kind: 'invoice', pi: this.d.id, date: this.inv.date, supply_date: this.inv.supply_date || null };
      if (this.madeIn === 'external' || this.inv.ext) body.external_no = this.inv.external_no;
      const r: any = await this.api.post('billing/documents/', body);
      this.changed.emit(r); this.open.emit(r.id);
    } catch (e) { this.err = ZpApiService.error(e); }
  }
  async addPayment(): Promise<void> {
    try {
      this.d = await this.api.post(`billing/documents/${this.d.id}/payments/`, this.pay);
      this.act = ''; this.err = ''; this.info = 'Payment saved.'; this.changed.emit(this.d);
    } catch (e) { this.err = ZpApiService.error(e); this.info = ''; }
  }
  async delPayment(p: any): Promise<void> {
    if (!(await zConfirm('Delete this payment?', { danger: true }))) return;   // v1.67.24
    try { this.d = await this.api.delete(`billing/payments/${p.id}/`); this.changed.emit(this.d); } catch (e) { this.err = ZpApiService.error(e); }
  }
  pdf(): void { this.api.file(`billing/documents/${this.d.id}/pdf/`, {}, `${this.d.number.replace(/[\\/]/g, '-')}.pdf`).catch(e => this.err = ZpApiService.error(e)); }
  m(v: any, c?: string): string { return money(v, c); }
  dd(v: any): string { return day(v); }
  td(): string { return today(); }
}

/** Follow-up on a milestone / AMC line (PI, invoice or payment follow-up); optionally books a payment received. */
@Component({
  selector: 'app-zp-followup-form',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="ex-back" (click)="closed.emit()">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(720px,100%)" data-zp-followup-form>
    <header><h2>Add follow-up</h2><button type="button" (click)="closed.emit()" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="err">{{ err }}</p>
      <p class="zp-muted"><b>{{ item.label }}</b> · {{ item.customer_name }} · <span data-translate>{{ item.stage_label }}</span>
        <span *ngIf="+item.balance > 0"> · balance {{ m(item.balance) }}</span></p>
      <div class="ex-form">
        <label>Kind<select [(ngModel)]="f.kind" name="kind"><option *ngFor="let k of opt.followup_kinds || []" [value]="k[0]">{{ k[1] }}</option></select></label>
        <label>Date<input type="date" [(ngModel)]="f.date" name="date"></label>
        <label>How<select [(ngModel)]="f.method" name="method"><option *ngFor="let k of opt.contact_methods || []" [value]="k[0]">{{ k[1] }}</option></select></label>
        <label>Person contacted<input [(ngModel)]="f.contact" name="contact"></label>
        <label class="wide">What was discussed *<textarea [(ngModel)]="f.note" name="note"></textarea></label>
        <label>Promised amount<input [(ngModel)]="f.promised_amount" name="pamt" inputmode="decimal"></label>
        <label>Promised date<input type="date" [(ngModel)]="f.promised_date" name="pdate"></label>
        <label>Next follow-up<input type="date" [(ngModel)]="f.next_date" name="next"></label>
        <label>Assigned to<select [(ngModel)]="f.assigned_to" name="assigned"><option [ngValue]="null">Me</option>
          <option *ngFor="let u of users" [ngValue]="u.id">{{ u.name }}</option></select></label>
        <label class="ck wide" *ngIf="item.invoice && +item.balance > 0"><input type="checkbox" [(ngModel)]="paid" name="paid"> Payment received now</label>
        <ng-container *ngIf="paid">
          <label>Amount received (VAT included)<input [(ngModel)]="p.amount" name="pay_amount" inputmode="decimal"></label>
          <label>Method<select [(ngModel)]="p.method" name="pay_method"><option *ngFor="let k of opt.pay_methods || []" [value]="k[0]">{{ k[1] }}</option></select></label>
          <label class="wide">Reference<input [(ngModel)]="p.reference" name="pay_ref"></label>
        </ng-container>
      </div>
      <p class="zp-muted">The next follow-up date (or the promised date) puts a to-do in the assigned user's To-do list. The earlier open follow-up of this item is closed.</p>
      <div class="ex-actions" style="margin-top:10px"><button type="button" class="ex-btn primary" (click)="save()" data-zp-save-followup>Save follow-up</button>
        <button type="button" class="ex-btn" (click)="closed.emit()">Cancel</button></div>
      <div class="ex-panel" style="margin-top:14px" *ngIf="history.length">
        <div class="ex-h">Earlier follow-ups</div>
        <div *ngFor="let h of history" class="zp-fu"><b data-translate>{{ h.kind_label }}</b> · {{ dd(h.date) }} · <span data-translate>{{ h.method_label }}</span>
          <span *ngIf="h.contact"> · {{ h.contact }}</span><span *ngIf="h.promised_date"> · promised {{ dd(h.promised_date) }}</span><div>{{ h.note }}</div></div>
      </div>
    </div>
  </div>
</div>`,
})
export class ZpFollowupFormComponent implements OnInit {
  @Input() item: any = null;
  @Input() opt: any = {};
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<any>();
  f: any = {};
  p: any = { amount: '', method: 'transfer', reference: '' };
  paid = false;
  users: any[] = [];
  history: any[] = [];
  err = '';
  constructor(private api: ZpApiService) {}
  async ngOnInit(): Promise<void> {
    const st = this.item.stage;
    const kind = ['pi_created', 'pi_sent'].includes(st) ? 'pi' : st === 'to_invoice' ? 'invoice' : 'payment';
    const next = zLocalIso(new Date(Date.now() + 3 * 86400000));
    this.f = { kind, date: today(), method: 'call', contact: '', note: '', promised_amount: '', promised_date: '', next_date: next, assigned_to: null };
    this.p.amount = this.item.balance;
    this.users = await this.api.get('billing/users/').catch(() => []);
    const it: any = await this.api.get(`billing/items/${this.item.kind}/${this.item.id}/`).catch(() => ({ followups: [] }));
    this.history = it.followups || [];
  }
  async save(): Promise<void> {
    try {
      const body: any = { ...this.f, item_kind: this.item.kind, item_id: this.item.id };
      if (this.paid) body.payment = this.p;
      const r = await this.api.post('billing/followups/', body);
      this.saved.emit(r);
    } catch (e) { this.err = ZpApiService.error(e); }
  }
  m(v: any): string { return money(v); }
  dd(v: any): string { return day(v); }
}

/** Projects › Billing: collections by stage, PIs and invoices, follow-ups. */
@Component({
  selector: 'app-zp-collections',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZpBillDocComponent, ZpFollowupFormComponent],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head">
        <div><h1 class="page-title">Billing and collections</h1>
          <p class="ex-desc">Project milestones and AMC billing lines from finished work to money received: proforma invoice, tax invoice, payments and follow-ups.</p></div>
        <div class="ex-actions">
          <button type="button" class="ex-btn" *ngIf="edit && sel().length" (click)="makePi()" data-zp-make-pi>Create PI ({{ sel().length }})</button>
          <button type="button" class="ex-btn primary" *ngIf="edit && sel().length" (click)="makeInvoice()" data-zp-make-inv>Create tax invoice ({{ sel().length }})</button>
        </div>
      </div>
      <div class="ex-tabs" style="padding-left:0">
        <button type="button" [class.on]="tab === 'items'" (click)="tab = 'items'; load()">Collections</button>
        <button type="button" [class.on]="tab === 'pi'" (click)="tab = 'pi'; loadDocs()" data-zp-tab-pi>Proforma invoices</button>
        <button type="button" [class.on]="tab === 'invoice'" (click)="tab = 'invoice'; loadDocs()" data-zp-tab-inv>Tax invoices</button>
        <button type="button" [class.on]="tab === 'fu'" (click)="tab = 'fu'; loadFu()">Follow-ups</button>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>

      <ng-container *ngIf="tab === 'items' && d">
        <p class="zp-note info" *ngIf="scoped()">Showing one {{ scoped() }} only. <a href="javascript:void(0)" (click)="unscope()">Show all</a></p>
        <div class="zp-bill-tiles" data-zp-bill-tiles>
          <button type="button" class="ex-tile" *ngFor="let t of tiles" [class.on]="stage === t.k" (click)="stage = stage === t.k ? '' : t.k; load()" [ngClass]="t.c">
            <div class="lbl">{{ t.l }}</div><div class="num">{{ d.totals[t.k]?.count || 0 }}</div>
            <div class="amt" *ngIf="t.k !== 'followup_today'">{{ m(d.totals[t.k]?.amount, d.currency) }}</div></button>
        </div>
        <div class="zp-filters">
          <input type="search" [(ngModel)]="q" (ngModelChange)="soon()" placeholder="Search item, customer, PI or invoice number…" aria-label="Search">
          <select [(ngModel)]="customer" (ngModelChange)="load()" aria-label="Customer"><option [ngValue]="''">All customers</option>
            <option *ngFor="let c of lk.customers || []" [ngValue]="c.id">{{ c.name }}</option></select>
          <select [(ngModel)]="kind" (ngModelChange)="load()" aria-label="Kind"><option value="">Projects and AMC</option><option value="milestone">Project milestones</option><option value="amc">AMC billing lines</option></select>
          <label class="zp-muted" style="display:flex;align-items:center;gap:6px"><input type="checkbox" [(ngModel)]="all" (ngModelChange)="load()"> Show paid and not finished too</label>
        </div>
        <div class="zp-scroll"><table class="zp-table" zPlain data-zp-collections>
          <tr><th *ngIf="edit"></th><th>Item</th><th>Stage</th><th class="r">Amount</th><th>PI / invoice</th><th class="r">Received / balance</th><th>Due</th><th>Next follow-up</th><th>Action</th></tr>
          <tr *ngFor="let r of d.items" [attr.data-item]="r.key">
            <td *ngIf="edit"><input type="checkbox" [(ngModel)]="picked[r.key]" [disabled]="!pickable(r)" [attr.aria-label]="'Select ' + r.label"></td>
            <td><a href="javascript:void(0)" (click)="openItem(r)">{{ r.label }}</a><div class="zp-muted">{{ r.customer_name }}<span *ngIf="r.kind === 'milestone' && r.work_status_label"> · <span data-translate>{{ r.work_status_label }}</span></span></div></td>
            <td><span class="ex-tag" [ngClass]="'st-' + r.stage" [title]="help(r.stage)" data-translate>{{ r.stage_label }}</span></td>
            <td class="r">{{ m(r.amount, d.currency) }}<div class="zp-muted">before VAT</div></td>
            <td><a href="javascript:void(0)" *ngIf="r.pi" (click)="docId = r.pi.id">{{ r.pi.number }}</a><span *ngIf="r.pi && r.invoice"><br></span>
              <a href="javascript:void(0)" *ngIf="r.invoice" (click)="docId = r.invoice.id"><b>{{ r.invoice.number }}</b></a>
              <span class="zp-muted" *ngIf="r.legacy_invoice_no">{{ r.legacy_invoice_no }}</span></td>
            <td class="r"><ng-container *ngIf="r.invoice">{{ m(r.received, d.currency) }}<div [style.color]="+r.balance > 0 ? '#b42318' : '#1f7a4d'">{{ m(r.balance, d.currency) }}</div></ng-container></td>
            <td>{{ dd(r.due_date || r.planned_date) }}<div *ngIf="r.overdue_days" style="color:#b42318;font-size:12px">{{ r.overdue_days }} days overdue</div></td>
            <td>{{ dd(r.next_followup) }}<div class="zp-muted" *ngIf="r.promised_date">promised {{ dd(r.promised_date) }}<span *ngIf="r.promised_amount"> · {{ m(r.promised_amount) }}</span></div>
              <div class="zp-muted zp-clip" *ngIf="r.last_note" [title]="r.last_note">{{ r.last_note }}</div></td>
            <td class="zp-acts"><ng-container *ngIf="edit">
              <button type="button" class="ex-btn sm" *ngIf="r.stage === 'planned'" (click)="setStage(r, 'pi_to_create')">Ready for PI</button>
              <button type="button" class="ex-btn sm" *ngIf="r.stage === 'pi_to_create' || r.stage === 'planned'" (click)="pickOnly(r); makePi()">Create PI</button>
              <button type="button" class="ex-btn sm primary" *ngIf="r.stage === 'to_invoice'" (click)="invoiceFor(r)">Create invoice</button>
              <button type="button" class="ex-btn sm green" *ngIf="r.invoice && +r.balance > 0" (click)="docId = r.invoice.id">Payment</button>
              <button type="button" class="ex-btn sm" *ngIf="r.stage !== 'paid' && r.stage !== 'cancelled' && r.stage !== 'planned'" (click)="fu = r" data-zp-followup>Follow-up</button>
              <button type="button" class="ex-btn sm" *ngIf="r.stage === 'invoiced' && !r.invoice" (click)="legacyPaid(r)">Paid</button>
            </ng-container></td>
          </tr>
        </table></div>
        <p class="zp-empty" *ngIf="!d.items.length">Nothing in this view.</p>
      </ng-container>

      <ng-container *ngIf="tab === 'pi' || tab === 'invoice'">
        <div class="zp-filters">
          <input type="search" [(ngModel)]="dq" (ngModelChange)="soonDocs()" placeholder="Search number, customer, PO…" aria-label="Search">
          <select [(ngModel)]="dstatus" (ngModelChange)="loadDocs()" aria-label="Status"><option value="">All</option>
            <option *ngFor="let s of (tab === 'pi' ? ['draft','sent','accepted','converted','cancelled'] : ['issued','cancelled'])" [value]="s">{{ statusLabel(s) }}</option></select>
        </div>
        <div class="zp-scroll"><table class="zp-table" zPlain data-zp-docs>
          <tr><th>Number</th><th>Customer</th><th>Date</th><th *ngIf="tab === 'invoice'">Due</th><th class="r">Total</th><th class="r" *ngIf="tab === 'invoice'">Balance</th><th>Status</th></tr>
          <tr *ngFor="let x of docs"><td><a href="javascript:void(0)" (click)="docId = x.id">{{ x.number }}</a><div class="zp-muted" *ngIf="x.client_ref">{{ x.client_ref }}</div></td>
            <td>{{ x.customer_name }}</td><td>{{ dd(x.date) }}</td><td *ngIf="tab === 'invoice'">{{ dd(x.due_date) }}</td>
            <td class="r">{{ m(x.total, x.currency) }}</td><td class="r" *ngIf="tab === 'invoice'" [style.color]="x.overdue ? '#b42318' : null">{{ m(x.balance, x.currency) }}</td>
            <td><span class="ex-tag" [ngClass]="'bd-' + x.status" data-translate>{{ x.status_label }}</span></td></tr>
        </table></div>
        <p class="zp-empty" *ngIf="!docs.length">None.</p>
      </ng-container>

      <ng-container *ngIf="tab === 'fu'">
        <div class="zp-filters"><label class="zp-muted" style="display:flex;align-items:center;gap:6px"><input type="checkbox" [(ngModel)]="mine" (ngModelChange)="loadFu()"> Mine only</label>
          <label class="zp-muted" style="display:flex;align-items:center;gap:6px"><input type="checkbox" [(ngModel)]="openOnly" (ngModelChange)="loadFu()"> Open only</label></div>
        <div class="zp-scroll"><table class="zp-table" zPlain>
          <tr><th>Date</th><th>Item</th><th>Kind</th><th>Note</th><th>Promised</th><th>Next</th><th>Assigned</th></tr>
          <tr *ngFor="let f of fus"><td>{{ dd(f.date) }}</td><td>{{ f.item?.label }}</td><td data-translate>{{ f.kind_label }}</td>
            <td>{{ f.note }}<div class="zp-muted">{{ f.contact }}</div></td><td>{{ dd(f.promised_date) }}<div class="zp-muted" *ngIf="f.promised_amount">{{ m(f.promised_amount) }}</div></td>
            <td>{{ dd(f.next_date) }}</td><td>{{ f.assigned_name }}</td></tr>
        </table></div>
        <p class="zp-empty" *ngIf="!fus.length">No follow-ups.</p>
      </ng-container>
    </div>
  </div>
</div>
<app-zp-bill-doc *ngIf="docId" [id]="docId" [edit]="edit" [madeIn]="d?.invoices_made_in || 'zeo'" [opt]="d?.options || {}"
  (closed)="docId = null; refresh()" (changed)="dirty = true" (open)="reopen($event)"></app-zp-bill-doc>
<app-zp-followup-form *ngIf="fu" [item]="fu" [opt]="d?.options || {}" (closed)="fu = null" (saved)="fu = null; info = 'Follow-up saved – it is in the To-do list on its date.'; load()"></app-zp-followup-form>
<div class="ex-back" *ngIf="ext" (click)="ext = null">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(560px,100%)">
    <header><h2>Tax invoice made in the accounting system</h2><button type="button" (click)="ext = null" aria-label="Close">×</button></header>
    <div class="body"><p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <div class="ex-form"><label class="wide">Invoice number *<input [(ngModel)]="ext.no" name="extno"></label><label>Invoice date<input type="date" [(ngModel)]="ext.date" name="extdate"></label></div>
      <div class="ex-actions" style="margin-top:10px"><button type="button" class="ex-btn primary" (click)="makeInvoice(ext.no, ext.date)">Save invoice</button></div></div>
  </div>
</div>`,
})
export class ZpCollectionsComponent implements OnInit {
  d: any = null;
  lk: any = {};
  tab = 'items';
  stage = '';
  q = ''; customer: any = ''; kind = ''; all = false;
  picked: Record<string, boolean> = {};
  docs: any[] = []; dq = ''; dstatus = '';
  fus: any[] = []; mine = true; openOnly = true;
  docId: number | null = null;
  fu: any = null;
  ext: any = null;
  dirty = false;
  msg = ''; info = '';
  edit = false;
  private t: any;
  tiles = [
    { k: 'pi_to_create', l: 'PI to create', c: '' }, { k: 'pi_sent', l: 'PI sent – waiting', c: 't4' }, { k: 'to_invoice', l: 'Invoice to create', c: 't2' },
    { k: 'outstanding', l: 'Invoiced – not collected', c: '' }, { k: 'overdue', l: 'Overdue', c: 'bad' }, { k: 'week', l: 'Expected this week', c: 't3' },
    { k: 'month', l: 'Expected this month', c: 't3' }, { k: 'followup_today', l: 'Follow-up due', c: 't2' },
  ];
  constructor(private api: ZpApiService, private route: ActivatedRoute, private router: Router) {}
  async ngOnInit(): Promise<void> {
    const qp = this.route.snapshot.queryParamMap;
    this.stage = qp.get('stage') || '';
    this.customer = qp.get('customer') ? +qp.get('customer')! : '';
    if (qp.get('doc')) this.docId = +qp.get('doc')!;
    this.lk = await this.api.lookups().catch(() => ({}));
    await this.load();
  }
  query(): any {
    const p = this.route.snapshot.queryParamMap;
    return { stage: this.all ? 'all' : this.stage, customer: this.customer, kind: this.kind, q: this.q, project: p.get('project') || '', contract: p.get('contract') || '' };
  }
  async load(): Promise<void> {
    try {
      this.d = await this.api.get('billing/collections/', this.query());
      this.edit = !!this.d.rights?.billing_edit; this.msg = '';
      const keys = new Set(this.d.items.map((r: any) => r.key));
      Object.keys(this.picked).forEach(k => { if (!keys.has(k)) delete this.picked[k]; });
    } catch (e) { this.msg = ZpApiService.error(e); }
  }
  async loadDocs(): Promise<void> {
    try { this.docs = await this.api.get('billing/documents/', { kind: this.tab, status: this.dstatus, q: this.dq, customer: this.customer }); this.msg = ''; }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  async loadFu(): Promise<void> {
    try { this.fus = await this.api.get('billing/followups/', { mine: this.mine ? 1 : '', open: this.openOnly ? 1 : '' }); this.msg = ''; }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  refresh(): void { if (!this.dirty) return; this.dirty = false; if (this.tab === 'items') this.load(); else if (this.tab === 'fu') this.loadFu(); else this.loadDocs(); }
  reopen(id: number): void { this.docId = null; this.dirty = true; setTimeout(() => this.docId = id); this.info = 'Tax invoice made.'; }
  soon(): void { clearTimeout(this.t); this.t = setTimeout(() => this.load(), 350); }
  soonDocs(): void { clearTimeout(this.t); this.t = setTimeout(() => this.loadDocs(), 350); }
  pickable(r: any): boolean { return !['invoiced', 'partly_paid', 'paid', 'cancelled'].includes(r.stage); }
  sel(): any[] { return (this.d?.items || []).filter((r: any) => this.picked[r.key] && this.pickable(r)); }
  pickOnly(r: any): boolean { this.picked = { [r.key]: true }; return false; }
  help(s: string): string { return STAGE_HELP[s] || ''; }
  statusLabel(s: string): string { return ({ draft: 'Draft', sent: 'Sent', accepted: 'Accepted', converted: 'Converted to invoice', issued: 'Issued to customer', cancelled: 'Cancelled' } as any)[s] || s; }
  async setStage(r: any, stage: string): Promise<void> {
    try { await this.api.post(`billing/items/${r.kind}/${r.id}/stage/`, { stage }); this.info = 'Saved.'; await this.load(); } catch (e) { this.msg = ZpApiService.error(e); }
  }
  async makePi(): Promise<void> {
    try {
      const doc: any = await this.api.post('billing/documents/', { kind: 'pi', items: this.sel().map(r => ({ kind: r.kind, id: r.id })) });
      this.picked = {}; this.info = `PI ${doc.number} made – check it and send it to the customer.`; this.msg = '';
      await this.load(); this.docId = doc.id;
    } catch (e) { this.msg = ZpApiService.error(e); }
  }
  async makeInvoice(extNo?: string, extDate?: string): Promise<void> {
    if (this.d?.invoices_made_in === 'external' && !extNo) { this.ext = { no: '', date: today() }; return; }
    try {
      const body: any = { kind: 'invoice', items: this.sel().map(r => ({ kind: r.kind, id: r.id })) };
      if (extNo) { body.external_no = extNo; body.date = extDate; }
      const doc: any = await this.api.post('billing/documents/', body);
      this.ext = null; this.picked = {}; this.info = `Tax invoice ${doc.number} made.`; this.msg = '';
      await this.load(); this.docId = doc.id;
    } catch (e) { this.msg = ZpApiService.error(e); }
  }
  invoiceFor(r: any): void {
    if (r.pi) { this.docId = r.pi.id; return; }
    this.pickOnly(r); this.makeInvoice();
  }
  async legacyPaid(r: any): Promise<void> {   // invoiced before 1.67.13 without a ZEO invoice: mark paid as before
    try { await this.api.post(`billing/items/${r.kind}/${r.id}/stage/`, { stage: 'paid' }); await this.load(); } catch (e) { this.msg = ZpApiService.error(e); }
  }
  scoped(): string { const p = this.route.snapshot.queryParamMap; return p.get('project') ? 'project' : p.get('contract') ? 'AMC contract' : ''; }
  async unscope(): Promise<void> { await this.router.navigate([ZP_BASE, 'billing']); await this.load(); }
  openItem(r: any): void {
    if (r.kind === 'milestone') this.router.navigate([ZP_BASE, 'projects', r.project_id]);
    else this.router.navigate([ZP_BASE, 'contracts', r.contract]);
  }
  m(v: any, c?: string): string { return money(v, c); }
  dd(v: any): string { return v ? day(v) : ''; }
}
