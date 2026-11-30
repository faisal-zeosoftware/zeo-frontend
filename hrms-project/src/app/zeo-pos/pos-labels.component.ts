/** v1.94.0 ZEO POS – shelf labels of a store: name in English and Arabic, the store price with VAT, the unit and the barcode.
 *  v1.98.0 barcode labels: the items chosen, a goods receipt (one label per unit, with lot and expiry) or the items whose price changed;
 *  copies per label; roll sizes or the A4 sheet; printed straight to a label printer (ZPL / TSPL / ESC-POS) through the store hub or by
 *  Bluetooth, or through the browser; in-store EAN-13 barcodes for the items without one. */
import { AfterViewChecked, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ZaApiService, ZaClient } from '../zeo-apps/za-api.service';
import { btName, btPair, btSupported, drawLabel, printLabels } from './pos-print';

@Component({
  selector: 'app-pos-labels',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><h1 class="page-title">Barcode labels · {{ data?.store }}</h1>
    <button type="button" class="ex-btn primary" (click)="print()" [disabled]="busy || !labels.length" data-lbl-print>Print {{ total }} labels</button></div>
  <p class="hs-note err" *ngIf="err">{{ err }}</p><p class="hs-note" *ngIf="msg">{{ msg }}</p>
  <div class="lbl-bar">
    <label>Store <select [(ngModel)]="store" (change)="load()"><option *ngFor="let s of data?.stores || []" [ngValue]="s.id">{{ s.name }}</option></select></label>
    <label>Goods receipt <input [(ngModel)]="doc" placeholder="GRN number" (keyup.enter)="fromDoc()" data-lbl-doc><button type="button" class="ex-btn" (click)="fromDoc()">Load</button></label>
    <button type="button" class="ex-btn" (click)="changed()" data-lbl-changed>Price changed</button>
    <label>Add item <input [(ngModel)]="q" placeholder="name, barcode or code" (keyup.enter)="find()" data-lbl-q></label>
  </div>
  <div class="lbl-found" *ngIf="found.length"><button type="button" class="ex-btn" *ngFor="let f of found" (click)="addItem(f)">{{ f.name }} <small>{{ f.barcode || 'no barcode' }}</small></button></div>
  <div class="lbl-bar">
    <label>Printer <select [(ngModel)]="cfg.route" (change)="remember()" data-lbl-route>
      <option value="browser">Browser print (driver)</option><option value="escpos">Network label printer (store hub)</option><option value="bt">Bluetooth label printer</option></select></label>
    <label *ngIf="cfg.route === 'escpos'">Address <input [(ngModel)]="cfg.address" (change)="remember()" placeholder="192.168.1.60" style="width:130px"></label>
    <label *ngIf="cfg.route !== 'browser'">Language <select [(ngModel)]="cfg.lang" (change)="remember()" data-lbl-lang><option value="zpl">ZPL (Zebra)</option><option value="tspl">TSPL (TSC, Xprinter)</option><option value="escpos">ESC/POS</option></select></label>
    <label>Size <select [(ngModel)]="cfg.size" (change)="remember(); drawn = false" data-lbl-size><option *ngFor="let s of sizes" [value]="s[0]">{{ s[1] }}</option></select></label>
    <label *ngIf="cfg.route !== 'browser'">Resolution <select [(ngModel)]="cfg.dpi" (change)="remember(); drawn = false"><option [ngValue]="203">203 dpi</option><option [ngValue]="300">300 dpi</option></select></label>
    <button type="button" class="ex-btn" *ngIf="cfg.route === 'bt'" (click)="pair()" [disabled]="!btOk">Pair {{ bt || 'Bluetooth printer' }}</button>
    <button type="button" class="ex-btn" *ngIf="missing" (click)="makeBarcodes()" data-lbl-make>Make barcodes for {{ missing }} items</button>
  </div>
  <table class="lbl-t" *ngIf="labels.length"><tr><th>Item</th><th>Barcode</th><th>Lot / expiry</th><th>Price</th><th>Copies</th><th></th></tr>
    <tr *ngFor="let l of labels; let i = index"><td>{{ l.name }}<br><small dir="rtl">{{ l.name_ar }}</small></td><td>{{ l.barcode || '—' }}</td>
      <td>{{ l.lot }} {{ l.expiry }}</td><td>{{ data?.currency }} {{ l.price | number:'1.2-2' }}</td>
      <td><input type="number" min="1" max="999" [(ngModel)]="l.copies" style="width:70px" [attr.data-lbl-copies]="i"></td><td><button type="button" class="ex-btn" (click)="labels.splice(i, 1); drawn = false">✕</button></td></tr></table>
  <h3 *ngIf="labels.length">Preview</h3>
  <div class="lbls" id="pos-labels" [class.a4]="cfg.size === 'a4'" [style.--w]="w + 'mm'" [style.--h]="h + 'mm'">
    <ng-container *ngFor="let l of labels; let i = index"><img class="lbl" *ngFor="let n of copiesOf(l)" [src]="img[i]" alt="" [attr.data-lbl]="i"></ng-container>
  </div>
</div></div>`,
  styles: [`.lbl-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:8px 0}.lbl-bar label{display:flex;gap:6px;align-items:center}
    .lbl-found{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.lbl-t{width:100%;border-collapse:collapse;margin:8px 0}.lbl-t td,.lbl-t th{border-bottom:1px solid #ddd;padding:4px;text-align:left}
    .lbls{display:flex;flex-wrap:wrap;gap:2mm}.lbl{width:var(--w);height:var(--h);border:1px dashed #bbb;box-sizing:border-box;image-rendering:pixelated}
    .lbls.a4{display:grid;grid-template-columns:repeat(3,63.5mm);gap:0 2.5mm}
    @media print{body *{visibility:hidden}#pos-labels,#pos-labels *{visibility:visible}#pos-labels{position:absolute;left:0;top:0;gap:0}.lbl{border:0;break-inside:avoid;page-break-inside:avoid}}`],
})
export class PosLabelsComponent implements OnInit, AfterViewChecked {
  c!: ZaClient; data: any = null; err = ''; msg = ''; busy = false; drawn = false;
  labels: any[] = []; img: string[] = []; found: any[] = []; q = ''; doc = ''; store: number | null = null;
  cfg: any = { route: 'browser', address: '', lang: 'zpl', size: '50x25', dpi: 203 };
  bt = btName();
  constructor(private api: ZaApiService, private route: ActivatedRoute) {}
  get btOk(): boolean { return btSupported(); }
  get sizes(): any[] { return this.data?.sizes || [['a4', 'A4 sheet'], ['50x25', '50 x 25 mm']]; }
  get w(): number { return this.cfg.size === 'a4' ? 63.5 : +this.cfg.size.split('x')[0]; }
  get h(): number { return this.cfg.size === 'a4' ? 38.1 : +this.cfg.size.split('x')[1]; }
  get total(): number { return this.labels.reduce((s, l) => s + Math.max(1, +l.copies || 1), 0); }
  get missing(): number { return this.labels.filter(l => !l.barcode).length; }
  copiesOf(l: any): number[] { return Array.from({ length: Math.min(50, Math.max(1, +l.copies || 1)) }, (_, i) => i); }

  async ngOnInit(): Promise<void> {
    this.c = this.api.for('zeo-pos');
    const q = this.route.snapshot.queryParamMap;
    this.store = q.get('store') ? +q.get('store')! : null;
    await this.load({ items: q.get('items') || '', doc: q.get('doc') || '', changed: q.get('changed') || '' });
  }
  async load(extra: any = {}): Promise<void> {
    this.err = ''; this.msg = '';
    try {
      const d = await this.c.get<any>('pos/labels/', { store: this.store, ...extra });
      const keep = this.data && d.store_id === this.data.store_id ? this.labels : [];
      this.data = d; this.store = d.store_id;
      this.labels = [...keep, ...(d.labels || [])]; this.drawn = false;
      let saved: any = null; try { saved = JSON.parse(localStorage.getItem('zeo-pos-label-printer') || 'null'); } catch { /* none */ }
      const reg = (d.registers || []).find((r: any) => r.route !== 'browser') || (d.registers || [])[0];
      this.cfg = saved || (reg ? { route: reg.route, address: reg.address, lang: reg.lang, size: reg.size, dpi: reg.dpi } : this.cfg);
      if (!saved && reg?.size) this.cfg.size = reg.size;
      this.hub = reg?.hub || '';
      if (extra.doc || extra.changed) this.msg = `${(d.labels || []).length} items loaded.`;
    } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  hub = '';
  fromDoc(): void { if (this.doc.trim()) this.load({ doc: this.doc.trim() }); }
  changed(): void { this.load({ changed: '1' }); }
  async find(): Promise<void> { if (!this.q.trim()) return; try { this.found = (await this.c.get<any>('pos/labels/', { store: this.store, q: this.q.trim() })).found || []; } catch (e: any) { this.err = ZaApiService.error(e); } }
  addItem(f: any): void { this.found = []; this.q = ''; this.load({ items: String(f.id) }); }
  remember(): void { try { localStorage.setItem('zeo-pos-label-printer', JSON.stringify(this.cfg)); } catch { /* per device */ } this.drawn = false; }
  async pair(): Promise<void> { try { this.bt = await btPair(); } catch (e: any) { if (e?.name !== 'NotFoundError') this.err = e?.message || String(e); } }

  async makeBarcodes(): Promise<void> {
    try {
      const made = (await this.c.post<any>('pos/barcodes/', { products: this.labels.filter(l => !l.barcode).map(l => l.product) })).made || {};
      for (const l of this.labels) if (made[l.product]) l.barcode = made[l.product];
      this.msg = `${Object.keys(made).length} in-store barcodes made and saved on the items.`; this.drawn = false;
    } catch (e: any) { this.err = ZaApiService.error(e); }
  }

  ngAfterViewChecked(): void {
    if (this.drawn || !this.data) return;
    this.drawn = true;
    const dpmm = this.cfg.route === 'browser' ? 12 : (this.cfg.dpi >= 300 ? 12 : 8);
    setTimeout(() => { this.img = this.labels.map(l => drawLabel(l, this.w, this.h, dpmm, this.data?.currency || 'AED').toDataURL('image/png')); });
  }

  async print(): Promise<void> {
    this.err = ''; this.msg = '';
    for (const l of this.labels) l.copies = Math.max(1, Math.min(999, Math.round(+l.copies || 1)));
    if (this.cfg.route === 'browser' || this.cfg.size === 'a4') { this.browser(); return this.done(); }
    this.busy = true;
    try {
      const n = await printLabels({ route: this.cfg.route, address: this.cfg.address, hub: this.hub, lang: this.cfg.lang, size: this.cfg.size, dpi: +this.cfg.dpi },
                                  this.labels, this.data?.currency || 'AED');
      this.msg = `${n} labels sent to the printer.`; await this.done();
    } catch (e: any) { this.err = `Label printer: ${e?.message || e} – use the browser print instead.`; }
    finally { this.busy = false; }
  }
  private browser(): void {
    const st = document.createElement('style');
    st.textContent = this.cfg.size === 'a4' ? '@page{size:A4;margin:12mm 8mm}' : `@page{size:${this.w}mm ${this.h}mm;margin:0}#pos-labels{display:block!important}.lbl{display:block;margin:0}`;
    document.head.appendChild(st); window.print(); setTimeout(() => st.remove(), 2000);
  }
  private async done(): Promise<void> {
    if (!this.store) return;
    try { await this.c.post('pos/labels_done/', { store: this.store, products: this.labels.map(l => l.product) }); } catch { /* only the "price changed" list */ }
  }
}
