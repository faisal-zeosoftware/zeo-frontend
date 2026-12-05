import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm, zAsk } from '../shared-ui/z-confirm';
import { ZEO_FLAGS } from '../shared-ui/zeo-flags';
import { ZSuiteService } from '../shared-ui/z-suite.service';
import { TPipe } from '../shared-ui/i18n.service';   // v1.80.6 (#218) the texts with values in Arabic

const STYLES = ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css', './zd.css'];
export const DEV_TABS: [string, string][] = [['scripts', 'Scripts'], ['tables', 'Rate tables'], ['reports', 'Reports'], ['prints', 'Print layouts'],
  ['scheduled', 'Scheduled calculations'], ['templates', 'Demo apps'], ['packages', 'Export / import'], ['models', 'Apps and record types'], ['actions', 'Approvals and actions'],
  ['runs', 'Run log'], ['settings', 'Settings'], ['help', 'Help']];

/** v1.74.0 ZEO Developer – Settings › Developer mode: the company switch (company administrators). */
@Component({
  selector: 'zd-dev-mode',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, TPipe],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">Developer mode</h1>
    <p class="ex-desc">ZEO Developer lets this company extend ZEO without changing ZEO itself: calculated fields and formulas, child tables, links to any app's records, safe Python scripts, reports, print layouts and packages that move a module from the test company to the live one.</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-zd-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
    <div class="hs-card" *ngIf="st">
      <label class="z26-row" style="font-weight:600"><input type="checkbox" [(ngModel)]="st.developer_mode" (change)="save()" [disabled]="!st.is_admin || busy" data-zd-mode> {{ (st.developer_mode ? 'Developer mode is on' : 'Developer mode is off') | t }}</label>
      <p class="hs-muted" *ngIf="!st.is_admin">Only a company administrator can switch Developer mode.</p>
      <ul class="z26-steps">
        <li>Level 1 – no code: screens, fields and Blueprints (Settings › Custom modules), reports and print layouts.</li>
        <li>Level 2 – formulas: Excel-like, the same safe engine as payroll formulas.</li>
        <li>Level 3 – scripts: basic Python with the ZEO script API, run in a sandbox with the user's rights, only in this company.</li>
        <li>Level 4 – full custom modules (Python + Django, TypeScript + Angular): on your own server / Enterprise only, installed by a developer (guide DEVELOPER-MODULES.md).</li>
      </ul>
      <p class="hs-muted">ZEO's own calculations – payroll, gratuity, WPS, leave salary, rights, login and security – are never changed by a script. Scripts reach them only through the safe actions; the ones that touch money wait for an administrator's approval.</p>
      <a class="ex-btn primary" *ngIf="st.developer_mode && st.is_admin" routerLink="/main-sidebar/settings/developer" data-zd-open>Open ZEO Developer</a>
    </div>
  </div>
</div></div>`,
})
export class ZdDevModeComponent implements OnInit {
  api: ZApi; st: any = null; err = ''; ok = ''; busy = false;
  constructor(http: HttpClient, private cd: ChangeDetectorRef, private suite: ZSuiteService) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> { try { this.st = await this.api.get('developer/api/status/'); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async save(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { const r: any = await this.api.put('developer/api/settings/', { developer_mode: this.st.developer_mode }); this.st.developer_mode = r.developer_mode;
      ZEO_FLAGS.devMode = !!r.developer_mode; this.suite.loadActive(true); this.ok = r.developer_mode ? 'Developer mode is on – Settings › Developer is in the menu.' : 'Developer mode is off.'; }
    catch (e) { this.err = ZApi.err(e); this.st.developer_mode = !this.st.developer_mode; }
    this.busy = false; this.cd.markForCheck();
  }
}

/** v1.74.0 ZEO Developer – Settings › Developer: scripts, rate tables, reports, prints, scheduled calculations, demo apps, packages,
 *  approvals, run log, limits and help. Company administrators, Developer mode on. */
@Component({
  selector: 'zd-developer',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, TPipe],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">ZEO Developer <small class="hs-muted">{{ status?.version }}</small></h1>
    <p class="ex-desc">Formulas, scripts, reports and packages for your custom modules and every app. Scripts run in a sandbox with the rights of the user, only in this company.</p></div>
    <div class="ex-actions" *ngIf="tab === 'scripts'"><button type="button" class="ex-btn primary" routerLink="/main-sidebar/settings/developer/script/new" data-zd-new-script>New script</button></div></div></div>
  <div class="ex-tabs"><button type="button" *ngFor="let t of tabs" [class.on]="tab === t[0]" (click)="go(t[0])" [attr.data-zd-tab]="t[0]">{{ t[1] }}<span class="z26-pill warn" *ngIf="t[0] === 'actions' && pending" style="margin-inline-start:6px">{{ pending }}</span></button></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-zd-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-zd-ok>{{ ok }}</p>

    <!-- scripts -->
    <ng-container *ngIf="tab === 'scripts'">
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Script</th><th>When it runs</th><th>For</th><th>Version</th><th>State</th><th>Last run</th></tr>
        <tr *ngFor="let s of scripts" (click)="openScript(s.id)" style="cursor:pointer" [attr.data-zd-script]="s.key"><td><b>{{ s.name }}</b><br><small class="hs-muted">{{ s.description }}</small></td>
          <td>{{ s.trigger_label }}<span *ngIf="s.button_label"> – "{{ s.button_label }}"</span></td><td>{{ s.module_key || s.model_key || 'Company' }}</td><td>{{ s.version }}</td>
          <td><span class="z26-pill" [class.ok]="s.active && !s.stopped" [class.bad]="s.stopped">{{ s.stopped ? 'Switched off by ZEO' : s.active ? 'On' : 'Off' }}</span></td>
          <td>{{ s.last_run_at | date:'dd/MM/yyyy HH:mm' }}</td></tr></table></div>
      <p class="hs-empty" *ngIf="!scripts.length">No script yet. Start with a demo app (tab Demo apps) or a new script.</p>
    </ng-container>

    <!-- rate tables -->
    <ng-container *ngIf="tab === 'tables'">
      <div *ngIf="!t"><button type="button" class="ex-btn primary" (click)="editTable(null)" data-zd-new-table>New rate table</button>
        <div class="hs-scroll" style="margin-top:10px"><table class="hs-table" zPlain><tr><th>Rate table</th><th>Key</th><th>Columns</th><th>Rows</th><th></th></tr>
          <tr *ngFor="let x of tables" [attr.data-zd-table]="x.key"><td>{{ x.name }}</td><td><code>{{ x.key }}</code></td><td>{{ x.columns.join(', ') }}</td><td>{{ x.rows.length }}</td>
            <td><button type="button" class="ex-btn sm" (click)="editTable(x)">Edit</button></td></tr></table></div>
        <p class="hs-muted">A formula reads a rate table with LOOKUP("table", key, "column"); the first column is the key.</p></div>
      <div class="hs-card" *ngIf="t">
        <div class="z26-form"><label>Name<input [(ngModel)]="t.name" data-zd-t-name></label><label>Key<input [(ngModel)]="t.key" [disabled]="!!t.id" data-zd-t-key></label>
          <label class="wide">Columns (comma separated – the first is the key)<input [(ngModel)]="t.cols" (change)="tableCols()" data-zd-t-cols></label></div>
        <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th *ngFor="let c of t.columns">{{ c }}</th><th></th></tr>
          <tr *ngFor="let r of t.rows; let i = index"><td *ngFor="let c of t.columns"><input [(ngModel)]="r[c]" [attr.data-zd-cell]="i + ':' + c"></td><td><button type="button" class="ex-btn sm" (click)="t.rows.splice(i, 1)" aria-label="Remove">×</button></td></tr></table></div>
        <button type="button" class="hs-rlink" (click)="addRow()" data-zd-t-addrow>+ Add row</button>
        <div class="z26-row" style="margin-top:10px"><button type="button" class="ex-btn primary" (click)="saveTable()" [disabled]="busy" data-zd-t-save>Save</button>
          <button type="button" class="ex-btn" (click)="t = null">Cancel</button><button type="button" class="ex-btn danger" *ngIf="t.id" (click)="delTable()">Delete</button></div>
      </div>
    </ng-container>

    <!-- reports -->
    <ng-container *ngIf="tab === 'reports'">
      <div *ngIf="!rep"><button type="button" class="ex-btn primary" (click)="editReport(null)" data-zd-new-report>New report</button>
        <div class="hs-scroll" style="margin-top:10px"><table class="hs-table" zPlain><tr><th>Report</th><th>Module</th><th>Kind</th><th>Who</th><th></th></tr>
          <tr *ngFor="let x of reports" [attr.data-zd-report]="x.name"><td><b>{{ x.name }}</b><br><small class="hs-muted">{{ x.section }}</small></td><td>{{ x.module_key }}</td><td>{{ x.kind === 'summary' ? 'Totals by a field' : 'List' }}</td><td>{{ x.who }}</td>
            <td><button type="button" class="ex-btn sm" (click)="editReport(x)">Edit</button> <a class="ex-btn sm" [routerLink]="['/main-sidebar/report-options/r', x.key]">Open</a></td></tr></table></div>
        <p class="hs-muted">These reports are listed in Reports with the built-in ones (period, filters, totals, Excel, PDF, e-mail).</p></div>
      <div class="hs-card" *ngIf="rep">
        <div class="z26-form">
          <label>Name<input [(ngModel)]="rep.name" data-zd-r-name></label>
          <label>Module<select [(ngModel)]="rep.module_key" (change)="repModule()" [disabled]="!!rep.id" data-zd-r-module><option *ngFor="let m of modules" [value]="m.key">{{ m.plural }}</option></select></label>
          <label>Kind<select [(ngModel)]="rep.kind" data-zd-r-kind><option value="list">List of records</option><option value="summary">Totals by a field</option></select></label>
          <label>Who may run it<select [(ngModel)]="rep.who"><option value="admin">Administrators</option><option value="hr">HR and administrators</option><option value="all">Everyone who sees the records</option></select></label>
          <label>Section in Reports<input [(ngModel)]="rep.section"></label>
          <label>Period on the date field<select [(ngModel)]="rep.date_field"><option value="">(no period)</option><option *ngFor="let f of repFields('date')" [value]="f.key">{{ f.label }}</option></select></label>
          <label class="wide">Description<input [(ngModel)]="rep.description"></label></div>
        <h3>{{ (rep.kind === 'summary' ? 'Columns (summed)' : 'Columns') | t }}</h3>
        <div class="z26-row"><label class="hs-chip" *ngFor="let f of repFields()"><input type="checkbox" [checked]="rep.columns.includes(f.key)" (change)="toggle(rep.columns, f.key)" [attr.data-zd-r-col]="f.key"> {{ f.label }}</label></div>
        <ng-container *ngIf="rep.kind === 'summary'"><h3>Group by</h3>
          <div class="z26-row"><label class="hs-chip"><input type="checkbox" [checked]="rep.group_by.includes('state')" (change)="toggle(rep.group_by, 'state')"> State</label>
            <label class="hs-chip" *ngFor="let f of repFields('group')"><input type="checkbox" [checked]="rep.group_by.includes(f.key)" (change)="toggle(rep.group_by, f.key)" [attr.data-zd-r-group]="f.key"> {{ f.label }}</label>
            <label class="hs-chip" *ngFor="let f of repFields('date')"><input type="checkbox" [checked]="rep.group_by.includes('month:' + f.key)" (change)="toggle(rep.group_by, 'month:' + f.key)"> {{ 'Month of {0}' | t:f.label }}</label></div></ng-container>
        <h3>Only records in the states</h3>
        <div class="z26-row"><label class="hs-chip" *ngFor="let s of repStates()"><input type="checkbox" [checked]="rep.states.includes(s.key)" (change)="toggle(rep.states, s.key)"> {{ s.label }}</label></div>
        <div class="z26-row" style="margin-top:10px"><button type="button" class="ex-btn primary" (click)="saveReport()" [disabled]="busy" data-zd-r-save>Save</button>
          <button type="button" class="ex-btn" (click)="rep = null">Cancel</button><button type="button" class="ex-btn danger" *ngIf="rep.id" (click)="del('reports', rep.id)">Delete</button></div>
      </div>
    </ng-container>

    <!-- print layouts -->
    <ng-container *ngIf="tab === 'prints'">
      <div *ngIf="!pr"><button type="button" class="ex-btn primary" (click)="editPrint(null)" data-zd-new-print>New print layout</button>
        <div class="hs-scroll" style="margin-top:10px"><table class="hs-table" zPlain><tr><th>Layout</th><th>Module</th><th>Paper</th><th></th></tr>
          <tr *ngFor="let x of prints"><td>{{ x.name }}</td><td>{{ x.module_key }}</td><td>{{ x.paper }}</td><td><button type="button" class="ex-btn sm" (click)="editPrint(x)">Edit</button></td></tr></table></div></div>
      <div class="hs-card" *ngIf="pr">
        <div class="z26-form"><label>Name<input [(ngModel)]="pr.name" data-zd-p-name></label>
          <label>Module<select [(ngModel)]="pr.module_key" [disabled]="!!pr.id" data-zd-p-module><option *ngFor="let m of modules" [value]="m.key">{{ m.plural }}</option></select></label>
          <label>Paper<select [(ngModel)]="pr.paper"><option>A4</option><option>A5</option><option>Letter</option></select></label>
          <label class="wide">HTML – {{ '{{' }} field {{ '}}' }}, {{ '{{' }} number {{ '}}' }}, {{ '{{' }} company {{ '}}' }}, {{ '{{' }} today {{ '}}' }}; child tables: {{ '{%' }} rows fuel {{ '%}' }} … {{ '{{' }} row.litres {{ '}}' }} … {{ '{%' }} endrows {{ '%}' }}
            <textarea [(ngModel)]="pr.html" style="min-height:220px;font-family:monospace;direction:ltr" data-zd-p-html></textarea></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="savePrint()" [disabled]="busy" data-zd-p-save>Save</button>
          <button type="button" class="ex-btn" (click)="pr = null">Cancel</button><button type="button" class="ex-btn danger" *ngIf="pr.id" (click)="del('prints', pr.id)">Delete</button></div>
        <p class="hs-muted">Open a record of the module and press the layout's name to print it. Values are always shown as text – a layout cannot run code.</p>
      </div>
    </ng-container>

    <!-- scheduled calculations -->
    <ng-container *ngIf="tab === 'scheduled'">
      <div *ngIf="!calc"><button type="button" class="ex-btn primary" (click)="editCalc(null)" data-zd-new-calc>New scheduled calculation</button>
        <div class="hs-scroll" style="margin-top:10px"><table class="hs-table" zPlain><tr><th>Calculation</th><th>Module › field</th><th>Every</th><th>Last</th><th></th></tr>
          <tr *ngFor="let x of calcs" [attr.data-zd-calc]="x.name"><td><b>{{ x.name }}</b><br><code class="z26-mono">{{ x.formula }}</code></td><td>{{ x.module_key }} › {{ x.field_key }}</td><td>{{ x.frequency === 'daily' ? 'day' : 'month' }}</td>
            <td>{{ x.last_period }} {{ x.last_result }}</td><td><button type="button" class="ex-btn sm" (click)="editCalc(x)">Edit</button> <button type="button" class="ex-btn sm" (click)="runCalc(x, true)" [attr.data-zd-calc-test]="x.name">Test</button> <button type="button" class="ex-btn sm" (click)="runCalc(x, false)">Run now</button></td></tr></table></div>
        <div class="hs-card" *ngIf="calcRes" data-zd-calc-res><b>{{ (calcRes.dry_run ? 'Test (nothing kept)' : 'Done') | t }}:</b> {{ (calcRes.dry_run ? '{0} records would change.' : '{0} records changed.') | t:calcRes.changed }}
          <div *ngFor="let s of calcRes.sample">{{ s.record }}: {{ s.old }} → {{ s.new }}</div><div class="hs-note err" *ngFor="let e of calcRes.errors">{{ e }}</div></div>
        <p class="hs-muted">Example – monthly straight-line depreciation: MAX(cost - cost / life_months * MONTHS(purchase_date, TODAY()), 0)</p></div>
      <div class="hs-card" *ngIf="calc">
        <div class="z26-form"><label>Name<input [(ngModel)]="calc.name" data-zd-c-name></label>
          <label>Module<select [(ngModel)]="calc.module_key" [disabled]="!!calc.id"><option *ngFor="let m of modules" [value]="m.key">{{ m.plural }}</option></select></label>
          <label>Field to set<select [(ngModel)]="calc.field_key"><option *ngFor="let f of calcFields()" [value]="f.key">{{ f.label }}</option></select></label>
          <label>Every<select [(ngModel)]="calc.frequency"><option value="monthly">Month</option><option value="daily">Day</option></select></label>
          <label class="wide">Formula<input [(ngModel)]="calc.formula" style="font-family:monospace;direction:ltr" data-zd-c-formula></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="saveCalc()" [disabled]="busy" data-zd-c-save>Save</button><button type="button" class="ex-btn" (click)="calc = null">Cancel</button>
          <button type="button" class="ex-btn danger" *ngIf="calc.id" (click)="del('scheduled', calc.id)">Delete</button></div>
      </div>
    </ng-container>

    <!-- demo apps -->
    <ng-container *ngIf="tab === 'templates'">
      <div class="z26-grid"><div class="hs-card" *ngFor="let x of templates" [attr.data-zd-template]="x.key"><h3>{{ x.name }}</h3><p>{{ x.description }}</p>
        <small class="hs-muted">Modules: {{ x.modules.join(', ') }}<br>Scripts: {{ x.scripts.join(', ') }}<br>Reports: {{ x.reports.join(', ') }}</small>
        <div style="margin-top:8px"><button type="button" class="ex-btn primary" (click)="install(x)" [disabled]="busy" [attr.data-zd-install]="x.key">Install</button></div></div></div>
      <h3 *ngIf="installed.length">Installed</h3>
      <div class="hs-ev" *ngFor="let i of installed"><div class="t"><b>{{ i.name }}</b> ({{ i.source }})</div><div class="m">{{ i.installed_at | date:'dd/MM/yyyy HH:mm' }} · {{ summary(i.summary) }}</div></div>
    </ng-container>

    <!-- export / import -->
    <ng-container *ngIf="tab === 'packages'">
      <div class="hs-card"><h3>Export</h3><p class="hs-muted">A package holds the modules with their fields, Blueprint and formulas, the rate tables they use, their scripts, reports, print layouts and scheduled calculations – never records.</p>
        <div class="z26-row"><label class="hs-chip" *ngFor="let m of modules"><input type="checkbox" [checked]="exp.includes(m.key)" (change)="toggle(exp, m.key)" [attr.data-zd-exp]="m.key"> {{ m.plural }}</label></div>
        <button type="button" class="ex-btn primary" (click)="doExport()" [disabled]="!exp.length || busy" data-zd-export style="margin-top:8px">Download package</button></div>
      <div class="hs-card"><h3>Import</h3>
        <input type="file" accept=".json,application/json" (change)="pick($event)" data-zd-import-file>
        <div *ngIf="preview.length" style="margin-top:10px"><table class="hs-table" zPlain><tr><th>What</th><th>Name</th><th>Change</th><th></th></tr>
          <tr *ngFor="let p of preview" [attr.data-zd-prev]="p.kind + ':' + p.key"><td>{{ p.kind }}</td><td>{{ p.name }} <small class="hs-muted">{{ p.key }}</small></td>
            <td><span class="z26-pill" [class.ok]="p.action === 'new'" [class.warn]="p.action === 'change'">{{ p.action === 'new' ? 'New' : p.action === 'change' ? 'Changed' : 'Same' }}</span></td><td>{{ p.note }}</td></tr></table>
          <button type="button" class="ex-btn primary" (click)="doImport()" [disabled]="busy" data-zd-import style="margin-top:8px">Import</button></div></div>
      <!-- v1.106.17 uninstall: the modules and everything that belongs to them -->
      <div class="hs-card"><h3>Uninstall</h3><p class="hs-muted">Removes the modules with their scripts, buttons, reports, print layouts, scheduled calculations and the rate tables no other module uses. Waiting money actions of their scripts are rejected. The run history stays.</p>
        <div class="z26-row"><label class="hs-chip" *ngFor="let m of modules"><input type="checkbox" [checked]="un.includes(m.key)" (change)="toggle(un, m.key); unPlan = null" [attr.data-zd-un]="m.key"> {{ m.plural }}</label></div>
        <button type="button" class="ex-btn" (click)="planUninstall()" [disabled]="!un.length || busy" data-zd-un-plan style="margin-top:8px">Check what is removed</button>
        <div *ngIf="unPlan" style="margin-top:10px" data-zd-un-result>
          <p *ngFor="let b of unPlan.blockers" class="z26-pill warn">{{ b }}</p>
          <p>{{ unPlan.records }} records · {{ unPlan.scripts }} scripts · {{ unPlan.reports }} reports · {{ unPlan.prints }} print layouts · {{ unPlan.scheduled }} scheduled calculations · {{ unPlan.rate_tables.length }} rate tables<span *ngIf="unPlan.pending_actions"> · {{ unPlan.pending_actions }} waiting actions are rejected</span></p>
          <ng-container *ngIf="!unPlan.blockers.length">
            <label *ngIf="unPlan.records" class="hs-chip"><input type="checkbox" [(ngModel)]="unRecords" data-zd-un-records> Delete the {{ unPlan.records }} records too</label>
            <div class="z26-row" style="margin-top:6px"><input class="form-control" style="max-width:200px" [(ngModel)]="unConfirm" placeholder="Type UNINSTALL" data-zd-un-confirm>
              <button type="button" class="ex-btn danger" (click)="doUninstall()" [disabled]="busy || unConfirm.trim().toUpperCase() !== 'UNINSTALL' || (unPlan.records && !unRecords)" data-zd-un-go>Uninstall</button></div>
          </ng-container></div></div>
    </ng-container>

    <!-- approvals and actions -->
    <ng-container *ngIf="tab === 'actions'">
      <div class="z26-row" style="margin-bottom:8px"><select [(ngModel)]="actStatus" (change)="loadActions()" data-zd-act-filter><option value="">All</option><option value="pending">Waiting for approval</option><option value="done">Done</option><option value="failed">Failed</option><option value="rejected">Rejected</option></select></div>
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Action</th><th>Script</th><th>Asked by</th><th>State</th><th></th></tr>
        <tr *ngFor="let a of actions" [attr.data-zd-action]="a.id"><td>{{ a.label }}<div class="hs-note err" *ngIf="a.error">{{ a.error }}</div></td><td>{{ a.script }}</td><td>{{ a.requested_by }}<br><small class="hs-muted">{{ a.requested_at | date:'dd/MM/yyyy HH:mm' }}</small></td>
          <td><span class="z26-pill" [class.warn]="a.status === 'pending'" [class.ok]="a.status === 'done'" [class.bad]="a.status === 'failed' || a.status === 'rejected'">{{ a.status_label }}</span><br><small class="hs-muted">{{ a.decided_by }}</small></td>
          <td><ng-container *ngIf="a.status === 'pending'"><button type="button" class="ex-btn sm primary" (click)="decide(a, 'approve')" [attr.data-zd-approve]="a.id">Approve</button> <button type="button" class="ex-btn sm" (click)="decide(a, 'reject')" [attr.data-zd-reject]="a.id">Reject</button></ng-container></td></tr></table></div>
      <p class="hs-empty" *ngIf="!actions.length">No action.</p>
    </ng-container>

    <!-- v1.106.9 every app's record types: what scripts may read, create / change, run actions on, and what waits for approval -->
    <ng-container *ngIf="tab === 'models'">
      <p class="hs-muted">Every record type of the apps active in this company. Scripts read them with data.search / data.get; create and change them with data.create / data.update; run the actions of their screen with data.action / record.do; and start on them with the triggers “When a record of an app is created / changed” and “A button on a record of an app”.</p>
      <div class="z26-row" style="margin-bottom:8px">
        <select [(ngModel)]="mApp" data-zd-m-app><option value="">All apps</option><option *ngFor="let a of mApps" [value]="a.key">{{ a.label }}</option></select>
        <input [(ngModel)]="mQ" placeholder="Search a record type or key" style="flex:1;min-width:180px" data-zd-m-q>
        <span class="hs-muted">{{ '{0} record types' | t:modelRows().length }}</span></div>
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>App</th><th>Record type</th><th>Key (for scripts)</th><th>Read</th><th>Create / change</th><th>Actions</th><th>Approval</th><th></th></tr>
        <tr *ngFor="let m of modelRows()" [attr.data-zd-model-row]="m.key"><td>{{ appLabel(m.app) }}</td><td>{{ m.label }}</td><td><code class="z26-mono">{{ m.key }}</code></td>
          <td>✓</td><td>{{ m.writable ? '✓' : '–' }}</td><td>{{ m.actions ? '✓' : '–' }}</td>
          <td><span class="z26-pill warn" *ngIf="m.approval">Waits for approval</span></td>
          <td><button type="button" class="ex-btn sm" (click)="showFields(m)" [attr.data-zd-model-fields]="m.key">Fields</button></td></tr></table></div>
      <div class="hs-card" *ngIf="mFields" data-zd-model-detail><div class="z26-row" style="justify-content:space-between"><h3 style="margin:0">{{ mFields.label }} <code class="z26-mono">{{ mFields.key }}</code></h3>
        <button type="button" class="ex-btn sm" (click)="mFields = null">Close</button></div>
        <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Field</th><th>Label</th><th>Type</th><th>Required</th><th>Values / link</th></tr>
          <tr *ngFor="let f of mFields.fields"><td><code class="z26-mono">{{ f.key }}</code></td><td>{{ f.label }}</td><td>{{ f.type }}</td><td>{{ f.required ? '✓' : '' }}</td>
            <td><small>{{ f.link || (f.choices || []).map(choiceOf).join(', ') }}</small></td></tr></table></div></div>
    </ng-container>

    <!-- run log -->
    <ng-container *ngIf="tab === 'runs'">
      <p class="hs-muted">{{ '{0} of {1} runs this month.' | t:runsMonth:runsLimit }}</p>
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>When</th><th>Script</th><th>Trigger</th><th>Record</th><th>Who</th><th>Result</th><th>ms</th><th>Read / changed</th></tr>
        <tr *ngFor="let r of runs" (click)="openRun(r)" style="cursor:pointer" [attr.data-zd-run]="r.id"><td>{{ r.started_at | date:'dd/MM/yyyy HH:mm:ss' }}</td><td>{{ r.script_name }} <small class="hs-muted">v{{ r.version }}</small></td><td>{{ r.trigger }}</td><td>{{ r.record }}</td><td>{{ r.user }}</td>
          <td><span class="z26-pill" [class.ok]="r.status === 'ok'" [class.bad]="r.status !== 'ok'">{{ r.status }}</span> <small *ngIf="r.error">{{ r.line ? 'line ' + r.line + ': ' : '' }}{{ r.error }}</small></td><td>{{ r.duration_ms }}</td><td>{{ r.records_read }} / {{ r.records_changed }}</td></tr></table></div>
      <div class="hs-card" *ngIf="run" data-zd-run-detail><h3>{{ 'Run {0}' | t:run.id }}</h3><pre class="z26-mono" style="white-space:pre-wrap">{{ run.output || '(no log lines)' }}</pre>
        <div *ngFor="let c of run.changes">{{ c.label || (c.action + ' ' + (c.record || '')) }}</div></div>
    </ng-container>

    <!-- settings -->
    <ng-container *ngIf="tab === 'settings' && cfg">
      <div class="hs-card"><div class="z26-form">
        <label class="ck"><input type="checkbox" [(ngModel)]="cfg.developer_mode" data-zd-s-mode> Developer mode</label>
        <label>Script runs a month (all scripts)<input type="number" [(ngModel)]="cfg.monthly_run_limit" data-zd-s-limit></label>
        <label>Switch a script off after failures in a row<input type="number" [(ngModel)]="cfg.max_failures"></label>
        <label>Time limit per run (seconds, at most 30)<input type="number" step="0.5" [(ngModel)]="cfg.time_limit_seconds" data-zd-s-time></label>
        <label>Steps per run<input type="number" [(ngModel)]="cfg.max_steps"></label>
        <label>Largest list / text a script may make<input type="number" [(ngModel)]="cfg.max_items"></label>
        <label>Records a run may read<input type="number" [(ngModel)]="cfg.max_records_read"></label>
        <label>Records a run may create or change<input type="number" [(ngModel)]="cfg.max_records_changed"></label>
        <label class="wide">Allowed sites for http.get / http.post (host names, comma separated – e.g. api.example.com)<input [(ngModel)]="sites" data-zd-s-sites></label></div>
        <p class="hs-muted">Daily and monthly scripts run with the rights of the administrator who switched Developer mode on. {{ 'This month: {0} runs.' | t:cfg.runs_this_month }}</p>
        <button type="button" class="ex-btn primary" (click)="saveCfg()" [disabled]="busy" data-zd-s-save>Save</button></div>
    </ng-container>

    <!-- help -->
    <ng-container *ngIf="tab === 'help' && help">
      <p>Script API <b>{{ help.api_version }}</b> – stable: later versions of ZEO keep every name and its meaning.</p>
      <div class="hs-card" *ngFor="let g of help.groups"><h3>{{ g.group }}</h3>
        <div *ngFor="let i of g.items" style="margin-bottom:10px"><code class="z26-mono" style="display:inline-block">{{ i.call }}</code><div>{{ i.what }}</div><pre class="z26-mono" style="white-space:pre-wrap;direction:ltr">{{ i.example }}</pre></div></div>
      <div class="hs-card"><h3>Formula functions (calculated fields, scheduled calculations)</h3><div *ngFor="let f of help.formula_functions"><b>{{ f.name }}</b> – {{ f.what }}</div></div>
      <div class="hs-card"><h3>Level 4 – full custom modules</h3><p>Python + Django and TypeScript + Angular modules run only on your own server (Enterprise) and are installed by a developer. The guide is DEVELOPER-MODULES.md in the package, with a skeleton module.</p></div>
    </ng-container>
  </div>
</div></div>`,
})
export class ZdDeveloperComponent implements OnInit {
  api: ZApi; tabs = DEV_TABS; tab = 'scripts'; err = ''; ok = ''; busy = false; status: any = null; pending = 0;
  scripts: any[] = []; tables: any[] = []; t: any = null; reports: any[] = []; rep: any = null; modules: any[] = []; prints: any[] = []; pr: any = null;
  calcs: any[] = []; calc: any = null; calcRes: any = null; templates: any[] = []; installed: any[] = []; exp: string[] = []; un: string[] = []; unPlan: any = null; unConfirm = ''; unRecords = false; preview: any[] = []; pkgText = '';
  actions: any[] = []; actStatus = 'pending'; runs: any[] = []; run: any = null; runsMonth = 0; runsLimit = 0; cfg: any = null; sites = ''; help: any = null;
  mApps: any[] = []; mModels: any[] = []; mApp = ''; mQ = ''; mFields: any = null;   // v1.106.9 Apps and record types
  constructor(http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }

