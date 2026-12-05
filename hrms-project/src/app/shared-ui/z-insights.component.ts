import { i18nName, i18nT, packLang } from './i18n-core';   // v1.73.21
import { ZQuickCreateDirective } from './z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zAsk } from './z-confirm';   // v1.67.24
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from './z-record.service';
import { httpErrorText } from './z-http-error.interceptor';
import { ZAD_STYLES } from './z-admin-pages.component';
import { ZChartComponent } from '../hr-modules/dashboards/z-chart.component';
import { zConfirm } from './z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { DASH_PLACE_OF_SUITE } from './menu-config';   // v1.105.4

/**
 * v1.53.0 – insights:
 *  ZReportBuilderComponent  Reports › Report builder – a record type, columns, filters, grouping with totals → a report of the
 *                           report centre (r/c-<id>), private or shared.
 *  ZDashboardsComponent     Reports › Dashboards – dashboards made of report cards (number, bar, line by month, table).
 */
const INS_STYLES = `.zin-cols { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0; } .zin-col { display: inline-flex; align-items: center; gap: 4px; background: #eef0ff; border: 1px solid #d6d9f5; border-radius: 14px; padding: 2px 4px 2px 10px; font-size: 12.5px; }
  .zin-col button { border: 0; background: none; cursor: pointer; padding: 0 4px; color: #4a4e6a; font-size: 13px; }
  .zin-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 4px 0; }
  .zin-board { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
  .zin-card { background: #fff; border: 1px solid #e3e6ea; border-radius: 10px; padding: 12px 14px; min-height: 110px; display: flex; flex-direction: column; }
  .zin-card.s { grid-column: span 1; } .zin-card.w { grid-column: span 2; } .zin-card.f { grid-column: 1 / -1; }
  .zin-card h4 { margin: 0 0 4px; font-size: 13.5px; display: flex; gap: 6px; align-items: center; } .zin-card h4 span { flex: 1; }
  .zin-card .big { font-size: 30px; font-weight: 600; color: #1b1640; margin: 6px 0 2px; font-variant-numeric: tabular-nums; }
  .zin-card .sub { font-size: 12px; color: #5d6670; } .zin-card .err { color: #9b2c24; font-size: 12.5px; }
  .zin-card table { width: 100%; border-collapse: collapse; font-size: 12px; } .zin-card td, .zin-card th { padding: 3px 4px; border-bottom: 1px solid #f0f1f4; text-align: start; }
  .zin-tools { display: flex; gap: 2px; } .zin-tools button { border: 0; background: none; cursor: pointer; color: #5d6670; font-size: 12px; padding: 2px 4px; }
  @media (max-width: 900px) { .zin-board { grid-template-columns: 1fr; } .zin-card.s, .zin-card.w { grid-column: 1 / -1; } }
  /* v1.73.4 – a more graphic dashboard */
  .zin-board.g { gap: 16px; }
  .zin-board.g .zin-card { border: 0; border-radius: 16px; padding: 16px 18px; box-shadow: 0 1px 2px rgba(27,22,64,.06), 0 8px 24px rgba(27,22,64,.06); transition: transform .15s ease, box-shadow .15s ease; position: relative; overflow: hidden; }
  .zin-board.g .zin-card:hover { transform: translateY(-2px); box-shadow: 0 2px 4px rgba(27,22,64,.08), 0 14px 32px rgba(27,22,64,.10); }
  .zin-board.g .zin-card h4 { font-size: 14px; color: #1B1640; font-weight: 600; margin-bottom: 10px; }
  .zin-ic { width: 30px; height: 30px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; flex: none !important; }
  .zin-ic mat-icon { font-size: 18px; width: 18px; height: 18px; color: inherit !important; opacity: 1 !important; }
  .zin-kpi { border-radius: 16px; }
  .zin-kpi.fill { color: #fff; }
  .zin-kpi.fill h4 { color: #fff !important; } .zin-kpi.fill .sub { color: rgba(255,255,255,.82); }
  .zin-kpi .big { font-size: 34px; font-weight: 700; letter-spacing: -.02em; margin: 2px 0 6px; }
  .zin-kpi.fill .big { color: #fff; }
  .zin-kpi .blob { position: absolute; right: -30px; top: -30px; width: 130px; height: 130px; border-radius: 50%; background: rgba(255,255,255,.12); }
  .zin-kpi .blob2 { position: absolute; right: 30px; bottom: -50px; width: 100px; height: 100px; border-radius: 50%; background: rgba(255,255,255,.08); }
  .zin-delta { display: inline-flex; align-items: center; gap: 2px; font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; margin-right: 6px; }
  .zin-delta.up { background: #E5F6EC; color: #1E8E50; } .zin-delta.down { background: #FDECEF; color: #C2334F; } .zin-delta.flat { background: #EEF0F4; color: #5B6478; }
  .zin-kpi.fill .zin-delta { background: rgba(255,255,255,.2); color: #fff; }
  .zin-kpi.fill a.zin-tools { color: rgba(255,255,255,.9) !important; }
  .zin-board.g a.zin-tools { color: #6D4AFF; text-decoration: none; font-weight: 600; }
  .zin-delta mat-icon { font-size: 15px; width: 15px; height: 15px; }
  .zin-donut { display: flex; align-items: center; gap: 18px; } .zin-donut > div:first-child { flex: 0 0 190px; }
  .zin-legend { flex: 1; display: flex; flex-direction: column; gap: 7px; font-size: 12.5px; min-width: 0; }
  .zin-legend div { display: flex; align-items: center; gap: 8px; } .zin-legend i { width: 10px; height: 10px; border-radius: 3px; flex: none; }
  .zin-legend span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #3A3F55; } .zin-legend b { font-variant-numeric: tabular-nums; color: #1B1640; }
  .zin-legend em { font-style: normal; color: #8A90A2; width: 40px; text-align: right; }
  .zin-prog { display: flex; flex-direction: column; gap: 11px; }
  .zin-prog .row { display: grid; grid-template-columns: 1fr auto; gap: 4px 10px; font-size: 12.5px; }
  .zin-prog .row span { color: #3A3F55; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .zin-prog .row b { color: #1B1640; font-variant-numeric: tabular-nums; }
  .zin-prog .bar { grid-column: 1 / -1; height: 8px; border-radius: 99px; background: #F0F1F6; overflow: hidden; }
  .zin-prog .bar i { display: block; height: 100%; border-radius: 99px; }
  .zin-board.g table { font-size: 12.5px; } .zin-board.g th { color: #6B7185; font-weight: 600; font-size: 11.5px; text-transform: uppercase; letter-spacing: .04em; }
  .zin-board.g tr:nth-child(even) td { background: #FAFAFD; }
  .zin-hero { border-radius: 18px; padding: 20px 24px; margin-bottom: 16px; color: #fff; background: linear-gradient(120deg, #2A1B6E 0%, #6D4AFF 60%, #B76CF0 100%); position: relative; overflow: hidden; }
  .zin-hero h2 { margin: 0; font-size: 22px; } .zin-hero p { margin: 4px 0 0; opacity: .85; font-size: 13px; }
  .zin-hero:after { content: ''; position: absolute; right: -60px; top: -80px; width: 260px; height: 260px; border-radius: 50%; background: rgba(255,255,255,.1); }
  .zin-swatch { display: inline-flex; gap: 6px; } .zin-swatch button { width: 22px; height: 22px; border-radius: 50%; border: 2px solid #fff; box-shadow: 0 0 0 1px #d6d9e2; cursor: pointer; }
  .zin-swatch button.on { box-shadow: 0 0 0 2px #1B1640; }`;

