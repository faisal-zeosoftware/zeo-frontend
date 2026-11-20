import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import * as QRCode from 'qrcode';
import { ZListDirective } from '../shared-ui/z-list.directive';
import { ZImportButtonComponent } from '../shared-ui/z-import-button.component';   // v1.67.17
import { zConfirm } from '../shared-ui/z-confirm';
import { PRIORITY_CLASS, STAGE_CLASS, ZP_BASE, ZpApiService, day, money, slaText, when } from './zp-api.service';
import { ZImportCheckComponent } from '../shared-ui/z-import-check';   // v1.79.1 the Test result of every upload

/** v1.67.13 (service) – customer sites, customer equipment (QR labels, import), equipment categories, AMC types and
 *  industry packs of Projects. */

const WARRANTY: Record<string, string> = { in_warranty: 'In warranty', expiring: 'Warranty ends in 30 days', expired: 'Warranty ended', none: 'No warranty' };
const WCLASS: Record<string, string> = { in_warranty: 'sla-ok', expiring: 'sla-at_risk', expired: 'sla-breached', none: '' };

// ================================================================== site form
@Component({
  selector: 'app-zp-site-form',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="ex-back" (click)="closed.emit()">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(780px,100%)" data-zp-site-form>
    <header><h2>{{ s?.id ? 'Edit site ' + s.name : 'New site' }}</h2><button type="button" (click)="closed.emit()" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="err">{{ err }}</p>
      <div class="ex-form">
        <label>Customer *<select [(ngModel)]="f.customer" [disabled]="!!s?.id || !!customerId" name="customer">
          <option [ngValue]="null">–</option><option *ngFor="let c of lk.customers || []" [ngValue]="c.id">{{ c.name }}</option></select></label>
        <label>Site name *<input [(ngModel)]="f.name" maxlength="150" name="name"></label>
        <label>Site type<select [(ngModel)]="f.site_type" name="site_type"><option *ngFor="let t of sv.site_types || []" [ngValue]="t.value">{{ t.label }}</option></select></label>
        <label>Branch<select [(ngModel)]="f.branch" name="branch"><option [ngValue]="null">Customer's branch</option>
          <option *ngFor="let b of lk.branches || []" [ngValue]="b.id">{{ b.name }}</option></select></label>
        <label class="wide">Address<input [(ngModel)]="f.address" name="address"></label>
        <label>Area<input [(ngModel)]="f.area" name="area"></label>
        <label>City<input [(ngModel)]="f.city" name="city"></label>
        <label>Emirate / state<input [(ngModel)]="f.emirate" name="emirate"></label>
        <label>Country<input [(ngModel)]="f.country" name="country" placeholder="Empty = the customer's country"></label>
        <label>GPS latitude<input [(ngModel)]="f.latitude" name="latitude" inputmode="decimal" placeholder="25.080123"></label>
        <label>GPS longitude<input [(ngModel)]="f.longitude" name="longitude" inputmode="decimal" placeholder="55.140456"></label>
        <label>Site contact<select [(ngModel)]="f.contact" name="contact"><option [ngValue]="null">–</option>
          <option *ngFor="let p of contacts" [ngValue]="p.id">{{ p.name }}</option></select></label>
        <label>Contact name (if not a customer contact)<input [(ngModel)]="f.contact_name" name="contact_name"></label>
        <label>Contact phone<input [(ngModel)]="f.contact_phone" name="contact_phone"></label>
        <label>Working hours<input [(ngModel)]="f.working_hours" name="working_hours" placeholder="When technicians may visit"></label>
        <label>Default team<select [(ngModel)]="f.default_team" name="default_team"><option [ngValue]="null">–</option>
          <option *ngFor="let t of lk.teams || []" [ngValue]="t.id">{{ t.name }}</option></select></label>
        <label>Default technician<select [(ngModel)]="f.default_technician" name="default_technician"><option [ngValue]="null">–</option>
          <option *ngFor="let e of lk.employees || []" [ngValue]="e.id">{{ e.name }} ({{ e.code }})</option></select></label>
        <label class="wide">Access notes<textarea [(ngModel)]="f.access_notes" rows="2" name="access_notes" placeholder="Gate pass, parking, permits needed"></textarea></label>
        <label class="ck" *ngIf="s?.id"><input type="checkbox" [(ngModel)]="f.is_active" name="is_active"> Active</label>
      </div>
    </div>
    <footer><button type="button" class="ex-btn" (click)="closed.emit()">Cancel</button>
      <button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-zp-save>Save</button></footer>
  </div>
</div>`,
})
export class ZpSiteFormComponent implements OnInit {
  @Input() s: any = null;
  @Input() customerId: number | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<any>();
  lk: any = {};
  sv: any = {};
  contacts: any[] = [];
  f: any = {};
  err = '';
  busy = false;
  constructor(private api: ZpApiService) {}

  async ngOnInit(): Promise<void> {
    this.lk = await this.api.lookups().catch(() => ({}));
    this.sv = this.lk.service || {};
    const s = this.s || {};
    this.f = { customer: s.customer || this.customerId || null, name: s.name || '', site_type: s.site_type || 'office', branch: s.branch || null,
               address: s.address || '', area: s.area || '', city: s.city || '', emirate: s.emirate || '', country: s.country || '',
               latitude: s.latitude ?? '', longitude: s.longitude ?? '', contact: s.contact || null, contact_name: s.contact ? '' : (s.contact_name || ''),
               contact_phone: s.contact_phone || '', working_hours: s.working_hours || '', default_team: s.default_team || null,
               default_technician: s.default_technician?.id || null, access_notes: s.access_notes || '', is_active: s.is_active !== false };
    if (this.f.customer) {
      const c = await this.api.get(`customers/${this.f.customer}/`).catch(() => null);
      this.contacts = c?.contact_list || [];
    }
  }

  async save(): Promise<void> {
    this.busy = true; this.err = '';
    try {
      const r = this.s?.id ? await this.api.patch(`sites/${this.s.id}/`, this.f) : await this.api.post('sites/', this.f);
      this.saved.emit(r);
    } catch (e) { this.err = ZpApiService.error(e); }
    this.busy = false;
  }
}

// ================================================================== sites list
@Component({
  selector: 'app-zp-sites',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZpSiteFormComponent, ZListDirective],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head">
        <div><h1 class="page-title">Sites</h1>
          <p class="ex-desc">Customer sites where service is given: address, GPS, access notes and working hours. Equipment and AMC coverage are per site.</p></div>
        <div class="ex-actions"><button type="button" class="ex-btn primary" *ngIf="rights.customer_add" (click)="editing = {}" data-z-new>+ New site</button></div>
      </div>
      <div class="zp-filters">
        <input type="search" [(ngModel)]="q" (ngModelChange)="soon()" placeholder="Search site, code, address, customer…" aria-label="Search">
        <select [(ngModel)]="customer" (ngModelChange)="load()" aria-label="Customer"><option [ngValue]="''">All customers</option>
          <option *ngFor="let c of lk.customers || []" [ngValue]="c.id">{{ c.name }}</option></select>
        <input [(ngModel)]="emirate" (ngModelChange)="soon()" placeholder="Emirate" aria-label="Emirate" style="max-width:150px">
        <select [(ngModel)]="active" (ngModelChange)="load()" aria-label="Active" data-zl-active><option value="1">Active</option><option value="0">Inactive</option><option value="">All</option></select>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>
      <div class="zp-scroll"><table class="zp-table zl-zp">
        <thead><tr><th>Site</th><th>Code</th><th>Customer</th><th>Type</th><th>City</th><th>Emirate</th><th class="r">Equipment</th><th>Active AMC</th><th>Status</th><th>Action</th></tr></thead>
        <tbody><tr *ngFor="let s of rows">
          <td><b>{{ s.name }}</b><div class="zp-muted" *ngIf="s.address">{{ s.address }}</div></td><td><span class="zp-code">{{ s.code }}</span></td>
          <td class="click" (click)="go(['customers', s.customer])">{{ s.customer_name }}</td><td><span data-translate>{{ s.site_type_label }}</span></td><td>{{ s.city }}</td><td>{{ s.emirate }}</td>
          <td class="r click" (click)="go(['equipment'], { site: s.id })">{{ s.equipment_count }}</td>
          <td>{{ (s.active_amc || []).join(', ') || '–' }}</td><td><span data-translate>{{ s.is_active ? 'Active' : 'Inactive' }}</span></td>
          <td><div class="zp-acts">
            <a class="ex-btn sm" *ngIf="s.map_url" [href]="s.map_url" target="_blank" rel="noopener">Map</a>
            <button type="button" class="ex-btn sm" *ngIf="rights.customer_change" (click)="editing = s">Edit</button>
            <button type="button" class="ex-btn sm danger" *ngIf="rights.customer_change && !s.in_use" (click)="remove(s)">Delete</button>
            <button type="button" class="ex-btn sm" *ngIf="rights.customer_change && s.in_use && s.is_active" (click)="remove(s)" data-zl="inact">Make inactive</button>
          </div></td>
        </tr></tbody>
      </table></div>
      <p class="zp-empty" *ngIf="!rows.length && !loading">No sites yet. Add the places where you give service to each customer.</p>
    </div>
  </div>
</div>
<app-zp-site-form *ngIf="editing" [s]="editing.id ? editing : null" (closed)="editing = null" (saved)="editing = null; load()"></app-zp-site-form>`,
})
export class ZpSitesComponent implements OnInit {
  rows: any[] = [];
  lk: any = {};
  rights: any = {};
  q = ''; customer: any = ''; emirate = ''; active = '1';
  loading = true; msg = ''; info = '';
  editing: any = null;
  private timer: any;
  constructor(private api: ZpApiService, private router: Router, private route: ActivatedRoute) {}

