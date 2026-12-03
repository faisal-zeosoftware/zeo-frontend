import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm } from '../shared-ui/z-confirm';
import { ZdCodeEditorComponent } from './code-editor.component';
import { TPipe } from '../shared-ui/i18n.service';   // v1.80.6 (#218) the texts with values in Arabic

const STYLES = ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css', './zd.css'];
const TRIGGERS: [string, string][] = [['manual', 'Run by hand'], ['create', 'When a record is created'], ['update', 'When a record is changed'],
  ['move', 'When a record moves to another state'], ['button', 'A button on the record'], ['daily', 'Every day'], ['monthly', 'Every month'],
  ['app_create', 'When a record of an app is created'], ['app_update', 'When a record of an app is changed'],
  ['app_button', 'A button on a record of an app']];   // v1.106.9
const STARTER = `# A ZEO Developer script (Python, API v1 – see Help).
# record = the record the script runs on (when it runs on a record); log() writes to the run log.
log("Hello from", api.company)
`;

/** v1.74.0 ZEO Developer – one script: the code editor, when it runs, "Test on sample data", versions (compare, restore), on / off. */
@Component({
  selector: 'zd-script-editor',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, ZdCodeEditorComponent, TPipe],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title"><a class="ex-btn sm" routerLink="/main-sidebar/settings/developer" aria-label="Back">‹</a> {{ s?.id ? s.name : 'New script' }}
      <span class="z26-pill" *ngIf="s?.id" [class.ok]="s.active && !s.stopped" [class.bad]="s.stopped" data-zd-state>{{ s.stopped ? 'Switched off by ZEO after failures' : s.active ? 'On' : 'Off' }}</span></h1>
    <p class="ex-desc" *ngIf="s?.id"><span>Version</span> {{ s.version }} · <span>API</span> {{ s.api_version }}</p></div>
    <div class="ex-actions" *ngIf="s?.id"><button type="button" class="ex-btn" (click)="onOff()" [disabled]="busy" data-zd-onoff>{{ s.active ? 'Switch off' : 'Switch on' }}</button></div></div></div>
  <div class="com_list mt-4" *ngIf="s">
    <p class="hs-note err" *ngIf="err" data-zd-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-zd-ok>{{ ok }}</p>
    <div class="hs-card"><div class="z26-form">
      <label>Name<input [(ngModel)]="s.name" data-zd-name></label>
      <label>When it runs<select [(ngModel)]="s.trigger" data-zd-trigger><option *ngFor="let t of triggers" [value]="t[0]">{{ t[1] }}</option></select></label>
      <label *ngIf="needsModule()">Custom module<select [(ngModel)]="s.module_key" (change)="loadRecords()" data-zd-module><option value="">–</option><option *ngFor="let m of modules" [value]="m.key">{{ m.plural }}</option></select></label>
      <label *ngIf="s.trigger === 'move'">Only the move<select [(ngModel)]="s.move_key"><option value="">(every move)</option><option *ngFor="let t of moves()" [value]="t.key">{{ t.label }}</option></select></label>
      <label *ngIf="s.trigger === 'button' || s.trigger === 'app_button'">Text of the button<input [(ngModel)]="s.button_label" data-zd-button></label>
      <label *ngIf="isApp()">Record type<select [(ngModel)]="s.model_key" (change)="modelChanged()" data-zd-model><option value="">–</option>
        <optgroup *ngFor="let a of apps" [label]="a.label"><option *ngFor="let m of modelsOf(a.key)" [value]="m.key">{{ m.label }}</option></optgroup></select></label>
      <label *ngIf="s.trigger === 'app_update' && s.model_key">Only when this field changes<select [(ngModel)]="s.move_key" data-zd-watch><option value="">(every change)</option>
        <option *ngFor="let f of appFields" [value]="f.key">{{ f.label }} ({{ f.key }})</option></select></label>
      <label *ngIf="s.trigger === 'monthly'">Day of the month<input type="number" min="1" max="28" [(ngModel)]="s.day_of_month"></label>
      <label *ngIf="s.trigger === 'daily' || s.trigger === 'monthly'">Hour<input type="number" min="0" max="23" [(ngModel)]="s.hour"></label>
      <label class="wide">Description<input [(ngModel)]="s.description"></label></div></div>
    <div class="hs-card">
      <div class="z26-row" style="justify-content:space-between"><h3 style="margin:0">Script</h3>
        <div class="z26-row"><button type="button" class="ex-btn sm" (click)="check()" data-zd-check>Check</button><button type="button" class="ex-btn sm" routerLink="/main-sidebar/settings/developer" [queryParams]="{ tab: 'help' }" target="_blank">Help</button></div></div>
      <zd-code-editor [(code)]="s.code" [errorLine]="errLine" [height]="360"></zd-code-editor>
      <p class="hs-note err" *ngIf="errLine" data-zd-errline>{{ 'Line {0}' | t:errLine }}: {{ errText }}</p>
      <div class="z26-row" style="margin-top:10px"><button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-zd-save>Save</button>
        <input [(ngModel)]="note" placeholder="What changed (version note)" style="flex:1;min-width:180px"></div></div>
    <div class="hs-card"><h3>Test on sample data</h3>
      <p class="hs-muted">Runs the script as it is in the editor inside a transaction that is rolled back: you see the log and the changes it would make – nothing is kept, no e-mail is sent, no action runs.</p>
      <div class="z26-row">
        <ng-container *ngIf="s.module_key"><select [(ngModel)]="sample" data-zd-sample><option value="">(no record)</option><option *ngFor="let r of records" [value]="r.id">{{ r.number }} {{ r.state_label }}</option></select></ng-container>
        <ng-container *ngIf="s.model_key && isApp()"><select [(ngModel)]="appRecord" style="max-width:320px" data-zd-app-record><option value="">(no record)</option>
          <option *ngFor="let r of appRecords" [value]="r.id">#{{ r.id }} {{ r.label }}</option></select></ng-container>
        <button type="button" class="ex-btn primary" (click)="test()" [disabled]="busy" data-zd-test>Test on sample data</button></div>
      <div *ngIf="res" style="margin-top:10px" data-zd-result>
        <span class="z26-pill" [class.ok]="res.status === 'ok'" [class.bad]="res.status !== 'ok'" data-zd-status>{{ res.status === 'ok' ? 'Ran without errors' : res.status }}</span>
        <small class="hs-muted"> {{ '{0} ms · {1} steps · read {2} · would change {3}' | t:res.duration_ms:res.steps:res.records_read:res.records_changed }}</small>
        <p class="hs-note err" *ngIf="res.error">{{ res.line ? ('Line {0}' | t:res.line) + ': ' : '' }}{{ res.error }}</p>
        <h4>Log</h4><pre class="z26-mono" style="white-space:pre-wrap;direction:ltr" data-zd-log>{{ res.output || '(no log lines)' }}</pre>
        <h4>Changes it would make</h4><div *ngIf="!res.changes?.length" class="hs-muted">None.</div>
        <div *ngFor="let c of res.changes" data-zd-change>{{ c.label || (c.action + ' ' + (c.record || '') + ' ' + json(c.values || c.to || '')) }}<span class="z26-pill warn" *ngIf="c.approval"> needs approval</span></div></div></div>
    <div class="hs-card" *ngIf="s.id"><h3>Versions</h3>
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Version</th><th>Note</th><th>Saved by</th><th>Lines</th><th></th></tr>
        <tr *ngFor="let v of versions" [attr.data-zd-version]="v.version"><td>{{ v.version }}{{ v.current ? ' (current)' : '' }}</td><td>{{ v.note }}</td><td>{{ v.saved_by }} · {{ v.saved_at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ v.lines }}</td>
          <td><button type="button" class="ex-btn sm" *ngIf="!v.current" (click)="compare(v.version)" [attr.data-zd-compare]="v.version">Compare with current</button>
            <button type="button" class="ex-btn sm" *ngIf="!v.current" (click)="restore(v.version)" [attr.data-zd-restore]="v.version">Restore</button></td></tr></table></div>
      <div *ngIf="diff" class="zd-diff" data-zd-diff><div *ngIf="diff.same" class="hs-muted">The same.</div>
        <div *ngFor="let l of diff.lines" [class]="'zd-' + l.kind">{{ l.text }}</div></div></div>
    <div class="z26-row" *ngIf="s.id"><button type="button" class="ex-btn danger" (click)="remove()" [disabled]="s.active">Delete</button></div>
  </div>
</div></div>`,
})
export class ZdScriptEditorComponent implements OnInit {
  @ViewChild(ZdCodeEditorComponent) editor?: ZdCodeEditorComponent;
  api: ZApi; s: any = null; modules: any[] = []; apps: any[] = []; models: any[] = []; records: any[] = []; versions: any[] = []; diff: any = null;
  res: any = null; err = ''; ok = ''; busy = false; note = ''; sample = ''; appRecord = ''; errLine: number | null = null; errText = ''; triggers = TRIGGERS;
  appFields: any[] = []; appRecords: any[] = [];   // v1.106.9 the watched field and the sample record of an app's record type
  constructor(http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  json(v: any): string { return typeof v === 'string' ? v : JSON.stringify(v); }
  needsModule(): boolean { return ['manual', 'create', 'update', 'move', 'button', 'daily', 'monthly'].includes(this.s?.trigger); }
  isApp(): boolean { return ['app_create', 'app_update', 'app_button'].includes(this.s?.trigger); }
  async modelChanged(): Promise<void> {
    this.appFields = []; this.appRecords = []; this.appRecord = '';
    if (this.s?.trigger === 'app_update' && !this.s.id) { this.s.move_key = ''; }
    if (!this.s?.model_key) { this.cd.markForCheck(); return; }
    try { this.appFields = (await this.api.get<any>('developer/api/fields/', { key: this.s.model_key })).fields || []; } catch { this.appFields = []; }
    try { this.appRecords = (await this.api.get<any>('developer/api/records/', { model: this.s.model_key })).records || []; } catch { this.appRecords = []; }
    this.cd.markForCheck();
  }
  moves(): any[] { return this.modules.find(m => m.key === this.s.module_key)?.blueprint?.transitions || []; }
  modelsOf(app: string): any[] { return this.models.filter(m => m.app === app); }
  async ngOnInit(): Promise<void> {
    try {
      this.modules = (await this.api.get<any>('flow/api/custom-modules/')).modules || [];
      const md: any = await this.api.get('developer/api/models/'); this.apps = md.apps; this.models = md.models;
    } catch (e) { this.err = ZApi.err(e); }
    this.route.paramMap.subscribe(async p => {
      const id = p.get('id');
      this.res = null; this.diff = null; this.errLine = null;
      if (!id || id === 'new') { this.s = { name: '', key: '', trigger: 'manual', module_key: '', model_key: '', move_key: '', button_label: '', day_of_month: 1, hour: 2, description: '', code: STARTER, active: false }; this.cd.markForCheck(); return; }
      await this.read(+id);
    });
  }
  async read(id: number): Promise<void> {
    try { this.s = await this.api.get(`developer/api/scripts/${id}/`); this.versions = (await this.api.get<any>(`developer/api/scripts/${id}/versions/`)).versions; await this.loadRecords(); await this.modelChanged(); }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  async loadRecords(): Promise<void> {
    this.records = []; this.sample = '';
    if (!this.s?.module_key) { return; }
    try { this.records = (await this.api.get<any>(`flow/api/custom/${this.s.module_key}/records/`)).rows.slice(0, 50); } catch { this.records = []; }
    this.cd.markForCheck();
  }
  private body(): any {
    const b: any = { name: this.s.name, trigger: this.s.trigger, module_key: this.needsModule() ? this.s.module_key : '', model_key: this.isApp() ? this.s.model_key : '',
      move_key: this.s.trigger === 'move' || this.s.trigger === 'app_update' ? this.s.move_key : '',
      button_label: this.s.button_label, day_of_month: this.s.day_of_month, hour: this.s.hour, description: this.s.description, code: this.s.code, note: this.note };
    if (this.s.key) { b.key = this.s.key; }
    return b;
  }
  async check(): Promise<void> {
    this.errLine = null; this.err = ''; this.ok = '';
    try { const r: any = await this.api.post('developer/api/check/', { code: this.s.code }); if (r.ok) { this.ok = 'No error found.'; } else { this.errLine = r.line || null; this.errText = r.error; this.err = r.line ? '' : r.error; } }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  async save(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = ''; this.errLine = null;
    try {
      const r: any = this.s.id ? await this.api.put(`developer/api/scripts/${this.s.id}/`, this.body()) : await this.api.post('developer/api/scripts/', this.body());
      this.note = ''; this.ok = `Saved – version ${r.version}.`;
      if (!this.s.id) { this.router.navigate(['/main-sidebar/settings/developer/script', r.id]); } else { this.s = r; this.versions = (await this.api.get<any>(`developer/api/scripts/${r.id}/versions/`)).versions; }
    } catch (e) { this.err = ZApi.err(e); const m = /^Line (\d+):/.exec(this.err); if (m) { this.errLine = +m[1]; this.errText = this.err.replace(/^Line \d+: /, ''); } }
    this.busy = false; this.cd.markForCheck();
  }
  async test(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = ''; this.res = null; this.errLine = null;
    const b: any = { code: this.s.code };
    if (this.s.module_key && this.sample) { b.module = this.s.module_key; b.record = this.sample; }
    if (this.s.model_key && this.appRecord && this.isApp()) { b.model_key = this.s.model_key; b.record_id = this.appRecord; }
    try { this.res = await this.api.post('developer/api/test/', b); if (this.res.line) { this.errLine = this.res.line; this.errText = this.res.error; } }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async onOff(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { this.s = await this.api.put(`developer/api/scripts/${this.s.id}/`, { active: !this.s.active }); this.ok = this.s.active ? 'The script is on.' : 'The script is off.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async compare(v: number): Promise<void> { try { this.diff = await this.api.get(`developer/api/scripts/${this.s.id}/compare/`, { a: v, b: 'current' }); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async restore(v: number): Promise<void> {
    if (!(await zConfirm(`Restore version ${v}? It becomes a new version; the current one stays in the history.`))) { return; }
    try { this.s = await this.api.post(`developer/api/scripts/${this.s.id}/restore/`, { version: v }); this.versions = (await this.api.get<any>(`developer/api/scripts/${this.s.id}/versions/`)).versions; this.diff = null; this.ok = `Version ${v} restored as version ${this.s.version}.`; }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  async remove(): Promise<void> {
    if (!(await zConfirm('Delete this script and its versions?'))) { return; }
    try { await this.api.del(`developer/api/scripts/${this.s.id}/`); this.router.navigate(['/main-sidebar/settings/developer']); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); }
  }
}