  async ngOnInit(): Promise<void> {
    try { this.status = await this.api.get('developer/api/status/'); } catch (e) { this.err = ZApi.err(e); }
    if (this.status && !this.status.can_use) { this.err = this.status.is_admin ? 'Developer mode is off – switch it on in Settings › Developer mode.' : 'Only a company administrator may use ZEO Developer.'; this.cd.markForCheck(); return; }
    this.route.queryParamMap.subscribe(q => { this.tab = q.get('tab') || 'scripts'; this.load(); });
  }
  go(t: string): void { this.router.navigate([], { queryParams: { tab: t } }); }
  toggle(list: string[], k: string): void { const i = list.indexOf(k); if (i >= 0) { list.splice(i, 1); } else { list.push(k); } }
  summary(s: any): string { return Object.entries(s || {}).filter(([, v]) => v).map(([k, v]) => `${v} ${k.replace('_', ' ')}`).join(', '); }
  private async mods(): Promise<void> { if (!this.modules.length) { this.modules = (await this.api.get<any>('flow/api/custom-modules/')).modules || []; } }
  async load(): Promise<void> {
    this.err = ''; this.ok = ''; this.t = null; this.rep = null; this.pr = null; this.calc = null; this.run = null; this.calcRes = null;
    try {
      const p: any = await this.api.get('developer/api/actions/', { status: 'pending' }); this.pending = p.pending;
      if (this.tab === 'scripts') { this.scripts = (await this.api.get<any>('developer/api/scripts/')).scripts; }
      if (this.tab === 'tables') { this.tables = (await this.api.get<any>('developer/api/rate-tables/')).tables; }
      if (this.tab === 'reports') { await this.mods(); this.reports = (await this.api.get<any>('developer/api/reports/')).reports; }
      if (this.tab === 'prints') { await this.mods(); this.prints = (await this.api.get<any>('developer/api/prints/')).prints; }
      if (this.tab === 'scheduled') { await this.mods(); this.calcs = (await this.api.get<any>('developer/api/scheduled/')).calculations; }
      if (this.tab === 'templates') { const d: any = await this.api.get('developer/api/templates/'); this.templates = d.templates; this.installed = d.installed; }
      if (this.tab === 'packages') { this.modules = []; await this.mods(); }
      if (this.tab === 'actions') { await this.loadActions(); }
      if (this.tab === 'models' && !this.mModels.length) { const md: any = await this.api.get('developer/api/models/'); this.mApps = md.apps || []; this.mModels = md.models || []; }
      if (this.tab === 'runs') { const d: any = await this.api.get('developer/api/runs/'); this.runs = d.runs; this.runsMonth = d.this_month; this.runsLimit = d.limit; }
      if (this.tab === 'settings') { this.cfg = await this.api.get('developer/api/settings/'); this.sites = (this.cfg.allowed_sites || []).join(', '); }
      if (this.tab === 'help') { this.help = await this.api.get('developer/api/help/'); }
    } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  openScript(id: number): void { this.router.navigate(['/main-sidebar/settings/developer/script', id]); }

  // v1.106.9 apps and record types
  appLabel(k: string): string { return this.mApps.find(a => a.key === k)?.label || k; }
  modelRows(): any[] {
    const q = this.mQ.trim().toLowerCase();
    return this.mModels.filter(m => (!this.mApp || m.app === this.mApp) && (!q || m.label.toLowerCase().includes(q) || m.key.toLowerCase().includes(q)));
  }
  choiceOf(c: any): string { return typeof c === 'object' && c ? String(c.value) : String(c); }
  async showFields(m: any): Promise<void> {
    try { const r: any = await this.api.get('developer/api/fields/', { key: m.key }); this.mFields = { key: m.key, label: m.label, fields: r.fields || [] }; }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }

  // rate tables
  editTable(x: any): void { this.t = x ? JSON.parse(JSON.stringify(x)) : { key: '', name: '', columns: ['key', 'value'], rows: [] }; this.t.cols = this.t.columns.join(', '); }
  tableCols(): void { this.t.columns = String(this.t.cols || '').split(',').map((s: string) => s.trim()).filter(Boolean); }
  addRow(): void { const r: any = {}; this.t.columns.forEach((c: string) => r[c] = ''); this.t.rows.push(r); }
  async saveTable(): Promise<void> {
    this.busy = true; this.err = ''; this.tableCols();
    try { const b = { key: this.t.key, name: this.t.name, columns: this.t.columns, rows: this.t.rows };
      this.t.id ? await this.api.put(`developer/api/rate-tables/${this.t.id}/`, b) : await this.api.post('developer/api/rate-tables/', b); this.ok = 'Saved.'; await this.load(); this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async delTable(): Promise<void> { if (!(await zConfirm('Delete this rate table?'))) { return; } try { await this.api.del(`developer/api/rate-tables/${this.t.id}/`); await this.load(); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); } }

  // reports
  modOf(key: string): any { return this.modules.find(m => m.key === key) || null; }
  repFields(kind = ''): any[] {
    const m = this.modOf(this.rep?.module_key); const fs = (m?.fields || []);
    if (kind === 'date') { return fs.filter((f: any) => f.type === 'date' || (f.type === 'formula' && f.result === 'date')); }
    if (kind === 'group') { return fs.filter((f: any) => ['choice', 'employee', 'link', 'text', 'yesno'].includes(f.type)); }
    return fs.filter((f: any) => f.type !== 'textarea');
  }
  repStates(): any[] { return this.modOf(this.rep?.module_key)?.blueprint?.states || []; }
  editReport(x: any): void { this.rep = x ? JSON.parse(JSON.stringify(x)) : { name: '', module_key: this.modules[0]?.key || '', kind: 'list', who: 'hr', section: 'Custom modules', date_field: '', description: '', columns: [], group_by: [], states: [] }; }
  repModule(): void { this.rep.columns = []; this.rep.group_by = []; this.rep.states = []; this.rep.date_field = ''; }
  async saveReport(): Promise<void> {
    this.busy = true; this.err = '';
    try { this.rep.id ? await this.api.put(`developer/api/reports/${this.rep.id}/`, this.rep) : await this.api.post('developer/api/reports/', this.rep); await this.load(); this.ok = 'Saved – the report is in Reports.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async del(kind: string, id: number): Promise<void> { if (!(await zConfirm('Delete?'))) { return; } try { await this.api.del(`developer/api/${kind}/${id}/`); await this.load(); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); } }

  // print layouts
  editPrint(x: any): void { this.pr = x ? { ...x } : { name: '', module_key: this.modules[0]?.key || '', paper: 'A4', html: '<h2>{{ company }}</h2>\n<h3>{{ number }}</h3>\n' }; }
  async savePrint(): Promise<void> {
    this.busy = true; this.err = '';
    try { this.pr.id ? await this.api.put(`developer/api/prints/${this.pr.id}/`, this.pr) : await this.api.post('developer/api/prints/', this.pr); await this.load(); this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }

  // scheduled calculations
  calcFields(): any[] { return (this.modOf(this.calc?.module_key)?.fields || []).filter((f: any) => ['number', 'money', 'date', 'text', 'yesno'].includes(f.type)); }
  editCalc(x: any): void { this.calc = x ? { ...x } : { name: '', module_key: this.modules[0]?.key || '', field_key: '', formula: '', frequency: 'monthly', states: [] }; }
  async saveCalc(): Promise<void> {
    this.busy = true; this.err = '';
    try { this.calc.id ? await this.api.put(`developer/api/scheduled/${this.calc.id}/`, this.calc) : await this.api.post('developer/api/scheduled/', this.calc); await this.load(); this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async runCalc(x: any, dry: boolean): Promise<void> {
    if (!dry && !(await zConfirm(`Run "${x.name}" now on every record?`))) { return; }
    this.busy = true; this.err = '';
    try { this.calcRes = await this.api.post(`developer/api/scheduled/${x.id}/run/`, { dry_run: dry }); } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }

  // demo apps, packages
  async install(x: any): Promise<void> {
    if (!(await zConfirm(`Install the demo app "${x.name}"? Its modules, scripts, reports and layouts are added (no records).`))) { return; }
    this.busy = true; this.err = '';
    try { const r: any = await this.api.post(`developer/api/templates/${x.key}/install/`, {}); await this.load(); this.ok = `${x.name} installed: ${this.summary(r.installed)}. Find it in the menu Custom modules.`; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async doExport(): Promise<void> {
    try { const pkg = await this.api.post('developer/api/export/', { modules: this.exp });
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(pkg, null, 1)], { type: 'application/json' }));
      a.download = `zeo-books-package-${this.exp.join('-')}.json`; document.body.appendChild(a); a.click(); a.remove(); this.ok = 'Package downloaded.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  async pick(ev: any): Promise<void> {
    const f: File | undefined = ev?.target?.files?.[0]; this.preview = []; this.err = '';
    if (!f) { return; }
    this.pkgText = await f.text();
    try { this.preview = (await this.api.post<any>('developer/api/import/preview/', { package: this.pkgText })).items; } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  async planUninstall(): Promise<void> {
    this.err = ''; this.unPlan = null;
    try { this.unPlan = await this.api.get<any>(`developer/api/uninstall/?modules=${encodeURIComponent(this.un.join(','))}`); } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }

  async doUninstall(): Promise<void> {
    this.busy = true; this.err = '';
    try { await this.api.post('developer/api/uninstall/', { modules: this.un, confirm: this.unConfirm, records: this.unRecords });
      this.ok = 'Uninstalled – the modules and everything that belonged to them are removed.'; this.un = []; this.unPlan = null; this.unConfirm = ''; this.unRecords = false;
      this.modules = []; await this.load(); }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }

  async doImport(): Promise<void> {
    this.busy = true; this.err = '';
    try { const r: any = await this.api.post('developer/api/import/', { package: this.pkgText }); this.preview = []; this.ok = `Imported: ${this.summary(r.installed)}. Imported scripts are switched off – test them, then switch them on.`; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }

  // approvals, runs, settings
  async loadActions(): Promise<void> { const d: any = await this.api.get('developer/api/actions/', { status: this.actStatus }); this.actions = d.actions; this.pending = d.pending; this.cd.markForCheck(); }
  async decide(a: any, d: string): Promise<void> {
    const note = await zAsk(d === 'approve' ? 'Approve – note (optional)' : 'Reject – why?', '');
    if (note === null) { return; }
    this.busy = true; this.err = '';
    try { const r: any = await this.api.post(`developer/api/actions/${a.id}/${d}/`, { note }); this.ok = r.status === 'failed' ? '' : (d === 'approve' ? 'Approved and done.' : 'Rejected.');
      if (r.status === 'failed') { this.err = r.error; } await this.loadActions(); }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async openRun(r: any): Promise<void> { try { this.run = await this.api.get(`developer/api/runs/${r.id}/`); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async saveCfg(): Promise<void> {
    this.busy = true; this.err = '';
    try { this.cfg = await this.api.put('developer/api/settings/', { ...this.cfg, allowed_sites: this.sites }); this.sites = (this.cfg.allowed_sites || []).join(', '); ZEO_FLAGS.devMode = !!this.cfg.developer_mode; this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
}
