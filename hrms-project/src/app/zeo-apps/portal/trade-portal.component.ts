import { Component, Injectable, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule, Routes } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';

const SCHEMA_KEY = 'ztradePortalSchema';
const TOKEN_KEY = 'auth_token';   // the auth interceptor sends it

/** v1.96.0 (#241) – the customer portal (Sales) and the supplier portal (Purchase): /zeo-masters/api/portal/… */
@Injectable({ providedIn: 'root' })
export class TradePortalApi {
  me: any = null;
  constructor(private http: HttpClient, private router: Router) {}
  get schema(): string { return localStorage.getItem(SCHEMA_KEY) || ''; }
  url(path: string, q = ''): string { return `${environment.apiBaseUrl}/zeo-masters/api/portal/${path}?schema=${encodeURIComponent(this.schema)}${q}`; }
  private async call<T>(p: Promise<T>): Promise<T> { try { return await p; } catch (e: any) { if (e?.status === 401) { this.logout(); } throw e; } }
  get<T = any>(path: string, q = ''): Promise<T> { return this.call(firstValueFrom(this.http.get<T>(this.url(path, q)))); }
  post<T = any>(path: string, body: any = {}): Promise<T> { return this.call(firstValueFrom(this.http.post<T>(this.url(path), body))); }
  async login(company: string, username: string, password: string): Promise<void> {
    const tok: any = await firstValueFrom(this.http.post(`${environment.apiBaseUrl}/users/token/`, { username, password }));
    localStorage.setItem(TOKEN_KEY, tok.access);
    let sch = (company || '').trim();
    if (!sch) {
      const u: any = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/users/api/user/${tok.user_id}/`));
      sch = (u.allocated_tenants || [])[0]?.schema_name || '';
    }
    localStorage.setItem(SCHEMA_KEY, sch);
    try { this.me = await this.get('me/'); } catch (e) { localStorage.removeItem(TOKEN_KEY); throw e; }
  }
  async loadMe(): Promise<any> { this.me = await this.get('me/'); return this.me; }
  logout(): void { localStorage.removeItem(TOKEN_KEY); this.me = null; this.router.navigate(['/trade-portal/login'], { queryParams: { c: this.schema || null } }); }
  async pdf(kind: string, id: number, name: string): Promise<void> {
    const blob = await firstValueFrom(this.http.get(this.url(`pdf/${kind}/${id}/`), { responseType: 'blob' }));
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name + '.pdf'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  static error(e: any, fallback = 'It could not be done.'): string {
    const b = e?.error;
    if (e?.status === 401) { return 'The user name or password is not correct.'; }
    if (!b) { return e?.message || fallback; }
    if (typeof b === 'string') { return b.length > 300 ? fallback : b; }
    if (b.detail) { return b.detail; }
    return Object.entries(b).map(([k, v]) => `${Array.isArray(v) ? v.join(' ') : v}`).join('\n') || fallback;
  }
}

@Component({
  selector: 'app-trade-portal-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./portal.css'],
  template: `
<div class="pt-login"><form class="box" (ngSubmit)="go()">
  <h1>Customer and supplier portal</h1>
  <p>Orders, invoices, statements and prices – and for suppliers, purchase orders, shipping notices and invoices.</p>
  <div class="pt-note err" *ngIf="err">{{ err }}</div>
  <div class="pt-form">
    <label>Company code<input [(ngModel)]="company" name="c" placeholder="Given in your invitation e-mail" autocomplete="organization"></label>
    <label>User name (e-mail)<input [(ngModel)]="username" name="u" autocomplete="username" required></label>
    <label>Password<input type="password" [(ngModel)]="password" name="p" autocomplete="current-password" required></label>
    <button type="submit" class="pt-btn primary" [disabled]="busy || !username || !password">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
  </div>
</form></div>`,
})
export class TradePortalLoginComponent implements OnInit {
  company = ''; username = ''; password = ''; err = ''; busy = false;
  constructor(private api: TradePortalApi, private router: Router, private route: ActivatedRoute) {}
  ngOnInit(): void { this.company = this.route.snapshot.queryParamMap.get('c') || localStorage.getItem(SCHEMA_KEY) || ''; }
  async go(): Promise<void> {
    this.busy = true; this.err = '';
    try { await this.api.login(this.company, this.username.trim(), this.password); this.router.navigate(['/trade-portal', this.api.me.customer ? 'orders' : 'purchase-orders']); }
    catch (e: any) { this.err = e?.status === 403 ? 'This login is not a portal login, or the company code is wrong.' : TradePortalApi.error(e, 'Sign-in failed.'); }
    this.busy = false;
  }
}

@Component({
  selector: 'app-trade-portal',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styleUrls: ['./portal.css'],
  template: `
<div class="pt-top" *ngIf="api.me"><div class="in">
  <div class="pt-brand"><div class="co">{{ api.me.company }} <span style="font-weight:400;color:#c7c3f3;font-size:14px">· portal</span></div>
    <div class="who">{{ api.me.name }}<button type="button" (click)="api.logout()">Sign out</button></div></div>
  <nav class="pt-nav">
    <ng-container *ngIf="api.me.customer"><a [class.on]="tab === 'orders'" (click)="nav('orders')">Orders and quotations</a>
      <a [class.on]="tab === 'invoices'" (click)="nav('invoices')">Invoices</a></ng-container>
    <ng-container *ngIf="api.me.supplier"><a [class.on]="tab === 'purchase-orders'" (click)="nav('purchase-orders')">Purchase orders</a>
      <a [class.on]="tab === 'my-invoices'" (click)="nav('my-invoices')">My invoices to us</a></ng-container>
    <a [class.on]="tab === 'statement'" (click)="nav('statement')">Statement</a>
    <a [class.on]="tab === 'prices'" (click)="nav('prices')">Agreed prices</a>
  </nav>
</div></div>
<div class="pt-main" *ngIf="!api.me && err"><div class="pt-note err">{{ err }}</div></div>
<div class="pt-main" *ngIf="api.me">
  <div class="pt-note ok" *ngIf="ok">{{ ok }}</div><div class="pt-note err" *ngIf="err">{{ err }}</div>

  <ng-container *ngIf="tab === 'orders'">
    <div class="pt-h"><div><h1>Orders and quotations</h1><p>Accept a quotation here; download any order.</p></div></div>
    <div class="pt-card" *ngFor="let o of rows">
      <h2>{{ o.quote ? 'Quotation' : 'Order' }} {{ o.number }} <span class="pt-tag">{{ o.status }}</span></h2>
      <dl class="pt-kv"><dt>Date</dt><dd>{{ o.date }}</dd><dt>Total</dt><dd>{{ o.currency }} {{ m(o.total) }}</dd>
        <ng-container *ngIf="o.reference"><dt>Your reference</dt><dd>{{ o.reference }}</dd></ng-container>
        <ng-container *ngIf="o.valid_until"><dt>Valid until</dt><dd>{{ o.valid_until }}</dd></ng-container>
        <ng-container *ngIf="o.delivery"><dt>Delivery</dt><dd>{{ o.delivery }}</dd></ng-container></dl>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="pt-btn" (click)="api.pdf('order', o.id, o.number)">Download</button>
        <ng-container *ngIf="o.status_code === 'sent'">
          <input [(ngModel)]="names[o.id]" placeholder="Your name" style="height:36px;border:1px solid #dfe1ea;border-radius:9px;padding:0 10px">
          <button type="button" class="pt-btn green" [disabled]="busy || !names[o.id]" (click)="accept(o, true)">Accept</button>
          <button type="button" class="pt-btn danger" [disabled]="busy || !names[o.id]" (click)="accept(o, false)">Decline</button></ng-container>
      </div>
    </div>
    <div class="pt-card pt-muted" *ngIf="loaded && !rows.length">No orders yet.</div>
  </ng-container>

  <ng-container *ngIf="tab === 'invoices'">
    <div class="pt-h"><div><h1>Invoices</h1><p>Your tax invoices and credit notes and what is still due.</p></div></div>
    <div class="pt-card"><table class="pt-table"><tr><th>Invoice</th><th>Kind</th><th>Date</th><th>Due</th><th class="n">Total</th><th class="n">Still due</th></tr>
      <tr *ngFor="let x of rows"><td>{{ x.number }}</td><td>{{ x.kind }}</td><td>{{ x.date }}</td><td>{{ x.due }}</td><td class="n">{{ x.currency }} {{ m(x.total) }}</td><td class="n">{{ m(x.open) }}</td></tr>
    </table><div class="pt-muted" *ngIf="loaded && !rows.length">No invoices yet.</div></div>
  </ng-container>

  <ng-container *ngIf="tab === 'purchase-orders'">
    <div class="pt-h"><div><h1>Purchase orders</h1><p>Confirm each order with the date you deliver, tell us what you ship, download the order.</p></div></div>
    <div class="pt-card" *ngFor="let o of rows">
      <h2>{{ o.number }} <span class="pt-tag">{{ o.status }}</span> <span class="pt-tag done" *ngIf="o.confirmed">Confirmed {{ o.confirmed }}</span></h2>
      <dl class="pt-kv"><dt>Date</dt><dd>{{ o.date }}</dd><dt>We need it by</dt><dd>{{ o.expected || '–' }}</dd><dt>Total</dt><dd>{{ o.currency }} {{ m(o.total) }}</dd>
        <ng-container *ngIf="o.promised"><dt>You promised</dt><dd>{{ o.promised }}</dd></ng-container></dl>
      <table class="pt-table"><tr><th>Item</th><th class="n">Ordered</th><th class="n">Received</th><th class="n">Price</th><th *ngIf="asnFor === o.id" class="n">Shipping now</th></tr>
        <tr *ngFor="let l of o.lines"><td>{{ l.item }}</td><td class="n">{{ l.qty }}</td><td class="n">{{ l.received }}</td><td class="n">{{ m(l.price) }}</td>
          <td *ngIf="asnFor === o.id" class="n"><input type="number" [(ngModel)]="asnQty[l.id]" style="width:90px"></td></tr></table>
      <div *ngIf="o.asns.length" class="pt-muted" style="margin-top:6px">Shipping notices: <span *ngFor="let a of o.asns">{{ a.number }} (arrives {{ a.eta || '–' }}, {{ a.status }}) </span></div>
      <div class="pt-form" *ngIf="confirmFor === o.id" style="margin-top:10px">
        <label>We deliver on<input type="date" [(ngModel)]="promise"></label><label class="wide">Note<input [(ngModel)]="note"></label></div>
      <div class="pt-form" *ngIf="asnFor === o.id" style="margin-top:10px">
        <label>Delivery note / notice no.<input [(ngModel)]="asn.number"></label><label>Shipped on<input type="date" [(ngModel)]="asn.ship_date"></label>
        <label>Arrives on<input type="date" [(ngModel)]="asn.eta"></label><label>Carrier<input [(ngModel)]="asn.carrier"></label><label>Tracking<input [(ngModel)]="asn.tracking"></label></div>
      <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
        <button type="button" class="pt-btn" (click)="api.pdf('po', o.id, o.number)">Download</button>
        <ng-container *ngIf="['Approved', 'Sent to the supplier', 'Partly received'].includes(o.status)">
          <button type="button" class="pt-btn primary" *ngIf="confirmFor !== o.id" (click)="confirmFor = o.id; asnFor = null; promise = ''; note = ''">Confirm the order</button>
          <button type="button" class="pt-btn green" *ngIf="confirmFor === o.id" [disabled]="busy" (click)="confirm(o)">Send the confirmation</button>
          <button type="button" class="pt-btn" *ngIf="asnFor !== o.id" (click)="startAsn(o)">Shipping notice</button>
          <button type="button" class="pt-btn green" *ngIf="asnFor === o.id" [disabled]="busy || !asn.number" (click)="sendAsn(o)">Send the shipping notice</button></ng-container>
      </div>
    </div>
    <div class="pt-card pt-muted" *ngIf="loaded && !rows.length">No purchase orders for you yet.</div>
  </ng-container>

  <ng-container *ngIf="tab === 'my-invoices'">
    <div class="pt-h"><div><h1>My invoices to us</h1><p>Send your invoice with its PDF; our accounts team enters it against the order.</p></div></div>
    <div class="pt-card"><h2>Send an invoice</h2><div class="pt-form">
      <label>Purchase order<select [(ngModel)]="inv.order"><option [ngValue]="null">Choose…</option><option *ngFor="let o of pos" [ngValue]="o.id">{{ o.number }} ({{ m(o.total) }})</option></select></label>
      <label>Your invoice no.<input [(ngModel)]="inv.reference"></label><label>Invoice date<input type="date" [(ngModel)]="inv.date"></label>
      <label>Total with VAT<input type="number" [(ngModel)]="inv.amount"></label><label>PDF or photo<input type="file" accept=".pdf,.png,.jpg,.jpeg" (change)="file = $any($event.target).files[0]"></label>
      <label class="wide">Note<input [(ngModel)]="inv.note"></label></div>
      <div style="margin-top:10px"><button type="button" class="pt-btn primary" [disabled]="busy || !inv.order || !inv.reference || !inv.date || !file" (click)="sendInvoice()">Send</button></div></div>
    <div class="pt-card"><table class="pt-table"><tr><th>Invoice</th><th>Order</th><th>Date</th><th class="n">Total</th><th>Status</th><th>Our answer</th></tr>
      <tr *ngFor="let x of rows"><td>{{ x.reference }}</td><td>{{ x.order }}</td><td>{{ x.date }}</td><td class="n">{{ m(x.amount) }}</td><td>{{ x.status }}</td><td>{{ x.answer }}</td></tr></table></div>
  </ng-container>

  <ng-container *ngIf="tab === 'statement'">
    <div class="pt-h"><div><h1>Statement of account</h1><p>From {{ st?.from }} to {{ st?.to }}.</p></div>
      <div style="display:flex;gap:8px" *ngIf="api.me.customer && api.me.supplier"><button type="button" class="pt-btn" [class.primary]="side === 'receivable'" (click)="side = 'receivable'; load()">As customer</button>
        <button type="button" class="pt-btn" [class.primary]="side === 'payable'" (click)="side = 'payable'; load()">As supplier</button></div></div>
    <div class="pt-card" *ngIf="st"><table class="pt-table"><tr><th>Date</th><th>Document</th><th>Description</th><th>Due</th><th class="n">Debit</th><th class="n">Credit</th><th class="n">Balance</th></tr>
      <tr><td>{{ st.from }}</td><td></td><td>Opening balance</td><td></td><td></td><td></td><td class="n">{{ m(st.opening) }}</td></tr>
      <tr *ngFor="let l of st.lines"><td>{{ l.date }}</td><td>{{ l.doc }}</td><td>{{ l.text }}</td><td>{{ l.due }}</td><td class="n">{{ l.debit ? m(l.debit) : '' }}</td><td class="n">{{ l.credit ? m(l.credit) : '' }}</td><td class="n">{{ m(l.balance) }}</td></tr>
      <tr><td>{{ st.to }}</td><td></td><td><b>Closing balance</b></td><td></td><td class="n">{{ m(st.debit) }}</td><td class="n">{{ m(st.credit) }}</td><td class="n"><b>{{ m(st.closing) }}</b></td></tr></table></div>
  </ng-container>

  <ng-container *ngIf="tab === 'prices'">
    <div class="pt-h"><div><h1>Agreed prices</h1><p>The prices in force under our agreements.</p></div></div>
    <div class="pt-card" *ngIf="prices?.customer?.length"><h2>Our prices to you</h2><table class="pt-table"><tr><th>Agreement</th><th>Item</th><th>Price / discount</th><th class="n">From qty</th><th>Until</th></tr>
      <tr *ngFor="let x of prices.customer"><td>{{ x.agreement }}</td><td>{{ x.item }}</td><td>{{ x.method }} {{ m(x.value) }}</td><td class="n">{{ x.from_qty }}</td><td>{{ x.until || '–' }}</td></tr></table></div>
    <div class="pt-card" *ngIf="prices?.supplier?.length"><h2>Your prices to us</h2><table class="pt-table"><tr><th>Agreement</th><th>Item</th><th class="n">Price</th><th class="n">From qty</th><th>Until</th></tr>
      <tr *ngFor="let x of prices.supplier"><td>{{ x.agreement || '–' }}</td><td>{{ x.item }}</td><td class="n">{{ x.currency }} {{ m(x.price) }}</td><td class="n">{{ x.from_qty }}</td><td>{{ x.until || '–' }}</td></tr></table></div>
    <div class="pt-card pt-muted" *ngIf="loaded && !prices?.customer?.length && !prices?.supplier?.length">No agreed prices.</div>
  </ng-container>
</div>`,
  styles: [`.pt-table{width:100%;border-collapse:collapse;font-size:13.5px}.pt-table th,.pt-table td{padding:7px 6px;border-bottom:1px solid #eef0f6;text-align:left}.pt-table .n{text-align:right}`],
})
export class TradePortalComponent implements OnInit {
  tab = 'orders'; rows: any[] = []; pos: any[] = []; loaded = false; busy = false; ok = ''; err = '';
  names: Record<number, string> = {}; st: any = null; side = ''; prices: any = null;
  confirmFor: any = null; promise = ''; note = ''; asnFor: any = null; asn: any = {}; asnQty: Record<number, number> = {};
  inv: any = { order: null, reference: '', date: '', amount: null, note: '' }; file: File | null = null;
  constructor(public api: TradePortalApi, private route: ActivatedRoute, private router: Router, private http: HttpClient) {}
  async ngOnInit(): Promise<void> {
    try { if (!this.api.me) { await this.api.loadMe(); } } catch (e) { this.err = TradePortalApi.error(e, 'Please sign in again.'); return; }
    this.route.paramMap.subscribe(p => { this.tab = p.get('tab') || (this.api.me.customer ? 'orders' : 'purchase-orders'); void this.load(); });
  }
  nav(t: string): void { this.ok = this.err = ''; this.router.navigate(['/trade-portal', t]); }
  m(v: any): string { return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  async load(): Promise<void> {
    this.loaded = false; this.rows = [];
    try {
      if (this.tab === 'orders') { this.rows = await this.api.get('orders/'); }
      if (this.tab === 'invoices') { this.rows = await this.api.get('invoices/'); }
      if (this.tab === 'purchase-orders') { this.rows = await this.api.get('pos/'); }
      if (this.tab === 'my-invoices') { this.rows = await this.api.get('supplier-invoices/'); this.pos = await this.api.get('pos/'); }
      if (this.tab === 'statement') { this.side = this.side || (this.api.me.customer ? 'receivable' : 'payable'); this.st = await this.api.get('statement/', `&side=${this.side}`); }
      if (this.tab === 'prices') { this.prices = await this.api.get('prices/'); }
    } catch (e) { this.err = TradePortalApi.error(e); }
    this.loaded = true;
  }
  async accept(o: any, yes: boolean): Promise<void> {
    this.busy = true; this.err = this.ok = '';
    try { await this.api.post('accept/', { order: o.id, accept: yes, name: this.names[o.id] }); this.ok = yes ? `Quotation ${o.number} accepted – thank you.` : `Quotation ${o.number} declined.`; await this.load(); }
    catch (e) { this.err = TradePortalApi.error(e); }
    this.busy = false;
  }
  async confirm(o: any): Promise<void> {
    this.busy = true; this.err = this.ok = '';
    try { await this.api.post('confirm/', { order: o.id, promised: this.promise || null, note: this.note }); this.ok = `${o.number} confirmed.`; this.confirmFor = null; await this.load(); }
    catch (e) { this.err = TradePortalApi.error(e); }
    this.busy = false;
  }
  startAsn(o: any): void { this.asnFor = o.id; this.confirmFor = null; this.asn = {}; this.asnQty = {}; for (const l of o.lines) { this.asnQty[l.id] = Math.max(0, l.qty - l.received); } }
  async sendAsn(o: any): Promise<void> {
    this.busy = true; this.err = this.ok = '';
    try {
      await this.api.post('asn/', { order: o.id, ...this.asn, lines: Object.entries(this.asnQty).filter(([, q]) => Number(q) > 0).map(([line, qty]) => ({ line: Number(line), qty })) });
      this.ok = `Shipping notice ${this.asn.number} sent.`; this.asnFor = null; await this.load();
    } catch (e) { this.err = TradePortalApi.error(e); }
    this.busy = false;
  }
  async sendInvoice(): Promise<void> {
    if (!this.file) { return; }
    this.busy = true; this.err = this.ok = '';
    const fd = new FormData();
    for (const k of ['order', 'reference', 'date', 'amount', 'note']) { if (this.inv[k] != null) { fd.append(k, String(this.inv[k])); } }
    fd.append('file', this.file);
    try { await firstValueFrom(this.http.post(this.api.url('supplier-invoices/'), fd)); this.ok = `Invoice ${this.inv.reference} sent.`;
      this.inv = { order: null, reference: '', date: '', amount: null, note: '' }; this.file = null; await this.load(); }
    catch (e) { this.err = TradePortalApi.error(e); }
    this.busy = false;
  }
}

/** /trade-portal/login, /trade-portal/<tab> – own login, no staff menu (loaded on first use). */
export const TRADE_PORTAL_LAZY: Routes = [
  { path: 'login', component: TradePortalLoginComponent },
  { path: '', component: TradePortalComponent },
  { path: ':tab', component: TradePortalComponent },
];
