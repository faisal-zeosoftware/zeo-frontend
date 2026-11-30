/** v1.98.0 ZEO POS – the store handheld (phone or handheld scanner): stock counts of the store, receiving the transfers on their way, price
 *  check. Scanners that type (keyboard wedge) or the camera. The count is posted in Inventory as a stock count. */
import { Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ZaApiService, ZaClient } from '../zeo-apps/za-api.service';

@Component({
  selector: 'app-pos-handheld',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-daylight ly-mobile" data-hh>
  <header class="pos-top"><b>Store handheld</b>
    <select [(ngModel)]="store" (change)="loadStore()" style="width:auto" data-hh-store><option [ngValue]="0">–</option><option *ngFor="let s of stores" [ngValue]="s.id">{{ s.name }}</option></select></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p><p class="pos-flash" *ngIf="msg">{{ msg }}</p>
  <div class="pos-chips"><button type="button" [class.on]="mode === 'count'" (click)="mode = 'count'" data-hh-mode="count">Count</button>
    <button type="button" [class.on]="mode === 'receive'" (click)="mode = 'receive'; loadStore()" data-hh-mode="receive">Receive</button>
    <button type="button" [class.on]="mode === 'price'" (click)="mode = 'price'" data-hh-mode="price">Price check</button>
    <button type="button" [class.on]="mode === 'tickets'" (click)="mode = 'tickets'" data-hh-mode="tickets">Tickets at the door</button>
    <button type="button" [class.on]="mode === 'warranty'" (click)="mode = 'warranty'" data-hh-mode="warranty">Warranty</button></div>
  <section class="pos-mobile" *ngIf="store">
    <input class="pos-bigscan" [(ngModel)]="code" (keyup.enter)="scan()" placeholder="Scan or type the barcode" autocomplete="off" data-hh-scan>

    <ng-container *ngIf="mode === 'count'">
      <div class="pos-mline" *ngFor="let l of counted; let i = index"><div><b>{{ l.name }}</b><small>{{ l.barcode }}</small></div>
        <div class="n"><input type="number" [(ngModel)]="l.counted" style="width:90px" [attr.data-hh-qty]="i"></div></div>
      <p class="pos-muted" *ngIf="!counted.length">Scan each item; scanning again adds one.</p>
      <div class="pos-mbtns"><button type="button" class="pos-pay" (click)="postCount()" [disabled]="busy || !counted.length" data-hh-post>Post the count ({{ counted.length }} items)</button></div>
    </ng-container>

    <ng-container *ngIf="mode === 'receive'">
      <div class="pos-chips"><button type="button" *ngFor="let d of transfers" [class.on]="doc?.id === d.id" (click)="pick(d)" [attr.data-hh-doc]="d.number">{{ d.number }} · {{ d.from }}</button></div>
      <p class="pos-muted" *ngIf="!transfers.length">Nothing on its way to this store.</p>
      <ng-container *ngIf="doc">
        <div class="pos-mline" *ngFor="let l of doc.lines"><div><b>{{ l.item }}</b><small>{{ l.lot }}</small></div>
          <div class="n">{{ got[l.line] || 0 }} / {{ l.left }}</div></div>
        <div class="pos-mbtns"><button type="button" class="pos-pay" (click)="postReceive()" [disabled]="busy" data-hh-receive>Receive</button></div>
      </ng-container>
    </ng-container>

    <ng-container *ngIf="mode === 'tickets' && ticket">
      <div class="pos-check" [class.ok]="ticket.ok" data-hh-ticket><b>{{ ticket.ok ? '✓ Admit' : '✕ Refused' }}</b><span>{{ ticket.code }}</span><small>{{ ticket.event || ticket.error }}</small><small>{{ ticket.holder }}</small></div>
    </ng-container>
    <ng-container *ngIf="mode === 'warranty' && warranty">
      <div class="pos-check" data-hh-warranty><b>{{ warranty.item || warranty.serial }}</b><span>{{ warranty.text }}</span><small *ngIf="warranty.customer">{{ warranty.customer }}</small>
        <small *ngIf="warranty.sold_on">Receipt {{ warranty.sold_on }}</small><small *ngFor="let c of warranty.claims">{{ c.date }} – {{ c.fault }} – {{ c.action }}</small></div>
    </ng-container>
    <ng-container *ngIf="mode === 'price' && checked">
      <div class="pos-check"><b>{{ checked.name }}</b><span class="big">{{ checked.price | number:'1.2-2' }}</span><small>VAT {{ checked.vat }}% · {{ checked.barcode }}</small>
        <small *ngIf="checked.on_hand !== null && checked.on_hand !== undefined">In stock: {{ checked.on_hand }}</small></div>
    </ng-container>
  </section>
</div>`,
})
export class PosHandheldComponent implements OnInit, OnDestroy {
  c!: ZaClient; stores: any[] = []; store = 0; mode = 'count'; code = ''; err = ''; msg = ''; busy = false;
  counted: any[] = []; transfers: any[] = []; doc: any = null; got: Record<number, number> = {}; checked: any = null; private reg = 0;
  ticket: any = null; warranty: any = null;   // v1.99.0
  constructor(private api: ZaApiService, private host: ElementRef<HTMLElement>) {}
  async ngOnInit(): Promise<void> {
    this.c = this.api.for('zeo-pos');
    try { document.body.appendChild(this.host.nativeElement); } catch { /* keep it */ }
    try { this.store = +(localStorage.getItem('zeo-hh-store') || 0); this.reg = +(localStorage.getItem('zeo-pos-register') || 0); } catch { /* none */ }
    await this.loadStore();
  }
  ngOnDestroy(): void { try { this.host.nativeElement.remove(); } catch { /* gone */ } }
  async loadStore(): Promise<void> {
    try { localStorage.setItem('zeo-hh-store', String(this.store)); } catch { /* per device */ }
    try { const r: any = await this.c.get('pos/handheld/', { store: this.store || '' }); this.stores = r.stores || []; this.transfers = r.transfers || []; this.err = ''; }
    catch (e: any) { this.err = ZaApiService.error(e); }
  }
  async scan(): Promise<void> {
    const code = this.code.trim(); this.code = ''; if (!code) return; this.msg = ''; this.err = '';
    if (this.mode === 'tickets') {   // v1.99.0 the ticket's QR code at the door – admitted once
      try { this.ticket = await this.c.post('pos/ticket_check/', { register: this.reg, code }); }
      catch (e: any) { this.ticket = { ok: false, code, error: ZaApiService.error(e) }; try { navigator.vibrate?.([80, 60, 80]); } catch { /* none */ } }
      return;
    }
    if (this.mode === 'warranty') {
      try { this.warranty = await this.c.get('pos/warranty/', { serial: code }); } catch (e: any) { this.warranty = null; this.err = ZaApiService.error(e); }
      return;
    }
    if (this.mode === 'receive') {
      if (!this.doc) { this.err = 'Choose the transfer first.'; return; }
      const l = this.doc.lines.find((x: any) => x.barcode === code || (x.code || '').toUpperCase() === code.toUpperCase());
      if (!l) { this.err = `${code} is not on ${this.doc.number}.`; return; }
      if ((this.got[l.line] || 0) >= l.left) { this.err = `${l.item}: all ${l.left} received already.`; return; }
      this.got[l.line] = (this.got[l.line] || 0) + 1; return;
    }
    try {
      const x: any = await this.c.get('pos/pricecheck/', { register: this.reg, code });
      if (this.mode === 'price') { this.checked = x; return; }
      const l = this.counted.find(y => y.product === x.id);
      if (l) l.counted = (+l.counted || 0) + 1; else this.counted.unshift({ product: x.id, name: x.name, barcode: x.barcode, counted: 1 });
    } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  pick(d: any): void { this.doc = d; this.got = {}; }
  async postCount(): Promise<void> {
    this.busy = true;
    try { const r: any = await this.c.post('pos/hh_count/', { store: this.store, lines: this.counted.map(l => ({ product: l.product, counted: +l.counted || 0 })) });
      this.msg = `Stock count ${r.number} posted in Inventory.`; this.counted = []; }
    catch (e: any) { this.err = ZaApiService.error(e); } finally { this.busy = false; }
  }
  async postReceive(): Promise<void> {
    this.busy = true;
    try { const r: any = await this.c.post('pos/hh_receive/', { doc: this.doc.id, qtys: this.got }); this.msg = `${this.doc.number} received ${r.number || ''}.`; this.doc = null; this.got = {}; await this.loadStore(); }
    catch (e: any) { this.err = ZaApiService.error(e); } finally { this.busy = false; }
  }
}
