import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm } from '../shared-ui/z-confirm';
import { firstValueFrom } from 'rxjs';
import { i18nT } from '../shared-ui/i18n-core';   // v1.80.6 (#218) the button's answer in Arabic

const STYLES = ['../expense/expense.css', '../zeo-apps/za.css', './z26.css'];
const TYPES = [['text', 'Text'], ['textarea', 'Long text'], ['number', 'Number'], ['money', 'Amount'], ['date', 'Date'], ['choice', 'Choice (A|B|C)'],
  ['yesno', 'Yes / no'], ['employee', 'Employee'], ['email', 'E-mail'], ['phone', 'Phone']];
// v1.74.0 ZEO Developer (Developer mode on): calculated fields, rate-table lookups, child tables, links to any record, QR / barcode
const DEV_TYPES = [['formula', 'Calculated (formula)'], ['lookup', 'Rate table lookup'], ['table', 'Child table'], ['link', 'Link to a record'], ['qr', 'QR code'], ['barcode', 'Barcode']];
const DEV_HINT: any = { choice: 'A|B|C', formula: 'quantity * unit_price', lookup: 'fuel_norm.litres_100km(vehicle_type)', table: 'litres:Litres:number, cost:Cost:money, station:Station:text',
  link: 'employee | branch | asset | project | custom:<module> | model:ZeoCRM.lead', qr: '{number} {plate}', barcode: '{number}' };
const COMPUTED = ['formula', 'lookup', 'qr', 'barcode'];
const WHO = [['owner', 'The person who made it'], ['manager', 'Their line manager'], ['hr', 'HR'], ['admin', 'An administrator']];