  async ngOnInit(): Promise<void> {
    this.lk = await this.api.lookups().catch(() => ({ rights: {} }));
    this.rights = this.lk.rights || {};
    const c = this.route.snapshot.queryParamMap.get('customer');
    if (c) this.customer = +c;
    await this.load();
  }
  soon(): void { clearTimeout(this.timer); this.timer = setTimeout(() => this.load(), 300); }
  async load(): Promise<void> {
    this.loading = true;
    try {
      const r = await this.api.get('sites/', { q: this.q, customer: this.customer, emirate: this.emirate, active: this.active, limit: 2000 });
      this.rows = r.results; this.msg = '';
    } catch (e) { this.msg = ZpApiService.error(e); }
    this.loading = false;
  }
  async remove(s: any): Promise<void> {
    if (!(await zConfirm(s.in_use ? `Make the site ${s.name} inactive? It has equipment or tickets, so it cannot be deleted.` : `Delete the site ${s.name}?`))) return;
    try { const r: any = await this.api.delete(`sites/${s.id}/`); this.info = r?.deactivated ? `${s.name} is in use – made inactive.` : `${s.name} deleted.`; await this.load(); }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  go(path: any[], q?: any): void { this.router.navigate([ZP_BASE, ...path], q ? { queryParams: q } : {}); }
}

// ================================================================== equipment form
@Component({
  selector: 'app-zp-equipment-form',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="ex-back" (click)="closed.emit()">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(820px,100%)" data-zp-equipment-form>
    <header><h2>{{ e?.id ? 'Edit ' + e.number + ' ' + e.name : 'New equipment' }}</h2><button type="button" (click)="closed.emit()" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="err">{{ err }}</p>
      <div class="ex-form">
        <label>Customer *<select [(ngModel)]="customer" (ngModelChange)="loadSites()" name="customer" [disabled]="!!e?.id">
          <option [ngValue]="null">–</option><option *ngFor="let c of lk.customers || []" [ngValue]="c.id">{{ c.name }}</option></select></label>
        <label>Site *<select [(ngModel)]="f.site" name="site"><option [ngValue]="null">–</option>
          <option *ngFor="let s of sites" [ngValue]="s.id">{{ s.name }} ({{ s.code }})</option></select></label>
        <label>Category *<select [(ngModel)]="f.category" name="category"><option [ngValue]="null">–</option>
          <option *ngFor="let c of sv.equipment_categories || []" [ngValue]="c.id">{{ c.name }}</option></select></label>
        <label>Name / tag *<input [(ngModel)]="f.name" maxlength="150" name="name" placeholder="AHU-03 Roof"></label>
        <label>Make<input [(ngModel)]="f.make" name="make"></label>
        <label>Model<input [(ngModel)]="f.model_no" name="model_no"></label>
        <label>Serial no.<input [(ngModel)]="f.serial_no" name="serial_no"></label>
        <label>Location in site<input [(ngModel)]="f.location_in_site" name="location_in_site" placeholder="Floor, room, roof"></label>
        <label>Install date<input type="date" [(ngModel)]="f.install_date" name="install_date"></label>
        <label class="ck"><input type="checkbox" [(ngModel)]="f.supplied_by_us" name="supplied_by_us"> Supplied by us</label>
        <label>Warranty start<input type="date" [(ngModel)]="f.warranty_start" name="warranty_start"></label>
        <label>Warranty end<input type="date" [(ngModel)]="f.warranty_end" name="warranty_end"></label>
        <label>Warranty by<input [(ngModel)]="f.warranty_by" name="warranty_by" placeholder="Manufacturer, us, installer"></label>
        <label>Capacity<input [(ngModel)]="f.capacity" name="capacity" inputmode="decimal"></label>
        <label>Unit<input [(ngModel)]="f.capacity_unit" name="capacity_unit" placeholder="TR, kVA, kW"></label>
        <label>Status<select [(ngModel)]="f.status" name="status"><option *ngFor="let s of sv.equipment_status || []" [ngValue]="s.value">{{ s.label }}</option></select></label>
        <ng-container *ngIf="extraFields().length">
          <div class="zp-section">Fields of {{ catName() }}</div>
          <label *ngFor="let x of extraFields()">{{ x.label }}
            <select *ngIf="x.type === 'choice'" [(ngModel)]="f.extra[x.key]" [name]="'x_' + x.key"><option [ngValue]="''">–</option>
              <option *ngFor="let o of x.options" [ngValue]="o">{{ o }}</option></select>
            <select *ngIf="x.type === 'yes_no'" [(ngModel)]="f.extra[x.key]" [name]="'x_' + x.key"><option [ngValue]="''">–</option>
              <option value="yes">Yes</option><option value="no">No</option></select>
            <input *ngIf="x.type === 'date'" type="date" [(ngModel)]="f.extra[x.key]" [name]="'x_' + x.key">
            <input *ngIf="x.type === 'number' || x.type === 'text'" [(ngModel)]="f.extra[x.key]" [name]="'x_' + x.key" [attr.inputmode]="x.type === 'number' ? 'decimal' : null">
          </label>
        </ng-container>
        <label class="wide">Notes<textarea [(ngModel)]="f.notes" rows="2" name="notes"></textarea></label>
        <label class="wide">Photos and documents<input type="file" multiple (change)="files = $any($event.target).files"></label>
        <label class="ck" *ngIf="e?.id"><input type="checkbox" [(ngModel)]="f.is_active" name="is_active"> Active</label>
      </div>
    </div>
    <footer><button type="button" class="ex-btn" (click)="closed.emit()">Cancel</button>
      <button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-zp-save>Save</button></footer>
  </div>
</div>`,
})
export class ZpEquipmentFormComponent implements OnInit {
  @Input() e: any = null;
  @Input() siteId: number | null = null;
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<any>();
  lk: any = {};
  sv: any = {};
  sites: any[] = [];
  customer: number | null = null;
  f: any = { extra: {} };
  files: FileList | null = null;
  err = '';
  busy = false;
  constructor(private api: ZpApiService) {}

  async ngOnInit(): Promise<void> {
    this.lk = await this.api.lookups().catch(() => ({}));
    this.sv = this.lk.service || {};
    const e = this.e || {};
    let site: any = null;
    if (!e.id && this.siteId) site = await this.api.get(`sites/${this.siteId}/`).catch(() => null);
    this.customer = e.customer || site?.customer || null;
    this.f = { site: e.site || this.siteId || null, category: e.category || null, name: e.name || '', make: e.make || '', model_no: e.model_no || '',
               serial_no: e.serial_no || '', location_in_site: e.location_in_site || '', install_date: e.install_date || '',
               supplied_by_us: !!e.supplied_by_us, warranty_start: e.warranty_start || '', warranty_end: e.warranty_end || '',
               warranty_by: e.warranty_by || '', capacity: e.capacity ?? '', capacity_unit: e.capacity_unit || '', status: e.status || 'in_service',
               notes: e.notes || '', is_active: e.is_active !== false, extra: { ...(e.extra || {}) } };
    await this.loadSites();
  }
  async loadSites(): Promise<void> {
    if (!this.customer) { this.sites = []; return; }
    const r = await this.api.get('sites/', { customer: this.customer, limit: 2000 }).catch(() => ({ results: [] }));
    this.sites = r.results;
    if (this.f.site && !this.sites.some(s => s.id === this.f.site)) this.f.site = null;
  }
  cat(): any { return (this.sv.equipment_categories || []).find((c: any) => c.id === this.f.category); }
  catName(): string { return this.cat()?.name || ''; }
  extraFields(): any[] { return this.cat()?.extra_fields || []; }

  async save(): Promise<void> {
    this.busy = true; this.err = '';
    try {
      const body = { ...this.f, extra: this.f.extra };
      const files = this.files ? Array.from(this.files) : [];
      const data = files.length ? ZpApiService.form(body, files) : body;
      const r = this.e?.id ? await this.api.patch(`equipment/${this.e.id}/`, data) : await this.api.post('equipment/', data);
      this.saved.emit(r);
    } catch (e) { this.err = ZpApiService.error(e); }
    this.busy = false;
  }
}

/** QR labels for the selected equipment: a print window with one label per unit (number, name, site, QR to the page). */
export async function printQrLabels(rows: any[]): Promise<void> {
  const base = `${window.location.origin}${ZP_BASE}/equipment/`;
  const labels: string[] = [];
  for (const r of rows) {
    const svg = await QRCode.toString(base + r.id, { type: 'svg', margin: 0, width: 110 });
    const esc = (s: any) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
    labels.push(`<div class="l"><div class="q">${svg}</div><div class="t"><b>${esc(r.number)}</b><div>${esc(r.name)}</div>`
      + `<small>${esc(r.customer_name)}<br>${esc(r.site_name)}${r.serial_no ? '<br>S/N ' + esc(r.serial_no) : ''}</small></div></div>`);
  }
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Equipment labels</title><style>
    body{font-family:Arial,sans-serif;margin:10mm}.g{display:grid;grid-template-columns:repeat(3,62mm);gap:4mm}
    .l{border:1px solid #999;border-radius:2mm;padding:3mm;display:flex;gap:3mm;align-items:center;break-inside:avoid;height:30mm}
    .q svg{width:24mm;height:24mm}.t{font-size:10pt;line-height:1.25}.t small{color:#444;font-size:8pt}
    @media print{body{margin:5mm}}</style></head><body><div class="g">${labels.join('')}</div>
    <script>window.onload=function(){window.print()}<\/script></body></html>`);
  w.document.close();
}

// ================================================================== equipment list
@Component({
  selector: 'app-zp-equipment',
  standalone: true,
  imports: [ZImportCheckComponent, ZQuickCreateDirective, CommonModule, FormsModule, ZpEquipmentFormComponent, ZListDirective],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head">
        <div><h1 class="page-title">Equipment</h1>
          <p class="ex-desc">Equipment the customers own at their sites, with warranty and AMC coverage. The company's own assets are in Asset Management.</p></div>
        <div class="ex-actions">
          <button type="button" class="ex-btn" *ngIf="selected.size" (click)="labels()" data-zp-qr>Print QR labels ({{ selected.size }})</button>
          <button type="button" class="ex-btn" *ngIf="rights.customer_add" (click)="importing = true" data-zp-import>Import</button>
          <button type="button" class="ex-btn primary" *ngIf="rights.customer_add" (click)="editing = {}" data-z-new>+ New equipment</button>
        </div>
      </div>
      <div class="zp-filters">
        <input type="search" [(ngModel)]="q" (ngModelChange)="soon()" placeholder="Search name, number, serial, make…" aria-label="Search">
        <select [(ngModel)]="customer" (ngModelChange)="load()" aria-label="Customer"><option [ngValue]="''">All customers</option>
          <option *ngFor="let c of lk.customers || []" [ngValue]="c.id">{{ c.name }}</option></select>
        <select [(ngModel)]="category" (ngModelChange)="load()" aria-label="Category"><option [ngValue]="''">All categories</option>
          <option *ngFor="let c of sv.equipment_categories || []" [ngValue]="c.id">{{ c.name }}</option></select>
        <select [(ngModel)]="status" (ngModelChange)="load()" aria-label="Status"><option [ngValue]="''">Any status</option>
          <option *ngFor="let s of sv.equipment_status || []" [ngValue]="s.value">{{ s.label }}</option></select>
        <select [(ngModel)]="warranty" (ngModelChange)="load()" aria-label="Warranty" data-zp-warranty><option value="">Any warranty</option>
          <option value="in_warranty">In warranty</option><option value="expiring">Ends in 30 days</option><option value="expired">Ended</option></select>
        <select [(ngModel)]="amc" (ngModelChange)="load()" aria-label="AMC"><option value="">AMC: any</option><option value="covered">Covered by an AMC</option><option value="not_covered">Not covered</option></select>
        <select [(ngModel)]="active" (ngModelChange)="load()" aria-label="Active" data-zl-active><option value="1">Active</option><option value="0">Inactive</option><option value="">All</option></select>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>
      <div class="zp-note" *ngIf="importing" data-zp-import-box>
        <b>Import equipment from a CSV file</b> (Excel: Save as CSV). Columns: customer, site, category, name, make, model_no, serial_no,
        location_in_site, install_date, warranty_start, warranty_end, warranty_by, capacity, capacity_unit, status. Customer, site and category by code or name; dates as yyyy-mm-dd.
        <div class="zp-acts" style="margin-top:8px">
          <button type="button" class="ex-btn sm" (click)="template()">Download template</button>
          <input type="file" accept=".csv,text/csv" (change)="readCsv($any($event.target).files)">
          <button type="button" class="ex-btn sm" *ngIf="csvRows?.length" (click)="runImport(false)" data-zp-test>Test</button>
          <button type="button" class="ex-btn sm primary" *ngIf="imp?.ok && !imp.applied" (click)="runImport(true)">Import {{ imp.ok }} rows</button>
          <button type="button" class="ex-btn sm" (click)="importing = false; imp = null">Close</button>
        </div>
        <div *ngIf="imp" style="margin-top:8px">
        <z-import-check [result]="imp" [file]="impFile" rowIs="data" [table]="false"></z-import-check>{{ imp.applied ? 'Imported' : 'Checked' }}: {{ imp.ok }} fine, {{ imp.failed }} with errors.
          <div *ngFor="let r of imp.rows" [hidden]="r.ok" class="zp-muted">Line {{ r.row + 1 }} of your file: {{ r.error }}</div></div>
      </div>
      <div class="zp-scroll"><table class="zp-table zl-zp">
        <thead><tr><th><input type="checkbox" [checked]="rows.length && selected.size === rows.length" (change)="all($any($event.target).checked)" aria-label="Select all"></th>
          <th>Equipment</th><th>Number</th><th>Customer</th><th>Site</th><th>Category</th><th>Make / model</th><th>Serial no.</th><th>Warranty</th><th>Status</th><th>Action</th></tr></thead>
        <tbody><tr *ngFor="let e of rows">
          <td><input type="checkbox" [checked]="selected.has(e.id)" (change)="pick(e.id, $any($event.target).checked)" [attr.aria-label]="'Select ' + e.name"></td>
          <td class="click" (click)="go(['equipment', e.id])"><b>{{ e.name }}</b><div class="zp-muted" *ngIf="e.location_in_site">{{ e.location_in_site }}</div></td>
          <td><span class="zp-code">{{ e.number }}</span></td><td>{{ e.customer_name }}</td><td>{{ e.site_name }}</td><td><span data-translate>{{ e.category_name }}</span></td>
          <td>{{ e.make }} {{ e.model_no }}</td><td>{{ e.serial_no }}</td>
          <td><span class="zp-b" [ngClass]="wc[e.warranty_state]" data-translate>{{ wt[e.warranty_state] }}</span><div class="zp-muted" *ngIf="e.warranty_end">{{ d(e.warranty_end) }}</div></td>
          <td><span data-translate>{{ e.status_label }}</span></td>
          <td><div class="zp-acts">
            <button type="button" class="ex-btn sm" *ngIf="rights.customer_change" (click)="editing = e">Edit</button>
            <button type="button" class="ex-btn sm danger" *ngIf="rights.customer_change" (click)="remove(e)">Delete</button>
          </div></td>
        </tr></tbody>
      </table></div>
      <p class="zp-empty" *ngIf="!rows.length && !loading">No equipment yet. Register the customers' units per site, or import them from a CSV file.</p>
    </div>
  </div>
</div>
<app-zp-equipment-form *ngIf="editing" [e]="editing.id ? editing : null" [siteId]="site ? +site : null" (closed)="editing = null" (saved)="editing = null; load()"></app-zp-equipment-form>`,
})
export class ZpEquipmentComponent implements OnInit {
  rows: any[] = [];
  lk: any = {}; sv: any = {}; rights: any = {};
  q = ''; customer: any = ''; category: any = ''; status: any = ''; warranty = ''; amc = ''; active = '1'; site: any = '';
  loading = true; msg = ''; info = '';
  editing: any = null;
  importing = false; imp: any = null; csvRows: any[] = [];
  selected = new Set<number>();
  wt = WARRANTY; wc = WCLASS;
  private timer: any;
  constructor(private api: ZpApiService, private router: Router, private route: ActivatedRoute) {}

  async ngOnInit(): Promise<void> {
    this.lk = await this.api.lookups().catch(() => ({ rights: {} }));
    this.sv = this.lk.service || {};
    this.rights = this.lk.rights || {};
    const p = this.route.snapshot.queryParamMap;
    this.site = p.get('site') || '';
    if (p.get('customer')) this.customer = +p.get('customer')!;
    await this.load();
  }
  soon(): void { clearTimeout(this.timer); this.timer = setTimeout(() => this.load(), 300); }
  async load(): Promise<void> {
    this.loading = true;
    try {
      const r = await this.api.get('equipment/', { q: this.q, customer: this.customer, site: this.site, category: this.category, status: this.status,
                                                    warranty: this.warranty, amc: this.amc, active: this.active, limit: 2000 });
      this.rows = r.results; this.msg = '';
      this.selected = new Set([...this.selected].filter(id => this.rows.some(x => x.id === id)));
    } catch (e) { this.msg = ZpApiService.error(e); }
    this.loading = false;
  }
  pick(id: number, on: boolean): void { on ? this.selected.add(id) : this.selected.delete(id); this.selected = new Set(this.selected); }
  all(on: boolean): void { this.selected = new Set(on ? this.rows.map(x => x.id) : []); }
  labels(): void { printQrLabels(this.rows.filter(x => this.selected.has(x.id))); }
  async remove(e: any): Promise<void> {
    if (!(await zConfirm(`Delete ${e.number} ${e.name}? If it has tickets or is on an AMC it is made inactive instead.`))) return;
    try { const r: any = await this.api.delete(`equipment/${e.id}/`); this.info = r?.deactivated ? `${e.number} is in use – made inactive.` : `${e.number} deleted.`; await this.load(); }
    catch (x) { this.msg = ZpApiService.error(x); }
  }
  template(): void {
    const head = 'customer,site,category,name,make,model_no,serial_no,location_in_site,install_date,warranty_start,warranty_end,warranty_by,capacity,capacity_unit,status';
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([head + '\n'], { type: 'text/csv' }));
    a.download = 'equipment-import.csv'; a.click();
  }
  impFile: File | null = null;   // v1.79.1 the rows to fix keep the columns of the file
  readCsv(files: FileList | null): void {
    const f = files?.[0];
    if (!f) return;
    this.impFile = f;
    const rd = new FileReader();
    rd.onload = async () => {
      const lines = String(rd.result || '').replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
      const split = (l: string) => { const out: string[] = []; let cur = '', q = false;
        for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map(x => x.trim()); };
      const head = split(lines.shift() || '').map(h => h.toLowerCase());
      this.csvRows = lines.map(l => { const v = split(l); const o: any = {}; head.forEach((h, i) => o[h] = v[i] ?? ''); return o; });
      await this.runImport(false);
    };
    rd.readAsText(f);
  }
  async runImport(apply: boolean): Promise<void> {
    try { this.imp = await this.api.post('equipment/import/', { rows: this.csvRows, apply }); if (apply) await this.load(); }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
  go(path: any[], q?: any): void { this.router.navigate([ZP_BASE, ...path], q ? { queryParams: q } : {}); }
  d(v: any): string { return day(v); }
}

// ================================================================== one piece of equipment
@Component({
  selector: 'app-zp-equipment-page',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZpEquipmentFormComponent],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head" *ngIf="e">
        <div><button type="button" class="ex-btn sm" (click)="go(['equipment'])">← Equipment</button>
          <h1 class="page-title" style="margin-top:8px">{{ e.name }} <span class="zp-code">{{ e.number }}</span></h1>
          <p class="ex-desc">{{ e.customer_name }} · {{ e.site_name }} · {{ e.category_name }}</p></div>
        <div class="ex-actions">
          <button type="button" class="ex-btn" (click)="labels()">Print QR label</button>
          <button type="button" class="ex-btn" *ngIf="rights.ticket_add" (click)="go(['tickets'], { customer: e.customer, equipment: e.id, new: 1 })">+ Ticket</button>
          <button type="button" class="ex-btn primary" *ngIf="rights.customer_change" (click)="editing = true">Edit</button>
        </div>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <div class="zp-split" *ngIf="e">
        <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
          <div class="zp-card" data-zp-status-bar>
            <div class="zp-pill-row">
              <span class="zp-b" [ngClass]="wc[e.warranty_state]">{{ wt[e.warranty_state] }}{{ e.warranty_end ? ' – ' + d(e.warranty_end) : '' }}</span>
              <span class="zp-b" [class.sla-ok]="e.contracts?.length">{{ e.contracts?.length ? 'AMC ' + e.contracts.join(', ') : 'Not covered by an AMC' }}</span>
              <span class="zp-b">{{ e.status_label }}</span>
            </div>
          </div>
          <div class="zp-card">
            <h3>Ticket history</h3>
            <div class="zp-scroll"><table class="zp-table" zPlain>
              <tr><th>Ticket</th><th>Kind</th><th>Priority</th><th>Stage</th><th>Coverage</th><th>Created</th></tr>
              <tr class="click" *ngFor="let t of e.tickets" (click)="go(['tickets', t.id])">
                <td><span class="zp-code">{{ t.number }}</span> {{ t.subject }}</td><td><span data-translate>{{ t.ticket_kind_label }}</span></td>
                <td><span class="zp-b" [ngClass]="pc[t.priority]">{{ t.priority_label }}</span></td>
                <td><span class="zp-b" [ngClass]="sc[t.stage]">{{ t.stage_label }}</span></td>
                <td><span data-translate>{{ t.billable_label }}</span></td><td class="zp-muted">{{ w(t.created_at) }}</td></tr>
            </table></div>
            <p class="zp-empty" *ngIf="!e.tickets?.length">No tickets yet.</p>
          </div>
        </div>
        <div class="zp-side">
          <div class="zp-card">
            <h3>Details</h3>
            <dl class="zp-kv">
              <dt>Make / model</dt><dd>{{ e.make }} {{ e.model_no }}</dd>
              <dt>Serial no.</dt><dd>{{ e.serial_no || '–' }}</dd>
              <dt>Location</dt><dd>{{ e.location_in_site || '–' }}</dd>
              <dt>Installed</dt><dd>{{ d(e.install_date) || '–' }}{{ e.supplied_by_us ? ' (supplied by us)' : '' }}</dd>
              <dt>Warranty</dt><dd>{{ d(e.warranty_start) }} – {{ d(e.warranty_end) }} {{ e.warranty_by }}</dd>
              <dt>Capacity</dt><dd>{{ e.capacity ? e.capacity + ' ' + e.capacity_unit : '–' }}</dd>
              <ng-container *ngFor="let x of e.extra_fields"><dt>{{ x.label }}</dt><dd>{{ e.extra?.[x.key] || '–' }}</dd></ng-container>
              <dt>Notes</dt><dd>{{ e.notes || '–' }}</dd>
            </dl>
          </div>
          <div class="zp-card" *ngIf="e.files?.length">
            <h3>Photos and documents</h3>
            <div *ngFor="let f of e.files"><a [href]="f.url" target="_blank" rel="noopener">{{ f.name }}</a></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
<app-zp-equipment-form *ngIf="editing" [e]="e" (closed)="editing = false" (saved)="editing = false; load()"></app-zp-equipment-form>`,
})
export class ZpEquipmentPageComponent implements OnInit {
  e: any = null;
  rights: any = {};
  msg = '';
  editing = false;
  wt = WARRANTY; wc = WCLASS; sc = STAGE_CLASS; pc = PRIORITY_CLASS;
  constructor(private api: ZpApiService, private route: ActivatedRoute, private router: Router) {}
  async ngOnInit(): Promise<void> {
    this.rights = (await this.api.lookups().catch(() => ({ rights: {} }))).rights || {};
    this.route.paramMap.subscribe(() => this.load());
  }
  async load(): Promise<void> {
    try { this.e = await this.api.get(`equipment/${this.route.snapshot.paramMap.get('id')}/`); this.msg = ''; }
    catch (x) { this.msg = ZpApiService.error(x); }
  }
  labels(): void { printQrLabels([this.e]); }
  go(path: any[], q?: any): void { this.router.navigate([ZP_BASE, ...path], q ? { queryParams: q } : {}); }
  d(v: any): string { return day(v); }
  w(v: any): string { return when(v); }
}

// ================================================================== set-up: equipment categories, AMC types, industry packs
@Component({
  selector: 'app-zp-service-setup',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZImportButtonComponent],   // v1.67.17
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="ex-head">
        <div><h1 class="page-title">{{ titles[tab] }}</h1>
          <p class="ex-desc">{{ descs[tab] }}</p></div>
        <div class="ex-actions">
          <button type="button" class="ex-btn primary" *ngIf="tab !== 'industries' && canSetup" (click)="edit(null)" data-z-new>{{ tab === 'categories' ? '+ New category' : '+ New AMC type' }}</button>
          <z-import-button *ngIf="tab === 'categories' && canSetup" endpoint="/zeo-projects/api/equipment-categories/" title="Equipment categories"></z-import-button><!-- v1.67.17 -->
        </div>
      </div>
      <div class="zp-filters"><div class="zp-tabs2">
        <button type="button" [class.on]="tab === 'industries'" (click)="show('industries')">Industry packs</button>
        <button type="button" [class.on]="tab === 'categories'" (click)="show('categories')">Equipment categories</button>
        <button type="button" [class.on]="tab === 'types'" (click)="show('types')">AMC types</button>
      </div></div>
    </div>
    <div class="com_list mt-4">
      <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
      <p class="zp-note ok" *ngIf="info">{{ info }}</p>

      <ng-container *ngIf="tab === 'industries' && ind">
        <div class="zp-card" data-zp-industries>
          <h3>Industries of this company</h3>
          <div class="zp-scroll"><table class="zp-table" zPlain>
            <tr><th>Industry</th><th>Pack</th><th></th></tr>
            <tr *ngFor="let r of ind.ticked">
              <td><b data-translate>{{ r.label }}</b> <span class="zp-b sla-ok" *ngIf="r.is_main" data-translate>Main industry</span></td>
              <td><span data-translate>{{ r.pack_installed ? 'Pack installed' : r.pack_note }}</span></td>
              <td class="r"><button type="button" class="ex-btn sm danger" *ngIf="!r.is_main && canSetup" (click)="untick(r)">Remove</button></td>
            </tr>
          </table></div>
          <p class="zp-muted" style="margin-top:8px">Every Projects feature is available whatever the industry. A pack only adds ready-made lists:
            equipment categories, AMC types, service categories and teams. Packs never change or remove what the company has set up.</p>
        </div>
        <div class="zp-card" style="margin-top:14px" *ngIf="canSetup && ind.available.length">
          <h3>Add industries</h3>
          <div class="zp-pick-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px 14px">
            <label class="ck" *ngFor="let a of ind.available"><input type="checkbox" [(ngModel)]="tick[a.code]"> {{ a.label }}
              <span class="zp-muted" *ngIf="!a.has_content">(pack in a later release)</span></label>
          </div>
          <button type="button" class="ex-btn primary" style="margin-top:10px" (click)="addIndustries()" [disabled]="busy" data-zp-add-industries>Use selected industries</button>
        </div>
      </ng-container>

      <div class="zp-scroll" *ngIf="tab === 'categories'"><table class="zp-table zl-zp">
        <thead><tr><th>Category</th><th>Code</th><th>Pack</th><th>Parent</th><th class="r">Preventive every (months)</th><th>Extra fields</th><th class="r">Checklist lines</th><th>Status</th><th>Action</th></tr></thead>
        <tbody><tr *ngFor="let c of cats">
          <td><b data-translate>{{ c.name }}</b> <span class="zp-b sla-at_risk" *ngIf="c.to_review" data-translate>To review</span></td><td><span class="zp-code">{{ c.code }}</span></td>
          <td><span data-translate>{{ packName(c.industry) }}</span></td><td><span data-translate>{{ c.parent_name }}</span></td><td class="r">{{ c.pm_months || '–' }}</td>
          <td>{{ fieldsText(c.extra_fields) }}</td><td class="r">{{ (c.checklist || []).length || '–' }}</td><td><span data-translate>{{ c.is_active ? 'Active' : 'Inactive' }}</span></td>
          <td><div class="zp-acts" *ngIf="canSetup"><button type="button" class="ex-btn sm" (click)="edit(c)">Edit</button>
            <button type="button" class="ex-btn sm danger" *ngIf="!c.in_use" (click)="remove(c)">Delete</button>
            <button type="button" class="ex-btn sm" *ngIf="c.in_use && c.is_active" (click)="remove(c)" data-zl="inact">Make inactive</button></div></td>
        </tr></tbody>
      </table></div>

      <div class="zp-scroll" *ngIf="tab === 'types'"><table class="zp-table zl-zp">
        <thead><tr><th>AMC type</th><th>Code</th><th>Pack</th><th>Parts</th><th>Labour</th><th class="r">Visits a year</th><th class="r">Call-outs a year</th><th>Status</th><th>Action</th></tr></thead>
        <tbody><tr *ngFor="let t of types">
          <td><b data-translate>{{ t.name }}</b> <span class="zp-b sla-at_risk" *ngIf="t.to_review" data-translate>To review</span></td><td><span class="zp-code">{{ t.code }}</span></td>
          <td><span data-translate>{{ packName(t.industry) }}</span></td><td><span data-translate>{{ t.parts_label }}</span></td><td><span data-translate>{{ t.labour_included ? 'Included' : 'Not included' }}</span></td>
          <td class="r">{{ t.visits_per_year }}</td><td class="r"><span data-translate>{{ t.callouts_per_year ?? 'Unlimited' }}</span></td><td><span data-translate>{{ t.is_active ? 'Active' : 'Inactive' }}</span></td>
          <td><div class="zp-acts" *ngIf="canSetup"><button type="button" class="ex-btn sm" (click)="edit(t)">Edit</button>
            <button type="button" class="ex-btn sm danger" *ngIf="!t.in_use" (click)="remove(t)">Delete</button>
            <button type="button" class="ex-btn sm" *ngIf="t.in_use && t.is_active" (click)="remove(t)" data-zl="inact">Make inactive</button></div></td>
        </tr></tbody>
      </table></div>
    </div>
  </div>
</div>

<div class="ex-back" *ngIf="f" (click)="f = null">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(720px,100%)" data-zp-setup-form>
    <header><h2>{{ f.id ? 'Edit ' + f.name : (tab === 'categories' ? 'New equipment category' : 'New AMC type') }}</h2><button type="button" (click)="f = null" aria-label="Close">×</button></header>
    <div class="body">
      <p class="zp-note err" *ngIf="ferr">{{ ferr }}</p>
      <div class="ex-form" *ngIf="tab === 'categories'">
        <label>Name *<input [(ngModel)]="f.name" name="name"></label>
        <label>Code<input [(ngModel)]="f.code" name="code" placeholder="Empty = made from the name"></label>
        <label>Parent category<select [(ngModel)]="f.parent" name="parent"><option [ngValue]="null">–</option>
          <option *ngFor="let c of cats" [ngValue]="c.id" [disabled]="c.id === f.id">{{ c.name }}</option></select></label>
        <label>Preventive every (months)<input type="number" min="0" [(ngModel)]="f.pm_months" name="pm_months"></label>
        <label>Default team<select [(ngModel)]="f.default_team" name="default_team"><option [ngValue]="null">–</option>
          <option *ngFor="let t of lk.teams || []" [ngValue]="t.id">{{ t.name }}</option></select></label>
        <label class="ck" *ngIf="f.id"><input type="checkbox" [(ngModel)]="f.is_active" name="is_active"> Active</label>
        <div class="zp-section wide">Extra fields on this kind of equipment</div>
        <div class="wide" *ngFor="let x of f.extra_fields; let i = index" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <input [(ngModel)]="x.label" [name]="'xl' + i" placeholder="Field name" aria-label="Field name" style="flex:1 1 160px">
          <select [(ngModel)]="x.type" [name]="'xt' + i" aria-label="Field type"><option value="text">Text</option><option value="number">Number</option>
            <option value="date">Date</option><option value="choice">List</option><option value="yes_no">Yes / no</option></select>
          <input *ngIf="x.type === 'choice'" [(ngModel)]="x.optionsText" [name]="'xo' + i" placeholder="Choices, comma separated" aria-label="Choices" style="flex:1 1 180px">
          <button type="button" class="ex-btn sm danger" (click)="f.extra_fields.splice(i, 1)" aria-label="Remove field">×</button>
        </div>
        <div class="wide"><button type="button" class="ex-btn sm" (click)="f.extra_fields.push({ label: '', type: 'text', optionsText: '' })">+ Field</button></div>
        <!-- v1.67.23 (pending 271): the service checklist of this kind of equipment, editable on screen -->
        <div class="zp-section wide">Service checklist <span class="zp-muted" style="font-weight:400">– the technician ticks each line (OK, issue, not applicable) on every visit</span></div>
        <div class="wide" *ngFor="let it of f.checklist; let i = index; trackBy: trackIdx" style="display:flex;gap:6px;align-items:center" data-zp-cl-row>
          <span class="zp-muted" style="width:22px;text-align:right">{{ i + 1 }}.</span>
          <input [(ngModel)]="f.checklist[i]" [name]="'cl' + i" maxlength="120" aria-label="Checklist line" style="flex:1 1 auto" data-zp-cl-item>
          <button type="button" class="ex-btn sm" (click)="moveItem(i, -1)" [disabled]="i === 0" aria-label="Move up">↑</button>
          <button type="button" class="ex-btn sm" (click)="moveItem(i, 1)" [disabled]="i === f.checklist.length - 1" aria-label="Move down">↓</button>
          <button type="button" class="ex-btn sm danger" (click)="f.checklist.splice(i, 1)" aria-label="Remove line">×</button>
        </div>
        <div class="wide" style="display:flex;gap:8px;flex-wrap:wrap">
          <button type="button" class="ex-btn sm" (click)="f.checklist.push('')" data-zp-cl-add>+ Line</button>
          <button type="button" class="ex-btn sm" *ngIf="f.pack_checklist?.length" (click)="f.checklist = f.pack_checklist.slice()" data-zp-cl-pack>Use the industry pack's list</button>
          <span class="zp-muted" *ngIf="!f.checklist.length">No checklist – the technician's job page has none for this kind of equipment.</span>
        </div>
      </div>
      <div class="ex-form" *ngIf="tab === 'types'">
        <label>Name *<input [(ngModel)]="f.name" name="name"></label>
        <label>Code<input [(ngModel)]="f.code" name="code" placeholder="Empty = made from the name"></label>
        <label>Parts<select [(ngModel)]="f.parts" name="parts"><option *ngFor="let p of sv.parts_cover || []" [ngValue]="p.value">{{ p.label }}</option></select></label>
        <label class="ck"><input type="checkbox" [(ngModel)]="f.labour_included" name="labour_included"> Labour included</label>
        <label>Preventive visits a year<input type="number" min="0" [(ngModel)]="f.visits_per_year" name="visits_per_year"></label>
        <label>Emergency call-outs a year<input type="number" min="0" [(ngModel)]="f.callouts_per_year" name="callouts_per_year" placeholder="Empty = unlimited"></label>
        <label>Response SLA<select [(ngModel)]="f.sla_policy" name="sla_policy"><option [ngValue]="null">–</option>
          <option *ngFor="let p of lk.sla_policies || []" [ngValue]="p.id">{{ p.name }}</option></select></label>
        <label class="ck" *ngIf="f.id"><input type="checkbox" [(ngModel)]="f.is_active" name="is_active"> Active</label>
        <label class="wide">Terms for the print<textarea [(ngModel)]="f.terms" rows="3" name="terms"></textarea></label>
      </div>
    </div>
    <footer><button type="button" class="ex-btn" (click)="f = null">Cancel</button>
      <button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-zp-save>Save</button></footer>
  </div>
</div>`,
})
export class ZpServiceSetupComponent implements OnInit {
  tab: 'industries' | 'categories' | 'types' = 'industries';
  titles: Record<string, string> = { industries: 'Industry packs', categories: 'Equipment categories', types: 'AMC types' };
  descs: Record<string, string> = {
    industries: 'The service industries of the company. Each one adds its ready-made lists; one is the main industry.',
    categories: 'Kinds of customer equipment, with the preventive frequency and the extra fields each kind needs.',
    types: 'Kinds of AMC: parts and labour included, preventive visits and emergency call-outs a year.',
  };
  lk: any = {}; sv: any = {};
  canSetup = false;
  ind: any = null; tick: Record<string, boolean> = {};
  cats: any[] = []; types: any[] = [];
  f: any = null; ferr = ''; msg = ''; info = ''; busy = false;
  constructor(private api: ZpApiService, private route: ActivatedRoute, private router: Router) {}

  async ngOnInit(): Promise<void> {
    this.lk = await this.api.lookups().catch(() => ({ rights: {} }));
    this.sv = this.lk.service || {};
    this.canSetup = !!(this.lk.rights?.setup || this.lk.rights?.admin);
    this.route.data.subscribe(d => { const t = d['tab']; this.tab = ['industries', 'categories', 'types'].includes(t) ? t : 'industries'; this.load(); });
  }
  show(t: any): void { this.router.navigate([ZP_BASE, { industries: 'industry-packs', categories: 'equipment-categories', types: 'amc-types' }[t as string]]); }
  async load(): Promise<void> {
    this.msg = '';
    try {
      if (this.tab === 'industries') this.ind = await this.api.get('industries/');
      if (this.tab === 'categories') this.cats = await this.api.get('equipment-categories/');
      if (this.tab === 'types') this.types = await this.api.get('amc-types/');
      if (!this.ind) this.ind = await this.api.get('industries/').catch(() => null);
    } catch (e) { this.msg = ZpApiService.error(e); }
  }
  packName(code: string): string {
    if (!code) return 'Company';
    return (this.ind?.all || []).find((x: any) => x.code === code)?.label || code;
  }
  fieldsText(xs: any[]): string { return (xs || []).map(x => x.label).join(', ') || '–'; }
  async addIndustries(): Promise<void> {
    const codes = Object.keys(this.tick).filter(k => this.tick[k]);
    if (!codes.length) { this.msg = 'Tick at least one industry.'; return; }
    this.busy = true;
    try {
      this.ind = await this.api.post('industries/', { codes });
      this.tick = {};
      this.info = this.ind.added?.length ? `Added: ${this.ind.added.join(', ')}.` : 'The industries are added; their lists were already there.';
      await this.api.lookups(true);
    } catch (e) { this.msg = ZpApiService.error(e); }
    this.busy = false;
  }
  async untick(r: any): Promise<void> {
    if (!(await zConfirm(`Remove ${r.label}? Its lists stay, so records that use them keep them.`))) return;
    try { this.ind = await this.api.delete(`industries/?code=${encodeURIComponent(r.code)}`); } catch (e) { this.msg = ZpApiService.error(e); }
  }
  trackIdx(i: number): number { return i; }   // v1.67.23 (271): typing in a line keeps its input
  moveItem(i: number, d: number): void { const l = this.f.checklist; const j = i + d; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; }
  edit(x: any): void {
    this.ferr = '';
    if (this.tab === 'categories') {
      this.f = x ? { ...x, extra_fields: (x.extra_fields || []).map((e: any) => ({ ...e, optionsText: (e.options || []).join(', ') })), checklist: (x.checklist || []).slice() }
                 : { name: '', code: '', parent: null, pm_months: null, default_team: null, is_active: true, extra_fields: [], checklist: [], pack_checklist: (this.cats.find((c: any) => c.industry === 'general') || {}).pack_checklist || [] };
    } else {
      this.f = x ? { ...x } : { name: '', code: '', parts: 'included', labour_included: true, visits_per_year: 4, callouts_per_year: null, sla_policy: null, terms: '', is_active: true };
    }
  }
  async save(): Promise<void> {
    this.busy = true; this.ferr = '';
    try {
      if (this.tab === 'categories') {
        const body = { ...this.f, checklist: (this.f.checklist || []).map((t: string) => String(t || '').trim()).filter(Boolean), pack_checklist: undefined,   // v1.67.23 (271)
          extra_fields: this.f.extra_fields.filter((e: any) => (e.label || '').trim())
          .map((e: any) => ({ key: e.key || '', label: e.label, type: e.type, options: e.type === 'choice' ? String(e.optionsText || '').split(',').map((s: string) => s.trim()).filter(Boolean) : [] })) };
        if (this.f.id) await this.api.patch(`equipment-categories/${this.f.id}/`, body); else await this.api.post('equipment-categories/', body);
      } else {
        const body = { ...this.f, callouts_per_year: this.f.callouts_per_year === '' ? null : this.f.callouts_per_year };
        if (this.f.id) await this.api.patch(`amc-types/${this.f.id}/`, body); else await this.api.post('amc-types/', body);
      }
      this.f = null;
      await this.api.lookups(true);
      await this.load();
    } catch (e) { this.ferr = ZpApiService.error(e); }
    this.busy = false;
  }
  async remove(x: any): Promise<void> {
    const path = this.tab === 'categories' ? 'equipment-categories' : 'amc-types';
    if (!(await zConfirm(x.in_use ? `Make ${x.name} inactive? It is in use, so it cannot be deleted.` : `Delete ${x.name}?`))) return;
    try { const r: any = await this.api.delete(`${path}/${x.id}/`); this.info = r?.deactivated ? `${x.name} is in use – made inactive.` : `${x.name} deleted.`; await this.load(); }
    catch (e) { this.msg = ZpApiService.error(e); }
  }
}

/** The service part of an AMC contract page: AMC type, coverage (sites, equipment) and the usage of the contract year. */
@Component({
  selector: 'app-zp-amc-service',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './zp.css'],
  template: `
<div class="zp-card" *ngIf="k" data-zp-amc-coverage>
  <h3>Coverage and usage</h3>
  <p class="zp-note err" *ngIf="msg">{{ msg }}</p>
  <dl class="zp-kv" *ngIf="!editing">
    <dt>AMC type</dt><dd>{{ k.amc_type_name || '–' }}</dd>
    <dt>Sites</dt><dd>{{ k.covered_sites?.length ? names(k.covered_sites) : 'All sites of the customer' }}</dd>
    <dt>Equipment</dt><dd>{{ k.cover_scope_label }}{{ k.cover_scope === 'categories' ? ': ' + names(k.covered_categories) : '' }}{{ k.cover_scope === 'selected' ? ': ' + eqNames(k.covered_equipment) : '' }}</dd>
    <dt>Visits</dt><dd>{{ u.visits_used ?? 0 }} of {{ k.visits_per_year }} this contract year</dd>
    <dt>Call-outs</dt><dd>{{ u.callouts_used ?? 0 }} of {{ k.callouts_per_year ?? 'unlimited' }}</dd>
    <dt>Parts limit</dt><dd>{{ k.parts_limit ? (u.parts_used + ' of ' + k.parts_limit) : '–' }}</dd>
  </dl>
  <button type="button" class="ex-btn sm" *ngIf="canEdit && !editing" (click)="start()" style="margin-top:8px">Change coverage</button>
  <div class="ex-form" *ngIf="editing">
    <label>AMC type<select [(ngModel)]="f.amc_type" name="amc_type"><option [ngValue]="null">–</option>
      <option *ngFor="let t of sv.amc_types || []" [ngValue]="t.id">{{ t.name }}</option></select></label>
    <label>Preventive visits a year<input type="number" min="0" [(ngModel)]="f.visits_per_year" name="visits_per_year"></label>
    <label>Emergency call-outs a year<input type="number" min="0" [(ngModel)]="f.callouts_per_year" name="callouts_per_year" placeholder="Empty = unlimited"></label>
    <label>Parts limit a year<input [(ngModel)]="f.parts_limit" name="parts_limit" inputmode="decimal"></label>
    <div class="zp-section wide">Covered sites (none ticked = all sites)</div>
    <label class="ck" *ngFor="let s of sites"><input type="checkbox" [checked]="f.covered_sites.includes(s.id)" (change)="toggle(f.covered_sites, s.id)"> {{ s.name }}</label>
    <label class="wide">Equipment covered<select [(ngModel)]="f.cover_scope" name="cover_scope"><option *ngFor="let c of sv.cover_scope || []" [ngValue]="c.value">{{ c.label }}</option></select></label>
    <ng-container *ngIf="f.cover_scope === 'categories'">
      <label class="ck" *ngFor="let c of sv.equipment_categories || []"><input type="checkbox" [checked]="f.covered_categories.includes(c.id)" (change)="toggle(f.covered_categories, c.id)"> {{ c.name }}</label>
    </ng-container>
    <ng-container *ngIf="f.cover_scope === 'selected'">
      <label class="ck" *ngFor="let e of equipment"><input type="checkbox" [checked]="f.covered_equipment.includes(e.id)" (change)="toggle(f.covered_equipment, e.id)"> {{ e.number }} {{ e.name }} ({{ e.site_name }})</label>
    </ng-container>
    <div class="wide zp-acts"><button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-zp-save-coverage>Save coverage</button>
      <button type="button" class="ex-btn" (click)="editing = false">Cancel</button></div>
  </div>
</div>`,
})
export class ZpAmcServiceComponent implements OnInit {
  @Input() k: any = null;
  @Input() canEdit = false;
  @Output() changed = new EventEmitter<void>();
  sv: any = {}; sites: any[] = []; equipment: any[] = [];
  editing = false; f: any = {}; msg = ''; busy = false;
  get u(): any { return this.k?.service_usage || {}; }
  constructor(private api: ZpApiService) {}
  async ngOnInit(): Promise<void> { this.sv = (await this.api.lookups().catch(() => ({}))).service || {}; }
  names(xs: any[]): string { return (xs || []).map(x => x.name).join(', '); }
  eqNames(xs: any[]): string { return (xs || []).map(x => `${x.number} ${x.name}`).join(', '); }
  toggle(list: number[], id: number): void { const i = list.indexOf(id); i >= 0 ? list.splice(i, 1) : list.push(id); }
  async start(): Promise<void> {
    const k = this.k;
    this.f = { amc_type: k.amc_type || null, visits_per_year: k.visits_per_year, callouts_per_year: k.callouts_per_year ?? '', parts_limit: k.parts_limit ?? '',
               cover_scope: k.cover_scope || 'all', covered_sites: (k.covered_sites || []).map((x: any) => x.id),
               covered_categories: (k.covered_categories || []).map((x: any) => x.id), covered_equipment: (k.covered_equipment || []).map((x: any) => x.id) };
    this.sites = (await this.api.get('sites/', { customer: k.customer, limit: 2000 }).catch(() => ({ results: [] }))).results;
    this.equipment = (await this.api.get('equipment/', { customer: k.customer, limit: 2000 }).catch(() => ({ results: [] }))).results;
    this.editing = true;
  }
  async save(): Promise<void> {
    this.busy = true; this.msg = '';
    try {
      const body = { ...this.f, callouts_per_year: this.f.callouts_per_year === '' ? null : this.f.callouts_per_year,
                     parts_limit: this.f.parts_limit === '' ? null : this.f.parts_limit };
      await this.api.patch(`contracts/${this.k.id}/`, body);
      this.editing = false; this.changed.emit();
    } catch (e) { this.msg = ZpApiService.error(e); }
    this.busy = false;
  }
}
