import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnInit, Output, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ZpApiService, day, money, today } from './zp-api.service';

const FIELD_CSS = `
.fs-card { border: 1px solid #e3e6ee; border-radius: 12px; padding: 14px; background: #fff; margin-top: 14px; }
.fs-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.fs-chk { display: grid; grid-template-columns: 1fr auto; gap: 6px 10px; align-items: center; padding: 8px 0; border-bottom: 1px solid #f0f1f5; }
.fs-chk:last-child { border-bottom: 0; }
.fs-seg { display: inline-flex; border: 1px solid #dcdfea; border-radius: 10px; overflow: hidden; }
.fs-seg button { border: 0; background: #fff; padding: 8px 12px; font: inherit; font-size: 13px; cursor: pointer; min-width: 52px; color: #4a4f63; }
.fs-seg button + button { border-inline-start: 1px solid #dcdfea; }
.fs-seg button.on.ok { background: #e8f7ef; color: #1f7a4d; font-weight: 600; }
.fs-seg button.on.issue { background: #fff0f0; color: #b42318; font-weight: 600; }
.fs-seg button.on.na { background: #f1f2f6; color: #4a4f63; font-weight: 600; }
.fs-note { grid-column: 1 / -1; }
.fs-note input { width: 100%; }
.fs-sig { border: 1px dashed #b9bfd0; border-radius: 10px; width: 100%; max-width: 480px; height: 160px; touch-action: none; background: #fbfbfd; display: block; }
.fs-stars button { border: 0; background: none; font-size: 26px; cursor: pointer; color: #d0d4de; padding: 0 2px; }
.fs-stars button.on { color: #f5a524; }
.fs-big { min-height: 44px; font-size: 15px; }
.fs-tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.fs-tile { border: 1px solid #e3e6ee; border-radius: 12px; padding: 12px; background: #fff; }
.fs-tile b { display: block; font-size: 22px; margin-top: 4px; }
.fs-tile span { color: #6b7185; font-size: 12.5px; }
@media (max-width: 640px) { .fs-chk { grid-template-columns: 1fr; } .ex-form label { min-width: 100%; } }
`;

/** v1.67.14 (service release 3) – the technician's service report on the job page: start (location), checklist, work done,
 *  parts from the van, customer signature and rating, finish → report PDF e-mailed to the customer. Works on a phone. */
