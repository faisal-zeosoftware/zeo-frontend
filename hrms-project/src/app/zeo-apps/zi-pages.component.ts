/** v1.75.0 Inventory screens that are not a plain register: scan, labels and printed documents, opening stock from Excel. */
import { Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ZaApiService, ZaClient } from './za-api.service';
import { ZImportCheckComponent } from '../shared-ui/z-import-check';   // v1.79.1 the Test result of every upload

@Component({
  selector: 'app-zi-scan',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">Scan</h1>
    <p class="ex-desc">Camera app, USB / Bluetooth scanner or type the code: an item, a carton barcode, a lot, a serial number, a bin or a GS1 code.</p></div></div></div>
  <div class="com_list mt-4" style="max-width:720px">
    <div class="hs-card">
      <div class="ex-form">
        <label class="wide">Code<input #c [(ngModel)]="code" (keyup.enter)="go()" placeholder="Scan here" autofocus data-zi-code></label>
        <label>Warehouse<select [(ngModel)]="wh"><option [ngValue]="null">All</option><option *ngFor="let w of whs" [ngValue]="w.id">{{ w.label }}</option></select></label>
      </div>
      <div class="hs-acts" style="margin-top:8px"><button type="button" class="ex-btn primary" (click)="go()">Look up</button></div>
    </div>
    <p class="hs-note err" *ngIf="msg">{{ msg }}</p>
    <div class="hs-card" *ngIf="r" data-zi-result>
      <h3>{{ r.kind === 'bin' ? 'Bin ' + r.bin.code : r.item.number + ' ' + r.item.name }}</h3>
      <ng-container *ngIf="r.kind !== 'bin'">
        <table class="hs-table"><tr><th>Found as</th><td>{{ r.kind }}</td></tr>
          <tr *ngIf="r.factor !== 1"><th>Package</th><td>1 {{ r.unit }} = {{ r.factor }} {{ r.item.unit }}</td></tr>
          <tr *ngIf="r.lot"><th>Lot</th><td>{{ r.lot }}</td></tr><tr *ngIf="r.serial"><th>Serial</th><td>{{ r.serial }}</td></tr>
          <tr *ngIf="r.expiry"><th>Expiry</th><td>{{ r.expiry | date:'dd/MM/yyyy' }}</td></tr>
          <tr><th>On hand</th><td>{{ r.on_hand }} {{ r.item.unit }} <span class="hs-muted" *ngIf="r.packages && r.packages.includes('+')">({{ r.packages }})</span></td></tr></table>
      </ng-container>
      <table class="hs-table" *ngIf="r.kind === 'bin'"><tr><th>Item</th><th>Lot</th><th>Quantity</th></tr>
        <tr *ngFor="let x of r.stock"><td>{{ x.item }}</td><td>{{ x.lot }}</td><td class="num">{{ x.qty }}</td></tr></table>
    </div>
    <div class="hs-card"><h3>Labels and printed documents</h3>
      <div class="ex-form">
        <label>Print<select [(ngModel)]="lkind"><option value="item">Item labels</option><option value="bin">Bin labels</option><option value="doc">Labels of a receipt (one per unit)</option>
          <option value="note">Printed document (delivery note, GRN, transfer, count sheet …)</option></select></label>
        <label>{{ lkind === 'item' ? 'Items' : lkind === 'bin' ? 'Bins' : 'Document' }}
          <select [(ngModel)]="lid"><option *ngFor="let o of opts()" [ngValue]="o.id">{{ o.label }}</option></select></label>
        <label *ngIf="lkind !== 'note'">Size<select [(ngModel)]="size"><option value="small">Small 50×25</option><option value="medium">Medium 70×35</option><option value="large">Large 100×50</option></select></label>
      </div>
      <div class="hs-acts" style="margin-top:8px"><button type="button" class="ex-btn" [disabled]="!lid" (click)="print()" data-zi-print>Open the PDF</button></div>
    </div>
  </div>
</div></div>`,
})
export class ZiScanComponent implements OnInit {
  api!: ZaClient;
  code = ''; wh: number | null = null; whs: any[] = []; r: any = null; msg = '';
  lkind = 'item'; lid: number | null = null; size = 'medium';
  items: any[] = []; bins: any[] = []; docs: any[] = [];
  constructor(private za: ZaApiService) {}
  async ngOnInit(): Promise<void> {
    this.api = this.za.for('zeo-inventory');
    try {
      [this.whs, this.items, this.bins, this.docs] = await Promise.all([this.api.options('warehouses'), this.api.options('items'), this.api.options('bins'), this.api.options('docs')]);
    } catch (e) { this.msg = ZaApiService.error(e); }
  }
  opts(): any[] { return this.lkind === 'item' ? this.items : this.lkind === 'bin' ? this.bins : this.docs; }
  async go(): Promise<void> {
    this.msg = ''; this.r = null;
    if (!this.code.trim()) return;
    try { this.r = await this.api.get('scan/', { code: this.code.trim(), ...(this.wh ? { warehouse: this.wh } : {}) }); }
    catch (e) { this.msg = ZaApiService.error(e); try { new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=').play(); } catch { /* no sound */ } }
    this.code = '';
  }
  async print(): Promise<void> {
    if (!this.lid) return;
    try {
      const b = this.lkind === 'note' ? await this.api.blob(`doc/${this.lid}/note.pdf`) : await this.api.blob('labels/', { kind: this.lkind, ids: this.lid, size: this.size });
      window.open(URL.createObjectURL(b), '_blank');
    } catch (e) { this.msg = ZaApiService.error(e); }
  }
}

@Component({
  selector: 'app-zi-import',
  standalone: true,
  imports: [ZImportCheckComponent, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">Opening stock from Excel</h1>
    <p class="ex-desc">First row: Item, Quantity, Unit cost (and Lot, Serial, Expiry dd/mm/yyyy, Bin when used). Check first – nothing is made while a row has an error.</p></div></div></div>
  <div class="com_list mt-4" style="max-width:900px">
    <div class="hs-card"><div class="ex-form">
      <label>Warehouse<select [(ngModel)]="wh"><option *ngFor="let w of whs" [ngValue]="w.id">{{ w.label }}</option></select></label>
      <label>Date<input type="date" [(ngModel)]="date"></label>
      <label class="wide">Excel file<input type="file" accept=".xlsx" (change)="pick($event)" data-zi-file></label></div>
      <div class="hs-acts" style="margin-top:8px"><button type="button" class="ex-btn" [disabled]="!file || !wh" (click)="send(false)">Check</button>
        <button type="button" class="ex-btn primary" [disabled]="!file || !wh || !res || res.errors.length" (click)="send(true)">Make the opening stock document</button></div></div>
    <p class="hs-note err" *ngIf="msg">{{ msg }}</p><p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
    <div class="hs-card" *ngIf="res">
        <z-import-check [result]="res" [file]="file" [table]="false" what="rows"></z-import-check><h3>{{ res.count }} rows · {{ res.errors.length }} with errors</h3>
      <table class="hs-table"><tr><th>Row</th><th>Item</th><th>Quantity</th><th>Unit cost</th><th>Lot / serial</th><th>Expiry</th><th>Bin</th><th>Error</th></tr>
        <tr *ngFor="let x of res.rows" [class.err]="x.error"><td>{{ x.row }}</td><td>{{ x.item }}</td><td class="num">{{ x.qty }}</td><td class="num">{{ x.unit_cost }}</td>
          <td>{{ x.lot || x.serial }}</td><td>{{ x.expiry }}</td><td>{{ x.bin }}</td><td class="hs-err">{{ x.error }}</td></tr></table></div>
  </div>
</div></div>`,
})
export class ZiImportComponent implements OnInit {
  api!: ZaClient; whs: any[] = []; wh: number | null = null; date = new Date().toISOString().slice(0, 10); file: File | null = null; res: any = null; msg = ''; ok = '';
  constructor(private za: ZaApiService, private router: Router) {}
  async ngOnInit(): Promise<void> { this.api = this.za.for('zeo-inventory'); try { this.whs = await this.api.options('warehouses'); } catch (e) { this.msg = ZaApiService.error(e); } }
  pick(e: any): void { this.file = e.target.files?.[0] || null; this.res = null; }
  async send(commit: boolean): Promise<void> {
    if (!this.file || !this.wh) return;
    this.msg = ''; this.ok = '';
    const fd = new FormData(); fd.append('file', this.file); fd.append('warehouse', String(this.wh)); fd.append('date', this.date); fd.append('commit', commit ? '1' : '0');
    try {
      this.res = await this.api.post('import/opening/', fd);
      if (this.res.committed) { this.ok = `${this.res.number} made as a draft – check and post it.`; this.router.navigateByUrl(`/main-sidebar/zeo-inventory/r/doc/${this.res.doc}`); }
    } catch (e) { this.msg = ZaApiService.error(e); }
  }
}