function schemaQ(): string { return `schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; }

abstract class Base {
  msg = ''; err = false; busy = false;
  constructor(protected http: HttpClient, protected rec: ZRecordService, protected cd: ChangeDetectorRef) {}
  protected u(p: string): string { return `${this.rec.api}${p}${p.includes('?') ? '&' : '?'}${schemaQ()}`; }
  protected get<T = any>(p: string): Promise<T> { return firstValueFrom(this.http.get<T>(this.u(p))); }
  protected post<T = any>(p: string, b: any = {}): Promise<T> { return firstValueFrom(this.http.post<T>(this.u(p), b)); }
  protected del(p: string): Promise<any> { return firstValueFrom(this.http.delete(this.u(p))); }
  say(t: string, err = false): void { this.msg = t; this.err = err; this.cd.markForCheck(); }
  protected async act(fn: () => Promise<any>, ok = ''): Promise<boolean> {
    this.busy = true; this.cd.markForCheck();
    try { await fn(); if (ok) { this.say(ok); } return true; } catch (e) { this.say(httpErrorText(e), true); return false; } finally { this.busy = false; this.cd.markForCheck(); }
  }
}

const OP_LABEL: Record<string, string> = {
  eq: 'is', ne: 'is not', contains: 'contains', not_contains: 'does not contain', starts: 'starts with', ends: 'ends with', gt: 'more than', lt: 'less than',
  gte: 'at least', lte: 'at most', empty: 'is empty', not_empty: 'is not empty', true: 'is yes', false: 'is no', between: 'between', in: 'one of (comma)',
  not_in: 'none of (comma)', date_before: 'before', date_after: 'after', date_today: 'is today', date_overdue: 'is before today', this_month: 'in this month',
  this_year: 'in this year', last_days: 'in the last … days', next_days: 'in the next … days',
};
const OPS_FOR: Record<string, string[]> = {
  text: ['eq', 'ne', 'contains', 'not_contains', 'starts', 'ends', 'empty', 'not_empty', 'in', 'not_in'],
  email: ['eq', 'ne', 'contains', 'not_contains', 'ends', 'empty', 'not_empty'],
  number: ['eq', 'ne', 'gt', 'lt', 'gte', 'lte', 'between', 'empty', 'not_empty'],
  date: ['eq', 'date_before', 'date_after', 'between', 'date_today', 'date_overdue', 'this_month', 'this_year', 'last_days', 'next_days', 'empty', 'not_empty'],
  datetime: ['date_before', 'date_after', 'between', 'date_today', 'this_month', 'this_year', 'last_days', 'next_days', 'empty', 'not_empty'],
  bool: ['true', 'false'], choice: ['eq', 'ne', 'in', 'not_in', 'empty', 'not_empty'], link: ['eq', 'ne', 'empty', 'not_empty'],
};
const NO_VALUE = ['empty', 'not_empty', 'true', 'false', 'date_today', 'date_overdue', 'this_month', 'this_year'];

/* ------------------------------------------------------------------------------------------------ report builder */
@Component({
  selector: 'z-report-builder',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, MatIconModule],
  encapsulation: ViewEncapsulation.None,
  styles: [ZAD_STYLES + INS_STYLES],
  template: `
<div class="zad" data-report-builder>
  <h2>Report builder</h2>
  <p class="zad-muted">Pick a record type, the columns, filters and an optional grouping with totals. The report opens in the report centre, can be e-mailed, exported, scheduled and put on a dashboard. Rows follow your rights (branches, own records).</p>
  <p class="zad-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</p>
  <section class="zad-card" *ngIf="!f">
    <div class="zad-act" style="margin:0 0 10px"><button type="button" class="zad-btn primary" (click)="startNew()" data-rb-new>New report</button></div>
    <table class="zad-t"><tr><th>Report</th><th>Record type</th><th>Shared</th><th>By</th><th></th></tr>
      <tr *ngFor="let r of rows" [attr.data-rb-row]="r.id"><td><b>{{ r.name }}</b><div class="zad-muted">{{ r.section }}{{ r.description ? ' · ' + r.description : '' }}</div></td>
        <td>{{ modelLabel(r.model) }}</td><td>{{ shareLabel(r.shared) }}</td><td>{{ r.owner }}</td>
        <td style="white-space:nowrap"><a class="zad-btn sm" [routerLink]="['/main-sidebar/report-options/r', r.key]" data-rb-open>Open</a>
          <button type="button" class="zad-btn sm" *ngIf="r.mine || meta?.admin" (click)="edit(r)">Change</button>
          <button type="button" class="zad-btn sm danger" *ngIf="r.mine || meta?.admin" (click)="remove(r)">Delete</button></td></tr>
      <tr *ngIf="!rows.length"><td colspan="5" class="zad-muted">No reports made yet.</td></tr></table>
  </section>

  <ng-container *ngIf="f">
    <section class="zad-card">
      <h3><mat-icon>table_view</mat-icon>{{ f.id ? 'Change the report' : 'New report' }}</h3>
      <div class="zad-grid">
        <label>Record type<select [(ngModel)]="f.model" (ngModelChange)="pickModel()" data-rb-model><option value="">Choose…</option>
          <optgroup *ngFor="let g of modelGroups" [label]="g.label"><option *ngFor="let m of g.items" [value]="m.key">{{ m.label }}</option></optgroup></select></label>
        <label>Name<input [(ngModel)]="f.name" maxlength="120" placeholder="Active employees by department" data-rb-name></label>
        <label>Heading in the report centre<input [(ngModel)]="f.section" maxlength="60"></label>
        <label>Description<input [(ngModel)]="f.description" maxlength="255"></label>
      </div>
    </section>
    <section class="zad-card" *ngIf="fields.length">
      <h3><mat-icon>view_column</mat-icon>Columns</h3>
      <div class="zin-cols"><span class="zin-col" *ngFor="let c of f.columns; let i = index">{{ c.label || label(c.field) }}
        <button type="button" (click)="move(i, -1)" [disabled]="!i" aria-label="Move left">‹</button><button type="button" (click)="move(i, 1)" aria-label="Move right">›</button>
        <button type="button" (click)="f.columns.splice(i, 1)" aria-label="Remove">×</button></span></div>
      <div class="zin-row"><select [(ngModel)]="addCol" aria-label="Add a column" data-rb-add-col><option value="">Add a column…</option><option *ngFor="let x of fields" [value]="x.key">{{ x.label }}</option></select>
        <button type="button" class="zad-btn sm" (click)="addColumn()" [disabled]="!addCol" data-rb-add>Add</button></div>
      <h3 style="margin-top:14px"><mat-icon>filter_alt</mat-icon>Filters</h3>
      <div class="zin-row" *ngFor="let x of f.filters; let i = index">
        <select [(ngModel)]="x.field" (ngModelChange)="x.op = ops(x.field)[0]; x.value = ''" aria-label="Field" data-rb-filter-field><option *ngFor="let y of fields" [value]="y.key">{{ y.label }}</option></select>
        <select [(ngModel)]="x.op" aria-label="Condition"><option *ngFor="let o of ops(x.field)" [value]="o">{{ opLabel(o) }}</option></select>
        <ng-container *ngIf="!noValue(x.op)">
          <select *ngIf="choices(x.field) as ch; else free" [(ngModel)]="x.value" aria-label="Value"><option *ngFor="let c of ch" [value]="c.value">{{ c.label }}</option></select>
          <ng-template #free><input [(ngModel)]="x.value" [type]="inputType(x.field, x.op)" aria-label="Value" style="width:160px"></ng-template>
          <input *ngIf="x.op === 'between'" [(ngModel)]="x.value2" [type]="inputType(x.field, x.op)" aria-label="And" style="width:160px">
        </ng-container>
        <button type="button" class="zad-btn sm" (click)="f.filters.splice(i, 1)">Remove</button></div>
      <button type="button" class="zad-btn sm" (click)="newFilter()" data-rb-add-filter>Add a filter</button>
      <h3 style="margin-top:14px"><mat-icon>functions</mat-icon>Grouping, sort and period</h3>
      <div class="zad-grid">
        <label>Group by (one row per value)<select [(ngModel)]="f.group_by" data-rb-group><option value="">No grouping – one row per record</option><option *ngFor="let x of fields" [value]="x.key">{{ x.label }}</option></select></label>
        <label *ngIf="f.group_by">Totals<select [(ngModel)]="aggPick"><option value="">Add a total…</option><option value="count">Number of records</option>
          <ng-container *ngFor="let x of numberFields()"><option [value]="'sum:' + x.key">Total {{ x.label }}</option><option [value]="'avg:' + x.key">Average {{ x.label }}</option></ng-container></select></label>
        <label>Sort by<select [(ngModel)]="sortField"><option value="">Newest first</option><option *ngFor="let x of fields" [value]="x.key">{{ x.label }}</option></select></label>
        <label>Order<select [(ngModel)]="sortDir"><option value="">A → Z, low → high</option><option value="-">Z → A, high → low</option></select></label>
        <label>The report's period filters<select [(ngModel)]="f.date_field"><option value="">No period</option><option *ngFor="let x of dateFields()" [value]="x.key">{{ x.label }}</option></select></label>
        <label>At most … rows (0 = all)<input type="number" min="0" [(ngModel)]="f.limit"></label>
      </div>
      <div class="zin-cols" *ngIf="f.group_by"><span class="zin-col" *ngFor="let a of f.aggregates; let i = index">{{ aggLabel(a) }}<button type="button" (click)="f.aggregates.splice(i, 1)" aria-label="Remove">×</button></span>
        <button type="button" class="zad-btn sm" (click)="addAgg()" [disabled]="!aggPick">Add the total</button></div>
      <h3 style="margin-top:14px"><mat-icon>group</mat-icon>Who can run it</h3>
      <div class="zin-row"><label class="zad-chk"><input type="radio" name="sh" value="me" [(ngModel)]="f.shared"> Only me</label>
        <label class="zad-chk"><input type="radio" name="sh" value="all" [(ngModel)]="f.shared" data-rb-share-all> Everybody who may view {{ modelLabel(f.model) | lowercase }}</label>
        <label class="zad-chk"><input type="radio" name="sh" value="groups" [(ngModel)]="f.shared"> Chosen permission groups</label></div>
      <div class="zin-row" *ngIf="f.shared === 'groups'"><label class="zad-chk" *ngFor="let g of meta?.groups || []"><input type="checkbox" [checked]="f.groups.includes(g.id)" (change)="tog(f.groups, g.id)"> {{ g.name }}</label></div>
      <div class="zad-act"><button type="button" class="zad-btn" (click)="preview()" [disabled]="busy || !f.columns.length" data-rb-preview>Preview</button>
        <button type="button" class="zad-btn primary" (click)="save()" [disabled]="busy || !f.columns.length || !f.name" data-rb-save>Save the report</button>
        <button type="button" class="zad-btn" (click)="f = null; pv = null">Close</button></div>
    </section>
    <section class="zad-card" *ngIf="pv" data-rb-preview-table>
      <h3><mat-icon>preview</mat-icon>Preview – {{ pv.count }} row(s){{ pv.count >= 50 && !f.group_by ? ', the first 50' : '' }}</h3>
      <div style="overflow:auto;max-height:420px"><table class="zad-t"><tr><th *ngFor="let c of pv.columns">{{ c.label }}</th></tr>
        <tr *ngFor="let r of pv.rows"><td *ngFor="let c of pv.columns">{{ r[c.key] }}</td></tr></table></div>
    </section>
  </ng-container>
</div>`,
})
export class ZReportBuilderComponent extends Base implements OnInit {
  meta: any = null; rows: any[] = []; f: any = null; fields: any[] = []; addCol = ''; aggPick = ''; sortField = ''; sortDir = ''; pv: any = null;
  modelGroups: any[] = [];
  constructor(http: HttpClient, rec: ZRecordService, cd: ChangeDetectorRef) { super(http, rec, cd); }
  async ngOnInit(): Promise<void> {
    try {
      this.meta = await this.get('/insights/api/meta/');
      const g: any = {};
      for (const m of this.meta.models) { (g[m.module] = g[m.module] || []).push(m); }
      this.modelGroups = Object.keys(g).map(k => ({ label: k === 'hrms' ? 'HR' : k[0].toUpperCase() + k.slice(1), items: g[k] }));
    } catch (e) { this.say(httpErrorText(e), true); }
    await this.load();
  }
  async load(): Promise<void> { try { this.rows = (await this.get<any[]>('/insights/api/reports/')) || []; } catch { this.rows = []; } this.cd.markForCheck(); }
  modelLabel(k: string): string { return this.meta?.models?.find((m: any) => m.key === k)?.label || k; }
  shareLabel(s: string): string { return ({ me: 'Only me', all: 'Everybody', groups: 'Groups' } as any)[s] || s; }
  startNew(): void { this.f = { name: '', section: 'My reports', description: '', model: '', columns: [], filters: [], group_by: '', aggregates: [], limit: 0, date_field: '', shared: 'me', groups: [] }; this.fields = []; this.pv = null; this.sortField = ''; this.sortDir = ''; }
  async edit(r: any): Promise<void> {
    this.f = JSON.parse(JSON.stringify(r)); this.pv = null;
    this.sortDir = (r.sort || '').startsWith('-') ? '-' : ''; this.sortField = (r.sort || '').replace(/^-/, '');
    await this.loadFields();
  }
  async pickModel(): Promise<void> { this.f.columns = []; this.f.filters = []; this.f.group_by = ''; this.f.aggregates = []; this.f.date_field = ''; this.pv = null; await this.loadFields(); }
  async loadFields(): Promise<void> {
    this.fields = [];
    if (!this.f.model) { return; }
    try { this.fields = await this.get<any[]>(`/insights/api/fields/?model=${encodeURIComponent(this.f.model)}`); } catch (e) { this.say(httpErrorText(e), true); }
    if (!this.f.columns.length) {   // a start: the code / name like columns
      const pick = this.fields.filter(x => !x.related && x.type !== 'link' && x.key !== 'id').slice(0, 4);
      this.f.columns = pick.map(x => ({ field: x.key, label: '' }));
    }
    this.cd.markForCheck();
  }
  field(k: string): any { return this.fields.find(x => x.key === k) || {}; }
  label(k: string): string { return this.field(k).label || k; }
  ops(k: string): string[] { return OPS_FOR[this.field(k).type] || OPS_FOR['text']; }
  opLabel(o: string): string { return OP_LABEL[o] || o; }
  noValue(o: string): boolean { return NO_VALUE.includes(o); }
  choices(k: string): any[] | null { return this.field(k).choices || null; }
  inputType(k: string, op: string): string { const t = this.field(k).type; return ['last_days', 'next_days'].includes(op) || t === 'number' || t === 'link' ? 'number' : (t === 'date' || t === 'datetime' ? 'date' : 'text'); }
  numberFields(): any[] { return this.fields.filter(x => x.type === 'number' && x.key !== 'id'); }
  dateFields(): any[] { return this.fields.filter(x => x.type === 'date' || x.type === 'datetime'); }
  newFilter(): void { const x = this.fields.find(y => !y.related && y.key !== 'id') || this.fields[0]; this.f.filters.push({ field: x.key, op: this.ops(x.key)[0], value: '', value2: '' }); }
  addColumn(): void { if (this.addCol && !this.f.columns.some((c: any) => c.field === this.addCol)) { this.f.columns.push({ field: this.addCol, label: '' }); } this.addCol = ''; }
  move(i: number, d: number): void { const j = i + d; if (j < 0 || j >= this.f.columns.length) { return; } const c = this.f.columns; [c[i], c[j]] = [c[j], c[i]]; }
  addAgg(): void {
    if (!this.aggPick) { return; }
    const [fn, field] = this.aggPick === 'count' ? ['count', ''] : this.aggPick.split(':');
    if (!this.f.aggregates.some((a: any) => a.fn === fn && a.field === field)) { this.f.aggregates.push({ fn, field }); }
    this.aggPick = '';
  }
  aggLabel(a: any): string { return a.fn === 'count' ? 'Number of records' : `${({ sum: 'Total', avg: 'Average', min: 'Lowest', max: 'Highest' } as any)[a.fn]} ${this.label(a.field)}`; }
  tog(list: number[], v: number): void { const i = list.indexOf(v); if (i >= 0) { list.splice(i, 1); } else { list.push(v); } }
  body(): any { return { ...this.f, sort: this.sortField ? this.sortDir + this.sortField : '', aggregates: this.f.group_by && !this.f.aggregates.length ? [{ fn: 'count', field: '' }] : this.f.aggregates }; }
  async preview(): Promise<void> { await this.act(async () => { this.pv = await this.post('/insights/api/reports/preview/', this.body()); }); }
  async save(): Promise<void> {
    if (await this.act(async () => { const r = await this.post('/insights/api/reports/', this.body()); this.f.id = r.id; this.say(`Saved – "${r.name}" is in the report centre under ${r.section}.`); })) { await this.load(); }
  }
  async remove(r: any): Promise<void> { if (!(await zConfirm(`Delete the report "${r.name}"? Dashboards and schedules that use it stop showing it.`))) { return; } if (await this.act(() => this.del(`/insights/api/reports/${r.id}/`), 'Deleted.')) { await this.load(); } }
}

/* ------------------------------------------------------------------------------------------------ dashboards */

/* v1.73.5 – dashboard page: hero, date filter, card menu, drill-down drawer, themes */
const DASH_STYLES = `
  .zd { max-width: none; width: 100%; position: relative; }   /* v1.79.7: fills the page (a 1320px cap left a blank band on wide screens) */
  .zd > * { flex-shrink: 0; }
  .zd-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 6px; min-height: 170px; color: #667085; font-size: 13px; padding: 12px; }
  .zd-empty mat-icon { font-size: 34px; width: 34px; height: 34px; color: #c7cbe0; } .zd-empty b { color: #344054; font-size: 14px; } .zd-empty span { max-width: 300px; }   /* v1.73.14 merge: the hero was squeezed to 44px where .zd is a flex column */
  .zd mat-icon, .zd-drawer mat-icon { opacity: 1 !important; color: inherit !important; }
  .zd-views mat-icon { font-size: 22px; width: 22px; height: 22px; }
  .zd .zin-board.g .zin-card { overflow: visible; } .zd .zin-card:has(.zd-menu) { z-index: 30; }
  .zd-clip { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
  .zd .zin-card h4, .zd .zin-card > *:not(.zd-clip):not(.zd-menu) { position: relative; }
  .zd-hero { border-radius: 20px; padding: 22px 26px; color: #fff; display: flex; gap: 16px; align-items: center; justify-content: space-between; flex-wrap: wrap; position: relative; overflow: hidden; margin-bottom: 14px; box-shadow: 0 12px 30px rgba(43,26,110,.25); }
  .zd-hero:before { content: ''; position: absolute; right: -80px; top: -120px; width: 320px; height: 320px; border-radius: 50%; background: rgba(255,255,255,.10); }
  .zd-hero:after { content: ''; position: absolute; right: 180px; bottom: -140px; width: 240px; height: 240px; border-radius: 50%; background: rgba(255,255,255,.07); }
  .zd-hero-l, .zd-hero-r { position: relative; z-index: 1; }
  .zd-hero h2 { margin: 2px 0 4px; font-size: 26px; font-weight: 700; letter-spacing: -.01em; color: #fff; }
  .zd-hero p { margin: 0; opacity: .86; font-size: 13px; }
  .zd-kick { display: flex; align-items: center; gap: 6px; font-size: 11.5px; letter-spacing: .14em; text-transform: uppercase; opacity: .85; font-weight: 600; }
  .zd-kick mat-icon { font-size: 16px; width: 16px; height: 16px; }
  .zd-hero-r { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .zd-pick { background: rgba(255,255,255,.16); color: #fff; border: 1px solid rgba(255,255,255,.3); border-radius: 10px; padding: 8px 12px; font-size: 13px; max-width: 260px; }
  .zd-pick option { color: #1B1640; }
  .zd-themes { display: flex; gap: 6px; padding: 5px 8px; border-radius: 999px; background: rgba(255,255,255,.14); }
  .zd-themes button { width: 20px; height: 20px; border-radius: 50%; border: 2px solid rgba(255,255,255,.8); cursor: pointer; padding: 0; }
  .zd-themes button.on { box-shadow: 0 0 0 2px #fff, 0 0 0 4px rgba(255,255,255,.35); }
  .zd-hbtn { display: inline-flex; align-items: center; gap: 6px; border-radius: 10px; padding: 8px 14px; font-weight: 600; font-size: 13px; cursor: pointer; background: rgba(255,255,255,.14); color: #fff; border: 1px solid rgba(255,255,255,.3); }
  .zd-hbtn.solid { background: #fff; color: #2A1B6E; border-color: #fff; }
  .zd-hbtn mat-icon { font-size: 18px; width: 18px; height: 18px; }
  .zd-filter { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; background: #fff; border-radius: 14px; padding: 10px 14px; margin-bottom: 16px; box-shadow: 0 1px 2px rgba(27,22,64,.06), 0 6px 18px rgba(27,22,64,.05); position: sticky; top: 0; z-index: 5; }
  .zd-filter > mat-icon { color: #6D4AFF; }
  .zd-chip { border: 1px solid #E1DEF0; background: #F7F6FC; color: #3A3F55; border-radius: 999px; padding: 6px 13px; font-size: 12.5px; cursor: pointer; font-weight: 500; }
  .zd-chip:hover { border-color: #B9AAF7; } .zd-chip.on { background: #6D4AFF; border-color: #6D4AFF; color: #fff; }
  .zd-custom { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; color: #5d6670; }
  .zd-custom input { border: 1px solid #E1DEF0; border-radius: 8px; padding: 5px 8px; font-size: 12.5px; }
  .zd-range { margin-left: auto; display: inline-flex; align-items: center; gap: 5px; font-size: 12.5px; color: #5d6670; } .zd-range mat-icon { font-size: 16px; width: 16px; height: 16px; }
  .zd-link { border: 0; background: none; color: #6D4AFF; font-weight: 600; font-size: 12.5px; cursor: pointer; }
  .zd-hint { font-size: 12.5px; color: #6D4AFF; margin: 0 0 10px; }
  .zin-board.g.edit .zin-card { cursor: grab; outline: 2px dashed #CFC6FF; outline-offset: -2px; }
  .zin-board.g .zin-card.over { outline: 2px solid #6D4AFF; }
  .zd-more { flex: none !important; border: 0; background: none; cursor: pointer; width: 28px; height: 28px; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; color: #8A90A2; padding: 0; }
  .zd-more:hover { background: rgba(109,74,255,.1); color: #6D4AFF; } .zin-kpi.fill .zd-more { color: rgba(255,255,255,.85); } .zin-kpi.fill .zd-more:hover { background: rgba(255,255,255,.18); }
  .zd-more mat-icon { font-size: 20px; width: 20px; height: 20px; }
  .zd-menu { position: absolute; right: 12px; top: 50px; z-index: 20; width: 300px; background: #fff; color: #1B1640; border-radius: 14px; padding: 12px 14px; box-shadow: 0 18px 50px rgba(27,22,64,.25); border: 1px solid #ECEAF5; text-align: left; }
  .zd-menu .lab { font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #8A90A2; margin: 4px 0 6px; }
  .zd-views { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 6px; }
  .zd-views button { border: 1px solid #ECEAF5; background: #FAFAFD; border-radius: 10px; padding: 6px 2px; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 2px; color: #3A3F55; }
  .zd-views button.on { border-color: #6D4AFF; background: #F1EDFF; color: #6D4AFF; } .zd-views small { font-size: 10.5px; }
  .zd-mrow { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px; }
  .zd-menu label { display: flex; flex-direction: column; gap: 3px; font-size: 11.5px; color: #6B7185; } .zd-menu select, .zd-menu input { border: 1px solid #E1DEF0; border-radius: 8px; padding: 5px 7px; font-size: 12.5px; color: #1B1640; }
  .zd-mfull { margin-top: 8px; }
  .zd-mact { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; border-top: 1px solid #F0EEF7; padding-top: 10px; }
  .zd-mact a, .zd-mact button { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; border: 0; background: #F4F2FB; color: #3A3F55; border-radius: 8px; padding: 5px 9px; cursor: pointer; text-decoration: none; }
  .zd-mact mat-icon { font-size: 16px; width: 16px; height: 16px; } .zd-mact .danger { background: #FDECEF; color: #C2334F; }
  .zd-menu .note { font-size: 11.5px; color: #8A90A2; margin: 8px 0 0; }
  .dr { cursor: pointer; } .zin-legend .dr:hover span, .zin-prog .row.dr:hover span { color: #6D4AFF; text-decoration: underline; }
  .zin-kpi .big.dr:hover { text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 6px; }
  .zin-board.g tr.dr:hover td { background: #F4F1FF; }
  .zd-drillbtn { align-self: flex-end; margin-top: auto; border: 0; background: none; color: #6D4AFF; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; padding: 6px 0 0; }
  .zd-drillbtn mat-icon { font-size: 18px; width: 18px; height: 18px; }
  .zd-skel { display: flex; flex-direction: column; gap: 10px; padding: 6px 0; }
  .zd-skel i { display: block; height: 14px; border-radius: 7px; background: linear-gradient(90deg,#F0EFF6 25%,#E4E1F1 37%,#F0EFF6 63%); background-size: 400% 100%; animation: zdsh 1.3s ease infinite; }
  .zd-skel i:nth-child(2) { width: 80%; } .zd-skel i:nth-child(3) { width: 60%; }
  @keyframes zdsh { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
  .zd-scrim { position: fixed; inset: 0; background: rgba(15,12,40,.38); z-index: 3000; animation: zdfade .2s ease; }
  .zd-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(760px, 96vw); background: #fff; z-index: 3001; display: flex; flex-direction: column; box-shadow: -20px 0 60px rgba(15,12,40,.25); animation: zdslide .25s ease; }
  @keyframes zdslide { from { transform: translateX(40px); opacity: 0; } to { transform: none; opacity: 1; } } @keyframes zdfade { from { opacity: 0; } to { opacity: 1; } }
  .zd-dh { color: #fff; padding: 20px 22px; display: flex; justify-content: space-between; gap: 12px; }
  .zd-dh h3 { margin: 4px 0 10px; font-size: 21px; color: #fff; }
  .zd-dchips { display: flex; flex-wrap: wrap; gap: 8px; } .zd-dchips span { display: inline-flex; align-items: center; gap: 5px; background: rgba(255,255,255,.18); border-radius: 999px; padding: 4px 11px; font-size: 12.5px; }
  .zd-dchips mat-icon { font-size: 15px; width: 15px; height: 15px; }
  .zd-x { border: 0; background: rgba(255,255,255,.18); color: #fff; width: 34px; height: 34px; border-radius: 10px; cursor: pointer; flex: none; display: inline-flex; align-items: center; justify-content: center; }
  .zd-dtools { display: flex; align-items: center; gap: 8px; padding: 12px 22px; border-bottom: 1px solid #F0EEF7; }
  .zd-search { flex: 1; display: flex; align-items: center; gap: 6px; border: 1px solid #E1DEF0; border-radius: 10px; padding: 6px 10px; } .zd-search input { border: 0; outline: 0; flex: 1; font-size: 13px; }
  .zd-search mat-icon { color: #8A90A2; font-size: 18px; width: 18px; height: 18px; }
  .zd-dtools button, .zd-dtools a { display: inline-flex; align-items: center; gap: 5px; border: 1px solid #E1DEF0; background: #fff; border-radius: 10px; padding: 7px 11px; font-size: 12.5px; cursor: pointer; color: #3A3F55; text-decoration: none; }
  .zd-dtools mat-icon { font-size: 17px; width: 17px; height: 17px; }
  .zd-dtable { overflow: auto; flex: 1; padding: 0 22px 22px; }
  .zd-dtable table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  .zd-dtable th { position: sticky; top: 0; background: #fff; text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: #8A90A2; padding: 10px 8px; border-bottom: 1px solid #ECEAF5; }
  .zd-dtable td { padding: 9px 8px; border-bottom: 1px solid #F4F3F9; color: #2B2F45; white-space: nowrap; max-width: 220px; overflow: hidden; text-overflow: ellipsis; }
  .zd-dtable td.num { text-align: right; font-variant-numeric: tabular-nums; } .zd-dtable tr.link { cursor: pointer; } .zd-dtable tr.link:hover td { background: #F6F3FF; }
  .zd-dtable td.go { width: 24px; color: #B3B8C7; } .zd-dtable td.go mat-icon { font-size: 18px; width: 18px; height: 18px; }
  /* dark theme */
  .zd.th-midnight { background: #0E1120; border-radius: 22px; padding: 14px; }
  .zd.th-midnight .zd-filter { background: #171B2E; box-shadow: none; } .zd.th-midnight .zd-chip { background: #1F2438; border-color: #2C3250; color: #C9CCE0; }
  .zd.th-midnight .zd-chip.on { background: #8B6CFF; border-color: #8B6CFF; color: #fff; } .zd.th-midnight .zd-range, .zd.th-midnight .zd-hint { color: #9AA0BC; }
  .zd.th-midnight .zin-board.g .zin-card:not(.fill) { background: #171B2E; box-shadow: 0 0 0 1px #242A44; }
  .zd.th-midnight .zin-board.g .zin-card h4 { color: #EDEEF7; } .zd.th-midnight .zin-card .big { color: #fff; } .zd.th-midnight .zin-card .sub { color: #9AA0BC; }
  .zd.th-midnight .zin-legend span, .zd.th-midnight .zin-prog .row span { color: #C9CCE0; } .zd.th-midnight .zin-legend b, .zd.th-midnight .zin-prog .row b { color: #fff; }
  .zd.th-midnight .zin-prog .bar { background: #242A44; } .zd.th-midnight .zin-board.g td { color: #D7DAEA; border-color: #242A44; }
  .zd.th-midnight .zin-board.g tr:nth-child(even) td { background: #1A1F33; } .zd.th-midnight .zin-board.g th { color: #8A90AD; }
  .zd.th-midnight .zd-skel i { background: linear-gradient(90deg,#1F2438 25%,#2A3050 37%,#1F2438 63%); background-size: 400% 100%; }
  .zd.th-midnight canvas { filter: brightness(1.05); }
  .zd-def h3 { display: flex; align-items: center; gap: 6px; margin: 0 0 8px; }
  .zd-def-now { font-size: 13px; color: #3A3F55; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin: 0 0 10px; }
  .zd-def-tag { display: inline-flex; align-items: center; gap: 4px; padding: 3px 4px 3px 10px; border-radius: 14px; background: #F1EDFF; color: #4B32C3; font-size: 12.5px; }
  .zd-def-tag.co { background: #E7F6F1; color: #0E7A5F; }
  .zd-def-tag small { opacity: .75; }
  .zd-def-tag button { all: unset; cursor: pointer; width: 18px; text-align: center; border-radius: 50%; }
  .zd-def-tag button:hover { background: rgba(0,0,0,.08); }
  .zd-def-hint { font-size: 12px; color: #6B7185; margin: 6px 0 0; }
`;

@Component({
  selector: 'z-dashboards',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, MatIconModule, ZChartComponent],
  encapsulation: ViewEncapsulation.None,
  styles: [ZAD_STYLES + INS_STYLES + DASH_STYLES],
  template: `
<div class="zd" [ngClass]="'th-' + theme" data-dashboards>
  <div class="zd-hero" [style.background]="themeObj().hero">
    <div class="zd-hero-l"><div class="zd-kick"><mat-icon>dashboard</mat-icon>Dashboards</div>
      <h2>{{ cur ? cur.name : 'Dashboards' }}</h2>
      <p *ngIf="cur">{{ shown().length }} <span>cards</span> · <span>{{ rangeText() }}</span> · <span>live from ZEO · click any figure to see its records</span></p>
      <p *ngIf="!cur">Dashboards made of report cards – every card follows the rights of the person looking at it.</p></div>
    <div class="zd-hero-r">
      <select class="zd-pick" *ngIf="list.length" [ngModel]="cur?.id" (ngModelChange)="open($event)" aria-label="Dashboard" data-dash-pick><option *ngFor="let d of list" [ngValue]="d.id">{{ dn(d.name) }}{{ d.shared !== 'me' ? ' ' + tt('(shared)') : '' }}</option></select>
      <div class="zd-themes" *ngIf="cur" role="group" aria-label="Theme"><button type="button" *ngFor="let t of THEMES" [class.on]="theme === t.key" [style.background]="t.swatch" (click)="setTheme(t.key)" [title]="t.label" [attr.aria-label]="t.label + ' theme'"></button></div>
      <button type="button" class="zd-hbtn" *ngIf="cur" (click)="defOpen = !defOpen" [class.on]="defOpen" data-dash-default-btn><mat-icon>push_pin</mat-icon>Default</button>
      <button type="button" class="zd-hbtn" *ngIf="cur?.can_edit" (click)="editing = !editing; menuFor = null" data-dash-edit><mat-icon>{{ editing ? 'check' : 'tune' }}</mat-icon>{{ editing ? 'Done' : 'Customize' }}</button>
      <button type="button" class="zd-hbtn solid" (click)="create()" data-dash-new><mat-icon>add</mat-icon>New</button></div>
  </div>
  <div class="zd-filter" *ngIf="cur" data-dash-filter>
    <mat-icon>date_range</mat-icon>
    <button type="button" *ngFor="let p of PRESETS" class="zd-chip" [class.on]="preset === p.key" (click)="setPreset(p.key)" [attr.data-preset]="p.key">{{ p.label }}</button>
    <span class="zd-custom" *ngIf="preset === 'custom'"><input type="date" [(ngModel)]="cfrom" aria-label="From"><span>to</span><input type="date" [(ngModel)]="cto" aria-label="To"><button type="button" class="zd-chip on" (click)="applyCustom()" [disabled]="!cfrom || !cto">Apply</button></span>
    <span class="zd-range"><mat-icon>schedule</mat-icon>{{ rangeText() }}</span>
    <button type="button" class="zd-link" *ngIf="cur?.can_edit && filterDirty()" (click)="saveFilter()">Save as the default</button>
  </div>
  <p class="zad-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</p>
  <section class="zad-card zd-def" *ngIf="defOpen && cur" data-dash-default>
    <h3><mat-icon>push_pin</mat-icon>Open this dashboard first</h3>
    <p class="zd-def-now" *ngIf="(cur.default_for || []).length || (cur.my_default_for || []).length">It opens first in:
      <span class="zd-def-tag" *ngFor="let k of cur.my_default_for || []">{{ placeLabel(k) }} <small>(you)</small><button type="button" (click)="unsetDefault(k, 'me')" aria-label="Remove">×</button></span>
      <span class="zd-def-tag co" *ngFor="let k of cur.default_for || []">{{ placeLabel(k) }} <small>(everybody)</small><button type="button" *ngIf="meta?.admin" (click)="unsetDefault(k, 'company')" aria-label="Remove">×</button></span></p>
    <div class="zad-grid">
      <label>Where<select [(ngModel)]="defPlace" data-dash-default-place><option value="">Choose…</option><option *ngFor="let p of meta?.places || []" [value]="p.key">{{ p.label }}</option></select></label>
      <label>For<select [(ngModel)]="defScope" data-dash-default-scope><option value="me">Only me</option><option value="company" *ngIf="meta?.admin">Everybody (the company default)</option></select></label>
    </div>
    <p class="zd-def-hint">Where: Reports › Dashboards (what opens first), the Home dashboard or an app's "View dashboard". Everybody needs the dashboard shared (Customize › Who sees it).</p>
    <div class="zad-act"><button type="button" class="zad-btn primary" (click)="setDefault()" [disabled]="busy || !defPlace" data-dash-default-save>Make it the default</button>
      <button type="button" class="zad-btn" (click)="defOpen = false">Close</button></div>
  </section>
  <section class="zad-card" *ngIf="editing && cur" data-dash-editor>
    <div class="zad-grid"><label>Name<input [(ngModel)]="cur.name" maxlength="120" data-dash-name></label>
      <label>Who sees it<select [(ngModel)]="cur.shared" data-dash-share><option value="me">Only me</option><option value="all">Everybody</option><option value="groups">Chosen permission groups</option></select></label></div>
    <div class="zin-row" *ngIf="cur.shared === 'groups'"><label class="zad-chk" *ngFor="let g of meta?.groups || []"><input type="checkbox" [checked]="cur.groups.includes(g.id)" (change)="tog(cur.groups, g.id)"> {{ g.name }}</label></div>
    <h3 style="margin-top:12px"><mat-icon>add_chart</mat-icon>Add a card</h3>
    <div class="zad-grid">
      <label>Report<select [(ngModel)]="nc.report" (ngModelChange)="pickReport()" data-card-report><option value="">Choose…</option>
        <optgroup *ngFor="let g of reportGroups" [label]="g.section"><option *ngFor="let r of g.items" [value]="r.key">{{ r.title }}</option></optgroup></select></label>
      <label>Show as<select [(ngModel)]="nc.view" data-card-view><option value="number">A number (KPI tile)</option><option value="donut">A donut – shares by a column</option><option value="column">Columns by a column</option><option value="bar">Bars by a column</option><option value="progress">Top list with bars</option><option value="area">An area by month</option><option value="line">A line by month</option><option value="table">A short table</option></select></label>
      <label *ngIf="grouped(nc.view)">{{ monthly(nc.view) ? 'Date column' : 'Group by column' }}<select [(ngModel)]="nc.group" data-card-group><option value="">Choose…</option>
        <option *ngFor="let c of groupCols()" [value]="c.key">{{ c.label }}</option></select></label>
      <label *ngIf="nc.view !== 'table'">Value<select [(ngModel)]="nc.value" data-card-value><option value="count">Number of rows</option><option *ngFor="let c of numCols()" [value]="'sum:' + c.key">Total {{ c.label }}</option></select></label>
      <label>Period<select [(ngModel)]="nc.period"><option *ngFor="let p of meta?.periods || []" [value]="p.key">{{ p.label }}</option></select></label>
      <label>Size<select [(ngModel)]="nc.size"><option value="s">Small</option><option value="w">Wide</option><option value="f">Full width</option></select></label>
      <label>Title<input [(ngModel)]="nc.title" maxlength="80" [placeholder]="reportTitle(nc.report)" data-card-title></label>
      <label>Icon<input [(ngModel)]="nc.icon" maxlength="40" placeholder="automatic – e.g. payments, groups" data-card-icon></label>
      <label>Colour<span class="zin-swatch"><button type="button" *ngFor="let k of COLOR_KEYS" [style.background]="COLORS[k]" [class.on]="nc.color === k" (click)="nc.color = nc.color === k ? '' : k" [attr.aria-label]="k"></button></span></label>
    </div>
    <div class="zad-act"><button type="button" class="zad-btn primary" (click)="addCard()" [disabled]="busy || !nc.report || (grouped(nc.view) && !nc.group)" data-card-add>Add the card</button>
      <button type="button" class="zad-btn" (click)="saveDash()" [disabled]="busy" data-dash-save>Save</button>
      <button type="button" class="zad-btn danger" (click)="removeDash()">Delete the dashboard</button></div>
  </section>
  <p class="zd-hint" *ngIf="editing">Drag the cards to change their order · use ⋮ on a card to change its chart, colour, size or period.</p>
  <div class="zin-board g" *ngIf="cur" [class.edit]="editing">
    <div class="zin-card" *ngFor="let c of shown(); let i = index" [ngClass]="[c.size || 's', c.view === 'number' ? 'zin-kpi' : '', c.view === 'number' && kpiFill(i) ? 'fill' : '', dragOver === i ? 'over' : '']"
         [style.background]="c.view === 'number' && kpiFill(i) ? kpiBg(c, i) : null" [attr.data-card]="c.view" [attr.draggable]="editing ? 'true' : null"
         (dragstart)="dragFrom = i" (dragover)="$event.preventDefault(); dragOver = i" (dragleave)="dragOver = -1" (drop)="dropOn(i)">
      <div class="zd-clip" *ngIf="c.view === 'number' && kpiFill(i)"><div class="blob"></div><div class="blob2"></div></div>
      <h4><span class="zin-ic" [style.background]="c.view === 'number' && kpiFill(i) ? 'rgba(255,255,255,.2)' : hue(c, i) + '1A'" [style.color]="c.view === 'number' && kpiFill(i) ? '#fff' : hue(c, i)"><mat-icon>{{ editing ? 'drag_indicator' : iconOf(c) }}</mat-icon></span><span>{{ data[c.id]?.title || c.title || reportTitle(c.report) }}</span>
        <button type="button" class="zd-more" (click)="menuFor = menuFor === c.id ? null : c.id; $event.stopPropagation()" [attr.aria-label]="'Options of ' + (c.title || 'the card')" data-card-menu><mat-icon>more_vert</mat-icon></button></h4>
      <div class="zd-menu" *ngIf="menuFor === c.id" (click)="$event.stopPropagation()" data-card-options>
        <div class="lab">Show as</div>
        <div class="zd-views"><button type="button" *ngFor="let v of viewsFor(c)" [class.on]="c.view === v.key" (click)="setCard(c, { view: v.key, size: v.key === 'number' ? 's' : (c.size === 's' ? 'w' : c.size) })" [title]="v.label"><mat-icon>{{ v.icon }}</mat-icon><small>{{ v.short }}</small></button></div>
        <div class="lab">Colour</div>
        <div class="zin-swatch"><button type="button" *ngFor="let k of COLOR_KEYS" [style.background]="COLORS[k]" [class.on]="c.color === k" (click)="setCard(c, { color: c.color === k ? '' : k })" [attr.aria-label]="k"></button></div>
        <div class="zd-mrow"><label>Size<select [ngModel]="c.size" (ngModelChange)="setCard(c, { size: $event })"><option value="s">Small</option><option value="w">Wide</option><option value="f">Full width</option></select></label>
          <label>Period<select [ngModel]="c.period" (ngModelChange)="setCard(c, { period: $event })"><option *ngFor="let p of meta?.periods || []" [value]="p.key">{{ p.label }}</option></select></label></div>
        <label class="zd-mfull">Title<input [ngModel]="c.title" (change)="setCard(c, { title: $any($event.target).value })" maxlength="80" [placeholder]="reportTitle(c.report)"></label>
        <div class="zd-mact"><a [routerLink]="['/main-sidebar/report-options/r', c.report]"><mat-icon>open_in_new</mat-icon>Open the report</a>
          <button type="button" (click)="drill(c, '*')"><mat-icon>table_rows</mat-icon>All records</button>
          <button type="button" class="danger" *ngIf="cur.can_edit" (click)="removeCard(c)"><mat-icon>delete</mat-icon>Remove</button></div>
        <p class="note" *ngIf="!cur.can_edit">Changes are only for you, until the page is reloaded.</p>
      </div>
      <ng-container *ngIf="data[c.id] as d; else loading">
        <div class="err" *ngIf="d.error">{{ d.error }}</div>
        <ng-container *ngIf="!d.error">
          <ng-container *ngIf="d.view === 'number'"><div class="big dr" (click)="drill(c, '*')" title="Show the records">{{ fmt(d.value) }}</div>
            <div class="sub"><span class="zin-delta" *ngIf="d.delta !== null && d.delta !== undefined" [ngClass]="d.delta > 0.05 ? 'up' : (d.delta < -0.05 ? 'down' : 'flat')"><mat-icon>{{ d.delta > 0.05 ? 'trending_up' : (d.delta < -0.05 ? 'trending_down' : 'trending_flat') }}</mat-icon>{{ d.delta > 0 ? '+' : '' }}{{ d.delta }}%</span>{{ tileSub(d) }}</div><!-- v1.73.4 trend --></ng-container>
          <div class="zd-empty" *ngIf="noData(d)" data-card-empty><mat-icon>insights</mat-icon><b>{{ tt('No data yet') }}</b><span>{{ tt('Figures appear here as soon as records are added for this period.') }}</span></div>
          <ng-container *ngIf="!noData(d)">
          <z-chart (pick)="drill(c, d.labels[$event])" *ngIf="d.view === 'bar'" type="bar" [horizontal]="true" [gradient]="true" [color]="hue(c, i)" [labels]="d.labels" [values]="d.values" [height]="Math.max(140, d.labels.length * 30)" [ariaLabel]="d.title"></z-chart>
          <z-chart (pick)="drill(c, d.labels[$event])" *ngIf="d.view === 'column'" type="bar" [gradient]="true" [palette]="PAL" [labels]="nl(d.labels)" [values]="d.values" [height]="220" [ariaLabel]="d.title"></z-chart>
          <z-chart (pick)="drill(c, d.labels[$event])" *ngIf="d.view === 'line'" type="line" [color]="hue(c, i)" [labels]="mlab(d.labels)" [values]="d.values" [height]="190" [ariaLabel]="d.title"></z-chart>
          <z-chart (pick)="drill(c, d.labels[$event])" *ngIf="d.view === 'area'" type="line" [gradient]="true" [color]="hue(c, i)" [labels]="mlab(d.labels)" [values]="d.values" [height]="210" [ariaLabel]="d.title"></z-chart>
          <div class="zin-donut" *ngIf="d.view === 'donut'"><div><z-chart (pick)="drill(c, d.labels[$event])" type="doughnut" [palette]="PAL" [labels]="nl(d.labels)" [values]="d.values" [height]="190" [centerText]="short(d.value)" [centerSub]="tt('in total')" [ariaLabel]="d.title"></z-chart></div>
            <div class="zin-legend"><div class="dr" *ngFor="let l of d.labels; let k = index" (click)="drill(c, l)" title="Show the records"><i [style.background]="PAL[k % PAL.length]"></i><span [title]="l">{{ dn(l) }}</span><b>{{ fmt(d.values[k]) }}</b><em>{{ pct(d.values[k], d.value) }}</em></div></div></div>
          <div class="zin-prog" *ngIf="d.view === 'progress'"><div class="row dr" *ngFor="let l of d.labels; let k = index" (click)="drill(c, l)" title="Show the records"><span [title]="l">{{ dn(l) }}</span><b>{{ fmt(d.values[k]) }} <small style="color:#8A90A2;font-weight:500">{{ pct(d.values[k], d.value) }}</small></b>
            <div class="bar"><i [style.width.%]="barW(d, k)" [style.background]="'linear-gradient(90deg,' + PAL[k % PAL.length] + 'AA,' + PAL[k % PAL.length] + ')'"></i></div></div></div>
          <div class="sub" style="margin-top:6px" *ngIf="d.view !== 'number' && d.view !== 'table'">{{ subLabel(d.value_label) }} <span>by</span> {{ d.group_label | lowercase }} · {{ fmt(d.value) }} <span>in all</span></div>
          <ng-container *ngIf="d.view === 'table'"><table><tr><th *ngFor="let col of d.columns">{{ col.label }}</th></tr>
            <tr *ngFor="let r of d.rows" class="dr" (click)="openRow(r)"><td *ngFor="let col of d.columns">{{ cell(r[col.key]) }}</td></tr></table>
            <div class="sub" *ngIf="d.more">and {{ d.more }} more</div></ng-container>
          </ng-container>
        </ng-container>
      </ng-container>
      <ng-template #loading><div class="zd-skel"><i></i><i></i><i></i></div></ng-template>
      <button type="button" class="zd-drillbtn" *ngIf="data[c.id] && !data[c.id].error && c.view !== 'number' && !noData(data[c.id])" (click)="drill(c, '*')">{{ tt('View records') }} <mat-icon>chevron_right</mat-icon></button>
    </div>
    <p class="zad-muted" *ngIf="!cur.cards.length">No cards yet – press Customize and add one, or use "Add to a dashboard" on any report.</p>
  </div>
  <div class="zd-scrim" *ngIf="dr" (click)="dr = null"></div>
  <aside class="zd-drawer" *ngIf="dr" role="dialog" aria-modal="true" [attr.aria-label]="dr.title" data-drill>
    <div class="zd-dh" [style.background]="themeObj().hero"><div><div class="zd-kick">{{ dr.title }}</div>
      <h3>{{ dr.label && dr.label !== '*' ? (dr.group_label ? dr.group_label + ': ' : '') + (monthLabel(dr.label)) : 'All records' }}</h3>
      <div class="zd-dchips"><span><mat-icon>format_list_numbered</mat-icon>{{ dr.loading ? '…' : fmt(dr.count) }} <span>records</span></span>
        <span *ngIf="!dr.loading && dr.value_label && dr.value_label !== 'Number'"><mat-icon>functions</mat-icon>{{ subLabel(dr.value_label) }} {{ fmt(dr.value) }}</span>
        <span *ngIf="dr.period"><mat-icon>schedule</mat-icon>{{ dmy(dr.period.from) }} – {{ dmy(dr.period.to) }}</span></div></div>
      <button type="button" class="zd-x" (click)="dr = null" aria-label="Close"><mat-icon>close</mat-icon></button></div>
    <div class="zd-dtools"><span class="zd-search"><mat-icon>search</mat-icon><input [(ngModel)]="drq" placeholder="Search these records" aria-label="Search"></span>
      <button type="button" (click)="exportCsv()" [disabled]="dr.loading"><mat-icon>download</mat-icon>Export</button>
      <a [routerLink]="['/main-sidebar/report-options/r', dr.report]" (click)="dr = null"><mat-icon>open_in_new</mat-icon>Full report</a></div>
    <div class="zd-skel" *ngIf="dr.loading"><i></i><i></i><i></i><i></i></div>
    <div class="err" *ngIf="dr.error">{{ dr.error }}</div>
    <div class="zd-dtable" *ngIf="!dr.loading && !dr.error"><table><thead><tr><th *ngFor="let col of dr.columns">{{ col.label }}</th><th></th></tr></thead>
      <tbody><tr *ngFor="let r of drRows()" (click)="openRow(r)" [class.link]="r._url || r._id"><td *ngFor="let col of dr.columns" [class.num]="col.type === 'number'">{{ col.type === 'number' ? fmt(r[col.key]) : (col.type === 'date' ? dmy(r[col.key]) : cell(r[col.key])) }}</td><td class="go"><mat-icon *ngIf="r._url || r._id">chevron_right</mat-icon></td></tr></tbody></table>
      <p class="zad-muted" *ngIf="!drRows().length">No records.</p><p class="zad-muted" *ngIf="dr.more">and {{ dr.more }} more – open the full report.</p></div>
  </aside>
</div>`,
})
export class ZDashboardsComponent extends Base implements OnInit, OnDestroy {
  Math = Math;
  meta: any = null; list: any[] = []; cur: any = null; data: Record<string, any> = {}; editing = false; reportGroups: any[] = []; cols: any[] = [];
  nc: any = this.blank();
  constructor(http: HttpClient, rec: ZRecordService, cd: ChangeDetectorRef, private route: ActivatedRoute, private router: Router) { super(http, rec, cd); }
  blank(): any { return { report: '', view: 'number', group: '', value: 'count', period: 'report', size: 's', title: '', icon: '', color: '' }; }
  async ngOnInit(): Promise<void> {
    try {
      this.meta = await this.get('/insights/api/meta/');
      const g: any = {};
      for (const r of this.meta.reports) { (g[r.section] = g[r.section] || []).push(r); }
      this.reportGroups = Object.keys(g).map(k => ({ section: k, items: g[k] }));
    } catch (e) { this.say(httpErrorText(e), true); }
    await this.loadList();
    let want = Number(this.route.snapshot.queryParamMap.get('d') || 0);
    const suite = this.route.snapshot.paramMap.get('suite');   // v1.105.4 an app's Reports › Dashboards
    const app = this.route.snapshot.queryParamMap.get('app') || (suite ? (DASH_PLACE_OF_SUITE[suite] || suite) : null);   // v1.73.6: "View dashboard" on an app home
    if (!want && app) { try { const r: any = await this.get(`/insights/api/dashboards/for-app/${encodeURIComponent(app)}/`); want = r?.id || 0; } catch { want = 0; } }
    // v1.105.4 the dashboard chosen to open first on Reports › Dashboards (the user's own, else the company's)
    if (!want && !app) { try { const r: any = await this.get('/insights/api/dashboards/for-app/start/'); want = r?.id || 0; } catch { want = 0; } }
    // v1.62.0 reports: the HRMS report centre opens the HR dashboard first (not the Assets / HSE one)
    const first = (/\/report-options\//.test(location.pathname) && this.list.find(d => d.suite === 'hrms')) || this.list[0];
    if (this.openSeq || this.cur) { return; }   // the person already opened or made one meanwhile
    if (want || this.list.length) { await this.open(want || first.id); }
  }
  // v1.62.0 reports: "Total Total cost" → "Total cost"; dates dd/mm/yyyy
  subLabel(v: any): string {
    if (String(v ?? '') === 'Number') { return i18nT('Count'); }
    const s = String(v ?? '').replace(/^(Total|Average)\s+(Total|Average)\s+/i, '$1 ').replace(/^(\w+)\s+\1\b/i, '$1');
    // v1.73.21 Arabic: "Total صافي الراتب" – the aggregate word in the reader's language too
    const m = /^(Total|Average|Lowest|Highest)\s+(.+)$/.exec(s);
    return m ? i18nT(m[1] + ' {0}', [i18nT(m[2])]) : i18nT(s);
  }
  /** v1.73.21 the line under a KPI tile, every part in the reader's language (was one English-glued text). */
  tileSub(d: any): string {
    const parts: string[] = [];
    const head = (d.delta !== null && d.delta !== undefined ? i18nT('vs {0} before', [this.fmt(d.prev)]) + ' · ' : '') + this.subLabel(d.value_label);
    parts.push(head);
    if (d.period) { parts.push((d.period_note ? i18nT(d.period_note) + ': ' : '') + this.dmy(d.period.from) + ' – ' + this.dmy(d.period.to)); }
    return parts.join(' · ');
  }
  tt(s: string): string { return i18nT(s); }
  dn(s: any): string { return i18nName(s); }
  /** chart labels in the reader's language (seeded names: nationalities, leave types …); one array per data set and language,
   *  so the chart is not redrawn on every check */
  private nlCache = new WeakMap<any[], { lang: string; v: string[] }>();
  nl(a: any): any {
    if (!Array.isArray(a)) { return a; }
    const lang = packLang(); const c = this.nlCache.get(a);
    if (c && c.lang === lang) { return c.v; }
    const v = a.map(x => i18nName(x)); this.nlCache.set(a, { lang, v }); return v;
  }
  dmy(v: any): string { const m = String(v ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]}` : String(v ?? ''); }
  // v1.105.4 make a dashboard the default of a place (Reports › Dashboards, Home, an app's "View dashboard") – for me or for everybody
  defOpen = false; defPlace = ''; defScope = 'me';
  placeLabel(k: string): string { return (this.meta?.places || []).find((p: any) => p.key === k)?.label || k; }
  async setDefault(): Promise<void> {
    const place = this.defPlace, scope = this.defScope;
    if (scope === 'company' && this.cur.shared === 'me') {   // a default for everybody must be seen by them: offer to share it
      if (!(await zConfirm(i18nT('Only you see "{0}". Share it with everybody so it can open first for them?', [this.cur.name])))) { return; }
      if (!(await this.act(async () => { this.cur = { ...this.cur, ...(await this.post('/insights/api/dashboards/', { id: this.cur.id, name: this.cur.name, shared: 'all', groups: this.cur.groups, cards: this.cur.cards, options: this.cur.options || {} })) }; }))) { return; }
    }
    if (await this.act(async () => { this.cur = { ...this.cur, ...(await this.post(`/insights/api/dashboards/${this.cur.id}/default/`, { place, scope })) }; },
                       `"${this.cur.name}" now opens first in ${this.placeLabel(place)}${scope === 'company' ? ' for everybody' : ' for you'}.`)) { await this.loadList(); }
  }
  async unsetDefault(place: string, scope: string): Promise<void> {
    if (await this.act(async () => { this.cur = { ...this.cur, ...(await this.del(`/insights/api/dashboards/${this.cur.id}/default/?place=${encodeURIComponent(place)}&scope=${scope}`)) }; },
                       `Removed – ${this.placeLabel(place)} opens its standard dashboard.`)) { await this.loadList(); }
  }
  async loadList(): Promise<void> { try { this.list = (await this.get<any[]>('/insights/api/dashboards/')) || []; } catch { this.list = []; } this.cd.markForCheck(); }
  private gone = false;
  ngOnDestroy(): void { this.gone = true; }
  private openSeq = 0;   // v1.105.4 the dashboard opened last wins (a New made while the page still opens its default is not replaced by it)
  async open(id: number): Promise<void> {
    const seq = ++this.openSeq;
    this.data = {};
    let d: any;
    try { d = await this.get(`/insights/api/dashboards/${id}/`); } catch (e) { if (seq === this.openSeq) { this.say(httpErrorText(e), true); } return; }
    if (seq !== this.openSeq || this.gone) { return; }
    this.cur = d;
    // v1.106.9 only while this page is still open: the first dashboard is fetched after the page opens, and when the user had
    // already picked the next menu option (Commission statements, Items …) this navigation took them back to Dashboards
    this.router.navigate([], { relativeTo: this.route, queryParams: { d: id }, replaceUrl: true });
    const o = this.cur.options || {}; this.theme = o.theme || 'aurora';   // v1.73.5
    this.preset = o.filter?.preset || ''; this.cfrom = o.filter?.from || ''; this.cto = o.filter?.to || ''; this.range = this.presetRange(this.preset);
    this.menuFor = null; this.dr = null;
    this.cd.markForCheck();
    await Promise.all((this.cur.cards || []).filter((c: any) => c.allowed !== false).map((c: any) => this.loadCard(c)));
  }
  async loadCard(c: any): Promise<void> {
    let d: any;   // (the object is replaced after each card – read it only after the answer came)
    try { d = await this.get(`/insights/api/dashboards/${this.cur.id}/cards/${c.id}/${this.range ? '?' + this.q() : ''}`); }
    catch (e) { d = { error: httpErrorText(e) }; }
    this.data = { ...this.data, [c.id]: d }; this.cd.markForCheck();
  }
  reportTitle(k: string): string { return this.meta?.reports?.find((r: any) => r.key === k)?.title || k || ''; }
  async pickReport(): Promise<void> {
    this.cols = []; this.nc.group = ''; this.nc.value = 'count';
    if (!this.nc.report) { return; }
    try { const r: any = await firstValueFrom(this.http.get(`${this.rec.api}/dashboard/api/reports/${this.nc.report}/?${schemaQ()}`)); this.cols = r.columns || []; } catch { this.cols = []; }
    this.cd.markForCheck();
  }
  groupCols(): any[] { return this.monthly(this.nc.view) ? this.cols.filter(c => c.type === 'date') : this.cols.filter(c => c.type !== 'number'); }
  // v1.73.4 – the graphic look
  // v1.73.5 – themes, date filter, card menu, drill-down
  readonly THEMES = [
    { key: 'aurora', label: 'Aurora', swatch: 'linear-gradient(135deg,#4B2FD6,#B76CF0)', hero: 'linear-gradient(120deg,#22155E 0%,#5B3BF0 55%,#B76CF0 100%)', kpi: ['violet', 'teal', 'blue', 'amber'], pal: ['#6D4AFF', '#12A4A0', '#2F80ED', '#F2A33A', '#E3567A', '#2EAD6B', '#8E6CEF', '#5B6478'] },
    { key: 'ocean', label: 'Ocean', swatch: 'linear-gradient(135deg,#0B4F8A,#2FB5E8)', hero: 'linear-gradient(120deg,#062A4D 0%,#0B5FA5 55%,#2FB5E8 100%)', kpi: ['blue', 'teal', 'violet', 'slate'], pal: ['#2F80ED', '#12A4A0', '#56CCF2', '#6D4AFF', '#F2A33A', '#2EAD6B', '#5B6478', '#E3567A'] },
    { key: 'emerald', label: 'Emerald', swatch: 'linear-gradient(135deg,#0B6B57,#3CCB8F)', hero: 'linear-gradient(120deg,#063D33 0%,#0E7A62 55%,#3CCB8F 100%)', kpi: ['green', 'teal', 'blue', 'amber'], pal: ['#2EAD6B', '#12A4A0', '#2F80ED', '#F2A33A', '#8E6CEF', '#E3567A', '#5B6478', '#6D4AFF'] },
    { key: 'sunset', label: 'Sunset', swatch: 'linear-gradient(135deg,#C2334F,#F6B955)', hero: 'linear-gradient(120deg,#5A1430 0%,#C2334F 50%,#F6B955 100%)', kpi: ['rose', 'amber', 'violet', 'teal'], pal: ['#E3567A', '#F2A33A', '#8E6CEF', '#12A4A0', '#2F80ED', '#2EAD6B', '#5B6478', '#6D4AFF'] },
    { key: 'midnight', label: 'Midnight (dark)', swatch: 'linear-gradient(135deg,#0F1222,#3B2F7A)', hero: 'linear-gradient(120deg,#0B0E1C 0%,#251B5C 60%,#4C3BCF 100%)', kpi: ['violet', 'blue', 'teal', 'rose'], pal: ['#8B6CFF', '#4FA0F5', '#28C2B5', '#F6B955', '#F07A96', '#46C98A', '#B9A6FF', '#8A93AD'] },
  ];
  theme = 'aurora';
  themeObj(): any { return this.THEMES.find(t => t.key === this.theme) || this.THEMES[0]; }
  get PAL(): string[] { return this.themeObj().pal; }
  readonly PRESETS = [{ key: '', label: 'As set on the cards' }, { key: 'this_month', label: 'This month' }, { key: 'last_month', label: 'Last month' },
    { key: 'this_quarter', label: 'This quarter' }, { key: 'this_year', label: 'This year' }, { key: 'last_12', label: 'Last 12 months' }, { key: 'custom', label: 'Custom' }];
  preset = ''; cfrom = ''; cto = ''; range: { from: string; to: string } | null = null;
  menuFor: string | null = null; dr: any = null; drq = ''; dragFrom = -1; dragOver = -1;
  readonly VIEWS = [{ key: 'number', label: 'KPI number', short: 'KPI', icon: 'pin' }, { key: 'donut', label: 'Donut', short: 'Donut', icon: 'donut_large' },
    { key: 'column', label: 'Columns', short: 'Columns', icon: 'bar_chart' }, { key: 'bar', label: 'Bars', short: 'Bars', icon: 'align_horizontal_left' },
    { key: 'progress', label: 'Top list', short: 'Top list', icon: 'format_list_bulleted' }, { key: 'area', label: 'Area by month', short: 'Area', icon: 'area_chart' },
    { key: 'line', label: 'Line by month', short: 'Line', icon: 'show_chart' }, { key: 'table', label: 'Table', short: 'Table', icon: 'table_chart' }];
  viewsFor(c: any): any[] {
    const keys = !c.group ? ['number', 'table'] : (this.monthly(c.view) ? ['area', 'line', 'number', 'table'] : ['donut', 'column', 'bar', 'progress', 'number', 'table']);
    return this.VIEWS.filter(v => keys.includes(v.key));
  }
  private iso(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  private presetRange(k: string): { from: string; to: string } | null {
    const t = new Date(), y = t.getFullYear(), m = t.getMonth();
    if (k === 'this_month') { return { from: this.iso(new Date(y, m, 1)), to: this.iso(new Date(y, m + 1, 0)) }; }
    if (k === 'last_month') { return { from: this.iso(new Date(y, m - 1, 1)), to: this.iso(new Date(y, m, 0)) }; }
    if (k === 'this_quarter') { const q = Math.floor(m / 3) * 3; return { from: this.iso(new Date(y, q, 1)), to: this.iso(new Date(y, q + 3, 0)) }; }
    if (k === 'this_year') { return { from: `${y}-01-01`, to: `${y}-12-31` }; }
    if (k === 'last_12') { return { from: this.iso(new Date(y, m - 11, 1)), to: this.iso(new Date(y, m + 1, 0)) }; }
    if (k === 'custom' && this.cfrom && this.cto) { return { from: this.cfrom, to: this.cto }; }
    return null;
  }
  rangeText(): string { return this.range ? `${this.dmy(this.range.from)} – ${this.dmy(this.range.to)}` : 'Each card’s own period'; }
  async setPreset(k: string): Promise<void> {
    this.preset = k;
    if (k === 'custom') { if (!this.cfrom) { const r = this.range || this.presetRange('this_month')!; this.cfrom = r.from; this.cto = r.to; } this.cd.markForCheck(); return; }
    this.range = this.presetRange(k); await this.reloadCards();
  }
  async applyCustom(): Promise<void> { if (this.cfrom > this.cto) { [this.cfrom, this.cto] = [this.cto, this.cfrom]; } this.range = this.presetRange('custom'); await this.reloadCards(); }
  async reloadCards(): Promise<void> { this.data = {}; this.cd.markForCheck(); await Promise.all((this.cur?.cards || []).filter((c: any) => c.allowed !== false).map((c: any) => this.loadCard(c))); }
  private q(): string { return this.range ? `from=${this.range.from}&to=${this.range.to}` : ''; }
  savedPreset(): string { return this.cur?.options?.filter?.preset || ''; }
  filterDirty(): boolean { const f = this.cur?.options?.filter || {}; return (f.preset || '') !== this.preset || (this.preset === 'custom' && (f.from !== this.cfrom || f.to !== this.cto)); }
  private async saveDashQuiet(): Promise<void> {
    if (!this.cur?.can_edit) { return; }
    try { const r = await this.post('/insights/api/dashboards/', { id: this.cur.id, name: this.cur.name, shared: this.cur.shared, groups: this.cur.groups, cards: this.cur.cards, options: this.cur.options || {} });
      this.cur.options = r.options; } catch (e) { this.say(httpErrorText(e), true); }
  }
  async saveFilter(): Promise<void> { this.cur.options = { ...(this.cur.options || {}), filter: { preset: this.preset, from: this.cfrom, to: this.cto } }; await this.saveDashQuiet(); this.say('The date filter is now the default of this dashboard.'); }
  async setTheme(k: string): Promise<void> { this.theme = k; this.cur.options = { ...(this.cur.options || {}), theme: k }; this.cd.markForCheck(); await this.saveDashQuiet(); }
  async setCard(c: any, patch: any): Promise<void> { Object.assign(c, patch); this.cd.markForCheck(); await this.saveDashQuiet(); await this.loadCard(c); }
  async removeCard(c: any): Promise<void> { const i = this.cur.cards.indexOf(c); if (i >= 0) { this.cur.cards.splice(i, 1); } this.menuFor = null; await this.saveDashQuiet(); }
  /** v1.73.6: the cards this person may run (all of them while the owner customizes) */
  shown(): any[] { const all = this.cur?.cards || []; return this.editing ? all : all.filter((c: any) => c.allowed !== false && !this.appOff(c)); }
  /** v1.79.7: a card of an app that is not active in the company is left out of the dashboard (still listed while customizing) */
  appOff(c: any): boolean { const e = this.data?.[c.id]?.error; return !!e && /not active in the company/i.test(String(e)); }
  /** v1.79.7: nothing to draw yet – the chart card shows a short empty message instead of a blank area */
  noData(d: any): boolean { return !d || d.error ? false : (d.view === 'table' ? !(d.rows || []).length : d.view !== 'number' && !((d.values || []).some((v: any) => Number(v))) ); }
  async dropOn(i: number): Promise<void> {
    const f = this.dragFrom; this.dragFrom = -1; this.dragOver = -1;
    if (f < 0 || f === i) { return; }
    const [x] = this.cur.cards.splice(f, 1); this.cur.cards.splice(i, 0, x); this.cd.markForCheck(); await this.saveDashQuiet();
  }
  async drill(c: any, label: any): Promise<void> {
    if (this.editing || label === undefined || label === null) { return; }
    this.menuFor = null; this.drq = '';
    this.dr = { title: this.data[c.id]?.title || c.title || this.reportTitle(c.report), label, loading: true, report: c.report }; this.cd.markForCheck();
    setTimeout(() => this.toBody(), 0);
    try { const r = await this.get(`/insights/api/dashboards/${this.cur.id}/cards/${c.id}/rows/?label=${encodeURIComponent(label)}${this.range ? '&' + this.q() : ''}`);
      this.dr = { ...r, title: this.dr.title, loading: false }; }
    catch (e) { this.dr = { ...this.dr, loading: false, error: httpErrorText(e) }; }
    this.cd.markForCheck();
  }
  // the page sits in a transformed container – a fixed panel inside it would scroll with it and go under the top bar
  private toBody(): void { for (const sel of ['.zd-scrim', '[data-drill]']) { const el = document.querySelector(sel); if (el && el.parentElement !== document.body) { document.body.appendChild(el); } } }
  drRows(): any[] {
    const q = (this.drq || '').trim().toLowerCase(); const rows = this.dr?.rows || [];
    return q ? rows.filter((r: any) => (this.dr.columns || []).some((c: any) => String(r[c.key] ?? '').toLowerCase().includes(q))) : rows;
  }
  openRow(r: any): void {
    if (this.editing) { return; }
    if (r?._url) { this.dr = null; this.router.navigateByUrl(r._url); return; }
    if (r?._m && r?._id) { this.dr = null; this.router.navigate(['/main-sidebar/report-options/rec', r._m, r._id]); }
  }
  exportCsv(): void {
    const cols = this.dr.columns || []; const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [cols.map((c: any) => esc(c.label)).join(','), ...this.drRows().map((r: any) => cols.map((c: any) => esc(r[c.key])).join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }));
    a.download = `${(this.dr.title || 'records').replace(/[^\w -]+/g, '')}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  cell(v: any): string { return v === true ? 'Yes' : v === false ? 'No' : (v ?? '') + ''; }
  monthLabel(l: string): string { return this.mlab([l])[0]; }
  @HostListener('document:click') closeMenu(): void { if (this.menuFor) { this.menuFor = null; this.cd.markForCheck(); } }
  @HostListener('document:keydown.escape') esc(): void { if (this.dr) { this.dr = null; this.cd.markForCheck(); } }
  readonly COLORS: Record<string, string> = { violet: '#6D4AFF', blue: '#2F80ED', teal: '#12A4A0', green: '#2EAD6B', amber: '#F2A33A', rose: '#E3567A', slate: '#5B6478' };
  readonly COLOR_KEYS = Object.keys(this.COLORS);
  private readonly GRAD: Record<string, string> = { violet: '#4B2FD6,#8B6CFF', blue: '#1C5FC4,#4FA0F5', teal: '#0B7F80,#28C2B5', green: '#1E8E50,#46C98A',
    amber: '#D9821A,#F6B955', rose: '#C2334F,#F07A96', slate: '#3B4256,#6E7891' };
  today = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  grouped(v: string): boolean { return ['bar', 'line', 'column', 'donut', 'area', 'progress'].includes(v); }
  monthly(v: string): boolean { return v === 'line' || v === 'area'; }
  private colorKey(c: any, i: number): string {
    if (c.color) { return c.color; }
    if (c.view === 'number') { const n = this.shown().slice(0, i).filter((x: any) => x.view === 'number').length; const k = this.themeObj().kpi; return k[n % k.length]; }
    return Object.keys(this.COLORS).find(k => this.COLORS[k] === this.PAL[i % this.PAL.length]) || 'violet';
  }
  hue(c: any, i: number): string { return this.COLORS[this.colorKey(c, i)]; }
  kpiFill(i: number): boolean { const n = this.shown().slice(0, i + 1).filter((x: any) => x.view === 'number').length; return n <= 4; }   // the first four KPI tiles are coloured
  kpiBg(c: any, i: number): string { return `linear-gradient(135deg, ${this.GRAD[this.colorKey(c, i)]})`; }
  iconOf(c: any): string {
    if (c.icon) { return c.icon; }
    const k = `${c.report} ${c.title || ''}`.toLowerCase();
    const map: [RegExp, string][] = [[/pay|salar|wps|gratuity|net/, 'payments'], [/leave|absen/, 'event_busy'], [/attend|overtime/, 'schedule'], [/lead/, 'person_search'],
      [/opportun|pipeline|sale|forecast|quotation/, 'trending_up'], [/lease|unit|propert|tenant|rent/, 'apartment'], [/work.?order|maint|ppm/, 'build'],
      [/asset/, 'inventory_2'], [/incident|hse|safety|observ/, 'health_and_safety'], [/ticket|support/, 'support_agent'], [/employee|headcount|staff|people/, 'groups'],
      [/document|expir/, 'description'], [/complaint/, 'report_problem'], [/vehicle|fleet/, 'local_shipping']];
    return (map.find(([r]) => r.test(k)) || [null, 'insights'])[1] as string;
  }
  private mcache = new WeakMap<any, string[]>();
  mlab(l: string[]): string[] {   // "2025-12" → "Dec 25" (cached per array so the chart is not redrawn)
    if (!l) { return l; } const c = this.mcache.get(l); if (c) { return c; }
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const o = l.map(x => { const m = /^(\d{4})-(\d{2})$/.exec(x || ''); return m ? `${M[+m[2] - 1]} ${m[1].slice(2)}` : x; }); this.mcache.set(l, o); return o;
  }
  pct(v: number, total: number): string { return total ? Math.round(v * 100 / total) + '%' : ''; }
  barW(d: any, k: number): number { const m = Math.max(...(d.values || [0])); return m ? Math.max(3, d.values[k] * 100 / m) : 0; }
  short(v: number): string { const a = Math.abs(v || 0); return a >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : a >= 1e4 ? Math.round(v / 1e3) + 'K' : this.fmt(v); }
  numCols(): any[] { return this.cols.filter(c => c.type === 'number'); }
  tog(list: number[], v: number): void { const i = list.indexOf(v); if (i >= 0) { list.splice(i, 1); } else { list.push(v); } }
  fmt(v: any): string { return typeof v === 'number' ? v.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(v ?? ''); }
  async create(): Promise<void> {
    const name = (await zAsk('Name of the new dashboard', 'My dashboard'));
    if (!name) { return; }
    await this.act(async () => { const r = await this.post('/insights/api/dashboards/', { name, cards: [] }); await this.loadList(); await this.open(r.id); this.editing = true; });
  }
  async addCard(): Promise<void> {
    await this.act(async () => {
      const r = await this.post(`/insights/api/dashboards/${this.cur.id}/add-card/`, { card: { ...this.nc, size: this.nc.view === 'number' ? this.nc.size : (this.nc.size === 's' ? 'w' : this.nc.size) } });
      this.cur.cards = r.cards; const c = r.cards[r.cards.length - 1]; this.nc = this.blank(); this.cols = []; await this.loadCard(c);
    });
  }
  moveCard(i: number, d: number): void { const j = i + d; const c = this.cur.cards; if (j < 0 || j >= c.length) { return; } [c[i], c[j]] = [c[j], c[i]]; }
  cycleSize(c: any): void { c.size = ({ s: 'w', w: 'f', f: 's' } as any)[c.size || 's']; }
  async saveDash(): Promise<void> {
    if (await this.act(async () => { this.cur = { ...this.cur, ...(await this.post('/insights/api/dashboards/', { id: this.cur.id, name: this.cur.name, shared: this.cur.shared, groups: this.cur.groups, cards: this.cur.cards })) }; }, 'Saved.')) {
      this.editing = false; await this.loadList();
    }
  }
  async removeDash(): Promise<void> {
    if (!(await zConfirm(`Delete the dashboard "${this.cur.name}"?`))) { return; }
    if (await this.act(() => this.del(`/insights/api/dashboards/${this.cur.id}/`), 'Deleted.')) { this.cur = null; this.editing = false; await this.loadList(); if (this.list.length) { await this.open(this.list[0].id); } }
  }
}