@Component({
  selector: 'zp-service-report',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  styles: [FIELD_CSS],
  template: `
<div class="fs-card" data-zp-service-report *ngIf="v">
  <div class="fs-row" style="justify-content:space-between">
    <div><div class="ex-h" style="margin:0">Service report <span *ngIf="v.number">{{ v.number }}</span></div>
      <div class="zp-muted" *ngIf="v.started_at"><span>Started</span> {{ dt(v.started_at) }}<span *ngIf="v.finished_at"> · <span>finished</span> {{ dt(v.finished_at) }} · {{ v.hours * 1 }} <span>h</span></span></div></div>
    <span class="zp-b" [class.st-done]="v.status === 'done'" [class.st-work]="v.status === 'open' && v.started_at">{{ v.status === 'done' ? 'Finished' : (v.started_at ? 'In progress' : 'Not started') }}</span>
  </div>
  <p class="zp-note err" *ngIf="err">{{ err }}</p><p class="zp-note info" *ngIf="info">{{ info }}</p>

  <ng-container *ngIf="v.status === 'open' && !readOnly">
    <button type="button" class="ex-btn primary fs-big" *ngIf="!v.started_at" (click)="start()" data-zp-start-job style="margin-top:10px">Start job</button>
    <ng-container *ngIf="v.started_at">
      <div class="ex-h" style="margin-top:14px">Checklist</div>
      <div class="fs-chk" *ngFor="let c of v.checklist; let i = index" [attr.data-chk]="i">
        <div>{{ c.item }}</div>
        <div class="fs-seg"><button type="button" [class.on]="c.result === 'ok'" class="ok" (click)="c.result = 'ok'">OK</button>
          <button type="button" [class.on]="c.result === 'issue'" class="issue" (click)="c.result = 'issue'">Issue</button>
          <button type="button" [class.on]="c.result === 'na'" class="na" (click)="c.result = 'na'">N/A</button></div>
        <div class="fs-note" *ngIf="c.result === 'issue'"><input [(ngModel)]="c.note" [name]="'cn' + i" placeholder="What was found"></div>
      </div>
      <div class="ex-form" style="margin-top:12px">
        <label class="wide">Work done *<textarea [(ngModel)]="v.work_done" name="work_done" rows="3" data-zp-work-done></textarea></label>
        <label class="wide">Findings<textarea [(ngModel)]="v.findings" name="findings" rows="2"></textarea></label>
        <label class="wide">Recommendation<textarea [(ngModel)]="v.recommendation" name="recommendation" rows="2"></textarea></label>
      </div>
      <div class="ex-h" style="margin-top:12px">Parts used</div>
      <table class="zp-table" zPlain *ngIf="v.parts?.length"><tr><th>Part</th><th class="r">Qty</th><th>Cover</th><th></th></tr>
        <tr *ngFor="let p of v.parts"><td>{{ p.code }} {{ p.name }}</td><td class="r">{{ p.qty * 1 }} {{ p.unit }}</td>
          <td><span class="zp-b" [class.st-done]="p.covered" [class.st-wait]="p.chargeable">{{ p.covered ? 'Covered' : (p.chargeable ? 'Chargeable' : '–') }}</span></td>
          <td><button type="button" class="ex-btn sm" (click)="removePart(p)" aria-label="Remove">×</button></td></tr></table>
      <div class="ex-form" data-zp-add-part>
        <label *ngIf="pick.stores.length || pick.my_vans.length">From<select [(ngModel)]="pp.location" name="pl" (ngModelChange)="loadParts()">
          <option [ngValue]="null">– type the part –</option>
          <option *ngFor="let s of pick.my_vans" [ngValue]="s.id">My van: {{ s.name }}</option>
          <option *ngFor="let s of pick.stores" [ngValue]="s.id">{{ s.name }}</option></select></label>
        <label *ngIf="pp.location">Part<select [(ngModel)]="pp.part" name="pp"><option [ngValue]="null">–</option>
          <option *ngFor="let x of pick.parts" [ngValue]="x.id">{{ x.code }} {{ x.name }} ({{ x.qty * 1 }} {{ x.unit }})</option></select></label>
        <label *ngIf="!pp.location">Part name<input [(ngModel)]="pp.name" name="pn"></label>
        <label style="max-width:110px">Qty<input type="number" min="0.01" step="0.01" [(ngModel)]="pp.qty" name="pq"></label>
        <div style="align-self:end"><button type="button" class="ex-btn" (click)="addPart()">Add part</button></div>
      </div>
      <div class="ex-form" style="margin-top:12px">
        <label>Customer name<input [(ngModel)]="v.customer_name" name="cname" data-zp-customer-name></label>
        <label>Customer rating<div class="fs-stars"><button type="button" *ngFor="let s of [1,2,3,4,5]" [class.on]="(v.rating || 0) >= s" (click)="v.rating = s" [attr.aria-label]="s + ' of 5'">★</button></div></label>
      </div>
      <div class="zp-muted" style="margin-top:8px">Customer signature</div>
      <canvas #sig class="fs-sig" width="480" height="160" (pointerdown)="down($event)" (pointermove)="drawTo($event)" (pointerup)="up()" (pointerleave)="up()" data-zp-signature></canvas>
      <button type="button" class="ex-btn sm" (click)="clearSig()" style="margin-top:6px">Clear signature</button>
      <label class="ck" style="display:block;margin-top:10px"><input type="checkbox" [(ngModel)]="completed" name="completed"> The job is completed (the ticket is resolved)</label>
      <div class="ex-actions" style="margin-top:12px">
        <button type="button" class="ex-btn" (click)="saveDraft()">Save</button>
        <button type="button" class="ex-btn primary fs-big" (click)="finish()" data-zp-finish-job>Finish job and send report</button></div>
    </ng-container>
  </ng-container>

  <ng-container *ngIf="v.status === 'done' || readOnly">
    <div *ngIf="v.work_done" style="margin-top:10px"><b><span>Work done</span>:</b> {{ v.work_done }}</div>
    <div *ngIf="v.findings"><b><span>Findings</span>:</b> {{ v.findings }}</div>
    <div class="zp-muted" *ngIf="v.customer_name"><span>Signed by</span> {{ v.customer_name }}<span *ngIf="v.rating"> · <span>Customer rating</span> {{ v.rating }} / 5</span></div>
    <div class="zp-muted" *ngIf="v.report_sent_to"><span>Report sent to</span> {{ v.report_sent_to }}</div>
    <div class="ex-actions" style="margin-top:10px" *ngIf="v.status === 'done'">
      <button type="button" class="ex-btn" (click)="pdf()" data-zp-report-pdf>Service report PDF</button>
      <button type="button" class="ex-btn" *ngIf="!readOnly" (click)="resend()">Send report again</button></div>
  </ng-container>
</div>`,
})
export class ZpServiceReportComponent implements OnChanges, AfterViewInit {
  @Input() allocId = 0;
  @Input() readOnly = false;
  @Output() changed = new EventEmitter<any>();
  @ViewChild('sig') sig?: ElementRef<HTMLCanvasElement>;
  v: any = null; err = ''; info = ''; completed = true;
  pick: any = { stores: [], my_vans: [], parts: [] };
  pp: any = { location: null, part: null, name: '', qty: 1 };
  private drawing = false; private signed = false;
  constructor(private api: ZpApiService) {}
  async ngOnChanges(): Promise<void> { if (this.allocId) await this.load(); }
  ngAfterViewInit(): void { setTimeout(() => this.paintSig(), 50); }
  async load(): Promise<void> {
    try {
      this.v = await this.api.get(`support-planner/${this.allocId}/visit/`);
      if (this.v && this.v.status === 'open' && !this.readOnly) {
        this.pick = await this.api.get('field/parts/').catch(() => ({ stores: [], my_vans: [], parts: [] }));
        if (this.pick.my_vans?.length && !this.pp.location) { this.pp.location = this.pick.my_vans[0].id; await this.loadParts(); }
      }
      setTimeout(() => this.paintSig(), 50);
    } catch (e) { this.err = ZpApiService.error(e); }
  }
  dt(x: string): string { const d = new Date(x); return `${day(x.slice(0, 10))} ${d.toTimeString().slice(0, 5)}`; }
  private pos(): Promise<{ lat?: number; lng?: number }> {
    return new Promise(res => {
      if (!navigator.geolocation) { res({}); return; }
      navigator.geolocation.getCurrentPosition(p => res({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) }), () => res({}), { timeout: 6000 });
    });
  }
  async start(): Promise<void> {
    const p = await this.pos();
    await this.call({ action: 'start', ...p }, 'Job started.');
  }
  body(): any { return { checklist: this.v.checklist, work_done: this.v.work_done, findings: this.v.findings, recommendation: this.v.recommendation,
                         customer_name: this.v.customer_name, rating: this.v.rating, customer_signature: this.signed ? this.sig?.nativeElement.toDataURL('image/png') : (this.v.customer_signature || '') }; }
  async saveDraft(): Promise<void> { await this.call({ action: 'save', ...this.body() }, 'Saved.'); }
  async finish(): Promise<void> {
    const p = await this.pos();
    await this.call({ action: 'finish', ...this.body(), job_completed: this.completed, ...p }, 'Job finished – the service report is sent to the customer.');
  }
  async resend(): Promise<void> { await this.call({ action: 'resend' }, 'Report sent.'); }
  private async call(body: any, ok: string): Promise<void> {
    try {
      this.v = await this.api.post(`support-planner/${this.allocId}/visit/`, body);
      this.err = ''; this.info = ok; this.changed.emit(this.v);
      setTimeout(() => this.paintSig(), 50);
    } catch (e) { this.err = ZpApiService.error(e); this.info = ''; }
  }
  async loadParts(): Promise<void> {
    this.pp.part = null;
    if (!this.pp.location) { this.pick.parts = []; return; }
    const r: any = await this.api.get('field/parts/', { location: this.pp.location }).catch(() => ({ parts: [] }));
    this.pick.parts = r.parts || [];
  }
  async addPart(): Promise<void> {
    try {
      this.v = await this.api.post(`support-planner/${this.allocId}/parts/`, this.pp.location ? { part: this.pp.part, location: this.pp.location, qty: this.pp.qty }
                                                                                              : { name: this.pp.name, qty: this.pp.qty });
      this.pp = { location: this.pp.location, part: null, name: '', qty: 1 }; this.err = ''; this.info = 'Part added.';
      if (this.pp.location) await this.loadParts();
    } catch (e) { this.err = ZpApiService.error(e); this.info = ''; }
  }
  async removePart(p: any): Promise<void> {
    try { this.v = await this.api.delete(`support-planner/${this.allocId}/parts/${p.id}/`); this.info = 'Part removed.'; if (this.pp.location) await this.loadParts(); }
    catch (e) { this.err = ZpApiService.error(e); }
  }
  pdf(): void { this.api.file(`visits/${this.v.id}/pdf/`, {}, `${this.v.number || 'service-report'}.pdf`).catch(e => this.err = ZpApiService.error(e)); }
  // signature pad
  private ctx(): CanvasRenderingContext2D | null { return this.sig?.nativeElement.getContext('2d') || null; }
  private xy(e: PointerEvent): [number, number] {
    const c = this.sig!.nativeElement, r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height];
  }
  down(e: PointerEvent): void { const g = this.ctx(); if (!g) return; this.drawing = true; this.signed = true; const [x, y] = this.xy(e);
    g.lineWidth = 2.2; g.lineCap = 'round'; g.strokeStyle = '#1b1f3b'; g.beginPath(); g.moveTo(x, y); (e.target as Element).setPointerCapture?.(e.pointerId); }
  drawTo(e: PointerEvent): void { if (!this.drawing) return; const g = this.ctx(); if (!g) return; const [x, y] = this.xy(e); g.lineTo(x, y); g.stroke(); }
  up(): void { this.drawing = false; }
  clearSig(): void { const g = this.ctx(); if (g && this.sig) g.clearRect(0, 0, this.sig.nativeElement.width, this.sig.nativeElement.height); this.signed = false; if (this.v) this.v.customer_signature = ''; }
  private paintSig(): void {
    const g = this.ctx();
    if (!g || !this.v?.customer_signature || this.signed) return;
    const img = new Image(); img.onload = () => g.drawImage(img, 0, 0); img.src = this.v.customer_signature;
  }
}