/** v1.67.26 (item 237) – Settings › Automation › Custom modules: design a register and its Blueprint (states and moves). */
@Component({
  selector: 'z26-custom-modules',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title"><button type="button" class="ex-btn sm" *ngIf="m" (click)="m = null; load()" aria-label="Back">‹</button> {{ m ? (m.key ? m.plural : 'New custom module') : 'Custom modules' }}</h1>
    <p class="ex-desc">Your own registers without programming: the fields, who may add and see records, and the Blueprint – the states a record goes through and who may move it.</p></div>
    <div class="ex-actions" *ngIf="!m"><button type="button" class="ex-btn primary" (click)="edit(null)" data-cm-new>New module</button></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-cm-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
    <ng-container *ngIf="!m">
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Module</th><th>Key</th><th>Records</th><th>Add</th><th>See</th><th>Active</th><th></th></tr>
        <tr *ngFor="let x of list" [attr.data-cm-row]="x.key"><td><b>{{ x.plural }}</b><br><small class="hs-muted">{{ x.description }}</small></td><td>{{ x.key }}</td><td>{{ x.records }}</td>
          <td>{{ lbl(x.who_create) }}</td><td>{{ lbl(x.who_view) }}</td><td>{{ x.active ? 'Yes' : 'No' }}</td>
          <td><button type="button" class="ex-btn sm" (click)="edit(x)">Edit</button> <a class="ex-btn sm" [routerLink]="['/main-sidebar/custom', x.key]">Open</a></td></tr></table></div>
      <p class="hs-empty" *ngIf="!list.length">No custom module yet. Examples: vehicle requests, IT access requests, uniform issue, visitor passes.</p>
    </ng-container>
    <ng-container *ngIf="m">
      <div class="hs-card"><div class="z26-form">
        <label>Name (one record)<input [(ngModel)]="m.name" placeholder="Vehicle request" data-cm-name></label>
        <label>Name of the list<input [(ngModel)]="m.plural" placeholder="Vehicle requests" data-cm-plural></label>
        <label>Number prefix<input [(ngModel)]="m.prefix" placeholder="VR" data-cm-prefix></label>
        <label>Who may add records<select [(ngModel)]="m.who_create" data-cm-create><option value="all">Every employee</option><option value="hr">HR and administrators</option><option value="admin">Administrators</option></select></label>
        <label>Who sees records<select [(ngModel)]="m.who_view" data-cm-view><option value="own">Their own (managers: their team's)</option><option value="all">Everyone</option><option value="hr">HR and administrators</option></select></label>
        <label class="ck"><input type="checkbox" [(ngModel)]="m.active"> Active</label>
        <label class="wide">Description<input [(ngModel)]="m.description"></label></div></div>
      <div class="hs-card"><h3>Fields</h3>
        <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>Label</th><th>Key</th><th>Type</th><th>Options (A|B|C)</th><th>Required</th><th>In the list</th><th></th></tr>
          <tr *ngFor="let f of m.fields; let i = index" [attr.data-cm-field]="i"><td><input [(ngModel)]="f.label"></td><td><input [(ngModel)]="f.key" placeholder="(from the label)"></td>
            <td><select [(ngModel)]="f.type"><option *ngFor="let t of types" [value]="t[0]">{{ t[1] }}</option></select></td>
            <td><input [(ngModel)]="f.options" [disabled]="!hint[f.type]" [placeholder]="hint[f.type] || ''" [attr.data-cm-opt]="i">
              <select *ngIf="f.type === 'formula'" [(ngModel)]="f.result" style="margin-top:4px"><option value="number">Number</option><option value="money">Amount</option><option value="date">Date</option><option value="text">Text</option></select>
              <ng-container *ngIf="dev"><input [(ngModel)]="f.show_if" placeholder="show when (formula)" style="margin-top:4px"><input [(ngModel)]="f.required_if" placeholder="required when (formula)" style="margin-top:4px"></ng-container></td>
            <td style="text-align:center"><input type="checkbox" [(ngModel)]="f.required"></td>
            <td style="text-align:center"><input type="checkbox" [(ngModel)]="f.in_list"></td><td><button type="button" class="ex-btn sm" (click)="m.fields.splice(i, 1)" aria-label="Remove">×</button></td></tr></table></div>
        <button type="button" class="hs-rlink" (click)="m.fields.push({ label: '', key: '', type: 'text', options: '', required: false, in_list: true })" data-cm-addfield>+ Add field</button>
        <ng-container *ngIf="dev"><button type="button" class="ex-btn sm" (click)="previewFormulas()" style="margin-inline-start:10px" data-cm-preview>Show the formulas on sample records</button>
          <div *ngIf="pv" style="margin-top:8px" data-cm-pv><div class="hs-ev" *ngFor="let x of pv.samples"><div class="t"><b>{{ x.record }}</b> <span class="hs-note err" *ngIf="x.error">{{ x.error }}</span></div>
            <div class="m"><span *ngFor="let k of pv.computed">{{ k }} = <b>{{ x.values?.[k] ?? '–' }}</b> · </span></div></div></div></ng-container></div>
      <div class="hs-card"><h3>Blueprint – states</h3>
        <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>State</th><th>Key</th><th>Final</th><th>Start</th><th></th></tr>
          <tr *ngFor="let s of m.blueprint.states; let i = index" [attr.data-cm-state]="i"><td><input [(ngModel)]="s.label"></td><td><input [(ngModel)]="s.key" placeholder="(from the name)"></td>
            <td style="text-align:center"><input type="checkbox" [(ngModel)]="s.final"></td><td style="text-align:center"><input type="radio" name="start" [checked]="m.blueprint.start === s.key" (change)="m.blueprint.start = s.key"></td>
            <td><button type="button" class="ex-btn sm" (click)="m.blueprint.states.splice(i, 1)" aria-label="Remove">×</button></td></tr></table></div>
        <button type="button" class="hs-rlink" (click)="m.blueprint.states.push({ label: '', key: '', final: false })" data-cm-addstate>+ Add state</button>
        <h3 style="margin-top:14px">Blueprint – moves</h3>
        <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>Move (button)</th><th>From</th><th>To</th><th>Who</th><th>Fields needed</th><th>Note</th><th></th></tr>
          <tr *ngFor="let t of m.blueprint.transitions; let i = index" [attr.data-cm-move]="i"><td><input [(ngModel)]="t.label" placeholder="Approve"></td>
            <td><select multiple [(ngModel)]="t.from" style="min-height:64px"><option *ngFor="let s of m.blueprint.states" [value]="s.key || key(s.label)">{{ s.label }}</option></select></td>
            <td><select [(ngModel)]="t.to"><option *ngFor="let s of m.blueprint.states" [value]="s.key || key(s.label)">{{ s.label }}</option></select></td>
            <td><select [(ngModel)]="t.who"><option *ngFor="let w of who" [value]="w[0]">{{ w[1] }}</option><option [value]="t.who" *ngIf="t.who?.startsWith('group:')">{{ t.who }}</option></select>
              <input [ngModel]="t.who?.startsWith('group:') ? t.who.slice(6) : ''" (ngModelChange)="t.who = $event ? 'group:' + $event : 'hr'" placeholder="or a permission group" style="margin-top:4px"></td>
            <td><select multiple [(ngModel)]="t.require" style="min-height:64px"><option *ngFor="let f of m.fields" [value]="f.key || key(f.label)">{{ f.label }}</option></select></td>
            <td style="text-align:center"><input type="checkbox" [(ngModel)]="t.note"></td><td><button type="button" class="ex-btn sm" (click)="m.blueprint.transitions.splice(i, 1)" aria-label="Remove">×</button></td></tr></table></div>
        <button type="button" class="hs-rlink" (click)="m.blueprint.transitions.push({ label: '', from: [], to: '', who: 'hr', require: [], note: false })" data-cm-addmove>+ Add move</button></div>
      <div class="z26-row"><button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-cm-save>Save</button>
        <button type="button" class="ex-btn danger" *ngIf="m.key && !m.records" (click)="remove()">Delete</button></div>
    </ng-container>
  </div>
</div></div>`,
})
export class CustomModulesComponent implements OnInit {
  api: ZApi; list: any[] = []; m: any = null; err = ''; ok = ''; busy = false; types: any[] = TYPES; who = WHO; dev = false; hint: any = { choice: 'A|B|C' }; pv: any = null;
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  ngOnInit(): void {
    this.load();
    this.api.get<any>('developer/api/status/').then(st => { this.dev = !!st?.developer_mode; if (this.dev) { this.types = [...TYPES, ...DEV_TYPES]; this.hint = DEV_HINT; } this.cd.markForCheck(); }).catch(() => {});
  }
  async previewFormulas(): Promise<void> {
    this.pv = null; this.err = '';
    try { this.pv = await this.api.post('developer/api/formula/preview/', { module: this.m.key, fields: this.m.fields }); } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  lbl(v: string): string { return ({ all: 'Everyone', hr: 'HR', admin: 'Administrators', own: 'Own / team' } as any)[v] || v; }
  key(s: string): string { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); }
  async load(): Promise<void> { try { this.list = (await this.api.get<any>('flow/api/custom-modules/')).modules; this.err = ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  edit(x: any): void {
    this.ok = ''; this.err = '';
    this.m = x ? JSON.parse(JSON.stringify(x)) : { key: '', name: '', plural: '', prefix: 'REC', who_create: 'all', who_view: 'own', active: true, description: '',
      fields: [{ label: 'Subject', key: 'subject', type: 'text', options: '', required: true, in_list: true }],
      blueprint: { states: [{ key: 'draft', label: 'Draft' }, { key: 'submitted', label: 'Submitted' }, { key: 'approved', label: 'Approved', final: true }, { key: 'rejected', label: 'Rejected', final: true }],
        start: 'draft', transitions: [{ key: 'submit', label: 'Submit', from: ['draft'], to: 'submitted', who: 'owner', require: [], note: false },
          { key: 'approve', label: 'Approve', from: ['submitted'], to: 'approved', who: 'manager', require: [], note: false },
          { key: 'reject', label: 'Reject', from: ['submitted'], to: 'rejected', who: 'manager', require: [], note: true }] } };
    this.m.isNew = !x;
  }
  async save(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    const body = { ...this.m }; const isNew = body.isNew; delete body.isNew; delete body.records; delete body.can_create;
    try { const r = isNew ? await this.api.post('flow/api/custom-modules/', body) : await this.api.put(`flow/api/custom-modules/${this.m.key}/`, body);
      this.m = { ...r, isNew: false }; this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async remove(): Promise<void> { if (!(await zConfirm('Delete this module?'))) { return; } try { await this.api.del(`flow/api/custom-modules/${this.m.key}/`); this.m = null; this.load(); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); } }
}

/** v1.67.26 (item 237) – the records of a custom module: list, form, the Blueprint's moves and the history. */
@Component({
  selector: 'z26-custom-records',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title"><button type="button" class="ex-btn sm" *ngIf="r || adding" (click)="back()" aria-label="Back">‹</button> {{ r ? r.number : mod?.plural || 'Custom modules' }}</h1>
    <p class="ex-desc" *ngIf="mod">{{ mod.description }}</p></div>
    <div class="ex-actions" *ngIf="mod && !r && !adding && mod.can_create"><button type="button" class="ex-btn primary" (click)="add()" data-cr-new>New {{ mod.name | lowercase }}</button></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-cr-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-cr-ok>{{ ok }}</p>
    <ng-container *ngIf="!key">
      <div class="z26-grid"><a class="hs-card" *ngFor="let x of mods" [routerLink]="['/main-sidebar/custom', x.key]" [attr.data-cr-mod]="x.key"><b>{{ x.plural }}</b><br><small class="hs-muted">{{ x.description }}</small></a></div>
      <p class="hs-empty" *ngIf="!mods.length">No custom module is open to you.</p>
    </ng-container>
    <ng-container *ngIf="mod && !r && !adding">
      <div class="z26-row" style="margin-bottom:10px"><input type="search" [(ngModel)]="q" (keyup.enter)="load()" placeholder="Search" data-cr-q>
        <select [(ngModel)]="st" (change)="load()"><option value="">All states</option><option *ngFor="let s of mod.blueprint.states" [value]="s.key">{{ s.label }}</option></select></div>
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>No.</th><th *ngFor="let f of listFields()">{{ f.label }}</th><th>By</th><th>State</th></tr>
        <tr *ngFor="let x of rows" (click)="open(x.id)" style="cursor:pointer" [attr.data-cr-row]="x.number"><td>{{ x.number }}</td><td *ngFor="let f of listFields()">{{ show(x, f) }}</td><td>{{ x.owner }}</td>
          <td><span class="z26-pill" [style.background]="x.state_color || null">{{ x.state_label }}</span></td></tr></table></div>
      <p class="hs-empty" *ngIf="!rows.length">No records.</p>
    </ng-container>
    <div class="hs-card" *ngIf="mod && (adding || r)">
      <div class="z26-row" *ngIf="r"><span class="z26-pill info" data-cr-state>{{ r.state_label }}</span><span class="hs-muted">{{ r.owner }} · {{ r.created_at | date:'dd/MM/yyyy HH:mm' }}</span></div>
      <div class="z26-form">
        <label *ngFor="let f of mod.fields" [class.wide]="f.type === 'textarea' || f.type === 'table'" [attr.data-cr-f]="f.key">{{ f.label }}{{ f.required ? ' *' : '' }}
          <ng-container *ngIf="computed(f)"><input [value]="r ? (r.data?.[f.key] ?? '') : '(calculated when saved)'" disabled [attr.data-cr-calc]="f.key">
            <img *ngIf="(f.type === 'qr' || f.type === 'barcode') && qr[f.key]" [src]="qr[f.key]" [style.width.px]="f.type === 'barcode' ? 220 : 120" style="margin-top:6px;border:1px solid #e3e5ee;border-radius:6px;background:#fff" alt="QR"></ng-container>
          <ng-container *ngIf="f.type === 'table'"><table class="hs-table z26-tbl" zPlain [attr.data-cr-table]="f.key"><tr><th *ngFor="let c of f.columns">{{ c.label || c.key }}</th><th></th></tr>
            <tr *ngFor="let row of rowsOf(f); let ri = index"><td *ngFor="let c of f.columns">
              <input *ngIf="c.type !== 'yesno' && c.type !== 'choice'" [type]="c.type === 'date' ? 'date' : (c.type === 'number' || c.type === 'money') ? 'number' : 'text'" [(ngModel)]="row[c.key]" [disabled]="!editable()" [attr.data-cr-cell]="f.key + ':' + ri + ':' + c.key">
              <input *ngIf="c.type === 'yesno'" type="checkbox" [(ngModel)]="row[c.key]" [disabled]="!editable()" style="width:auto">
              <select *ngIf="c.type === 'choice'" [(ngModel)]="row[c.key]" [disabled]="!editable()"><option *ngFor="let o of (c.options || '').split('|')" [value]="o">{{ o }}</option></select></td>
              <td><button type="button" class="ex-btn sm" *ngIf="editable()" (click)="rowsOf(f).splice(ri, 1)" aria-label="Remove">×</button></td></tr></table>
            <button type="button" class="hs-rlink" *ngIf="editable()" (click)="rowsOf(f).push({})" [attr.data-cr-addrow]="f.key">+ Add row</button></ng-container>
          <select *ngIf="f.type === 'link'" [(ngModel)]="v[f.key]" [disabled]="!editable()" [attr.data-cr-link]="f.key"><option value=""></option><option *ngFor="let o of links[f.key] || []" [value]="o.id">{{ o.label }}</option></select>
          <textarea *ngIf="f.type === 'textarea'" [(ngModel)]="v[f.key]" [disabled]="!editable()"></textarea>
          <select *ngIf="f.type === 'choice'" [(ngModel)]="v[f.key]" [disabled]="!editable()"><option value=""></option><option *ngFor="let o of f.options.split('|')" [value]="o.trim()">{{ o.trim() }}</option></select>
          <select *ngIf="f.type === 'employee'" [(ngModel)]="v[f.key]" [disabled]="!editable()"><option value=""></option><option *ngFor="let e of emps" [value]="e.id">{{ e.label }}</option></select>
          <input *ngIf="f.type === 'yesno'" type="checkbox" [(ngModel)]="v[f.key]" [disabled]="!editable()" style="width:auto">
          <input *ngIf="!['textarea','choice','employee','yesno','formula','lookup','qr','barcode','table','link'].includes(f.type)" [type]="f.type === 'date' ? 'date' : (f.type === 'number' || f.type === 'money') ? 'number' : f.type === 'email' ? 'email' : 'text'" [(ngModel)]="v[f.key]" [disabled]="!editable()">
        </label></div>
      <div class="z26-row"><button type="button" class="ex-btn primary" *ngIf="editable()" (click)="save()" [disabled]="busy" data-cr-save>Save</button>
        <ng-container *ngIf="r"><button type="button" class="ex-btn" *ngFor="let t of r.moves" (click)="move(t)" [disabled]="busy" [attr.data-cr-move]="t.key">{{ t.label }}</button></ng-container>
        <ng-container *ngIf="r"><button type="button" class="ex-btn" *ngFor="let b of r.buttons || []" (click)="runButton(b)" [disabled]="busy" [attr.data-cr-button]="b.label">{{ b.label }}</button>
          <button type="button" class="ex-btn" *ngFor="let p of r.prints || []" (click)="print(p)" [attr.data-cr-print]="p.name">Print: {{ p.name }}</button></ng-container>
        <button type="button" class="ex-btn danger" *ngIf="r?.can_delete" (click)="remove()">Delete</button></div>
      <div *ngIf="r?.history?.length" style="margin-top:14px"><h3>History</h3>
        <div class="hs-ev" *ngFor="let h of r.history.slice().reverse()"><div class="t"><b>{{ h.action }}</b>{{ h.note ? ' – ' + h.note : '' }}</div><div class="m">{{ h.by_name }} · {{ h.at | date:'dd/MM/yyyy HH:mm' }}</div></div></div>
    </div>
  </div>
</div></div>`,
})
export class CustomRecordsComponent implements OnInit {
  api: ZApi; key = ''; mods: any[] = []; mod: any = null; rows: any[] = []; r: any = null; v: any = {}; adding = false; q = ''; st = ''; err = ''; ok = ''; busy = false; emps: any[] = [];
  links: any = {}; qr: any = {};   // v1.74.0 ZEO Developer
  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  computed(f: any): boolean { return COMPUTED.includes(f.type); }
  rowsOf(f: any): any[] { if (!Array.isArray(this.v[f.key])) { this.v[f.key] = []; } return this.v[f.key]; }
  private async devExtras(): Promise<void> {
    for (const f of (this.mod?.fields || []).filter((x: any) => x.type === 'link')) {
      if (!this.links[f.key]) { try { this.links[f.key] = (await this.api.get<any>('developer/api/link-options/', { target: f.options })).options; } catch { this.links[f.key] = []; } }
    }
    this.qr = {};
    for (const f of (this.mod?.fields || []).filter((x: any) => (x.type === 'qr' || x.type === 'barcode') && this.r?.data?.[x.key])) {
      try { const svg = await firstValueFrom(this.http.get(this.api.url('developer/api/qr/'), { params: { schema: this.api.schema, text: this.r.data[f.key], kind: f.type }, responseType: 'text' }));
        this.qr[f.key] = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))); } catch { /* no QR */ }
    }
    this.cd.markForCheck();
  }
  async runButton(b: any): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { const res: any = await this.api.post(`developer/api/scripts/${b.script}/run/`, { record: this.r.id }); if (res.record) { this.r = res.record; this.v = { ...this.r.data }; } this.ok = i18nT('{0} – done.', [b.label]); await this.devExtras(); }
    catch (e: any) { const d = e?.error; this.err = d?.error ? `${b.label}: ${d.line ? i18nT('Line {0}', [d.line]) + ': ' : ''}${d.error}` : ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async print(p: any): Promise<void> {
    try { const html = await firstValueFrom(this.http.get(this.api.url(`developer/api/print/${p.id}/${this.r.id}/`), { params: { schema: this.api.schema }, responseType: 'text' }));
      const w = window.open(URL.createObjectURL(new Blob([html], { type: 'text/html' })), '_blank'); if (w) { setTimeout(() => { try { w.print(); } catch { /* the user prints */ } }, 800); } }
    catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); }
  }
  ngOnInit(): void {
    this.route.paramMap.subscribe(async p => {
      this.key = p.get('key') || ''; const id = p.get('id'); this.r = null; this.adding = false; this.err = ''; this.ok = '';
      if (!this.key) { try { this.mods = (await this.api.get<any>('flow/api/custom/')).modules; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); return; }
      await this.load();
      if (this.mod?.fields?.some((f: any) => f.type === 'employee') && !this.emps.length) {
        try { const l: any = await this.api.get('employee/api/Employee/', { page_size: 1000 }); this.emps = (l.results || l || []).map((e: any) => ({ id: e.id, label: `${e.emp_first_name || ''} ${e.emp_last_name || ''} (${e.emp_code})` })); } catch { this.emps = []; }
      }
      if (id) { await this.read(+id); }
      await this.devExtras();
    });
  }
  listFields(): any[] { return (this.mod?.fields || []).filter((f: any) => f.in_list).slice(0, 5); }
  show(x: any, f: any): string { const val = x.data?.[f.key]; return f.type === 'employee' || f.type === 'link' ? (x.display?.[f.key] || '') : f.type === 'yesno' ? (val ? 'Yes' : 'No') : f.type === 'table' ? `${(val || []).length}` : (val ?? ''); }
  async load(): Promise<void> {
    try { const d: any = await this.api.get(`flow/api/custom/${this.key}/records/`, { q: this.q, state: this.st }); this.mod = d.module; this.rows = d.rows; this.err = ''; }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  open(id: number): void { this.router.navigate(['/main-sidebar/custom', this.key, id]); }
  back(): void { this.router.navigate(['/main-sidebar/custom', this.key]); }
  add(): void { this.adding = true; this.r = null; this.v = {}; this.ok = ''; }
  editable(): boolean { return this.adding || !!this.r?.can_edit; }
  async read(id: number): Promise<void> { try { this.r = await this.api.get(`flow/api/custom/${this.key}/records/${id}/`); this.v = { ...(this.r.data || {}) }; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async save(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try {
      if (this.adding) { const r: any = await this.api.post(`flow/api/custom/${this.key}/records/`, { data: this.v }); this.ok = `${r.number} saved.`; this.adding = false; this.router.navigate(['/main-sidebar/custom', this.key, r.id]); }
      else { this.r = await this.api.patch(`flow/api/custom/${this.key}/records/${this.r.id}/`, { data: this.v }); this.ok = 'Saved.'; }
    } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async move(t: any): Promise<void> {
    let note = '';
    if (t.note) { const { zAsk } = await import('../shared-ui/z-confirm'); const a = await zAsk(`${t.label}: note`, ''); if (a === null) { return; } note = a; }
    this.busy = true; this.err = ''; this.ok = '';
    try { this.r = await this.api.post(`flow/api/custom/${this.key}/records/${this.r.id}/move/`, { transition: t.key, note }); this.v = { ...this.r.data }; this.ok = `${t.label} – done.`; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async remove(): Promise<void> { if (!(await zConfirm('Delete this record?'))) { return; } try { await this.api.del(`flow/api/custom/${this.key}/records/${this.r.id}/`); this.back(); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); } }
}