/** v1.67.14 (release 4) – on the ticket page: service reports, parts used, still chargeable, "Bill this job". */
@Component({
  selector: 'zp-ticket-field',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  styles: [FIELD_CSS],
  template: `
<div class="fs-card" *ngIf="d" data-zp-ticket-field>
  <div class="ex-h" style="margin:0 0 6px">Field service</div>
  <p class="zp-note err" *ngIf="err">{{ err }}</p><p class="zp-note info" *ngIf="info">{{ info }}</p>
  <div *ngIf="d.visits.length"><b>Service reports</b>
    <div class="zp-fu" *ngFor="let v of d.visits"><a href="javascript:void(0)" (click)="pdf(v)">{{ v.number || 'Report' }}</a> · {{ v.employee_name }} ·
      <span data-translate>{{ v.status === 'done' ? 'Finished' : 'Open' }}</span><span *ngIf="v.finished_at"> · {{ v.hours * 1 }} h</span><span *ngIf="v.rating"> · ★ {{ v.rating }}</span></div></div>
  <div style="margin-top:8px"><b>Parts used</b></div>
  <table class="zp-table" zPlain *ngIf="d.parts.length"><tr><th>Part</th><th class="r">Qty</th><th class="r">Cost</th><th class="r">Price</th><th>Cover</th><th>Billed</th><th></th></tr>
    <tr *ngFor="let p of d.parts"><td>{{ p.code }} {{ p.name }}</td><td class="r">{{ p.qty * 1 }} {{ p.unit }}</td><td class="r">{{ m(p.cost) }}</td><td class="r">{{ p.chargeable ? m(p.price) : '–' }}</td>
      <td><span class="zp-b" [class.st-done]="p.covered" [class.st-wait]="p.chargeable">{{ p.covered ? 'Covered' : (p.chargeable ? 'Chargeable' : '–') }}</span></td><td>{{ p.billed || '–' }}</td>
      <td><button type="button" class="ex-btn sm" *ngIf="d.can_edit && !p.billed" (click)="remove(p)" aria-label="Remove">×</button></td></tr></table>
  <p class="zp-muted" *ngIf="!d.parts.length">No parts used.</p>
  <div class="ex-form" *ngIf="d.can_edit">
    <label>Part name<input [(ngModel)]="np.name" name="npn"></label><label style="max-width:110px">Qty<input type="number" [(ngModel)]="np.qty" name="npq"></label>
    <label style="max-width:140px">Unit cost<input type="number" [(ngModel)]="np.unit_cost" name="npc"></label>
    <div style="align-self:end"><button type="button" class="ex-btn" (click)="add()">Add part</button></div></div>
  <div class="fs-row" style="margin-top:10px" *ngIf="d.can_bill">
    <span><span>Still to bill</span>: {{ d.chargeable.parts }} <span>part line(s)</span> {{ m(d.chargeable.parts_value) }} · {{ d.chargeable.hours * 1 }} <span>h</span> × {{ m(d.chargeable.rate) }}</span>
    <button type="button" class="ex-btn primary" (click)="bill()" [disabled]="!d.chargeable.parts && !(+d.chargeable.hours)" data-zp-bill-job>Bill this job</button></div>
</div>`,
})
export class ZpTicketFieldComponent implements OnChanges {
  @Input() ticketId = 0;
  d: any = null; err = ''; info = ''; np: any = { name: '', qty: 1, unit_cost: 0 };
  constructor(private api: ZpApiService, private router: Router) {}
  async ngOnChanges(): Promise<void> { if (this.ticketId) await this.load(); }
  async load(): Promise<void> { try { this.d = await this.api.get(`tickets/${this.ticketId}/field/`); } catch (e) { this.err = ZpApiService.error(e); } }
  m(v: any): string { return money(v); }
  pdf(v: any): void { this.api.file(`visits/${v.id}/pdf/`, {}, `${v.number || 'service-report'}.pdf`).catch(e => this.err = ZpApiService.error(e)); }
  async add(): Promise<void> {
    try { this.d = await this.api.post(`tickets/${this.ticketId}/field/`, { action: 'part', ...this.np }); this.np = { name: '', qty: 1, unit_cost: 0 }; this.err = ''; this.info = 'Part added.'; }
    catch (e) { this.err = ZpApiService.error(e); }
  }
  async remove(p: any): Promise<void> {
    try { this.d = await this.api.post(`tickets/${this.ticketId}/field/`, { action: 'remove', id: p.id }); this.info = 'Part removed.'; } catch (e) { this.err = ZpApiService.error(e); }
  }
  async bill(): Promise<void> {
    try {
      const r: any = await this.api.post(`tickets/${this.ticketId}/field/`, { action: 'bill' });
      this.info = `PI ${r.number} made – opening it.`;
      this.router.navigate(['/main-sidebar/zeo-projects/billing'], { queryParams: { doc: r.pi } });
    } catch (e) { this.err = ZpApiService.error(e); }
  }
}


/** v1.67.14 (release 4) – van stock: the technician's own van; managers see every van and restock from a store. */
@Component({
  selector: 'app-zp-van-stock',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  styles: [FIELD_CSS],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head">
    <div><h1 class="page-title">{{ all ? 'Van stock' : 'My van' }}</h1>
      <p class="ex-desc">Parts carried in each van (Asset Management stores of kind "Vehicle", with the technician as person in charge). Parts used on a job are issued from the van.</p></div>
    <div class="ex-actions" *ngIf="d?.manager && d?.assets_on"><button type="button" class="ex-btn primary" (click)="f = { part: null, qty: 1, from: null, to: null }" data-zp-restock>+ Restock a van</button></div>
  </div></div>
  <div class="com_list mt-4">
    <p class="zp-note err" *ngIf="err">{{ err }}</p><p class="zp-note info" *ngIf="info">{{ info }}</p>
    <p class="zp-note info" *ngIf="d && !d.assets_on">Van stock needs the Asset Management app (stores, parts and stock). Parts can still be typed on a job.</p>
    <p class="zp-muted" *ngIf="d?.assets_on && !d.vans.length">No van yet. In Asset Management › Locations, add a location of kind "Vehicle" with the technician as person in charge.</p>
    <div class="fs-card" *ngFor="let v of d?.vans" [attr.data-van]="v.id">
      <div class="fs-row" style="justify-content:space-between"><b>{{ v.name }}</b><span class="zp-muted">{{ v.custodian_name }}</span></div>
      <table class="zp-table" zPlain><tr><th>Part</th><th class="r">Qty</th><th class="r">Value</th><th class="r">Minimum</th></tr>
        <tr *ngFor="let l of v.lines"><td>{{ l.code }} {{ l.name }}</td><td class="r">{{ l.qty * 1 }} {{ l.unit }}</td><td class="r">{{ m(l.value) }}</td><td class="r">{{ l.min * 1 }}</td></tr>
        <tr *ngIf="!v.lines.length"><td colspan="4" class="zp-muted">Empty.</td></tr></table>
    </div>
  </div>
</div></div>
<div class="ex-back" *ngIf="f" (click)="f = null"><div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" data-zp-restock-form>
  <header><h2>Restock a van</h2><button type="button" (click)="f = null" aria-label="Close">×</button></header>
  <div class="ex-body"><p class="zp-note err" *ngIf="ferr">{{ ferr }}</p>
    <div class="ex-form">
      <label>From store *<select [(ngModel)]="f.from" name="from" (ngModelChange)="loadParts()"><option [ngValue]="null">–</option>
        <option *ngFor="let s of stores()" [ngValue]="s.id">{{ s.name }}</option></select></label>
      <label>To van *<select [(ngModel)]="f.to" name="to"><option [ngValue]="null">–</option><option *ngFor="let v of d.vans" [ngValue]="v.id">{{ v.name }}</option></select></label>
      <label>Part *<select [(ngModel)]="f.part" name="part"><option [ngValue]="null">–</option>
        <option *ngFor="let p of parts" [ngValue]="p.id">{{ p.code }} {{ p.name }} ({{ p.qty * 1 }} {{ p.unit }} in store)</option></select></label>
      <label>Quantity *<input type="number" min="0.01" [(ngModel)]="f.qty" name="qty"></label>
      <label class="wide">Note<input [(ngModel)]="f.note" name="note"></label>
    </div>
    <div class="ex-actions"><button type="button" class="ex-btn" (click)="f = null">Cancel</button><button type="button" class="ex-btn primary" (click)="restock()">Move to the van</button></div>
  </div></div></div>`,
})
export class ZpVanStockComponent implements OnInit {
  d: any = null; err = ''; info = ''; all = false; f: any = null; ferr = ''; parts: any[] = [];
  constructor(private api: ZpApiService, private route: ActivatedRoute) {}
  async ngOnInit(): Promise<void> { this.all = !!this.route.snapshot.data['all']; await this.load(); }
  async load(): Promise<void> { try { this.d = await this.api.get('field/vans/', { all: this.all ? 1 : '' }); } catch (e) { this.err = ZpApiService.error(e); } }
  stores(): any[] { return (this.d?.stores || []).filter((s: any) => s.kind === 'store'); }
  m(v: any): string { return money(v); }
  async loadParts(): Promise<void> {
    const r: any = await this.api.get('field/parts/', { location: this.f.from }).catch(() => ({ parts: [] }));
    this.parts = r.parts || [];
  }
  async restock(): Promise<void> {
    try { this.d = await this.api.post('field/vans/', this.f); this.f = null; this.ferr = ''; this.info = 'Moved to the van.'; }
    catch (e) { this.ferr = ZpApiService.error(e); }
  }
}


/** v1.67.14 (release 5) – service KPIs and reports; preventive-visit planning. */
@Component({
  selector: 'app-zp-service-kpi',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  styles: [FIELD_CSS],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head">
    <div><h1 class="page-title">Service KPIs</h1>
      <p class="ex-desc">How the service is doing: first-time fix, response and fix times, SLA, preventive visits, technician use and customer rating – with the reports behind them.</p></div>
    <div class="ex-actions"><button type="button" class="ex-btn" (click)="ppmCheck()" data-zp-ppm>Plan preventive visits</button></div>
  </div>
  <div class="ex-form" style="margin-top:8px">
    <label>From<input type="date" [(ngModel)]="from" name="from"></label><label>To<input type="date" [(ngModel)]="to" name="to"></label>
    <div style="align-self:end"><button type="button" class="ex-btn primary" (click)="load()">Show</button></div></div></div>
  <div class="com_list mt-4" *ngIf="d">
    <p class="zp-note err" *ngIf="err">{{ err }}</p><p class="zp-note info" *ngIf="info">{{ info }}</p>
    <div class="fs-tiles" data-zp-kpi-tiles>
      <div class="fs-tile"><span>Tickets (resolved)</span><b>{{ k.tickets }} <small>({{ k.resolved }})</small></b></div>
      <div class="fs-tile"><span>First-time fix</span><b>{{ pct(k.first_time_fix_pct) }}</b></div>
      <div class="fs-tile"><span>SLA met</span><b>{{ pct(k.sla_met_pct) }}</b></div>
      <div class="fs-tile"><span>Avg. response</span><b>{{ hrs(k.avg_response_hours) }}</b></div>
      <div class="fs-tile"><span>Avg. resolution</span><b>{{ hrs(k.avg_resolution_hours) }}</b></div>
      <div class="fs-tile"><span>Preventive visits done</span><b>{{ k.ppm_done }} / {{ k.ppm_due }}</b></div>
      <div class="fs-tile"><span>Technician use</span><b>{{ pct(k.utilisation_pct) }}</b></div>
      <div class="fs-tile"><span>Customer rating</span><b>{{ k.avg_rating != null ? (k.avg_rating + ' / 5') : '–' }}</b></div>
      <div class="fs-tile"><span>Call-outs</span><b>{{ k.callouts }}</b></div>
      <div class="fs-tile"><span>Parts cost</span><b>{{ m(k.parts_cost) }}</b></div>
    </div>
    <div class="fs-card"><div class="ex-h">SLA by priority</div>
      <table class="zp-table" zPlain><tr><th>Priority</th><th class="r">Tickets</th><th class="r">Resolved</th><th class="r">SLA met</th><th class="r">Response late</th></tr>
        <tr *ngFor="let r of d.sla"><td data-translate>{{ r.priority }}</td><td class="r">{{ r.tickets }}</td><td class="r">{{ r.resolved }}</td><td class="r">{{ pct(r.sla_met_pct) }}</td><td class="r">{{ r.response_breached }}</td></tr></table></div>
    <div class="fs-card"><div class="ex-h">Technicians</div>
      <table class="zp-table" zPlain><tr><th>Person</th><th class="r">Jobs</th><th class="r">Visits</th><th class="r">Hours on site</th><th class="r">Use</th><th class="r">Rating</th></tr>
        <tr *ngFor="let r of d.technicians"><td>{{ r.name }}</td><td class="r">{{ r.jobs }}</td><td class="r">{{ r.visits }}</td><td class="r">{{ r.hours_on_site }}</td><td class="r">{{ pct(r.utilisation_pct) }}</td><td class="r">{{ r.avg_rating ?? '–' }}</td></tr>
        <tr *ngIf="!d.technicians.length"><td colspan="6" class="zp-muted">No jobs in this period.</td></tr></table></div>
    <div class="fs-card"><div class="ex-h">Repeat failures (same unit again within 90 days)</div>
      <table class="zp-table" zPlain><tr><th>Unit</th><th>Kind</th><th>Customer / site</th><th class="r">Tickets</th><th>Last</th></tr>
        <tr *ngFor="let r of d.repeat_failures"><td>{{ r.equipment }}</td><td>{{ r.category }}</td><td>{{ r.customer }} · {{ r.site }}</td><td class="r">{{ r.tickets }}</td><td>{{ r.last }} {{ r.last_subject }}</td></tr>
        <tr *ngIf="!d.repeat_failures.length"><td colspan="5" class="zp-muted">None.</td></tr></table></div>
    <div class="fs-card"><div class="ex-h">Reports</div>
      <div class="zp-fu" *ngFor="let r of d.reports"><a href="javascript:void(0)" (click)="show(r)">{{ r.label }}</a> · <a href="javascript:void(0)" (click)="csv(r)">CSV</a></div>
      <div *ngIf="rep" style="margin-top:10px" data-zp-report><b>{{ rep.label }}</b>
        <div class="zp-scroll"><table class="zp-table" zPlain><tr><th *ngFor="let c of cols(rep)">{{ head(c) }}</th></tr>
          <tr *ngFor="let row of rep.rows"><td *ngFor="let c of cols(rep)">{{ row[c] }}</td></tr>
          <tr *ngIf="!rep.rows.length"><td [attr.colspan]="cols(rep).length || 1" class="zp-muted">No rows.</td></tr></table></div></div></div>
  </div>
</div></div>
<div class="ex-back" *ngIf="ppm" (click)="ppm = null"><div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" data-zp-ppm-form>
  <header><h2>Plan preventive visits</h2><button type="button" (click)="ppm = null" aria-label="Close">×</button></header>
  <div class="ex-body"><p>Units under an active AMC due for a preventive visit in the next {{ ppm.horizon }} days ({{ ppm.plan.length }}). A "Preventive visit" ticket is made for each; allocate them in the support planner.</p>
    <table class="zp-table" zPlain><tr><th>Unit</th><th>Customer</th><th>Due</th><th>Contract</th></tr>
      <tr *ngFor="let x of ppm.plan"><td>{{ x.equipment }}</td><td>{{ x.customer }}</td><td>{{ dd(x.due) }}</td><td>{{ x.contract }}</td></tr>
      <tr *ngIf="!ppm.plan.length"><td colspan="4" class="zp-muted">Nothing due.</td></tr></table>
    <div class="ex-actions"><button type="button" class="ex-btn" (click)="ppm = null">Close</button>
      <button type="button" class="ex-btn primary" *ngIf="ppm.plan.length" (click)="ppmRun()">Make {{ ppm.plan.length }} visit ticket(s)</button></div></div></div></div>`,
})
export class ZpServiceKpiComponent implements OnInit {
  d: any = null; k: any = {}; err = ''; info = ''; rep: any = null; ppm: any = null;
  to = today(); from = (() => { const x = new Date(); x.setDate(x.getDate() - 89); return zLocalIso(x); })();
  constructor(private api: ZpApiService) {}
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    try { this.d = await this.api.get('service-kpi/', { from: this.from, to: this.to }); this.k = this.d.kpis; this.err = ''; this.rep = null; }
    catch (e) { this.err = ZpApiService.error(e); }
  }
  pct(v: any): string { return v == null ? '–' : `${v} %`; }
  hrs(v: any): string { return v == null ? '–' : `${v} h`; }
  m(v: any): string { return money(v); }
  dd(x: string): string { return day(x); }
  cols(r: any): string[] { return r?.rows?.length ? Object.keys(r.rows[0]).filter(c => c !== 'id' && c !== 'employee') : []; }
  head(c: string): string { return c.replace(/_/g, ' ').replace(/^./, s => s.toUpperCase()).replace(' pct', ' %'); }
  async show(r: any): Promise<void> {
    try { this.rep = await this.api.get(`service-kpi/report/${r.key}/`, { from: this.from, to: this.to }); } catch (e) { this.err = ZpApiService.error(e); }
  }
  csv(r: any): void { this.api.file(`service-kpi/report/${r.key}/`, { from: this.from, to: this.to, as: 'csv' }, `${r.key}_${this.from}_${this.to}.csv`).catch(e => this.err = ZpApiService.error(e)); }
  async ppmCheck(): Promise<void> { try { this.ppm = await this.api.get('field/ppm/'); } catch (e) { this.err = ZpApiService.error(e); } }
  async ppmRun(): Promise<void> {
    try { const r: any = await this.api.post('field/ppm/'); this.info = `${r.made.length} preventive visit ticket(s) made.`; this.ppm = null; await this.load(); }
    catch (e) { this.err = ZpApiService.error(e); }
  }
}
