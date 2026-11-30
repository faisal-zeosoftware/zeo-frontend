import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ZApi } from '../shared-ui/z-api';
import { zAsk, zConfirm } from '../shared-ui/z-confirm';
import { i18nT } from '../shared-ui/i18n-core';
import { ZFieldInputComponent } from '../shared-ui/z-field-input.component';   // v1.70.7 designer fields
import { ZFieldDesignerComponent } from '../shared-ui/z-field-designer.component';
import { DesignerAdapter, showIfOk, visibleOn } from '../shared-ui/field-types';
import { dmsCategoryAdapter, dmsFieldAdapter, dmsToDesign } from '../shared-ui/dms-field-adapter';
import { ZRecordService } from '../shared-ui/z-record.service';
import { DmsPhase4Component } from './dms-phase4.component';   // v1.73.9 DMS phase 4

const P = 'zeo-apps/dms/';

/** v1.70.1 – Document Center (DMS SOP phases 1 and 2): one folder tree for the company – a folder for every employee, project, partner,
 *  building, asset, HSE site and CRM account, General for company folders, My folders for each user – with folder rights, versions,
 *  review / approval / publish, distribution with acknowledgement, external links, trash, zip in and out, search and settings. */
@Component({
  selector: 'z1701-document-center',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, ZFieldInputComponent, ZFieldDesignerComponent, DmsPhase4Component],
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css'],
  styles: [`
    /* v1.105.1 (the Documents full test): the windows open below the top bar – on a lower screen the document panel reached the top
       and its × sat under the bar (the page sits under the bar's layer), so it could not be closed */
    .ex-back { padding-top: 76px; } .ex-modal { max-height: calc(100dvh - 88px); }
    .dc-wrap { display: grid; grid-template-columns: 290px minmax(0, 1fr); gap: 16px; align-items: start; }
    .dc-tree { border: 1px solid #e3e5ef; border-radius: 12px; background: #fff; padding: 8px; max-height: calc(100dvh - 220px); overflow: auto; }
    .dc-node { display: flex; align-items: center; gap: 4px; padding: 5px 6px; border-radius: 7px; cursor: pointer; font-size: 13px; color: #2b2f42; min-width: 0; }
    .dc-node:hover { background: #f4f5fb; } .dc-node.on { background: #ecebff; color: #3b33a8; font-weight: 600; }
    .dc-node .tw { width: 18px; flex: none; text-align: center; color: #8a8fa3; font-size: 11px; }
    .dc-node .nm { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .dc-node .ic { font-size: 15px; flex: none; }
    .dc-kids { padding-inline-start: 14px; }
    .dc-fields { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 10px 14px; } .dc-grid > .dc-fields, .dc-grid > .dc-acts { grid-column: 1 / -1; }
    .dc-fields .zf-wide { grid-column: 1 / -1; } .dc-fsec { grid-column: 1 / -1; font-weight: 600; font-size: 13px; color: #3b33a8; margin-top: 4px; }
    .dc-ffold { margin: 10px 0; padding: 10px 12px; } .dc-flist { margin: 4px 0 8px; padding-inline-start: 18px; font-size: 13px; }
    .dc-crumbs { font-size: 13px; color: #6b7185; display: flex; flex-wrap: wrap; gap: 4px; align-items: center; margin-bottom: 8px; }
    .dc-crumbs a { color: #4338ca; cursor: pointer; } .dc-crumbs a:hover { text-decoration: underline; }
    .dc-acts { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 12px; }
    .dc-tbl td, .dc-tbl th { font-size: 13px; } .dc-tbl tr.click { cursor: pointer; } .dc-tbl tr.click:hover td { background: #f8f8fe; }
    .dc-tbl .num { white-space: nowrap; font-variant-numeric: tabular-nums; }
    .dc-big { width: min(980px, 100%); }
    .dc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; }
    .dc-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: #6b7185; }
    .dc-grid label.wide { grid-column: 1 / -1; }
    .dc-grid input, .dc-grid select, .dc-grid textarea, .dc-in { border: 1px solid #dcdfea; border-radius: 8px; padding: 7px 9px; font: inherit; font-size: 13px; color: #1d2033; background: #fff; }
    .dc-err { color: #b42318; font-size: 12px; font-weight: 500; }
    .dc-rights { display: grid; grid-template-columns: 120px minmax(0, 1fr) 150px 30px; gap: 6px 8px; align-items: center; font-size: 13px; }
    .dc-boxes { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; grid-column: 1 / -1; padding: 0 0 8px; border-bottom: 1px dashed #e3e5ef; }
    .dc-boxes label { display: inline-flex; gap: 4px; align-items: center; }
    .dc-add { color: #1f7a4d; } .dc-del { color: #b42318; text-decoration: line-through; } .dc-hunk { color: #6b7185; font-style: italic; }
    .dc-diff { font-family: ui-monospace, Menlo, monospace; font-size: 12px; background: #fafbfd; border: 1px solid #eceef5; border-radius: 8px; padding: 8px; max-height: 360px; overflow: auto; white-space: pre-wrap; }
    .dc-stage { border: 1px solid #e3e5ef; border-radius: 10px; padding: 10px; margin-bottom: 8px; }
    .dc-stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    .dc-stat { border: 1px solid #e3e5ef; border-radius: 10px; padding: 10px 12px; background: #fff; } .dc-stat b { display: block; font-size: 22px; }
    .dc-stat span { font-size: 12px; color: #6b7185; }
    .dc-sel { max-height: 160px; overflow: auto; border: 1px solid #dcdfea; border-radius: 8px; padding: 6px; display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 2px 10px; font-size: 12.5px; }
    .dc-sel label { display: flex !important; flex-direction: row !important; gap: 6px !important; align-items: center; justify-content: flex-start; text-align: start; font-weight: 500 !important; font-size: 12.5px !important; color: #2b2f42 !important; }
    .dc-sel input { width: 14px !important; height: 14px !important; flex: none; margin: 0; }
    @media (max-width: 900px) { .dc-wrap { grid-template-columns: minmax(0, 1fr); } .dc-tree { max-height: 260px; } .dc-grid { grid-template-columns: minmax(0, 1fr); }
      .dc-rights { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
  `],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Document Center</h1>
    <p class="ex-desc">Every document of the company in one folder tree – a folder for each employee, project and partner, company folders and your own folders – with rights, versions and approvals.</p></div></div></div>
  <div class="ex-tabs">
    <button type="button" [class.on]="tab === 'folders'" (click)="go('folders')" data-dc-tab="folders">Folders</button>
    <button type="button" [class.on]="tab === 'search'" (click)="go('search')" data-dc-tab="search">Search</button>
    <button type="button" [class.on]="tab === 'inbox'" (click)="go('inbox')" data-dc-tab="inbox">Waiting for me<span *ngIf="inboxCount"> ({{ inboxCount }})</span></button>
    <button type="button" [class.on]="tab === 'overview'" (click)="go('overview')" data-dc-tab="overview">Overview</button>
    <button type="button" [class.on]="tab === 'expiry'" (click)="go('expiry')" data-dc-tab="expiry">Expiry &amp; renewal</button>
    <button type="button" *ngIf="lk?.dms_admin" [class.on]="tab === 'retention'" (click)="go('retention')" data-dc-tab="retention">Retention</button>
    <button type="button" *ngIf="lk?.corr_view || lk?.corr_manage" [class.on]="tab === 'corr'" (click)="go('corr')" data-dc-tab="corr">Correspondence</button>
    <button type="button" [class.on]="tab === 'checklists'" (click)="go('checklists')" data-dc-tab="checklists">Checklists</button>
    <button type="button" [class.on]="tab === 'requests'" (click)="go('requests')" data-dc-tab="requests">Upload links</button>
    <button type="button" [class.on]="tab === 'templates'" (click)="go('templates')" data-dc-tab="templates">Templates</button>
    <button type="button" [class.on]="tab === 'signatures'" (click)="go('signatures')" data-dc-tab="signatures">Signatures</button>
    <button type="button" [class.on]="tab === 'trash'" (click)="go('trash')" data-dc-tab="trash">Trash</button>
    <button type="button" *ngIf="lk?.dms_admin" [class.on]="tab === 'settings'" (click)="go('settings')" data-dc-tab="settings">Settings</button>
  </div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-dc-err>{{ err }}</p>
    <p class="hs-note" *ngIf="msg" data-dc-msg>{{ msg }}</p>

    <!-- ============ folders ============ -->
    <div class="dc-wrap" *ngIf="tab === 'folders'">
      <div class="dc-tree" data-dc-tree>
        <ng-container *ngTemplateOutlet="nodes; context: { $implicit: roots }"></ng-container>
        <ng-template #nodes let-list>
          <div *ngFor="let f of list">
            <div class="dc-node" [class.on]="cur?.id === f.id" (click)="open(f.id)" [attr.data-dc-node]="f.name">
              <span class="tw" (click)="toggle(f, $event)">{{ f.has_children ? (f.open ? '▾' : '▸') : '' }}</span>
              <span class="material-icons ic">{{ icon(f) }}</span><span class="nm" [title]="f.name">{{ f.name }}</span>
            </div>
            <div class="dc-kids" *ngIf="f.open && f.kids">
              <ng-container *ngTemplateOutlet="nodes; context: { $implicit: f.kids }"></ng-container>
              <div class="hs-muted" style="font-size:12px;padding:2px 8px" *ngIf="!f.kids.length">Empty</div>
            </div>
          </div>
        </ng-template>
      </div>
      <div class="ex-panel" *ngIf="cur; else pick" data-dc-folder>
        <div class="dc-crumbs"><ng-container *ngFor="let c of cur.path; let last = last"><a (click)="open(c.id)">{{ c.name }}</a><span *ngIf="!last">›</span></ng-container></div>
        <h3 style="margin:0 0 4px;font-size:18px">{{ cur.name }} <span class="z26-pill" *ngIf="cur.private">Private</span>
          <span class="z26-pill info" *ngIf="cur.system">System folder</span></h3>
        <p class="hs-muted" style="font-size:12px;margin:0">Your rights here: {{ rightsText(cur.rights) || 'none' }}</p>
        <div class="dc-acts">
          <button type="button" class="ex-btn primary" *ngIf="can('upload') && !(cur.kind === 'root' && cur.provider)" (click)="startUpload()" data-dc-upload>Upload</button>
          <button type="button" class="ex-btn" *ngIf="can('create') && !(cur.kind === 'root' && cur.provider)" (click)="newFolder()" data-dc-newfolder>New folder</button>
          <button type="button" class="ex-btn" *ngIf="can('upload') && can('create') && !cur.system" (click)="zipIn.click()" data-dc-zipup>Upload a zip</button>
          <input #zipIn type="file" accept=".zip" hidden (change)="uploadZip($event)">
          <button type="button" class="ex-btn" *ngIf="can('download') && cur.documents?.length" (click)="zipOut()" data-dc-zipdown>Download as zip</button>
          <button type="button" class="ex-btn" *ngIf="can('upload') && cur.kind !== 'root'" (click)="p4.startAsk({ id: cur.id, path: pathText(cur) })" data-dc-askdocs>Ask for documents</button>
          <button type="button" class="ex-btn" *ngIf="can('admin')" (click)="editRights(cur, 'folder')" data-dc-rights>Rights</button>
          <button type="button" class="ex-btn" *ngIf="!cur.system && can('edit')" (click)="renameFolder()" data-dc-rename>Rename</button>
          <button type="button" class="ex-btn" *ngIf="!cur.system && can('edit')" (click)="moveAsk = { kind: 'folder', id: cur.id, target: null }" data-dc-move>Move</button>
          <button type="button" class="ex-btn" *ngIf="!cur.system && can('archive')" (click)="deleteFolder()" data-dc-delfolder>Delete</button>
        </div>
        <div class="hs-card dc-ffold" *ngIf="fcl?.checklists?.length" data-dc-folderchecklist>
          <div *ngFor="let c of fcl.checklists" style="margin-bottom:4px"><b style="font-size:13px">{{ c.checklist.name }}</b> <span class="hs-muted" style="font-size:12px">{{ c.done }} of {{ c.required }} required</span>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">
              <span *ngFor="let i of c.items" class="z26-pill" [ngClass]="i.state === 'ok' ? 'ok' : i.state === 'to_review' ? 'warn' : 'bad'" [attr.data-dc-clitem]="i.label">{{ i.label }}<span *ngIf="i.state !== 'ok'"> · {{ i.state === 'to_review' ? 'to review' : i.state === 'no_expiry' ? 'no expiry date' : i.state }}</span><span *ngIf="!i.required"> (optional)</span></span></div></div>
        </div>
        <div class="hs-card dc-ffold" *ngIf="cur.field_defs?.length || lk?.dms_admin" data-dc-folderbox>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:13px">Folder details</b><span style="flex:1"></span>
            <button type="button" class="ex-btn" *ngIf="lk?.dms_admin" (click)="openDesigner('folder', !cur.field_defs?.length)" data-dc-folderfields2>{{ cur.field_defs?.length ? 'Arrange folder fields' : 'Add folder fields' }}</button></div>
          <div class="dc-fields" *ngIf="cur.field_defs?.length">
            <z-field-input *ngFor="let f of folderDefs(); trackBy: byKey" [field]="f" [value]="fvals[f.key] ?? null" (valueChange)="fvals[f.key] = $event"
              [disabled]="!can('edit') || (f.read_only && !lk?.dms_admin)" [error]="pr['fields.' + f.key] || ''" [wide]="wideType(f)" [upload]="folderUpload(f)" [attr.data-dc-ffield]="f.key"></z-field-input></div>
          <div class="dc-acts" *ngIf="cur.field_defs?.length && can('edit')" style="margin:6px 0 0"><button type="button" class="ex-btn primary" [disabled]="busy" (click)="saveFolderFields()" data-dc-savefolder>Save folder details</button></div>
        </div>
        <div class="z26-form" style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">
          <input class="dc-in" placeholder="Filter this folder" [(ngModel)]="filter" style="flex:1;min-width:180px" data-dc-filter>
          <select class="dc-in" [(ngModel)]="fstatus" data-dc-fstatus><option value="">Every status</option><option *ngFor="let s of lk?.statuses" [value]="s.key">{{ s.label }}</option></select>
        </div>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="shown().length; else nodocs" data-dc-docs>
          <tr><th>Number</th><th>Title</th><th>Version</th><th>Status</th><th>Expiry</th><th>Owner</th><th>Updated</th></tr>
          <tr *ngFor="let d of shown()" class="click" (click)="openDoc(d.id)" [attr.data-dc-doc]="d.title">
            <td class="num">{{ d.number }}</td><td>{{ d.title }} <span class="z26-pill warn" *ngIf="d.locked_by" title="Checked out">🔒 {{ d.locked_by }}</span>
              <span class="z26-pill bad" *ngIf="d.confidentiality === 'restricted'">Restricted</span><span class="z26-pill warn" *ngIf="d.confidentiality === 'confidential'">Confidential</span></td>
            <td>{{ d.version }}<span class="hs-muted" *ngIf="d.draft"> (draft {{ d.draft }})</span></td>
            <td><span class="z26-pill" [ngClass]="pill(d.status)">{{ d.status_label }}</span></td>
            <td [class.dc-err]="d.expired">{{ dmy(d.expiry_date) }}<span *ngIf="d.expiring && !d.expired" class="z26-pill warn"> soon</span></td>
            <td>{{ d.owner }}</td><td class="num">{{ dmy(d.updated_at) }}</td></tr>
        </table>
        <ng-template #nodocs><p class="hs-muted" data-dc-nodocs>{{ cur.kind === 'root' && cur.provider ? 'Open the folder of a record to see and add its documents.' : 'No documents here yet.' }}</p></ng-template>
        <div *ngIf="cur.hr_documents?.length" class="hs-card" style="margin-top:14px" data-dc-hrdocs>
          <h3>On the employee record</h3>
          <p class="hs-muted" style="font-size:12px">The documents kept on the employee's record (Employees › Documents). They are changed there.</p>
          <table class="hs-table z26-tbl dc-tbl" zPlain>
            <tr><th>Type</th><th>Number</th><th>Issued</th><th>Expiry</th><th></th></tr>
            <tr *ngFor="let h of cur.hr_documents"><td>{{ h.type }}</td><td>{{ h.number }}</td><td>{{ dmy(h.issued) }}</td>
              <td [class.dc-err]="h.expired">{{ dmy(h.expiry) }}</td>
              <td><button type="button" class="ex-btn" *ngIf="h.has_file" (click)="hrFile(h)">Open</button></td></tr>
          </table>
        </div>
        <div *ngIf="cur.linked?.length" class="hs-card" style="margin-top:14px" data-dc-linked>
          <h3>From the other apps</h3>
          <p class="hs-muted" style="font-size:12px">Files attached to this record in the other apps – shown here, not copied; who sees them follows those apps' rights. "Copy to Document Center" makes a managed document (versions, approval, distribution) from one.</p>
          <ng-container *ngFor="let g of cur.linked">
            <div class="dc-fsec" [attr.data-dc-lgroup]="g.group">{{ g.group }} <span class="hs-muted">({{ g.items.length }})</span></div>
            <table class="hs-table z26-tbl dc-tbl" zPlain>
              <tr><th>File</th><th>From</th><th>Date</th><th>Size</th><th></th></tr>
              <tr *ngFor="let i of g.items" [attr.data-dc-litem]="i.name"><td><a href="#" (click)="$event.preventDefault(); linkedFile(i, false)">{{ i.name }}</a></td>
                <td class="hs-muted">{{ i.from }}</td><td class="num">{{ dmy(i.date) }}</td><td class="num">{{ size(i.size) }}</td>
                <td style="white-space:nowrap"><button type="button" class="ex-btn" (click)="linkedFile(i, true)" data-dc-ldown>Download</button>
                  <button type="button" class="ex-btn" *ngIf="can('upload')" [disabled]="busy" (click)="copyLinked(i)" data-dc-lcopy>Copy to Document Center</button></td></tr>
            </table>
          </ng-container>
        </div>
      </div>
      <ng-template #pick><div class="ex-panel"><p class="hs-muted">Choose a folder on the left.</p></div></ng-template>
    </div>

    <!-- ============ search ============ -->
    <div *ngIf="tab === 'search'" class="ex-panel" data-dc-smart>
      <h3 class="ex-h">Search in words</h3>
      <p class="hs-muted" style="font-size:12px">Ask as you would ask a colleague – "Khalid's passport", "expired trade licences", "contracts 2025", "جواز سفر خالد". The words find categories, employees, expired or expiring documents, years and the text inside the files – scans included.</p>
      <div class="dc-acts" style="margin:0"><input class="dc-in" style="flex:1;min-width:240px" [(ngModel)]="sq" (keyup.enter)="smart()" placeholder="e.g. Khalid passport" data-dc-sq>
        <label *ngIf="smartRes?.ai_ready" style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" [(ngModel)]="sqAi" data-dc-sqai> Answer with the company's AI</label>
        <button type="button" class="ex-btn primary" (click)="smart()" [disabled]="busy" data-dc-dosmart>Find</button></div>
      <ng-container *ngIf="smartRes">
        <p class="hs-muted" style="font-size:12px;margin:8px 0" data-dc-understood>{{ understoodText() }}</p>
        <div class="hs-card" style="padding:10px 12px;margin-bottom:8px" *ngIf="smartRes.answer?.text" data-dc-aianswer><b style="font-size:13px">Answer</b><p style="white-space:pre-wrap;margin:4px 0 0">{{ smartRes.answer.text }}</p></div>
        <p class="hs-muted" *ngIf="smartRes.answer?.note" style="font-size:12px">{{ smartRes.answer.note }}</p>
        <p class="hs-muted" *ngIf="!smartRes.results.length" data-dc-smartnone>Nothing found in the folders you may open.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="smartRes.results.length" data-dc-smartres>
          <tr><th>Number</th><th>Title</th><th>Category</th><th>Found</th><th>Expires</th></tr>
          <tr *ngFor="let r of smartRes.results" class="click" (click)="openDoc(r.id)" [attr.data-dc-smartrow]="r.title"><td class="num">{{ r.number }}</td>
            <td>{{ r.title }}<div class="hs-muted" style="font-size:11.5px">{{ r.folder_path }}</div></td><td>{{ r.category || '–' }}</td>
            <td style="font-size:12px;max-width:420px">{{ r.snippet || '–' }}<span class="z26-pill info" *ngIf="r.text_source === 'ocr'" style="margin-inline-start:4px">read from the scan</span></td>
            <td class="num">{{ dmy(r.expiry_date) || '–' }}</td></tr>
        </table>
      </ng-container>
    </div>
    <div *ngIf="tab === 'search'" class="ex-panel" data-dc-search>
      <h3 class="ex-h">Search with filters</h3>
      <div class="dc-grid">
        <label class="wide">Words (number, title, tags, remarks and the text inside PDF, Word and text files)<input [(ngModel)]="q.q" (keyup.enter)="search()" data-dc-q></label>
        <label>Category<select [(ngModel)]="q.category"><option value="">Any</option><option *ngFor="let c of lk?.categories" [value]="c.id">{{ c.name }}</option></select></label>
        <label>Status<select [(ngModel)]="q.status"><option value="">Any</option><option *ngFor="let s of lk?.statuses" [value]="s.key">{{ s.label }}</option></select></label>
        <label>Department<select [(ngModel)]="q.department"><option value="">Any</option><option *ngFor="let d of lk?.departments" [value]="d.id">{{ d.name }}</option></select></label>
        <label>Confidentiality<select [(ngModel)]="q.confidentiality"><option value="">Any</option><option *ngFor="let c of lk?.confidentiality" [value]="c.key">{{ c.label }}</option></select></label>
        <label>Uploaded from<input type="date" [(ngModel)]="q.from"></label><label>Uploaded to<input type="date" [(ngModel)]="q.to"></label>
        <label>Expires from<input type="date" [(ngModel)]="q.expiry_from"></label><label>Expires to<input type="date" [(ngModel)]="q.expiry_to"></label>
        <label *ngIf="searchDefs().length">Field<select [(ngModel)]="qf.key" (change)="qf.value = ''" data-dc-qfield><option value="">Any</option>
          <option *ngFor="let f of searchDefs(); trackBy: trackKey" [value]="f.key">{{ f.label }}</option></select></label>
        <label *ngIf="qf.key">Value<select *ngIf="qfDef()?.options?.length || qfDef()?.field_type === 'checkbox'" [(ngModel)]="qf.value" data-dc-qvalue>
            <option value="">–</option><option *ngFor="let o of qfOptions(); trackBy: trackV" [value]="o.v">{{ o.l }}</option></select>
          <input *ngIf="!(qfDef()?.options?.length || qfDef()?.field_type === 'checkbox')" [type]="qfType()" [(ngModel)]="qf.value" (keyup.enter)="search()" data-dc-qvalue></label>
      </div>
      <div class="dc-acts"><button type="button" class="ex-btn primary" (click)="search()" data-dc-dosearch>Search</button>
        <button type="button" class="ex-btn" (click)="q = { category: '', status: '', department: '', confidentiality: '' }; qf = { key: '', value: '' }; found = null">Clear</button>
        <button type="button" class="ex-btn" *ngIf="found?.length" (click)="exportFound()" data-dc-export>Export to Excel</button></div>
      <ng-container *ngIf="found">
        <p class="hs-muted" data-dc-found>{{ found.length }} document(s){{ foundLinked.length ? ' and ' + foundLinked.length + ' file(s) in the other apps' : '' }}</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="found.length">
          <tr><th>Number</th><th>Title</th><th>Folder</th><th>Version</th><th>Status</th><th>Expiry</th><th *ngIf="qfDef()">{{ qfDef().label }}</th></tr>
          <tr *ngFor="let d of found" class="click" (click)="openDoc(d.id)" [attr.data-dc-hit]="d.title"><td class="num">{{ d.number }}</td><td>{{ d.title }}</td>
            <td class="hs-muted">{{ d.folder_path }}</td><td>{{ d.version }}</td><td><span class="z26-pill" [ngClass]="pill(d.status)">{{ d.status_label }}</span></td>
            <td [class.dc-err]="d.expired">{{ dmy(d.expiry_date) }}</td><td *ngIf="qfDef()" data-dc-hitval>{{ fieldText(qfDef(), d.fields?.[qfDef().key]) }}</td></tr>
        </table>
        <ng-container *ngIf="foundLinked.length">
          <h3 class="ex-h" style="margin-top:14px">Files in the other apps</h3>
          <table class="hs-table z26-tbl dc-tbl" zPlain data-dc-flinked>
            <tr><th>File</th><th>From</th><th>Folder</th><th>Date</th><th></th></tr>
            <tr *ngFor="let i of foundLinked" [attr.data-dc-lhit]="i.name"><td><a href="#" (click)="$event.preventDefault(); linkedFile(i, false)">{{ i.name }}</a></td>
              <td class="hs-muted">{{ i.group }}{{ i.from ? ' · ' + i.from : '' }}</td><td class="hs-muted"><a href="#" (click)="$event.preventDefault(); open(i.folder)">{{ i.folder_path }}</a></td>
              <td class="num">{{ dmy(i.date) }}</td><td><button type="button" class="ex-btn" (click)="linkedFile(i, true)">Download</button></td></tr>
          </table>
        </ng-container>
      </ng-container>
    </div>

    <!-- ============ inbox ============ -->
    <div *ngIf="tab === 'inbox' && inbox" data-dc-inbox>
      <div class="ex-panel"><h3 class="ex-h">Approvals and reviews</h3>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="inbox.approvals.length; else none1">
          <tr><th>Document</th><th>Version</th><th>Step</th><th>By</th><th>Due</th><th></th></tr>
          <tr *ngFor="let a of inbox.approvals" [attr.data-dc-appr]="a.title"><td><a class="ex-link" (click)="openDoc(a.id)">{{ a.number }} {{ a.title }}</a></td>
            <td>{{ a.version_label }}</td><td>{{ a.stage_name }} ({{ a.kind === 'review' ? 'review' : 'approval' }})</td><td>{{ a.author }}</td>
            <td [class.dc-err]="a.overdue">{{ dmy(a.due_date) }}</td>
            <td><button type="button" class="ex-btn primary" (click)="decideAsk = { id: a.approval, title: a.number + ' ' + a.title, decision: 'approved', comment: '' }" data-dc-decide>Decide</button></td></tr>
        </table><ng-template #none1><p class="hs-muted">Nothing waits for your review or approval.</p></ng-template></div>
      <div class="ex-panel"><h3 class="ex-h">To read</h3>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="inbox.to_read.length; else none2">
          <tr><th>Document</th><th>Version</th><th>Sent by</th><th>Sent</th><th></th></tr>
          <tr *ngFor="let a of inbox.to_read" [attr.data-dc-read]="a.title"><td><a class="ex-link" (click)="openDoc(a.id)">{{ a.number }} {{ a.title }}</a></td><td>{{ a.version_label }}</td>
            <td>{{ a.sent_by }}</td><td>{{ dmy(a.sent_at) }}</td><td><span class="z26-pill warn" *ngIf="a.require_ack">Acknowledge</span></td></tr>
        </table><ng-template #none2><p class="hs-muted">Nothing to read.</p></ng-template></div>
      <div class="ex-panel"><h3 class="ex-h">Back to you</h3>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="inbox.returned.length; else none3">
          <tr *ngFor="let a of inbox.returned"><td><a class="ex-link" (click)="openDoc(a.id)">{{ a.number }} {{ a.title }}</a></td><td><span class="z26-pill" [ngClass]="pill(a.status)">{{ a.status_label }}</span></td></tr>
        </table><ng-template #none3><p class="hs-muted">No document of yours was returned, rejected or waits to be published.</p></ng-template></div>
      <div class="ex-panel"><h3 class="ex-h">Your documents expiring in 30 days</h3>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="inbox.expiring.length; else none4">
          <tr *ngFor="let a of inbox.expiring"><td><a class="ex-link" (click)="openDoc(a.id)">{{ a.number }} {{ a.title }}</a></td><td [class.dc-err]="a.expired">{{ dmy(a.expiry_date) }}</td></tr>
        </table><ng-template #none4><p class="hs-muted">None.</p></ng-template></div>
      <div class="ex-panel" *ngIf="inbox.checked_out.length"><h3 class="ex-h">Checked out by you</h3>
        <table class="hs-table z26-tbl dc-tbl" zPlain><tr *ngFor="let a of inbox.checked_out"><td><a class="ex-link" (click)="openDoc(a.id)">{{ a.number }} {{ a.title }}</a></td></tr></table></div>
    </div>

    <!-- ============ overview ============ -->
    <div *ngIf="tab === 'overview' && rep" class="ex-panel" data-dc-overview>
      <div class="dc-stats">
        <div class="dc-stat"><b>{{ rep.total }}</b><span>Documents you can see</span></div>
        <div class="dc-stat"><b>{{ rep.waiting_approval }}</b><span>Waiting for approval</span></div>
        <div class="dc-stat"><b [class.dc-err]="rep.overdue_approval">{{ rep.overdue_approval }}</b><span>Approval steps overdue</span></div>
        <div class="dc-stat"><b>{{ rep.expiring_30 }}</b><span>Expiring in 30 days</span></div>
        <div class="dc-stat"><b [class.dc-err]="rep.expired">{{ rep.expired }}</b><span>Expired</span></div>
        <div class="dc-stat"><b>{{ rep.unacknowledged }}</b><span>Not acknowledged yet</span></div>
      </div>
      <div class="ex-grid2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;margin-top:14px">
        <div><h3 class="ex-h">By status</h3><table class="hs-table z26-tbl" zPlain><tr *ngFor="let s of entries(rep.by_status); trackBy: trackIdx"><td>{{ statusLabel(s[0]) }}</td><td class="num">{{ s[1] }}</td></tr></table></div>
        <div><h3 class="ex-h">By category</h3><table class="hs-table z26-tbl" zPlain><tr *ngFor="let s of entries(rep.by_category); trackBy: trackIdx"><td>{{ s[0] }}</td><td class="num">{{ s[1] }}</td></tr></table></div>
      </div>
    </div>

    <!-- ============ trash ============ -->
    <!-- v1.73.9 DMS phase 4: one component for the four tabs (and the dialogs it opens from a folder or a document) -->
    <z-dms-p4 #p4 [part]="p4Part()" [lk]="lk" (openDoc)="openDoc($event)"></z-dms-p4>

    <div *ngIf="tab === 'trash' && trash" class="ex-panel" data-dc-trash>
      <p class="hs-muted">Deleted documents stay here for 30 days, then they are removed with their files.</p>
      <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="trash.length; else none5">
        <tr><th>Document</th><th>Folder</th><th>Deleted</th><th>By</th><th>Removed on</th><th></th></tr>
        <tr *ngFor="let d of trash" [attr.data-dc-trashed]="d.title"><td>{{ d.number }} {{ d.title }}</td><td class="hs-muted">{{ d.folder_path }}</td><td>{{ dmy(d.deleted_at) }}</td>
          <td>{{ d.deleted_by }}</td><td>{{ dmy(d.purge_on) }}</td><td><button type="button" class="ex-btn" (click)="act(d.id, 'untrash')" data-dc-untrash>Restore</button></td></tr>
      </table><ng-template #none5><p class="hs-muted">The trash is empty.</p></ng-template>
    </div>

    <!-- ============ v1.73.6 expiry and renewal ============ -->
    <div *ngIf="tab === 'expiry'" data-dc-expiry>
      <div class="ex-panel">
        <h3 class="ex-h">Expiry and renewal</h3>
        <p class="hs-muted" style="font-size:12px">Documents with an expiry date in the coming days, and expired ones not yet renewed. The renewal owner gets reminders before the expiry date (the days are set in the category); when nothing is done, the reminder goes up to the category's escalation user.</p>
        <div class="dc-acts" style="margin:0 0 8px"><label style="display:flex;gap:6px;align-items:center;font-size:13px">Expiring within
          <select class="dc-in" [(ngModel)]="expDays" (change)="go('expiry')" data-dc-expdays><option [ngValue]="30">30 days</option><option [ngValue]="60">60 days</option>
            <option [ngValue]="90">90 days</option><option [ngValue]="180">180 days</option><option [ngValue]="365">a year</option></select></label></div>
        <p class="hs-muted" *ngIf="exp && !exp.length" data-dc-expnone>{{ noExp() }}</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="exp?.length">
          <tr><th>Number</th><th>Title</th><th>Category</th><th>Expires</th><th>Days left</th><th>Renewal owner</th><th>Last reminder</th><th>Renewal</th></tr>
          <tr *ngFor="let d of exp" class="click" (click)="openDoc(d.id)" [attr.data-dc-exprow]="d.title"><td class="num">{{ d.number }}</td><td>{{ d.title }}</td><td>{{ d.category || '–' }}</td>
            <td [class.dc-err]="d.expired">{{ dmy(d.expiry_date) }}</td>
            <td class="num"><span class="z26-pill" [ngClass]="d.days_left < 0 ? 'bad' : d.days_left <= 30 ? 'warn' : ''">{{ daysText(d.days_left) }}</span></td>
            <td>{{ d.renewal_owner || '–' }}</td><td class="hs-muted">{{ d.last_alert ? alertText(d.last_alert) : '–' }}</td>
            <td><span *ngIf="d.renewed_by" class="z26-pill ok" data-dc-renewed>{{ d.renewed_by.number }}</span><span *ngIf="!d.renewed_by" class="hs-muted">Not yet</span></td></tr>
        </table>
      </div>
    </div>

    <!-- ============ v1.73.6 retention ============ -->
    <div *ngIf="tab === 'retention' && ret" data-dc-retention>
      <div class="ex-tabs" style="margin-bottom:8px">
        <button type="button" [class.on]="rtab === 'due'" (click)="rtab = 'due'" data-dc-rtab="due">To review<span> ({{ ret.due.length }})</span></button>
        <button type="button" [class.on]="rtab === 'holds'" (click)="rtab = 'holds'" data-dc-rtab="holds">Legal holds<span> ({{ ret.holds.length }})</span></button>
        <button type="button" [class.on]="rtab === 'archive'" (click)="rtab = 'archive'" data-dc-rtab="archive">Archive register<span> ({{ ret.archive.length }})</span></button>
        <button type="button" [class.on]="rtab === 'disposals'" (click)="rtab = 'disposals'" data-dc-rtab="disposals">Disposal register<span> ({{ ret.disposals.length }})</span></button>
      </div>
      <div class="ex-panel" *ngIf="rtab === 'due'">
        <p class="hs-muted" style="font-size:12px">The documents whose retention period has ended. Open one to keep it for another year, archive it or dispose of it; a document under legal hold cannot be disposed of.</p>
        <p class="hs-muted" *ngIf="!ret.due.length" data-dc-duenone>No document has reached the end of its retention period.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="ret.due.length">
          <tr><th>Number</th><th>Title</th><th>Category</th><th>Status</th><th>Keep until</th><th>Category action</th><th></th></tr>
          <tr *ngFor="let d of ret.due" class="click" (click)="openDoc(d.id)" [attr.data-dc-due]="d.title"><td class="num">{{ d.number }}</td><td>{{ d.title }}</td><td>{{ d.category || '–' }}</td>
            <td><span class="z26-pill" [ngClass]="pill(d.status)">{{ d.status_label }}</span></td><td>{{ dmy(d.retention_until) }}</td><td>{{ lkLabel('retention_action', d.action) }}</td>
            <td><span class="z26-pill bad" *ngIf="d.held">Legal hold</span></td></tr>
        </table>
      </div>
      <div class="ex-panel" *ngIf="rtab === 'holds'">
        <p class="hs-muted" style="font-size:12px">A document under legal hold is not disposed of and not emptied from the trash until the hold is released. Holds on an employee (Admin › Legal hold) cover the employee's documents too.</p>
        <p class="hs-muted" *ngIf="!ret.holds.length">No document is under legal hold.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="ret.holds.length">
          <tr><th>Number</th><th>Title</th><th>Reason</th><th>Set by</th><th>On</th></tr>
          <tr *ngFor="let d of ret.holds" class="click" (click)="openDoc(d.id)" [attr.data-dc-hold]="d.title"><td class="num">{{ d.number }}</td><td>{{ d.title }}</td><td>{{ d.reason }}</td><td>{{ d.by }}</td><td>{{ dmy(d.at) }}</td></tr>
        </table>
      </div>
      <div class="ex-panel" *ngIf="rtab === 'archive'">
        <p class="hs-muted" *ngIf="!ret.archive.length">No archived documents.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="ret.archive.length">
          <tr><th>Number</th><th>Title</th><th>Category</th><th>Paper original kept at</th><th>Archived</th><th>By</th><th>Keep until</th></tr>
          <tr *ngFor="let d of ret.archive" class="click" (click)="openDoc(d.id)" [attr.data-dc-arch]="d.title"><td class="num">{{ d.number }}</td><td>{{ d.title }}</td><td>{{ d.category || '–' }}</td>
            <td>{{ d.location || '–' }}</td><td>{{ dmy(d.archived_at) }}</td><td>{{ d.archived_by }}</td><td>{{ dmy(d.retention_until) || '–' }}</td></tr>
        </table>
      </div>
      <div class="ex-panel" *ngIf="rtab === 'disposals'">
        <p class="hs-muted" style="font-size:12px">Every disposal stays in this register with who authorised it, how it was done and the certificate – also when the document itself is gone.</p>
        <p class="hs-muted" *ngIf="!ret.disposals.length">Nothing disposed of yet.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="ret.disposals.length">
          <tr><th>Number</th><th>Title</th><th>Category</th><th>Keep until</th><th>Method</th><th>Certificate</th><th>Authorised by</th><th>On</th><th>Early – reason</th><th></th></tr>
          <tr *ngFor="let r of ret.disposals" [attr.data-dc-disp]="r.title"><td class="num">{{ r.number }}</td><td>{{ r.title }}</td><td>{{ r.category || '–' }}</td><td>{{ dmy(r.retention_until) || '–' }}</td>
            <td>{{ r.method_label }}</td><td>{{ r.certificate || '–' }}</td><td>{{ r.by }}</td><td>{{ dmy(r.at) }}</td><td>{{ r.early ? r.reason : '–' }}</td>
            <td><button type="button" class="ex-btn" *ngIf="r.evidence" (click)="evidence(r)">Evidence</button></td></tr>
        </table>
      </div>
    </div>

    <!-- ============ v1.73.6 correspondence ============ -->
    <div *ngIf="tab === 'corr'" data-dc-corr>
      <div class="ex-panel">
        <div class="dc-acts" style="margin:0 0 8px;flex-wrap:wrap;align-items:center">
          <select class="dc-in" [(ngModel)]="cq.direction" (change)="loadCorr()" data-dc-cdir><option value="">Incoming and outgoing</option><option value="in">Incoming</option><option value="out">Outgoing</option></select>
          <select class="dc-in" [(ngModel)]="cq.status" (change)="loadCorr()" data-dc-cstate><option value="">Any status</option><option *ngFor="let s of lk?.corr_states" [value]="s.key">{{ s.label }}</option></select>
          <input class="dc-in" [(ngModel)]="cq.q" (keyup.enter)="loadCorr()" placeholder="Number, subject, party or their reference" data-dc-cq>
          <label style="display:flex;gap:4px;align-items:center;font-size:13px"><input type="checkbox" [(ngModel)]="cq.overdue" (change)="loadCorr()" data-dc-coverdue> Overdue only</label>
          <button type="button" class="ex-btn" (click)="loadCorr()">Search</button>
          <span style="flex:1"></span>
          <button type="button" class="ex-btn primary" *ngIf="lk?.corr_manage" (click)="newCorr('in')" data-dc-newin>Register incoming</button>
          <button type="button" class="ex-btn primary" *ngIf="lk?.corr_manage" (click)="newCorr('out')" data-dc-newout>New outgoing letter</button>
        </div>
        <p class="hs-muted" *ngIf="letters && !letters.length" data-dc-cnone>No letters found.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="letters?.length">
          <tr><th>Number</th><th></th><th>Date</th><th>Subject</th><th>From / to</th><th>Their reference</th><th>Assigned to</th><th>Reply by</th><th>Status</th></tr>
          <tr *ngFor="let c of letters" class="click" (click)="openCorr(c)" [attr.data-dc-letter]="c.subject"><td class="num">{{ c.number }}</td>
            <td><span *ngIf="c.direction === 'in'">Incoming</span><span *ngIf="c.direction !== 'in'">Outgoing</span></td><td>{{ dmy(c.date) }}</td><td>{{ c.subject }}</td><td>{{ c.party }}</td><td>{{ c.their_reference || '–' }}</td>
            <td>{{ c.assigned_to || '–' }}</td><td [class.dc-err]="c.overdue">{{ dmy(c.deadline) || '–' }}</td>
            <td><span class="z26-pill" [ngClass]="c.overdue ? 'bad' : pill(c.status)">{{ c.status_label }}</span></td></tr>
        </table>
      </div>
    </div>

    <!-- ============ settings ============ -->
    <div *ngIf="tab === 'settings'" data-dc-settings>
      <div class="ex-panel" *ngIf="ocr" data-dc-ocrpanel>
        <h3 class="ex-h">Reading scanned documents (OCR)</h3>
        <p class="hs-muted" style="font-size:12px">Scans and photos are read on the server (free, nothing leaves the server) so their words can be searched. Small files are read when they are uploaded; the rest by the daily job.</p>
        <p style="font-size:13px;display:flex;flex-wrap:wrap;gap:4px 14px" data-dc-ocrstat><span><span>Text in the file</span>: <b>{{ ocr.text }}</b></span><span><span>read from the scan</span>: <b>{{ ocr.ocr }}</b></span>
          <span><span>nothing readable</span>: <b>{{ ocr.none }}</b></span><span><span>waiting</span>: <b>{{ ocr.waiting }}</b></span>
          <span class="hs-muted"><span>languages</span> {{ ocr.languages || '–' }}</span></p>
        <p class="hs-note warn" *ngIf="!ocr.ocr_available">The server cannot read scans: install Tesseract (apt install tesseract-ocr tesseract-ocr-ara).</p>
        <div class="dc-acts" style="margin:0"><button type="button" class="ex-btn primary" *ngIf="ocr.ocr_available && ocr.waiting" [disabled]="busy" (click)="runOcr()" data-dc-runocr>Read the waiting scans now</button></div>
      </div>
      <div class="ex-panel" *ngIf="packs" data-dc-packs>
        <h3 class="ex-h">Industry packs</h3>
        <p class="hs-muted" style="font-size:12px">Ready categories (with their fields, expiry reminders and retention), checklists and letter templates for your kind of business. Installing only adds what the company does not have yet – nothing is changed or removed. Every pack includes General (company papers and the employee file). Templates come as drafts to read and publish; the retention years and reminder days are suggestions to review.</p>
        <div class="dc-acts" style="margin:0 0 8px">
          <select class="dc-in" [(ngModel)]="packKey" (ngModelChange)="packOpen = null" data-dc-packsel style="min-width:260px">
            <option *ngFor="let p of packs" [ngValue]="p.key">{{ p.label }}</option>
          </select>
        </div>
        <ng-container *ngIf="packOf(packKey) as p">
          <div [attr.data-dc-pack]="p.key">
            <p style="font-size:13px;margin:4px 0">{{ p.description }}</p>
            <p style="font-size:13px;margin:4px 0" data-dc-packstate>
              <span class="z26-pill" [class.ok]="p.state === 'installed'" [class.info]="p.state === 'partly'">{{ p.state === 'installed' ? 'Installed' : p.state === 'partly' ? 'Partly installed' : 'Not installed' }}</span>
              <span class="hs-muted"> {{ p.installed }} / {{ p.total }}</span></p>
            <div style="font-size:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin:6px 0" data-dc-packlist>
              <div><b><span>Categories</span> ({{ p.categories.length }})</b><div class="hs-muted">{{ p.categories.join(', ') }}</div></div>
              <div *ngIf="p.checklists.length"><b><span>Checklists</span> ({{ p.checklists.length }})</b><div class="hs-muted">{{ p.checklists.join(', ') }}</div></div>
              <div *ngIf="p.templates.length"><b><span>Templates</span> ({{ p.templates.length }})</b><div class="hs-muted">{{ p.templates.join(', ') }}</div></div>
            </div>
            <div class="dc-acts" style="margin:0" *ngIf="packsMay">
              <button type="button" class="ex-btn primary" [disabled]="busy || p.state === 'installed'" (click)="installPack(p)" data-dc-packinstall>{{ p.state === 'partly' ? 'Add the missing parts' : 'Install' }}</button></div>
          </div>
        </ng-container>
      </div>
      <div class="ex-panel">
        <h3 class="ex-h">Categories</h3>
        <p class="hs-muted" style="font-size:12px">A category gives documents their number, their own fields, an expiry date rule, a retention period and – with a workflow – review and approval before they are published.</p>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="cats.length">
          <tr><th>Code</th><th>Name</th><th>Numbering</th><th>Workflow</th><th>Documents</th><th></th></tr>
          <tr *ngFor="let c of cats" [attr.data-dc-cat]="c.code"><td>{{ c.code }}</td><td>{{ c.name }} <span class="z26-pill" *ngIf="!c.active">Inactive</span></td>
            <td class="z26-mono">{{ c.number_pattern }}</td><td>{{ c.workflow_name || '–' }}</td><td class="num">{{ c.documents }}</td>
            <td><button type="button" class="ex-btn" (click)="editCat(c)">Edit</button></td></tr>
        </table>
        <p class="hs-muted" style="font-size:13px" *ngIf="!cats.length" data-dc-nocats>No categories yet – install an industry pack above, or make your own.</p>
        <div class="dc-acts"><button type="button" class="ex-btn primary" (click)="editCat(null)" data-dc-newcat>New category</button></div>
      </div>
      <div class="ex-panel" data-dc-fieldsettings>
        <h3 class="ex-h">Fields</h3>
        <p class="hs-muted" style="font-size:12px">Fields of every document show on every document whatever its category (a category's own fields are set in the category). Folder fields show in every folder's details. The same 20 field types as the form designer, with help text, default value, hidden / read-only and order.</p>
        <div class="dc-acts"><button type="button" class="ex-btn primary" (click)="openDesigner('document')" data-dc-docfields>Fields of every document ({{ lk?.doc_fields?.length || 0 }})</button>
          <button type="button" class="ex-btn" (click)="openDesigner('folder')" data-dc-folderfields>Folder fields ({{ lk?.folder_fields?.length || 0 }})</button></div>
      </div>
      <div class="ex-panel">
        <h3 class="ex-h">Approval workflows</h3>
        <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="wfs.length">
          <tr><th>Name</th><th>Stages</th><th>Used by</th><th></th></tr>
          <tr *ngFor="let w of wfs" [attr.data-dc-wf]="w.name"><td>{{ w.name }}</td><td>{{ stagesText(w) }}</td><td>{{ w.categories.join(', ') || '–' }}</td>
            <td><button type="button" class="ex-btn" (click)="editWf(w)">Edit</button></td></tr>
        </table>
        <div class="dc-acts"><button type="button" class="ex-btn primary" (click)="editWf(null)" data-dc-newwf>New workflow</button></div>
      </div>
    </div>
  </div>
</div></div>

<!-- ============ upload ============ -->
<div class="ex-back" *ngIf="upl" (click)="upl = null"><div data-zr-off class="ex-modal dc-big" (click)="$event.stopPropagation()" data-dc-uploadform>
  <header><h2>Upload to {{ cur?.name }}</h2><button type="button" (click)="upl = null">×</button></header>
  <div class="body">
    <div class="dc-grid">
      <label class="wide">File<input type="file" (change)="pickFile($event)" data-dc-file><span class="dc-err" *ngIf="pr['file']">{{ pr['file'] }}</span></label>
      <label class="wide">Title<input [(ngModel)]="upl.title" data-dc-title><span class="dc-err" *ngIf="pr['title']">{{ pr['title'] }}</span></label>
      <label>Category<select [(ngModel)]="upl.category" (change)="catFields()" data-dc-cat><option value="">No category (in force at once)</option>
        <option *ngFor="let c of lk?.categories" [value]="c.id">{{ c.name }}{{ c.workflow_name ? ' – needs approval' : '' }}</option></select><span class="dc-err" *ngIf="pr['category']">{{ pr['category'] }}</span></label>
      <label>Confidentiality<select [(ngModel)]="upl.confidentiality" data-dc-conf><option *ngFor="let c of lk?.confidentiality" [value]="c.key">{{ c.label }}</option></select></label>
      <label>Department<select [(ngModel)]="upl.department"><option value="">–</option><option *ngFor="let d of lk?.departments" [value]="d.id">{{ d.name }}</option></select></label>
      <label>Received on<input type="date" [(ngModel)]="upl.received_date"></label>
      <label>Effective from<input type="date" [(ngModel)]="upl.effective_date" data-dc-eff></label>
      <label>Expires on<input type="date" [(ngModel)]="upl.expiry_date" data-dc-exp><span class="dc-err" *ngIf="pr['expiry_date']">{{ pr['expiry_date'] }}</span></label>
      <div class="wide dc-fields" *ngIf="uplDefs().length" data-dc-uplfields>
        <z-field-input *ngFor="let f of uplDefs(); trackBy: byKey" [field]="f" [value]="upl.fields[f.key] ?? null" (valueChange)="upl.fields[f.key] = $event"
          [disabled]="f.read_only && !lk?.dms_admin" [error]="pr['fields.' + f.key] || ''" [wide]="wideType(f)" [attr.data-dc-field]="f.key"></z-field-input></div>
      <label class="wide">Tags (comma between them)<input [(ngModel)]="upl.tags"></label>
      <label class="wide">Remarks<textarea rows="2" [(ngModel)]="upl.remarks"></textarea></label>
    </div>
  </div>
  <footer><button type="button" class="ex-btn" (click)="upl = null">Cancel</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="doUpload()" data-dc-doupload>Upload</button></footer>
</div></div>

<!-- ============ document ============ -->
<div class="ex-back" *ngIf="doc" (click)="closeDoc()"><div data-zr-off class="ex-modal dc-big" (click)="$event.stopPropagation()" data-dc-docpanel>
  <header><h2>{{ doc.number }} – {{ doc.title }}</h2><span class="z26-pill" [ngClass]="pill(doc.status)" data-dc-status>{{ doc.status_label }}</span>
    <button type="button" (click)="closeDoc()">×</button></header>
  <div class="ex-tabs" style="padding-top:4px">
    <button type="button" *ngFor="let t of tabs" [class.on]="dtab === t[0]" (click)="dtab = t[0]" [attr.data-dc-dtab]="t[0]">{{ t[1] }}</button>
  </div>
  <div class="body">
    <p class="hs-note err" *ngIf="derr" data-dc-derr>{{ derr }}</p>
    <p class="hs-note warn" *ngIf="doc.legal_hold || doc.held" data-dc-holdbar><span>Under legal hold – it cannot be disposed of.</span><span *ngIf="doc.legal_hold_reason"> {{ doc.legal_hold_reason }}</span><span *ngIf="doc.legal_hold_by"> ({{ doc.legal_hold_by }}, {{ dmy(doc.legal_hold_at) }})</span></p>
    <p class="hs-note" *ngIf="doc.renewed_by" data-dc-renewedbar><span>Renewed by</span> <a class="ex-link" style="margin-inline-start:4px" (click)="openDoc(doc.renewed_by.id)">{{ doc.renewed_by.number }}</a> ({{ statusLabel(doc.renewed_by.status) }}).</p>
    <p class="hs-note" *ngIf="doc.renewal_of_doc" data-dc-renewalof><span>This is the renewal of</span> <a class="ex-link" style="margin-inline-start:4px" (click)="openDoc(doc.renewal_of_doc.id)">{{ doc.renewal_of_doc.number }} {{ doc.renewal_of_doc.title }}</a>.</p>
    <p class="hs-note" *ngIf="doc.my_distribution && doc.my_distribution.require_ack && !doc.my_distribution.acknowledged_at" data-dc-ackbar>
      This document was sent to you to read and acknowledge. <button type="button" class="ex-btn primary" (click)="act(doc.id, 'acknowledge')" data-dc-ack>I have read it</button></p>
    <div class="dc-acts">
      <button type="button" class="ex-btn primary" *ngIf="openable()" (click)="file(openable(), false)" data-dc-open>Open {{ openable()?.label }}</button>
      <button type="button" class="ex-btn" *ngIf="openable() && has('download')" (click)="file(openable(), true)" data-dc-download>Download</button>
      <button type="button" class="ex-btn" *ngIf="has('upload') && !doc.deleted_at && !['archived','obsolete','disposed'].includes(doc.status)" (click)="verAsk = { major: false, note: '' }" data-dc-newver>New version</button>
      <button type="button" class="ex-btn" *ngIf="(has('share') || has('edit')) && openable() && !doc.deleted_at && !['archived','obsolete','disposed'].includes(doc.status)" (click)="p4.startSr(doc); closeDoc()" data-dc-asksign>Ask for signatures</button>
      <button type="button" class="ex-btn primary" *ngIf="doc.controlled && has('edit') && doc.current && ['draft','returned'].includes(doc.current.state)" (click)="act(doc.id, 'submit')" data-dc-submit>Send for {{ doc.workflow ? 'approval' : 'review' }}</button>
      <button type="button" class="ex-btn" *ngIf="doc.current?.state === 'in_review'" (click)="act(doc.id, 'withdraw')" data-dc-withdraw>Withdraw</button>
      <button type="button" class="ex-btn primary" *ngIf="has('publish') && doc.current?.state === 'approved'" (click)="act(doc.id, 'publish')" data-dc-publish>Publish</button>
      <button type="button" class="ex-btn" *ngIf="has('edit') && !doc.locked_by" (click)="act(doc.id, 'lock')" data-dc-lock>Check out</button>
      <button type="button" class="ex-btn" *ngIf="doc.locked_by && (doc.locked_by_me || has('admin'))" (click)="act(doc.id, 'unlock')" data-dc-unlock>Check in</button>
      <button type="button" class="ex-btn" *ngIf="has('edit') && !doc.deleted_at" (click)="moveAsk = { kind: 'doc', id: doc.id, target: null }" data-dc-movedoc>Move</button>
      <button type="button" class="ex-btn" *ngIf="has('upload') && doc.expiry_date && !doc.renewed_by && !doc.deleted_at && !['disposed','draft'].includes(doc.status)" (click)="renewAsk = { file: null, expiry_date: '', title: doc.title, remarks: '' }; pr = {}" data-dc-renew>Renew</button>
      <button type="button" class="ex-btn" *ngIf="has('archive') && ['published','expired','approved'].includes(doc.status)" (click)="archiveDoc()" data-dc-archive>Archive</button>
      <button type="button" class="ex-btn" *ngIf="(lk?.dms_admin || has('dispose')) && !doc.legal_hold && doc.status !== 'disposed'" (click)="hold(true)" data-dc-hold>Legal hold</button>
      <button type="button" class="ex-btn" *ngIf="(lk?.dms_admin || has('dispose')) && doc.legal_hold" (click)="hold(false)" data-dc-release>Release the hold</button>
      <button type="button" class="ex-btn" *ngIf="lk?.dms_admin && retDue() && !doc.deleted_at" (click)="reviewAsk = { decision: 'keep', note: '' }" data-dc-review>Retention review</button>
      <button type="button" class="ex-btn" *ngIf="has('archive') && ['published','expired'].includes(doc.status)" (click)="act(doc.id, 'obsolete')">Make obsolete</button>
      <button type="button" class="ex-btn" *ngIf="has('archive') && ['archived','obsolete','expired'].includes(doc.status) && doc.published" (click)="act(doc.id, 'reactivate')">Back in force</button>
      <button type="button" class="ex-btn" *ngIf="has('dispose') && ['archived','obsolete','expired'].includes(doc.status)" (click)="dispose()" data-dc-dispose>Dispose</button>
      <button type="button" class="ex-btn" *ngIf="has('archive') && !doc.deleted_at" (click)="act(doc.id, 'trash')" data-dc-trashdoc>Delete</button>
      <button type="button" class="ex-btn" *ngIf="doc.deleted_at" (click)="act(doc.id, 'untrash')">Restore from the trash</button>
    </div>

    <ng-container *ngIf="dtab === 'details'">
      <div class="dc-grid" data-dc-details>
        <label class="wide">Title<input [(ngModel)]="edit.title" [disabled]="locked()" data-dc-etitle></label>
        <label>Confidentiality<select [(ngModel)]="edit.confidentiality" [disabled]="locked()"><option *ngFor="let c of lk?.confidentiality" [value]="c.key">{{ c.label }}</option></select></label>
        <label>Category<input [value]="doc.category || '–'" disabled></label>
        <label>Received on<input type="date" [(ngModel)]="edit.received_date" [disabled]="locked()"></label>
        <label>Effective from<input type="date" [(ngModel)]="edit.effective_date" [disabled]="locked()"></label>
        <label>Expires on<input type="date" [(ngModel)]="edit.expiry_date" [disabled]="locked()"></label>
        <label>Keep until<input [value]="dmy(doc.retention_until) || '–'" disabled></label>
        <div class="wide dc-fields" *ngIf="docDefs().length" data-dc-docfields>
          <ng-container *ngFor="let g of docGroups(); trackBy: bySec">
            <div class="dc-fsec" *ngIf="g.section">{{ g.section }}</div>
            <z-field-input *ngFor="let f of g.fields; trackBy: byKey" [field]="f" [value]="edit.fields[f.key] ?? null" (valueChange)="edit.fields[f.key] = $event"
              [disabled]="locked() || (f.read_only && !lk?.dms_admin)" [error]="pr['fields.' + f.key] || ''" [wide]="wideType(f)" [upload]="docUpload(f)" [attr.data-dc-dfield]="f.key"></z-field-input>
          </ng-container></div>
        <div class="wide dc-acts" *ngIf="lk?.dms_admin" style="margin:0" data-dc-fieldtools>
          <button type="button" class="ex-btn" (click)="openDesigner('document', true)" data-dc-addfield2>Add field</button>
          <button type="button" class="ex-btn" (click)="openDesigner('document')" data-dc-arrange>Arrange fields</button>
          <button type="button" class="ex-btn" *ngIf="doc.category_id" (click)="openCatDesigner()" data-dc-catfields>Fields of the category {{ doc.category }}</button></div>
        <label class="wide">Tags<input [(ngModel)]="edit.tags" [disabled]="!has('edit')" data-dc-etags></label>
        <label class="wide">Remarks<textarea rows="2" [(ngModel)]="edit.remarks" [disabled]="!has('edit')"></textarea></label>
      </div>
      <p class="hs-muted" style="font-size:12px" *ngIf="locked()">This controlled document is in force or in review – its details are fixed; upload a new version to change it.</p>
      <dl class="hs-kv" style="margin-top:10px"><dt>Folder</dt><dd>{{ doc.folder_path }}</dd><dt>Owner</dt><dd>{{ doc.owner }}</dd>
        <dt>Uploaded by</dt><dd>{{ doc.created_by }}, {{ dmy(doc.created_at) }}</dd><dt>In force</dt><dd>{{ doc.published?.label || '–' }}</dd>
        <dt>Newest</dt><dd>{{ doc.current?.label }} – {{ doc.current?.file_name }} ({{ size(doc.current?.size) }})</dd>
        <dt *ngIf="doc.locked_by">Checked out</dt><dd *ngIf="doc.locked_by">{{ doc.locked_by }}</dd></dl>
      <div class="dc-acts" *ngIf="has('edit')"><button type="button" class="ex-btn primary" (click)="saveMeta()" data-dc-savemeta>Save details</button></div>
    </ng-container>

    <ng-container *ngIf="dtab === 'versions'">
      <table class="hs-table z26-tbl dc-tbl" zPlain data-dc-versions>
        <tr><th></th><th>Version</th><th>State</th><th>File</th><th>Note</th><th>By</th><th>Date</th><th></th></tr>
        <tr *ngFor="let v of doc.versions" [attr.data-dc-ver]="v.label"><td><input type="checkbox" [checked]="cmpSel.includes(v.id)" (change)="cmpPick(v.id)"></td>
          <td><b>{{ v.label }}</b></td><td><span class="z26-pill" [ngClass]="pill(v.state)">{{ v.state.replace('_', ' ') }}</span></td>
          <td>{{ v.file_name }} <span class="hs-muted">({{ size(v.size) }})</span>
            <div style="font-size:11.5px" [attr.data-dc-vtext]="v.label"><span class="hs-muted">{{ textLabel(v) }}</span>
              <button type="button" class="ex-link" *ngIf="v.has_file && (has('edit') || has('upload'))" (click)="readAgain(v)" [attr.data-dc-ocr]="v.label">Read the text again</button></div></td><td>{{ v.note }}<span class="hs-muted" *ngIf="v.restored_from"> – restored from {{ v.restored_from }}</span></td>
          <td>{{ v.author }}</td><td class="num">{{ dmy(v.created_at) }}</td>
          <td><button type="button" class="ex-btn" *ngIf="v.has_file" (click)="file(v, false)">Open</button>
            <button type="button" class="ex-btn" *ngIf="has('edit') && v.id !== doc.current?.id && v.has_file" (click)="restore(v)" [attr.data-dc-restore]="v.label">Restore</button></td></tr>
      </table>
      <div class="dc-acts"><button type="button" class="ex-btn" [disabled]="cmpSel.length !== 2" (click)="compare()" data-dc-compare>Compare the two ticked</button></div>
      <div *ngIf="cmp" data-dc-diff>
        <p class="hs-muted">{{ cmp.a.label }} → {{ cmp.b.label }}{{ cmp.same_file ? ' – the files are identical' : '' }}</p>
        <p class="hs-muted" *ngIf="!cmp.comparable">The text of these files cannot be read (scans or images) – open both to compare.</p>
        <div class="dc-diff" *ngIf="cmp.comparable"><div *ngIf="cmp.same">No difference in the text.</div>
          <div *ngFor="let l of cmp.lines" [ngClass]="{ 'dc-add': l.kind === 'add', 'dc-del': l.kind === 'del', 'dc-hunk': l.kind === 'hunk' }">{{ l.kind === 'add' ? '+ ' : l.kind === 'del' ? '− ' : l.kind === 'hunk' ? '' : '  ' }}{{ l.text }}</div></div>
      </div>
    </ng-container>

    <ng-container *ngIf="dtab === 'approvals'">
      <p class="hs-muted" *ngIf="doc.workflow">Workflow: {{ doc.workflow }}</p>
      <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="doc.approvals.length; else noappr" data-dc-approvals>
        <tr><th>Step</th><th>Who</th><th>Decision</th><th>Comment</th><th>Due</th><th></th></tr>
        <tr *ngFor="let a of doc.approvals"><td>{{ a.stage + 1 }}. {{ a.stage_name }} ({{ a.kind === 'review' ? 'review' : 'approval' }}{{ a.mode === 'all' ? ', everyone' : '' }})</td>
          <td>{{ a.approver }}</td><td><span class="z26-pill" [ngClass]="pill(a.decision)">{{ a.decision }}</span></td><td>{{ a.comment }}</td>
          <td [class.dc-err]="a.overdue">{{ dmy(a.due_date) }}</td>
          <td><button type="button" class="ex-btn primary" *ngIf="a.mine" (click)="decideAsk = { id: a.id, title: doc.number + ' ' + doc.title, decision: 'approved', comment: '' }" data-dc-decide2>Decide</button></td></tr>
      </table><ng-template #noappr><p class="hs-muted">{{ doc.controlled ? 'Not sent for approval yet.' : 'This document has no approval workflow – each version is in force as soon as it is uploaded.' }}</p></ng-template>
    </ng-container>

    <ng-container *ngIf="dtab === 'distribution'">
      <div class="hs-card" *ngIf="has('share')">
        <h3>Send to people</h3>
        <div class="dc-grid">
          <label class="wide">Users<div class="dc-sel"><label *ngFor="let u of lk?.users"><input type="checkbox" [checked]="dist.users.includes(u.id)" (change)="tick(dist.users, u.id)" [attr.data-dc-du]="u.name">{{ u.name }}</label></div></label>
          <label>Branches<div class="dc-sel"><label *ngFor="let b of lk?.branches"><input type="checkbox" (change)="tick(dist.branches, b.id)">{{ b.name }}</label></div></label>
          <label>Departments<div class="dc-sel"><label *ngFor="let d of lk?.departments"><input type="checkbox" (change)="tick(dist.departments, d.id)">{{ d.name }}</label></div></label>
        </div>
        <label style="display:flex;gap:6px;align-items:center;margin:8px 0;font-size:13px"><input type="checkbox" [(ngModel)]="dist.require_ack" data-dc-reqack> Ask them to acknowledge that they read it</label>
        <button type="button" class="ex-btn primary" (click)="distribute()" data-dc-send>Send</button>
      </div>
      <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="doc.distribution?.length" data-dc-distlist>
        <tr><th>To</th><th>Version</th><th>Sent</th><th>Opened</th><th>Acknowledged</th></tr>
        <tr *ngFor="let x of doc.distribution"><td>{{ x.user }}</td><td>{{ x.version }}</td><td>{{ dmy(x.sent_at) }}</td><td>{{ dmy(x.viewed_at) || '–' }}</td>
          <td>{{ x.require_ack ? (dmy(x.acknowledged_at) || 'not yet') : '–' }}</td></tr>
      </table>
    </ng-container>

    <ng-container *ngIf="dtab === 'sharing'">
      <div class="hs-card">
        <h3>Link for someone outside the company</h3>
        <p class="hs-muted" style="font-size:12px">The link opens the version in force without signing in. Only public documents can be shared by users; administrators can share any.</p>
        <div class="dc-grid">
          <label>Recipient (for the log)<input [(ngModel)]="link.recipient" data-dc-lrec></label>
          <label>Valid for (days, 1 – 90)<input type="number" min="1" max="90" [(ngModel)]="link.days" data-dc-ldays></label>
          <label>Most downloads (empty = no limit)<input type="number" min="1" [(ngModel)]="link.max_downloads"></label>
          <label style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" [(ngModel)]="link.allow_download"> Allow download</label>
        </div>
        <div class="dc-acts"><button type="button" class="ex-btn primary" (click)="makeLink()" data-dc-mklink>Create link</button></div>
        <p *ngIf="newLink" class="z26-mono" data-dc-newlink>{{ newLink }}</p>
      </div>
      <table class="hs-table z26-tbl dc-tbl" zPlain *ngIf="doc.links?.length" data-dc-links>
        <tr><th>Recipient</th><th>State</th><th>Until</th><th>Downloads</th><th>By</th><th></th></tr>
        <tr *ngFor="let l of doc.links"><td>{{ l.recipient || '–' }}</td><td><span class="z26-pill" [ngClass]="l.state === 'active' ? 'ok' : 'bad'">{{ l.state }}</span></td>
          <td>{{ dmy(l.expires_at) }}</td><td>{{ l.downloads }}{{ l.max_downloads ? ' / ' + l.max_downloads : '' }}</td><td>{{ l.by }}</td>
          <td><button type="button" class="ex-btn" *ngIf="l.state === 'active'" (click)="copy(linkUrl(l.token))">Copy</button>
            <button type="button" class="ex-btn" *ngIf="l.state === 'active'" (click)="revoke(l)" data-dc-revoke>Withdraw</button></td></tr>
      </table>
    </ng-container>

    <ng-container *ngIf="dtab === 'activity'">
      <div class="hs-ev" *ngFor="let a of doc.activity"><span class="num hs-muted">{{ dmyt(a.at) }}</span><b>{{ a.user || 'Outside link' }}</b><span>{{ actLabel(a.action) }}</span><span class="hs-muted">{{ a.detail }}</span></div>
    </ng-container>

    <ng-container *ngIf="dtab === 'life'">
      <dl class="hs-kv" data-dc-life><dt>Expires</dt><dd>{{ dmy(doc.expiry_date) || '–' }}<span *ngIf="doc.expiry_date"> ({{ daysText(doc.days_left, true) }})</span></dd>
        <dt>Renewal owner</dt><dd>{{ doc.renewal_owner || '–' }}</dd>
        <dt>Keep until</dt><dd>{{ dmy(doc.retention_until) || 'No retention rule' }}</dd>
        <dt>Retention reviewed</dt><dd>{{ dmy(doc.retention_reviewed_at) || '–' }}</dd>
        <dt>Paper original kept at</dt><dd>{{ doc.archive_location || '–' }}</dd>
        <dt *ngIf="doc.archived_at">Archived</dt><dd *ngIf="doc.archived_at">{{ dmy(doc.archived_at) }}, {{ doc.archived_by }}</dd>
        <dt>Legal hold</dt><dd><span *ngIf="doc.legal_hold">Yes</span><span *ngIf="doc.legal_hold"> – {{ doc.legal_hold_reason }}</span><span *ngIf="!doc.legal_hold && doc.held">Yes – through the employee</span><span *ngIf="!doc.legal_hold && !doc.held">No</span></dd></dl>
      <div *ngIf="doc.disposal" class="hs-card" data-dc-disposal style="margin-top:10px"><b>Disposed of</b>: {{ lkLabel('disposal_methods', doc.disposal.method) }}<span *ngIf="doc.disposal.certificate">, <span>certificate</span> {{ doc.disposal.certificate }}</span> – {{ doc.disposal.by }}, {{ dmy(doc.disposal.at) }}<span *ngIf="doc.disposal.early"> (<span>before the end of retention</span>: {{ doc.disposal.reason }})</span></div>
      <h3 class="ex-h" style="margin-top:12px">Reminders sent</h3>
      <p class="hs-muted" *ngIf="!doc.alerts?.length">None yet.</p>
      <table class="hs-table z26-tbl" zPlain *ngIf="doc.alerts?.length" data-dc-alerts><tr><th>Reminder</th><th>To</th><th>Sent</th></tr>
        <tr *ngFor="let a of doc.alerts"><td>{{ alertText(a) }}</td><td>{{ a.to }}</td><td>{{ dmy(a.sent_at) }}</td></tr></table>
    </ng-container>

    <ng-container *ngIf="dtab === 'rights'">
      <p class="hs-muted" style="font-size:12px">Rights on this document come from its folder. Add people here to give them more on this document only – for a restricted or confidential document, only the people named here (and its owner) see it.</p>
      <button type="button" class="ex-btn" (click)="editRights(doc, 'doc')" data-dc-docrights>Change the rights of this document</button>
      <table class="hs-table z26-tbl" zPlain *ngIf="doc.grants?.length" style="margin-top:8px"><tr *ngFor="let g of doc.grants"><td>{{ g.label }}</td><td>{{ presetLabel(g.preset) }}</td><td class="hs-muted">{{ rightsText(g.rights) }}</td></tr></table>
    </ng-container>
  </div>
</div></div>

<!-- ============ small dialogs ============ -->
<div class="ex-back" *ngIf="verAsk" (click)="verAsk = null"><div data-zr-off class="ex-modal" (click)="$event.stopPropagation()" data-dc-verform>
  <header><h2>New version of {{ doc?.number }}</h2><button type="button" (click)="verAsk = null">×</button></header>
  <div class="body"><div class="dc-grid">
    <label class="wide">File<input type="file" (change)="verAsk.file = $any($event.target).files[0]" data-dc-verfile></label>
    <label class="wide">What changed<input [(ngModel)]="verAsk.note" data-dc-vernote></label>
    <label class="wide" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" [(ngModel)]="verAsk.major" data-dc-major> A major change (the next whole number, e.g. 2.0)</label>
  </div></div>
  <footer><button type="button" class="ex-btn" (click)="verAsk = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="busy" (click)="newVersion()" data-dc-doversion>Upload version</button></footer>
</div></div>

<!-- v1.73.6 renewal, disposal, retention review, correspondence -->
<div class="ex-back" *ngIf="renewAsk" (click)="renewAsk = null"><div data-zr-off class="ex-modal" (click)="$event.stopPropagation()" data-dc-renewform>
  <header><h2><span>Renew</span> {{ doc?.number }}</h2><button type="button" (click)="renewAsk = null">×</button></header>
  <div class="body"><p class="hs-muted" style="font-size:12px">The renewed document is filed next to this one with the same category and details, and replaces it when it is in force.</p>
    <div class="dc-grid">
    <label class="wide">File of the renewed document<input type="file" (change)="renewAsk.file = $any($event.target).files[0]" data-dc-renewfile><span class="dc-err" *ngIf="pr['file']">{{ pr['file'] }}</span></label>
    <label>New expiry date<input type="date" [(ngModel)]="renewAsk.expiry_date" data-dc-renewexp><span class="dc-err" *ngIf="pr['expiry_date']">{{ pr['expiry_date'] }}</span></label>
    <label>Effective from<input type="date" [(ngModel)]="renewAsk.effective_date"></label>
    <label class="wide">Title<input [(ngModel)]="renewAsk.title"></label>
    <label class="wide">Remarks<textarea rows="2" [(ngModel)]="renewAsk.remarks"></textarea></label>
  </div></div>
  <footer><button type="button" class="ex-btn" (click)="renewAsk = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="busy" (click)="renew()" data-dc-dorenew>Renew</button></footer>
</div></div>

<div class="ex-back" *ngIf="dispAsk" (click)="dispAsk = null"><div data-zr-off class="ex-modal" (click)="$event.stopPropagation()" data-dc-dispform>
  <header><h2><span>Dispose of</span> {{ doc?.number }}</h2><button type="button" (click)="dispAsk = null">×</button></header>
  <div class="body">
    <p class="hs-note warn" *ngIf="dispAsk.early" data-dc-early><span>The retention period has not ended – only a Document Center administrator may dispose of it earlier, with a reason.</span><span *ngIf="doc?.retention_until"> ({{ dmy(doc?.retention_until) }})</span></p>
    <p class="hs-muted" style="font-size:12px">The files are destroyed; the entry in the disposal register and the log stay. This cannot be undone.</p>
    <div class="dc-grid">
    <label>How<select [(ngModel)]="dispAsk.method" data-dc-dmethod><option *ngFor="let m of lk?.disposal_methods" [value]="m.key">{{ m.label }}</option></select><span class="dc-err" *ngIf="pr['method']">{{ pr['method'] }}</span></label>
    <label>Destruction certificate / reference<input [(ngModel)]="dispAsk.certificate" data-dc-dcert></label>
    <label class="wide" *ngIf="dispAsk.early">Reason for disposing early<input [(ngModel)]="dispAsk.reason" data-dc-dreason><span class="dc-err" *ngIf="pr['reason']">{{ pr['reason'] }}</span></label>
    <label class="wide">Evidence (optional – e.g. the shredding certificate)<input type="file" (change)="dispAsk.evidence = $any($event.target).files[0]" data-dc-devidence></label>
  </div></div>
  <footer><button type="button" class="ex-btn" (click)="dispAsk = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="busy" (click)="doDispose()" data-dc-dodispose>Dispose</button></footer>
</div></div>

<div class="ex-back" *ngIf="reviewAsk" (click)="reviewAsk = null"><div data-zr-off class="ex-modal" (click)="$event.stopPropagation()" data-dc-reviewform>
  <header><h2><span>Retention review</span> – {{ doc?.number }}</h2><button type="button" (click)="reviewAsk = null">×</button></header>
  <div class="body"><p class="hs-muted" style="font-size:12px"><span>The retention period has ended. Keep it (it comes back for review in a year), archive it, or go on to dispose of it.</span> ({{ dmy(doc?.retention_until) }})</p>
    <div class="dc-grid">
    <label class="wide">Decision<select [(ngModel)]="reviewAsk.decision" data-dc-rdecision><option value="keep">Keep for another year</option><option value="archive">Archive</option><option value="dispose">Dispose of it</option></select></label>
    <label class="wide">Note<input [(ngModel)]="reviewAsk.note" data-dc-rnote></label>
  </div></div>
  <footer><button type="button" class="ex-btn" (click)="reviewAsk = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="busy" (click)="doReview()" data-dc-doreview>Save</button></footer>
</div></div>

<div class="ex-back" *ngIf="corr" (click)="corr = null"><div data-zr-off class="ex-modal dc-big" (click)="$event.stopPropagation()" data-dc-corrform>
  <header><h2><ng-container *ngIf="corr.id">{{ corr.number }} – {{ corr.subject }}</ng-container><span *ngIf="!corr.id && corr.direction === 'in'">Register an incoming letter</span><span *ngIf="!corr.id && corr.direction !== 'in'">New outgoing letter</span></h2>
    <span class="z26-pill" *ngIf="corr.id" [ngClass]="corr.overdue ? 'bad' : pill(corr.status)" data-dc-cstatus>{{ corr.status_label }}</span>
    <button type="button" (click)="corr = null">×</button></header>
  <div class="body">
    <p class="hs-note err" *ngIf="cerr" data-dc-cerr>{{ cerr }}</p>
    <div class="dc-acts" *ngIf="corr.id">
      <button type="button" class="ex-btn primary" *ngIf="corr.direction === 'out' && ['draft','rejected'].includes(corr.status) && lk?.corr_manage" (click)="corrAct('submit')" data-dc-csubmit>Send for approval</button>
      <button type="button" class="ex-btn primary" *ngIf="corr.status === 'pending_approval' && (corr.approver_id === lk?.me || lk?.dms_admin)" (click)="corrAct('approve')" data-dc-capprove>Approve</button>
      <button type="button" class="ex-btn" *ngIf="corr.status === 'pending_approval' && (corr.approver_id === lk?.me || lk?.dms_admin)" (click)="corrAct('reject')" data-dc-creject>Reject</button>
      <button type="button" class="ex-btn primary" *ngIf="corr.direction === 'out' && corr.status === 'approved' && lk?.corr_manage" (click)="corrAct('dispatch')" data-dc-cdispatch>Dispatch</button>
      <button type="button" class="ex-btn" *ngIf="corr.direction === 'in' && lk?.corr_manage && !['replied','closed'].includes(corr.status)" (click)="reply()" data-dc-creply>Write the reply</button>
      <button type="button" class="ex-btn" *ngIf="corr.direction === 'in' && !['replied','closed'].includes(corr.status) && (lk?.corr_manage || corr.assigned_to_id === lk?.me)" (click)="corrAct('replied')" data-dc-creplied>Mark replied</button>
      <button type="button" class="ex-btn" *ngIf="((corr.direction === 'in' && !['replied','closed'].includes(corr.status)) || corr.status === 'dispatched') && (lk?.corr_manage || corr.assigned_to_id === lk?.me)" (click)="corrAct('close')" data-dc-cclose>Close</button>
      <button type="button" class="ex-btn" *ngIf="['replied','closed'].includes(corr.status) && lk?.corr_manage" (click)="corrAct('reopen')" data-dc-creopen>Reopen</button>
      <button type="button" class="ex-btn" *ngIf="['registered','draft'].includes(corr.status) && lk?.corr_manage" (click)="delCorr()" data-dc-cdel>Delete</button>
    </div>
    <div class="dc-grid">
      <label>Direction<select [(ngModel)]="corr.direction" [disabled]="!!corr.id"><option value="in">Incoming</option><option value="out">Outgoing</option></select></label>
      <label>Date<input type="date" [(ngModel)]="corr.date" [disabled]="corrFixed()" data-dc-cdate><span class="dc-err" *ngIf="pr['date']">{{ pr['date'] }}</span></label>
      <label class="wide">Subject<input [(ngModel)]="corr.subject" [disabled]="corrFixed()" data-dc-csubject><span class="dc-err" *ngIf="pr['subject']">{{ pr['subject'] }}</span></label>
      <label><span *ngIf="corr.direction === 'in'">From</span><span *ngIf="corr.direction !== 'in'">To</span><input [(ngModel)]="corr.party" [disabled]="corrFixed()" data-dc-cparty><span class="dc-err" *ngIf="pr['party']">{{ pr['party'] }}</span></label>
      <label>Their reference<input [(ngModel)]="corr.their_reference" [disabled]="corrFixed()" data-dc-cref></label>
      <label>Channel<select [(ngModel)]="corr.channel" [disabled]="corrFixed()" data-dc-cchannel><option *ngFor="let c of lk?.channels" [value]="c.key">{{ c.label }}</option></select></label>
      <label>Confidentiality<select [(ngModel)]="corr.confidentiality" [disabled]="corrFixed()"><option *ngFor="let c of lk?.confidentiality" [value]="c.key">{{ c.label }}</option></select></label>
      <label *ngIf="corr.direction === 'in'">Assigned to<select [(ngModel)]="corr.assigned_to" [disabled]="corrFixed()" data-dc-cassign><option [ngValue]="null">–</option><option *ngFor="let u of lk?.users" [ngValue]="u.id">{{ u.name }}</option></select></label>
      <label><span *ngIf="corr.direction === 'in'">Reply by</span><span *ngIf="corr.direction !== 'in'">Deadline</span><input type="date" [(ngModel)]="corr.deadline" [disabled]="corrFixed()" data-dc-cdeadline><span class="dc-err" *ngIf="pr['deadline']">{{ pr['deadline'] }}</span></label>
      <label>Branch<select [(ngModel)]="corr.branch" [disabled]="corrFixed()"><option [ngValue]="null">–</option><option *ngFor="let b of lk?.branches" [ngValue]="b.id">{{ b.name }}</option></select></label>
      <label>Department<select [(ngModel)]="corr.department" [disabled]="corrFixed()"><option [ngValue]="null">–</option><option *ngFor="let d of lk?.departments" [ngValue]="d.id">{{ d.name }}</option></select></label>
      <label class="wide">Scanned letter / document
        <span style="display:flex;gap:6px"><input class="dc-in" [(ngModel)]="corrDocQ" placeholder="Search the Document Center" (keyup.enter)="findCorrDoc()" [disabled]="corrFixed()" data-dc-cdocq>
          <button type="button" class="ex-btn" (click)="findCorrDoc()" [disabled]="corrFixed()">Find</button></span>
        <select [(ngModel)]="corr.document" [disabled]="corrFixed()" data-dc-cdoc><option [ngValue]="null">None</option>
          <option *ngFor="let d of corrDocs" [ngValue]="d.id">{{ d.number }} – {{ d.title }}</option></select><span class="dc-err" *ngIf="pr['document']">{{ pr['document'] }}</span></label>
      <label class="wide">Remarks<textarea rows="2" [(ngModel)]="corr.remarks" [disabled]="corrFixed()"></textarea></label>
      <label *ngIf="corr.direction === 'out' && corr.id && ['draft','rejected'].includes(corr.status)">Approver<select [(ngModel)]="corr.approver_pick" data-dc-capprover><option [ngValue]="null">Choose</option>
        <option *ngFor="let u of approvers()" [ngValue]="u.id">{{ u.name }}</option></select><span class="dc-err" *ngIf="pr['approver']">{{ pr['approver'] }}</span></label>
    </div>
    <p class="hs-note" *ngIf="corr.reply_to" data-dc-creplyto><span>Reply to</span> {{ corr.reply_to.number }}</p>
    <dl class="hs-kv" *ngIf="corr.id" style="margin-top:10px">
      <dt *ngIf="corr.document">Document</dt><dd *ngIf="corr.document"><a class="ex-link" (click)="openDoc(corr.document.id)">{{ corr.document.number }} {{ corr.document.title }}</a></dd>
      <dt *ngIf="corr.replies?.length">Replies</dt><dd *ngIf="corr.replies?.length"><span *ngFor="let r of corr.replies" class="z26-pill" style="margin-right:4px">{{ r.number }}</span></dd>
      <dt *ngIf="corr.approver">Approver</dt><dd *ngIf="corr.approver">{{ corr.approver }}{{ corr.decided_at ? ', ' + dmy(corr.decided_at) : '' }}{{ corr.decision_note ? ' – ' + corr.decision_note : '' }}</dd>
      <dt *ngIf="corr.dispatched_at">Dispatched</dt><dd *ngIf="corr.dispatched_at">{{ dmy(corr.dispatched_at) }}, {{ lkLabel('channels', corr.dispatch_method) }}{{ corr.tracking ? ' – ' + corr.tracking : '' }}</dd>
      <dt>Registered by</dt><dd>{{ corr.created_by }}, {{ dmy(corr.created_at) }}</dd></dl>
  </div>
  <footer><button type="button" class="ex-btn" (click)="corr = null">Close</button>
    <button type="button" class="ex-btn primary" *ngIf="lk?.corr_manage && !corrFixed()" [disabled]="busy" (click)="saveCorr()" data-dc-csave><span *ngIf="corr.id">Save</span><span *ngIf="!corr.id">Register</span></button></footer>
</div></div>

<div class="ex-back" *ngIf="decideAsk" (click)="decideAsk = null"><div data-zr-off class="ex-modal" (click)="$event.stopPropagation()" data-dc-decideform>
  <header><h2>{{ decideAsk.title }}</h2><button type="button" (click)="decideAsk = null">×</button></header>
  <div class="body"><div class="dc-grid">
    <label class="wide">Decision<select [(ngModel)]="decideAsk.decision" data-dc-decision><option value="approved">Approve</option><option value="returned">Return for correction</option><option value="rejected">Reject</option></select></label>
    <label class="wide">Comment{{ decideAsk.decision !== 'approved' ? ' (the reason)' : '' }}<textarea rows="3" [(ngModel)]="decideAsk.comment" data-dc-comment></textarea>
      <span class="dc-err" *ngIf="pr['comment']">{{ pr['comment'] }}</span></label>
  </div></div>
  <footer><button type="button" class="ex-btn" (click)="decideAsk = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="busy" (click)="decide()" data-dc-dodecide>Save decision</button></footer>
</div></div>

<div class="ex-back" *ngIf="moveAsk" (click)="moveAsk = null"><div data-zr-off class="ex-modal" (click)="$event.stopPropagation()" data-dc-moveform>
  <header><h2>Move to</h2><button type="button" (click)="moveAsk = null">×</button></header>
  <div class="body"><select class="dc-in" style="width:100%" [(ngModel)]="moveAsk.target" data-dc-target><option [ngValue]="null">Choose a folder</option>
    <option *ngFor="let f of flat" [ngValue]="f.id">{{ f.label }}</option></select>
    <p class="hs-muted" style="font-size:12px">Only the folders you have opened in the tree are listed.</p></div>
  <footer><button type="button" class="ex-btn" (click)="moveAsk = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="!moveAsk.target" (click)="doMove()" data-dc-domove>Move</button></footer>
</div></div>

<div class="ex-back" *ngIf="rights" (click)="rights = null"><div data-zr-off class="ex-modal dc-big" (click)="$event.stopPropagation()" data-dc-rightsform>
  <header><h2>Rights – {{ rights.name }}</h2><button type="button" (click)="rights = null">×</button></header>
  <div class="body">
    <label *ngIf="rights.kind === 'folder'" style="display:flex;gap:6px;align-items:center;font-size:13px;margin-bottom:10px"><input type="checkbox" [(ngModel)]="rights.inherit" data-dc-inherit> Also the rights of the folders above (inherit)</label>
    <div class="dc-rights">
      <ng-container *ngFor="let r of rights.rows; let i = index">
        <select [(ngModel)]="r.who" (change)="r.who_id = null" [attr.data-dc-who]="i"><option value="user">User</option><option value="group">Permission group</option><option value="branch">Branch</option><option value="department">Department</option><option value="everyone">Everyone</option></select>
        <select [(ngModel)]="r.who_id" [disabled]="r.who === 'everyone'" [attr.data-dc-whoid]="i"><option [ngValue]="null">{{ r.who === 'everyone' ? 'Every user of the company' : 'Choose' }}</option>
          <option *ngFor="let o of whoList(r.who)" [ngValue]="o.id">{{ o.name }}</option></select>
        <select [(ngModel)]="r.preset" (change)="presetPick(r)" [attr.data-dc-preset]="i"><option *ngFor="let p of lk?.presets" [value]="p.key">{{ presetLabel(p.key) }}</option><option value="custom">Custom</option></select>
        <button type="button" class="ex-btn" (click)="rights.rows.splice(i, 1)" title="Remove">×</button>
        <div class="dc-boxes" *ngIf="r.preset === 'custom'"><label *ngFor="let x of lk?.rights"><input type="checkbox" [checked]="r.rights.includes(x.key)" (change)="tick(r.rights, x.key)">{{ x.label }}</label></div>
      </ng-container>
    </div>
    <div class="dc-acts"><button type="button" class="ex-btn" (click)="rights.rows.push({ who: 'user', who_id: null, preset: 'viewer', rights: [] })" data-dc-addright>Add</button></div>
    <p class="hs-muted" style="font-size:12px">Viewer: view, download, print. Contributor: also create folders, upload and edit. Reviewer: also review. Approver: also approve and publish. Manager: also share, archive and change the rights.</p>
  </div>
  <footer><button type="button" class="ex-btn" (click)="rights = null">Cancel</button><button type="button" class="ex-btn primary" [disabled]="busy" (click)="saveRights()" data-dc-saverights>Save rights</button></footer>
</div></div>

<div class="ex-back" *ngIf="cat" (click)="cat = null"><div data-zr-off class="ex-modal dc-big" (click)="$event.stopPropagation()" data-dc-catform>
  <header><h2>{{ cat.id ? 'Category ' + cat.name : 'New category' }}</h2><button type="button" (click)="cat = null">×</button></header>
  <div class="body"><div class="dc-grid">
    <label>Name<input [(ngModel)]="cat.name" data-dc-cname><span class="dc-err" *ngIf="pr['name']">{{ pr['name'] }}</span></label>
    <label>Code (letters and digits)<input [(ngModel)]="cat.code" data-dc-ccode><span class="dc-err" *ngIf="pr['code']">{{ pr['code'] }}</span></label>
    <label class="wide">Numbering pattern<span class="hs-muted" style="font-weight:400">Parts you can use:</span><code class="z26-mono" translate="no">{{ partsHelp }}</code>
      <input [(ngModel)]="cat.number_pattern" data-dc-cpattern><span class="dc-err" *ngIf="pr['number_pattern']">{{ pr['number_pattern'] }}</span></label>
    <label>Running number starts again<select [(ngModel)]="cat.number_reset"><option value="yearly">Every year</option><option value="monthly">Every month</option><option value="never">Never</option></select></label>
    <label>Approval workflow<select [(ngModel)]="cat.workflow" data-dc-cwf><option [ngValue]="null">None – in force when uploaded</option><option *ngFor="let w of wfs" [ngValue]="w.id">{{ w.name }}</option></select></label>
    <label>Default confidentiality<select [(ngModel)]="cat.default_confidentiality"><option *ngFor="let c of lk?.confidentiality" [value]="c.key">{{ c.label }}</option></select></label>
    <label>Keep for (years, 0 = no rule)<input type="number" min="0" max="100" [(ngModel)]="cat.retention_years"></label>
    <label>Keep counting from<select [(ngModel)]="cat.retention_start" data-dc-cretstart><option *ngFor="let o of lk?.retention_start" [value]="o.key">{{ o.label }}</option></select></label>
    <label>At the end of retention<select [(ngModel)]="cat.retention_action" data-dc-cretaction><option *ngFor="let o of lk?.retention_action" [value]="o.key">{{ o.label }}</option></select></label>
    <label style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" [(ngModel)]="cat.expiry_required"> An expiry date is required</label>
    <label>Reminders before expiry (days)<input [(ngModel)]="cat.alert_days_text" placeholder="90, 60, 30, 15, 7" data-dc-calert><span class="dc-err" *ngIf="pr['alert_days']">{{ pr['alert_days'] }}</span></label>
    <label>Who renews<select [(ngModel)]="cat.renewal_owner" data-dc-cro><option value="owner">The document's owner</option><option value="user">A named user</option></select></label>
    <label *ngIf="cat.renewal_owner === 'user'">User who renews<select [(ngModel)]="cat.renewal_user" data-dc-cru><option [ngValue]="null">Choose</option><option *ngFor="let u of lk?.users" [ngValue]="u.id">{{ u.name }}</option></select><span class="dc-err" *ngIf="pr['renewal_user']">{{ pr['renewal_user'] }}</span></label>
    <label>Escalate when not renewed (days before expiry)<input type="number" min="0" max="365" [(ngModel)]="cat.escalate_days" data-dc-cescdays><span class="dc-err" *ngIf="pr['escalate_days']">{{ pr['escalate_days'] }}</span></label>
    <label>Escalate to<select [(ngModel)]="cat.escalate_user" data-dc-cescuser><option [ngValue]="null">The Document Center administrators</option><option *ngFor="let u of lk?.users" [ngValue]="u.id">{{ u.name }}</option></select></label>
    <label style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" [(ngModel)]="cat.active"> Active</label>
    <label class="wide">Description<textarea rows="2" [(ngModel)]="cat.description"></textarea></label>
  </div>
  <h3 class="ex-h" style="margin-top:12px">Own fields</h3>
  <span class="dc-err" *ngIf="pr['fields']" data-dc-cfielderr>{{ pr['fields'] }}</span>
  <p class="hs-muted" style="font-size:12px" *ngIf="!cat.fields?.length">No own fields yet.</p>
  <ul class="dc-flist" *ngIf="cat.fields?.length" data-dc-cfieldlist>
    <li *ngFor="let f of cat.fields" [attr.data-dc-cfield]="f.label">{{ f.label }}<span class="hs-muted"> · {{ typeName(f.field_type) }}{{ f.required ? ' · required' : '' }}{{ f.hidden ? ' · hidden' : '' }}{{ f.read_only ? ' · read-only' : '' }}</span></li></ul>
  <button type="button" class="ex-btn" (click)="designCat()" data-dc-addfield>{{ cat.fields?.length ? 'Change the fields' : 'Add fields' }}</button>
  <span class="hs-muted" style="font-size:12px"> Saved with the category.</span>
  </div>
  <footer><button type="button" class="ex-btn" *ngIf="cat.id" (click)="delCat()">Delete</button><button type="button" class="ex-btn" (click)="cat = null">Cancel</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="saveCat()" data-dc-savecat>Save</button></footer>
</div></div>

<z-field-designer *ngIf="designer" [adapter]="designer.adapter" [newField]="designer.newField" (closed)="designerClosed($event)"></z-field-designer>

<div class="ex-back" *ngIf="wf" (click)="wf = null"><div data-zr-off class="ex-modal dc-big" (click)="$event.stopPropagation()" data-dc-wfform>
  <header><h2>{{ wf.id ? 'Workflow ' + wf.name : 'New workflow' }}</h2><button type="button" (click)="wf = null">×</button></header>
  <div class="body">
    <div class="dc-grid"><label class="wide">Name<input [(ngModel)]="wf.name" data-dc-wname><span class="dc-err" *ngIf="pr['name']">{{ pr['name'] }}</span></label></div>
    <span class="dc-err" *ngIf="pr['stages']">{{ pr['stages'] }}</span>
    <div class="dc-stage" *ngFor="let s of wf.stages; let i = index" [attr.data-dc-stage]="i">
      <div class="dc-grid">
        <label>Stage {{ i + 1 }}<input [(ngModel)]="s.name" [attr.data-dc-sname]="i"></label>
        <label>Kind<select [(ngModel)]="s.kind"><option value="review">Review</option><option value="approve">Approval</option></select></label>
        <label>Who decides – role<select [(ngModel)]="s.role"><option value="">Named people / group</option><option value="owner_manager">The owner's line manager</option><option value="dept_head">The department head</option></select></label>
        <label>When several<select [(ngModel)]="s.mode"><option value="any">One of them is enough</option><option value="all">Everyone must decide</option></select></label>
        <label>Days to decide<input type="number" min="1" max="60" [(ngModel)]="s.due_days"></label>
        <label>Permission groups<div class="dc-sel"><label *ngFor="let g of lk?.groups"><input type="checkbox" [checked]="s.groups.includes(g.id)" (change)="tick(s.groups, g.id)">{{ g.name }}</label></div></label>
        <label class="wide">People<div class="dc-sel"><label *ngFor="let u of lk?.users"><input type="checkbox" [checked]="s.users.includes(u.id)" (change)="tick(s.users, u.id)" [attr.data-dc-su]="i + ':' + u.name">{{ u.name }}</label></div></label>
      </div>
      <button type="button" class="ex-btn" (click)="wf.stages.splice(i, 1)">Remove stage</button>
    </div>
    <button type="button" class="ex-btn" (click)="wf.stages.push({ name: '', kind: 'approve', users: [], groups: [], role: '', mode: 'any', due_days: 3 })" data-dc-addstage>Add a stage</button>
  </div>
  <footer><button type="button" class="ex-btn" *ngIf="wf.id" (click)="delWf()">Delete</button><button type="button" class="ex-btn" (click)="wf = null">Cancel</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="saveWf()" data-dc-savewf>Save</button></footer>
</div></div>
`,
})
export class DocumentCenterComponent implements OnInit {
  api: ZApi; tab = 'folders'; err = ''; msg = ''; busy = false;
  lk: any = null; roots: any[] = []; cur: any = null; filter = ''; fstatus = ''; flat: { id: number; label: string }[] = [];
  upl: any = null; pr: Record<string, string> = {};
  fcl: any = null;   // v1.73.9 the folder's checklist
  @ViewChild('p4') p4!: DmsPhase4Component;
  doc: any = null; tabs: [string, string][] = []; dtab = 'details'; derr = ''; edit: any = {}; cmpSel: number[] = []; cmp: any = null;
  verAsk: any = null; decideAsk: any = null; moveAsk: any = null; rights: any = null;
  dist: any = { users: [], branches: [], departments: [], require_ack: false };
  link: any = { days: 7, recipient: '', max_downloads: null, allow_download: true }; newLink = '';
  q: any = { category: '', status: '', department: '', confidentiality: '' }; found: any[] | null = null; inbox: any = null; inboxCount = 0; rep: any = null; trash: any[] | null = null;
  cats: any[] = []; wfs: any[] = []; cat: any = null; wf: any = null;
  // v1.73.6 DMS phase 3
  exp: any[] | null = null; expDays = 90; ret: any = null; rtab = 'due'; renewAsk: any = null; dispAsk: any = null; reviewAsk: any = null;
  letters: any[] | null = null; cq: any = { direction: '', status: '', q: '', overdue: false }; corr: any = null; cerr = ''; corrDocQ = ''; corrDocs: any[] = [];
  partsHelp = '{company} {branch} {dept} {cat} {yyyy} {yy} {mm} {seq:4}';
  // v1.70.7 designer fields
  designer: { kind: string; adapter: DesignerAdapter; newField: boolean; holder?: any } | null = null;
  fvals: Record<string, any> = {}; qf = { key: '', value: '' };
  foundLinked: any[] = [];   // v1.70.8 the files of the other apps found by search
  byKey = (_: number, f: any) => f.key;
  bySec = (_: number, g: any) => g.section;

  constructor(private http: HttpClient, private cd: ChangeDetectorRef, private route: ActivatedRoute, private router: Router, private rec: ZRecordService) { this.api = new ZApi(http); }

  async ngOnInit(): Promise<void> {
    // v1.105.1 (the Documents full test): the tab asked for (documents/search, ?tab=…) opens at once – the folder tree loads beside it
    // (on a company with many apps the tree came first and the page showed nothing for a few seconds)
    let treeP: Promise<void> = Promise.resolve();
    try {
      this.lk = await this.api.get(P + 'lookups/');
      treeP = this.api.get(P + 'tree/').then((t: any) => { this.roots = t.folders; this.indexFlat(this.roots, ''); this.cd.markForCheck(); })
        .catch((x: any) => { this.err = ZApi.err(x); this.cd.markForCheck(); });
    } catch (x) { this.err = ZApi.err(x); }
    this.refreshInbox();
    const qp = this.route.snapshot.queryParamMap;
    const tab = qp.get('tab') || this.route.snapshot.paramMap.get('tab'); if (tab) { await this.go(tab); }
    await treeP;
    // v1.105.0 the Documents app menu opens each tab by its own address (documents/search …) – the page stays, the tab changes
    let first = true;   // the first value is the address the page opened with (handled above, with ?tab= / ?folder= / ?doc=)
    this.route.paramMap.subscribe(pm => {
      if (first) { first = false; return; }
      const t = pm.get('tab') || 'folders'; if (t !== this.tab) { this.go(t).then(() => this.cd.markForCheck()); }
    });
    const f = qp.get('folder'); if (f) { await this.open(+f); }
    const d = qp.get('doc'); if (d) { await this.openDoc(+d); }
    const c = qp.get('corr'); if (c) { try { this.openCorr(await this.api.get(`${P}correspondence/${+c}/`)); } catch (x) { this.fail(x); } }   // v1.73.6 from a to-do
    this.cd.markForCheck();
  }

  // ---------------------------------------------------------------- helpers
  dmy(d: string | null | undefined): string { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''; }
  dmyt(d: string): string { if (!d) { return ''; } const x = new Date(d); return `${this.dmy(d)} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; }
  size(n: number): string { if (!n) { return '0 KB'; } return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  icon(f: any): string { return f.personal_root ? 'person' : f.provider === 'employee' && f.kind === 'record' ? 'badge' : f.kind === 'record' ? 'folder_special' : f.private ? 'folder_shared' : f.kind === 'root' ? 'account_tree' : 'folder'; }
  pill(s: string): string { return ['published', 'approved', 'ok'].includes(s) ? 'ok' : ['rejected', 'expired', 'disposed', 'returned', 'revision_required'].includes(s) ? 'bad' : ['under_review', 'pending_approval', 'pending', 'in_review', 'draft', 'submitted'].includes(s) ? 'warn' : ''; }
  can(r: string): boolean { return !!this.cur?.rights?.includes(r); }
  has(r: string): boolean { return !!this.doc?.rights?.includes(r); }
  rightsText(rs: string[]): string { const m: any = {}; (this.lk?.rights || []).forEach((x: any) => m[x.key] = x.label); return (rs || []).map(r => m[r] || r).join(', '); }
  presetLabel(k: string): string { return ({ viewer: 'Viewer', contributor: 'Contributor', reviewer: 'Reviewer', approver: 'Approver', manager: 'Manager', custom: 'Custom' } as any)[k] || k; }
  statusLabel(k: string): string { return (this.lk?.statuses || []).find((s: any) => s.key === k)?.label || k; }
  trackIdx = (i: number) => i;
  entries(o: any): [string, number][] { return Object.entries(o || {}) as any; }
  tick(list: any[], v: any): void { const i = list.indexOf(v); if (i >= 0) { list.splice(i, 1); } else { list.push(v); } }
  splitList(s: string): string[] { return String(s || '').split(',').map(x => x.trim()).filter(Boolean); }
  stagesText(w: any): string { return (w.stages || []).map((s: any) => s.name).join(' → '); }
  actLabel(a: string): string { return a.replace(/_/g, ' '); }
  shown(): any[] { const f = this.filter.trim().toLowerCase(); return (this.cur?.documents || []).filter((d: any) => (!this.fstatus || d.status === this.fstatus)
    && (!f || `${d.number} ${d.title} ${(d.tags || []).join(' ')}`.toLowerCase().includes(f))); }
  whoList(w: string): any[] { return w === 'user' ? this.lk?.users : w === 'group' ? this.lk?.groups : w === 'branch' ? this.lk?.branches : w === 'department' ? this.lk?.departments : []; }
  private fail(x: any, onDoc = false): void { const e = x?.error || {}; this.pr = e.problems || {}; const t = ZApi.err(x); if (onDoc) { this.derr = t; } else { this.err = t; } this.busy = false; this.cd.markForCheck(); }
  private ok(t: string): void { this.msg = t; this.err = ''; setTimeout(() => { if (this.msg === t) { this.msg = ''; this.cd.markForCheck(); } }, 5000); }
  private indexFlat(list: any[], prefix: string): void {
    for (const f of list || []) {
      const label = prefix ? `${prefix} › ${f.name}` : f.name;
      if (!this.flat.find(x => x.id === f.id)) { this.flat.push({ id: f.id, label }); }
      if (f.kids) { this.indexFlat(f.kids, label); }
    }
    this.flat.sort((a, b) => a.label.localeCompare(b.label));
  }

  p4Part(): any { return ['checklists', 'requests', 'templates', 'signatures'].includes(this.tab) ? this.tab : 'none'; }
  pathText(f: any): string { return (f.path || []).map((c: any) => c.name).join(' › ') || f.name; }
  async go(t: string): Promise<void> {
    this.tab = t; this.err = '';
    try {
      if (t === 'inbox') { await this.refreshInbox(); }
      if (t === 'overview') { this.rep = await this.api.get(P + 'report/'); }
      if (t === 'trash') { this.trash = (await this.api.get(P + 'trash/')).documents; }
      if (t === 'settings') { await this.loadSettings(); }
      if (t === 'expiry') { this.exp = (await this.api.get(P + 'expiring/', { days: this.expDays })).documents; }
      if (t === 'retention') { this.ret = await this.api.get(P + 'retention/'); }
      if (t === 'corr') { await this.loadCorr(); }
    } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  async refreshInbox(): Promise<void> {
    try { this.inbox = await this.api.get(P + 'inbox/'); this.inboxCount = this.inbox.approvals.length + this.inbox.to_read.length; } catch { /* the tab shows the error when opened */ }
    this.cd.markForCheck();
  }

  // ---------------------------------------------------------------- tree and folders
  private find(list: any[], id: number): any { for (const f of list || []) { if (f.id === id) { return f; } const k = this.find(f.kids, id); if (k) { return k; } } return null; }
  async toggle(f: any, ev?: Event): Promise<void> {
    ev?.stopPropagation();
    if (f.open) { f.open = false; this.cd.markForCheck(); return; }
    try { f.kids = (await this.api.get(P + 'tree/', { parent: f.id })).folders; f.open = true; this.indexFlat(this.roots, ''); } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  async open(id: number): Promise<void> {
    this.err = '';
    try {
      this.cur = await this.api.get(`${P}folders/${id}/`); this.fvals = { ...(this.cur.fields || {}) };
      this.fcl = null; if (this.cur.kind === 'record') { this.api.get(`${P}folders/${id}/checklist/`).then(r => { this.fcl = r; this.cd.markForCheck(); }).catch(() => { /* no checklist */ }); }
      const n = this.find(this.roots, id); if (n && !n.open && n.has_children) { await this.toggle(n); }
      if (this.tab !== 'folders') { this.tab = 'folders'; }
    } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  async reloadFolder(): Promise<void> {
    if (!this.cur) { return; }
    const id = this.cur.id; this.cur = await this.api.get(`${P}folders/${id}/`); this.fvals = { ...(this.cur.fields || {}) };
    const n = this.find(this.roots, id); if (n && n.open) { n.open = false; await this.toggle(n); }
    this.cd.markForCheck();
  }
  async newFolder(): Promise<void> {
    const name = await zAsk('Name of the new folder'); if (!name) { return; }
    try { const f = await this.api.post(P + 'folders/', { parent: this.cur.id, name }); this.ok('Folder created.'); await this.reloadFolder();
      const n = this.find(this.roots, this.cur.id); if (n) { n.has_children = true; if (!n.open) { await this.toggle(n); } }
      await this.open(f.id); } catch (x) { this.fail(x); }
  }
  async renameFolder(): Promise<void> {
    const name = await zAsk('New name', this.cur.name); if (!name || name === this.cur.name) { return; }
    try { await this.api.patch(`${P}folders/${this.cur.id}/`, { name }); const n = this.find(this.roots, this.cur.id); if (n) { n.name = name; } await this.reloadFolder(); this.ok('Renamed.'); } catch (x) { this.fail(x); }
  }
  async deleteFolder(): Promise<void> {
    if (!await zConfirm(`Delete the folder "${this.cur.name}" with everything in it? It goes to the trash for 30 days.`)) { return; }
    const parent = this.cur.parent;
    try { await this.api.del(`${P}folders/${this.cur.id}/`); this.ok('Folder deleted.'); const p = this.find(this.roots, parent);
      if (p) { p.open = false; await this.toggle(p); } if (parent) { await this.open(parent); } else { this.cur = null; } } catch (x) { this.fail(x); }
  }
  async uploadZip(ev: Event): Promise<void> {
    const inp = ev.target as HTMLInputElement; const f = inp.files?.[0]; inp.value = ''; if (!f) { return; }
    const fd = new FormData(); fd.append('file', f); this.busy = true;
    try { const r = await this.api.post(`${P}folders/${this.cur.id}/zip/`, fd);
      this.ok(`${r.documents} document(s) and ${r.folders} folder(s) added.` + (r.skipped.length ? ` ${r.skipped.length} skipped: ` + r.skipped.map((s: any) => `${s.file} (${s.reason})`).join('; ') : ''));
      await this.reloadFolder(); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async zipOut(): Promise<void> { try { await this.api.download(`${P}folders/${this.cur.id}/zip/`, {}, this.cur.name + '.zip'); } catch (x) { this.fail(x); } }
  async hrFile(h: any): Promise<void> { await this.blobOpen(`${P}hr-file/${h.id}/`, {}); }
  // v1.70.8 the files attached in the other apps
  async linkedFile(i: any, download: boolean): Promise<void> {
    try { if (download) { await this.api.download(`${P}linked/${i.ref}/file/`, { download: 1 }, i.name); } else { await this.blobOpen(`${P}linked/${i.ref}/file/`, {}); } }
    catch (x) { this.fail(x); }
  }
  async copyLinked(i: any): Promise<void> {
    const title = await zAsk('Title of the new document', i.name.replace(/\.[^.]+$/, '')); if (!title) { return; }
    this.busy = true;
    try { const r = await this.api.post(`${P}linked/${i.ref}/copy/`, { title }); this.ok(`${r.number} made from ${i.name} – version ${r.version}.`); await this.reloadFolder(); }
    catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }

  // ---------------------------------------------------------------- upload
  startUpload(): void { this.pr = {}; this.upl = { file: null, title: '', category: '', confidentiality: 'internal', fields: {}, cfields: [], tags: '', remarks: '', department: '' }; this.applyDefaults(); }
  /** v1.70.7: the fields start with their default values (as the server would fill them) */
  private applyDefaults(): void {
    const c = (this.lk?.categories || []).find((x: any) => String(x.id) === String(this.upl.category));
    for (const f of [...(c?.fields || []), ...(this.lk?.doc_fields || [])]) {
      if (f.hidden || f.default === '' || f.default === null || f.default === undefined || this.upl.fields[f.key] !== undefined) { continue; }
      this.upl.fields[f.key] = f.field_type === 'checkbox' ? f.default === 'Yes' : f.field_type === 'multiselect' ? String(f.default).split(/,\s*/).filter(Boolean) : f.default;
    }
  }
  pickFile(ev: Event): void { const f = (ev.target as HTMLInputElement).files?.[0] || null; this.upl.file = f; if (f && !this.upl.title) { this.upl.title = f.name.replace(/\.[^.]+$/, ''); } }
  catFields(): void { const c = (this.lk?.categories || []).find((x: any) => String(x.id) === String(this.upl.category)); this.upl.cfields = c?.fields || [];
    if (c) { this.upl.confidentiality = c.default_confidentiality; } this.applyDefaults(); }
  async doUpload(): Promise<void> {
    this.pr = {}; if (!this.upl.file) { this.pr = { file: 'Choose a file.' }; return; }
    const fd = new FormData(); fd.append('file', this.upl.file); fd.append('folder', String(this.cur.id));
    ['title', 'category', 'confidentiality', 'department', 'received_date', 'effective_date', 'expiry_date', 'tags', 'remarks'].forEach(k => { if (this.upl[k]) { fd.append(k, this.upl[k]); } });
    const vals: any = {}; const files: [string, File][] = [];   // v1.70.7: a file field's file goes to the document once it is made
    Object.entries(this.upl.fields || {}).forEach(([k, v]: [string, any]) => { if (v && v.pending instanceof File) { files.push([k, v.pending]); } else { vals[k] = v; } });
    fd.append('fields', JSON.stringify(vals));
    this.busy = true;
    try { const r = await this.api.post(P + 'documents/', fd); this.upl = null;
      if (files.length) {
        const add: any = {};
        for (const [k, f] of files) { const a = await firstValueFrom(this.rec.upload('/' + P + 'documents/', String(r.id), [f], k)); add[k] = { id: a[0].id, name: a[0].name }; }
        await this.api.patch(`${P}documents/${r.id}/`, { fields: add });
      }
      this.ok(`${r.number} uploaded – version ${r.version}.` + (r.duplicate_of ? (r.duplicate_of.number ? ` The same file is already ${r.duplicate_of.number} ${r.duplicate_of.title}.` : ' The same file is already in the Document Center.') : ''));
      await this.reloadFolder(); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }

  // ---------------------------------------------------------------- document
  docTabs(): [string, string][] {
    const t: [string, string][] = [['details', 'Details'], ['versions', `Versions (${this.doc.versions.length})`]];
    if (this.doc.controlled || this.doc.approvals.length) { t.push(['approvals', 'Approvals']); }
    if (this.doc.distribution) { t.push(['distribution', 'Distribution']); }
    if (this.doc.links) { t.push(['sharing', 'Sharing']); }
    if (this.doc.activity) { t.push(['activity', 'Activity']); }
    if (this.doc.grants) { t.push(['rights', 'Rights']); }
    t.splice(1, 0, ['life', 'Expiry & retention']);   // v1.73.6
    return t;
  }
  locked(): boolean { return !!this.doc?.controlled && (!!this.doc.published || ['approved', 'pending_approval', 'under_review', 'submitted'].includes(this.doc.status)) || !this.has('edit'); }
  openable(): any { return this.doc?.published && (!this.doc.current || this.doc.published.id === this.doc.current.id || !this.has('edit')) ? this.doc.published : this.doc?.current; }
  async openDoc(id: number, keepTab = false): Promise<void> {
    this.derr = ''; this.pr = {}; this.cmp = null; this.cmpSel = []; this.newLink = '';
    try {
      this.doc = await this.api.get(`${P}documents/${id}/`);
      this.tabs = this.docTabs();   // built once per load: a new list on every check would re-create the buttons under the click
      if (!keepTab || !this.tabs.some(t => t[0] === this.dtab)) { this.dtab = 'details'; }
      this.edit = { title: this.doc.title, confidentiality: this.doc.confidentiality, received_date: this.doc.received_date, effective_date: this.doc.effective_date,
        expiry_date: this.doc.expiry_date, tags: (this.doc.tags || []).join(', '), remarks: this.doc.remarks, fields: { ...(this.doc.fields || {}) } };
      this.dist = { users: [], branches: [], departments: [], require_ack: false };
    } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  closeDoc(): void { this.doc = null; if (this.route.snapshot.queryParamMap.get('doc')) { this.router.navigate([], { queryParams: { doc: null }, queryParamsHandling: 'merge' }); } }
  private async afterDoc(t: string): Promise<void> {
    this.ok(t); const id = this.doc?.id; if (id) { await this.openDoc(id, true); }
    if (this.cur) { await this.reloadFolder(); } if (this.tab === 'trash') { await this.go('trash'); } await this.refreshInbox();
  }
  async act(id: number, action: string, extra: any = {}): Promise<void> {
    if (action === 'trash' && !await zConfirm('Delete this document? It stays in the trash for 30 days.')) { return; }
    this.busy = true; this.derr = '';
    try { await this.api.post(`${P}documents/${id}/action/`, { action, ...extra });
      const t: any = { submit: 'Sent for approval.', withdraw: 'Withdrawn.', publish: 'Published.', lock: 'Checked out – others cannot upload a version until you check it in.',
        unlock: 'Checked in.', trash: 'Deleted (in the trash for 30 days).', untrash: 'Restored.', archive: 'Archived.', obsolete: 'Made obsolete.', dispose: 'Disposed of.',
        reactivate: 'Back in force.', acknowledge: 'Thank you – your acknowledgement is recorded.', move: 'Moved.', restore: 'Restored as a new version.' };
      if (action === 'trash') { this.doc = null; this.ok(t[action]); if (this.cur) { await this.reloadFolder(); } }
      else if (action === 'untrash' && !this.doc) { this.ok(t[action]); await this.go('trash'); }
      else { await this.afterDoc(t[action] || 'Done.'); }
    } catch (x) { this.fail(x, !!this.doc); }
    this.busy = false; this.cd.markForCheck();
  }
  // ---------------------------------------------------------------- v1.73.6 renewal, legal hold, archive, retention, disposal
  private today(): string { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  retDue(): boolean { return !!this.doc?.retention_until && this.doc.retention_until <= this.today() && this.doc.status !== 'disposed'; }
  daysText(n: number, left = false): string { return n < 0 ? i18nT('{0} days ago', [-n]) : left ? i18nT('{0} days left', [n]) : String(n); }
  noExp(): string { return i18nT('No document expires within {0} days.', [this.expDays]); }
  alertText(a: any): string { return a.kind === 'escalation' ? i18nT('Escalated, {0} days before expiry', [a.days]) : a.kind === 'retention' ? i18nT('Retention review')
    : a.days === 0 ? i18nT('Expired') : i18nT('{0} days before expiry', [a.days]); }
  lkLabel(list: string, k: string): string { return (this.lk?.[list] || []).find((x: any) => x.key === k)?.label || k || '–'; }
  dispose(): void { this.pr = {}; this.dispAsk = { method: 'deleted', certificate: '', reason: '', evidence: null, early: !this.doc.retention_until || this.doc.retention_until > this.today() }; }
  async doDispose(): Promise<void> {
    if (!await zConfirm('Dispose of this document? Its files are destroyed; the register entry and the log stay. This cannot be undone.')) { return; }
    const fd = new FormData(); ['method', 'certificate', 'reason'].forEach(k => fd.append(k, this.dispAsk[k] || '')); if (this.dispAsk.evidence) { fd.append('evidence', this.dispAsk.evidence); }
    this.busy = true; this.pr = {};
    try { await this.api.post(`${P}documents/${this.doc.id}/dispose/`, fd); this.dispAsk = null; await this.afterDoc('Disposed of – the disposal register has the entry.'); }
    catch (x) { this.fail(x, true); if (!Object.keys(this.pr).length) { this.dispAsk = null; } }
    this.busy = false; this.cd.markForCheck();
  }
  async renew(): Promise<void> {
    this.pr = {}; if (!this.renewAsk.file) { this.pr = { file: 'Choose the file of the renewed document.' }; return; }
    const fd = new FormData(); fd.append('file', this.renewAsk.file);
    ['expiry_date', 'effective_date', 'title', 'remarks'].forEach(k => { if (this.renewAsk[k]) { fd.append(k, this.renewAsk[k]); } });
    this.busy = true;
    try { const r = await this.api.post(`${P}documents/${this.doc.id}/renew/`, fd); this.renewAsk = null;
      await this.afterDoc(i18nT(r.status === 'published' ? 'Renewed – {0} is in force now.' : 'Renewed – {0} waits for approval; this document stays in force until then.', [r.number])); }
    catch (x) { this.fail(x, true); if (!Object.keys(this.pr).length) { this.renewAsk = null; } }
    this.busy = false; this.cd.markForCheck();
  }
  async hold(on: boolean): Promise<void> {
    if (on) { const reason = await zAsk('Reason for the legal hold (e.g. the case or audit)'); if (!reason) { return; } await this.act(this.doc.id, 'hold', { reason }); }
    else if (await zConfirm('Release the legal hold? The document can then be disposed of by its retention rule.')) { await this.act(this.doc.id, 'release'); }
  }
  async archiveDoc(): Promise<void> {
    const location = await zAsk('Where is the paper original kept? (cabinet, box or room – leave empty when there is none)'); if (location === null) { return; }
    await this.act(this.doc.id, 'archive', { location });
  }
  async doReview(): Promise<void> {
    const r = this.reviewAsk; this.reviewAsk = null;
    if (r.decision === 'dispose') { await this.act(this.doc.id, 'review', { decision: 'dispose', note: r.note }); this.dispose(); }
    else { await this.act(this.doc.id, 'review', r); }
    if (this.tab === 'retention') { await this.go('retention'); }
  }
  async evidence(r: any): Promise<void> { try { await this.api.download(`${P}disposals/${r.id}/evidence/`, {}, r.evidence); } catch (x) { this.fail(x); } }

  // ---------------------------------------------------------------- v1.73.6 correspondence
  async loadCorr(): Promise<void> {
    try { const q: any = {}; Object.entries(this.cq).forEach(([k, v]) => { if (v) { q[k] = v === true ? 1 : v; } });
      this.letters = (await this.api.get(P + 'correspondence/', q)).letters; } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  newCorr(direction: string, extra: any = {}): void {
    this.pr = {}; this.cerr = ''; this.corrDocQ = ''; this.corrDocs = [];
    this.corr = { direction, date: this.today(), subject: '', party: '', their_reference: '', channel: 'email', confidentiality: 'internal', assigned_to: null, deadline: '',
      branch: null, department: null, document: null, remarks: '', ...extra };
  }
  private corrEdit(c: any): any {
    this.corrDocs = c.document ? [c.document] : [];
    return { ...c, approver_pick: c.approver_id ?? null, assigned_to: c.assigned_to_id, branch: c.branch_id, department: c.department_id, document: c.document?.id ?? null, deadline: c.deadline || '' };
  }
  openCorr(c: any): void { this.pr = {}; this.cerr = ''; this.corrDocQ = ''; this.corr = this.corrEdit(c); }
  approvers(): any[] { return (this.lk?.users || []).filter((u: any) => u.id !== this.lk?.me || this.lk?.dms_admin); }
  corrFixed(): boolean { return !!this.corr?.id && (!this.lk?.corr_manage || ['dispatched', 'closed', 'replied', 'pending_approval', 'approved'].includes(this.corr.status)); }
  reply(): void { const c = this.corr; this.newCorr('out', { subject: i18nT('Re: {0}', [c.subject]), party: c.party, their_reference: c.number, reply_to: { id: c.id, number: c.number }, branch: c.branch, department: c.department }); }
  async findCorrDoc(): Promise<void> {
    if (!this.corrDocQ.trim()) { return; }
    try { const r = await this.api.get(P + 'search/', { q: this.corrDocQ.trim() }); const keep = this.corrDocs.filter(d => d.id === this.corr.document);
      this.corrDocs = [...keep, ...r.documents.filter((d: any) => !keep.some(k => k.id === d.id))]; if (!this.corr.document && r.documents.length) { this.corr.document = r.documents[0].id; } }
    catch (x) { this.cerr = ZApi.err(x); }
    this.cd.markForCheck();
  }
  async saveCorr(): Promise<void> {
    const c = this.corr; this.busy = true; this.pr = {}; this.cerr = '';
    const body: any = { direction: c.direction, date: c.date, subject: c.subject, party: c.party, their_reference: c.their_reference, channel: c.channel,
      confidentiality: c.confidentiality, assigned_to: c.assigned_to, deadline: c.deadline || '', branch: c.branch, department: c.department, document: c.document, remarks: c.remarks };
    if (!c.id && c.reply_to) { body.reply_to = c.reply_to.id; }
    try { const r = c.id ? await this.api.patch(`${P}correspondence/${c.id}/`, body) : await this.api.post(P + 'correspondence/', body);
      this.corr = this.corrEdit(r); this.ok(c.id ? i18nT('Saved.') : i18nT('Registered as {0}.', [r.number])); await this.loadCorr(); }
    catch (x) { const e: any = x; this.pr = e?.error?.problems || {}; this.cerr = ZApi.err(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async corrAct(action: string): Promise<void> {
    const extra: any = {};
    if (action === 'submit') {
      if (!this.corr.approver_pick) { this.pr = { approver: 'Choose the approver.' }; this.cerr = i18nT('Choose the approver, then send it.'); this.cd.markForCheck(); return; }
      extra.approver = this.corr.approver_pick;
    }
    if (action === 'reject') { const n = await zAsk('Why is it rejected?'); if (!n) { return; } extra.note = n; }
    if (action === 'dispatch') { const t = await zAsk('Tracking or reference number (optional)', ''); if (t === null) { return; } extra.tracking = t; extra.dispatch_method = this.corr.channel; }
    if (['replied', 'close'].includes(action)) { const n = await zAsk('Note (optional)', ''); if (n === null) { return; } extra.note = n; }
    this.busy = true; this.cerr = '';
    try { const r = await this.api.post(`${P}correspondence/${this.corr.id}/action/`, { action, ...extra }); this.corr = this.corrEdit(r); this.pr = {};
      this.ok(i18nT(({ submit: 'Sent for approval.', approve: 'Approved.', reject: 'Rejected.', dispatch: 'Dispatched.', replied: 'Marked replied.', close: 'Closed.', reopen: 'Reopened.' } as any)[action] || 'Done.'));
      await this.loadCorr(); }
    catch (x) { this.cerr = ZApi.err(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async delCorr(): Promise<void> {
    if (!await zConfirm(i18nT('Delete {0}? Its number is not used again.', [this.corr.number]))) { return; }
    try { await this.api.del(`${P}correspondence/${this.corr.id}/`); this.corr = null; this.ok('Deleted.'); await this.loadCorr(); } catch (x) { this.cerr = ZApi.err(x); }
    this.cd.markForCheck();
  }
  async saveMeta(): Promise<void> {
    this.busy = true; this.derr = '';
    try { await this.api.patch(`${P}documents/${this.doc.id}/`, { ...this.edit, tags: this.splitList(this.edit.tags) }); await this.afterDoc('Details saved.'); } catch (x) { this.fail(x, true); }
    this.busy = false; this.cd.markForCheck();
  }
  async newVersion(): Promise<void> {
    if (!this.verAsk.file) { this.derr = 'Choose a file.'; return; }
    const fd = new FormData(); fd.append('file', this.verAsk.file); fd.append('note', this.verAsk.note || ''); fd.append('major', this.verAsk.major ? 'true' : 'false');
    this.busy = true;
    try { const v = await this.api.post(`${P}documents/${this.doc.id}/versions/`, fd); this.verAsk = null; this.dtab = 'versions';
      await this.afterDoc(`Version ${v.label} uploaded` + (v.state === 'published' ? ' – in force now.' : ' – a draft until it is approved.')); } catch (x) { this.verAsk = null; this.fail(x, true); }
    this.busy = false; this.cd.markForCheck();
  }
  async restore(v: any): Promise<void> { if (await zConfirm(`Make a new version from ${v.label}?`)) { await this.act(this.doc.id, 'restore', { version: v.id }); } }
  cmpPick(id: number): void { this.tick(this.cmpSel, id); if (this.cmpSel.length > 2) { this.cmpSel.shift(); } this.cmp = null; }
  async compare(): Promise<void> {
    const vs = this.doc.versions.filter((v: any) => this.cmpSel.includes(v.id)).reverse();
    try { this.cmp = await this.api.get(`${P}documents/${this.doc.id}/compare/`, { a: vs[0].id, b: vs[1].id }); } catch (x) { this.fail(x, true); }
    this.cd.markForCheck();
  }
  async file(v: any, dl: boolean): Promise<void> {
    if (dl) { try { await this.api.download(`${P}versions/${v.id}/file/`, { dl: 1 }, v.file_name); } catch (x) { this.fail(x, true); } return; }
    await this.blobOpen(`${P}versions/${v.id}/file/`, {});
  }
  private async blobOpen(path: string, q: any): Promise<void> {
    const w = window.open('', '_blank');
    try {
      const b = await firstValueFrom(this.http.get(this.api.url(path), { params: { schema: this.api.schema, ...q }, responseType: 'blob' }));
      const u = URL.createObjectURL(b); if (w) { w.location.href = u; } else { window.location.href = u; } setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (x) { if (w) { w.close(); } this.fail(x, !!this.doc); }
  }
  async decide(): Promise<void> {
    this.busy = true; this.pr = {};
    try { await this.api.post(`${P}approvals/${this.decideAsk.id}/decide/`, { decision: this.decideAsk.decision, comment: this.decideAsk.comment });
      const t = ({ approved: 'Approved.', returned: 'Returned for correction.', rejected: 'Rejected.' } as any)[this.decideAsk.decision]; this.decideAsk = null;
      if (this.doc) { await this.afterDoc(t); } else { this.ok(t); await this.refreshInbox(); } } catch (x) { this.fail(x, !!this.doc); }
    this.busy = false; this.cd.markForCheck();
  }
  async distribute(): Promise<void> {
    try { const r = await this.api.post(`${P}documents/${this.doc.id}/distribute/`, this.dist); await this.afterDoc(`Sent to ${r.sent} new recipient(s).`); } catch (x) { this.fail(x, true); }
  }
  linkUrl(token: string): string { return `${this.api.url(P + 's/' + token + '/')}?schema=${encodeURIComponent(this.api.schema)}`; }
  async makeLink(): Promise<void> {
    try { const r = await this.api.post(`${P}documents/${this.doc.id}/links/`, this.link); this.newLink = this.linkUrl(r.token); this.copy(this.newLink); const nl = this.newLink;
      await this.openDoc(this.doc.id, true); this.newLink = nl; this.ok('Link created and copied.'); } catch (x) { this.fail(x, true); }
    this.cd.markForCheck();
  }
  async revoke(l: any): Promise<void> { try { await this.api.post(`${P}links/${l.id}/revoke/`); await this.afterDoc('Link withdrawn.'); } catch (x) { this.fail(x, true); } }
  copy(t: string): void { try { navigator.clipboard?.writeText(t); } catch { /* shown on the page */ } }
  async doMove(): Promise<void> {
    const m = this.moveAsk; this.moveAsk = null;
    try {
      if (m.kind === 'doc') { await this.act(m.id, 'move', { target: m.target }); }
      else { await this.api.post(`${P}folders/${m.id}/move/`, { target: m.target }); this.ok('Folder moved.'); const t = await this.api.get(P + 'tree/');
        this.roots = t.folders; this.flat = []; this.indexFlat(this.roots, ''); await this.open(m.id); }
    } catch (x) { this.fail(x); }
  }

  // ---------------------------------------------------------------- rights
  editRights(target: any, kind: 'folder' | 'doc'): void {
    this.pr = {};
    this.rights = { kind, id: target.id, name: kind === 'doc' ? `${target.number} ${target.title}` : target.name, inherit: target.inherit !== false,
      rows: (target.grants || []).map((g: any) => ({ who: g.who, who_id: g.who_id, preset: g.preset, rights: [...g.rights] })) };
  }
  presetPick(r: any): void { const p = (this.lk?.presets || []).find((x: any) => x.key === r.preset); if (p) { r.rights = [...p.rights]; } }
  async saveRights(): Promise<void> {
    const rows = this.rights.rows.map((r: any) => r.preset === 'custom' ? { who: r.who, who_id: r.who_id, rights: r.rights } : { who: r.who, who_id: r.who_id, preset: r.preset });
    this.busy = true;
    try {
      if (this.rights.kind === 'folder') { await this.api.put(`${P}folders/${this.rights.id}/rights/`, { rows, inherit: this.rights.inherit }); this.rights = null; this.ok('Rights saved.'); await this.reloadFolder(); }
      else { await this.api.put(`${P}documents/${this.rights.id}/rights/`, { rows }); this.rights = null; await this.afterDoc('Rights saved.'); }
    } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }

  // ---------------------------------------------------------------- search
  private searchQuery(): any { const q: any = { ...this.q }; if (this.qf.key && String(this.qf.value ?? '').trim() !== '') { q['f.' + this.qf.key] = this.qf.value; } return q; }
  async search(): Promise<void> {
    this.busy = true;
    try { const r = await this.api.get(P + 'search/', this.searchQuery()); this.found = r.documents; this.foundLinked = r.linked || []; } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async exportFound(): Promise<void> { try { await this.api.download(P + 'search/', { ...this.searchQuery(), export: 'xlsx' }, 'documents.xlsx'); } catch (x) { this.fail(x); } }
  /** fields to search by: those of every document, then the chosen category's (or every category's) own fields */
  searchDefs(): any[] {
    const out: any[] = []; const seen = new Set<string>();
    const add = (f: any) => { if (!f.hidden && !seen.has(f.key) && visibleOn(f.rules, 'list') !== false) { seen.add(f.key); out.push(dmsToDesign(f)); } };
    (this.lk?.doc_fields || []).forEach(add);
    (this.lk?.categories || []).filter((c: any) => !this.q.category || String(c.id) === String(this.q.category)).forEach((c: any) => (c.fields || []).forEach(add));
    return out.filter(f => f.field_type !== 'file');
  }
  // v1.105.1 (the Documents full test): the field lists are made afresh on every check – without trackBy the options were rebuilt and
  // the chosen field jumped back to "Any", so a search by a field could not be made
  trackKey = (_: number, f: any) => f.key;
  trackV = (_: number, o: any) => o.v;
  qfDef(): any { return this.qf.key ? this.searchDefs().find(f => f.key === this.qf.key) : null; }
  qfOptions(): { v: string; l: string }[] { const f = this.qfDef(); return f?.field_type === 'checkbox' ? [{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }] : (f?.options || []).map((o: string) => ({ v: o, l: o })); }
  qfType(): string { const t = this.qfDef()?.field_type; return ({ date: 'date', time: 'time', integer: 'number', decimal: 'number', currency: 'number', percent: 'number', rating: 'number' } as any)[t] || 'text'; }
  fieldText(f: any, v: any): string {
    if (v === null || v === undefined || v === '') { return ''; }
    if (typeof v === 'boolean') { return v ? 'Yes' : 'No'; }
    if (Array.isArray(v)) { return v.join(', '); }
    if (typeof v === 'object') { return f.field_type === 'file' ? v.name : [v.code, v.name].filter(Boolean).join(' – '); }
    if (f.field_type === 'date') { return this.dmy(String(v)); }
    return String(v);
  }

  // ---------------------------------------------------------------- v1.70.7 fields (form designer)
  typeName(t: string): string { return ({ text: 'Text', textarea: 'Long text', integer: 'Whole number', decimal: 'Decimal number', currency: 'Amount', percent: 'Percentage', date: 'Date',
    datetime: 'Date and time', time: 'Time', checkbox: 'Yes / No', dropdown: 'Dropdown', multiselect: 'Multi-select', radio: 'Radio buttons', email: 'E-mail', phone: 'Phone',
    url: 'Web link', file: 'File', employee: 'Employee', rating: 'Rating', color: 'Colour' } as any)[t] || t; }
  wideType(f: any): boolean { return f.field_type === 'textarea' || f.field_type === 'multiselect'; }
  private byLabel(defs: any[], vals: any): Record<string, any> { const o: any = {}; defs.forEach(f => o[f.label] = vals?.[f.key]); return o; }
  private shownDefs(defs: any[], vals: any, where: string): any[] {
    const v = this.byLabel(defs, vals);
    return defs.filter(f => !f.hidden && visibleOn(f.rules, where) !== false && showIfOk(f.rules, v)).map(dmsToDesign);
  }
  uplDefs(): any[] {
    const c = (this.lk?.categories || []).find((x: any) => String(x.id) === String(this.upl?.category));
    return this.shownDefs([...(c?.fields || []), ...(this.lk?.doc_fields || [])], this.upl?.fields, 'create');
  }
  docDefs(): any[] { return this.shownDefs(this.doc?.field_defs || [], this.edit?.fields, 'view'); }
  docGroups(): { section: string; fields: any[] }[] {
    const out: { section: string; fields: any[] }[] = [];
    for (const f of this.docDefs()) { const s = (f.section || '').trim(); let g = out.find(x => x.section === s); if (!g) { g = { section: s, fields: [] }; out.push(g); } g.fields.push(f); }
    return out;
  }
  folderDefs(): any[] { return this.shownDefs(this.cur?.field_defs || [], this.fvals, 'view'); }
  /** file fields keep the file as the document's / folder's attachment */
  docUpload(f: any): ((file: File) => Promise<{ id: number; name: string }>) | undefined {
    if (f.field_type !== 'file' || !this.doc) { return undefined; }
    const id = String(this.doc.id);
    return async (file: File) => { const r = await firstValueFrom(this.rec.upload('/' + P + 'documents/', id, [file], f.key)); return { id: r[0].id, name: r[0].name }; };
  }
  folderUpload(f: any): ((file: File) => Promise<{ id: number; name: string }>) | undefined {
    if (f.field_type !== 'file' || !this.cur) { return undefined; }
    const id = String(this.cur.id);
    return async (file: File) => { const r = await firstValueFrom(this.rec.upload('/' + P + 'folders/', id, [file], f.key)); return { id: r[0].id, name: r[0].name }; };
  }
  async saveFolderFields(): Promise<void> {
    this.busy = true; this.pr = {};
    try { const r = await this.api.patch(`${P}folders/${this.cur.id}/`, { fields: this.fvals }); this.fvals = { ...(r.fields || {}) }; this.ok('Folder details saved.'); await this.reloadFolder(); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  openDesigner(scope: 'document' | 'folder', newField = false): void { this.designer = { kind: scope, adapter: dmsFieldAdapter(this.api, scope), newField }; }
  /** the document's category fields, saved to the category when the designer closes */
  openCatDesigner(): void {
    const c = (this.lk?.categories || []).find((x: any) => x.id === this.doc?.category_id);
    if (!c) { return; }
    const holder = { id: c.id, name: c.name, fields: JSON.parse(JSON.stringify(c.fields || [])) };
    this.designer = { kind: 'catdoc', adapter: dmsCategoryAdapter(holder), newField: false, holder };
  }
  designCat(): void { this.cat.fields = this.cat.fields || []; this.designer = { kind: 'cat', adapter: dmsCategoryAdapter(this.cat), newField: !this.cat.fields.length }; }
  async designerClosed(changed: boolean): Promise<void> {
    const d = this.designer; this.designer = null;
    if (!d || !changed) { this.cd.markForCheck(); return; }
    try {
      if (d.kind === 'catdoc') {
        await this.api.patch(`${P}categories/${d.holder.id}/`, { fields: d.holder.fields.map((f: any) => { const { _id, ...rest } = f; return rest; }) });
        this.ok('Category fields saved.');
      }
      if (d.kind !== 'cat') {
        this.lk = await this.api.get(P + 'lookups/');
        if (this.doc) { await this.openDoc(this.doc.id, true); }
        if (this.cur) { await this.reloadFolder(); }
        if (this.tab === 'settings') { await this.loadSettings(); }
      }
    } catch (x) { this.fail(x, !!this.doc); }
    this.cd.markForCheck();
  }

  // ---------------------------------------------------------------- settings
  // v1.73.10 DMS phase 5: search in words, OCR
  sq = ''; sqAi = false; smartRes: any = null; ocr: any = null;
  packs: any[] | null = null; packKey = 'general'; packOpen: any = null; packsMay = false;   // v1.73.11 DMS phase 6
  async smart(): Promise<void> {
    if (!this.sq.trim()) { return; }
    this.busy = true;
    try { this.smartRes = await this.api.get(P + 'smart-search/', { q: this.sq, ai: this.sqAi ? 1 : '' }); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  understoodText(): string {
    const u = this.smartRes?.understood || {}; const parts: string[] = [];
    if (u.categories?.length) { parts.push('category ' + u.categories.join(', ')); }
    if (u.employees?.length) { parts.push('employee ' + u.employees.join(', ')); }
    if (u.expired) { parts.push('expired'); } if (u.expiring) { parts.push('expiring in 90 days'); } if (u.draft) { parts.push('not yet in force'); }
    if (u.year) { parts.push('year ' + u.year); } if (u.words?.length) { parts.push('words: ' + u.words.join(' ')); }
    return `${this.smartRes.count} found` + (parts.length ? ' – ' + parts.join(' · ') : '');
  }
  textLabel(v: any): string {
    return ({ text: 'Text from the file', ocr: 'Text read from the scan', none: 'No readable text' } as any)[v.text_source] || (v.readable ? 'Text from the file' : 'Text not read yet');
  }
  async readAgain(v: any): Promise<void> {
    this.busy = true;
    try { const r = await this.api.post(P + 'ocr/', { version: v.id }); this.ok(r.text_source === 'ocr' ? `Read: ${r.chars} characters.` : r.text_source === 'text' ? 'The file has its own text.' : 'No readable text found.');
      const id = this.doc?.id; if (id) { await this.openDoc(id, true); } } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async runOcr(): Promise<void> {
    this.busy = true;
    try { this.ocr = await this.api.post(P + 'ocr/', { limit: 100 }); this.ok('Read.'); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  packOf(k: string): any { return (this.packs || []).find(p => p.key === k) || null; }
  loadPacks(): void {
    this.api.get(P + 'industry-packs/').then(r => { this.packs = r.packs; this.packsMay = r.may_install;
      if (!this.packOf(this.packKey) && this.packs?.length) { this.packKey = this.packs[0].key; } this.cd.markForCheck(); }).catch(() => { this.packs = null; });
  }
  async installPack(p: any): Promise<void> {
    if (!await zConfirm(`Install "${p.label}"? Only what the company does not have yet is added.`)) { return; }
    this.busy = true;
    try { const r = await this.api.post(P + 'industry-packs/', { pack: p.key }); this.ok(r.message); await this.loadSettings(); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async loadSettings(): Promise<void> {
    this.loadPacks();
    this.api.get(P + 'ocr/').then(r => { this.ocr = r; this.cd.markForCheck(); }).catch(() => { this.ocr = null; });
    const [cats, wfs] = await Promise.all([this.api.get(P + 'categories/', { all: 1 }), this.api.get(P + 'workflows/')]);
    this.cats = cats; this.wfs = wfs; this.cd.markForCheck();
    if (this.lk) { this.lk.categories = (cats as any[]).filter(c => c.active); }   // the upload form offers the new categories at once
  }
  editCat(c: any): void { this.pr = {}; this.cat = c ? JSON.parse(JSON.stringify(c)) : { name: '', code: '', number_pattern: '{dept}-{cat}-{yyyy}-{seq:4}', number_reset: 'yearly',
    workflow: null, default_confidentiality: 'internal', retention_years: 0, expiry_required: false, active: true, description: '', fields: [],
    alert_days: this.lk?.alert_days || [90, 60, 30, 15, 7], renewal_owner: 'owner', renewal_user_id: null, escalate_days: 7, escalate_user_id: null, retention_start: 'effective', retention_action: 'review' };
    // v1.73.6 expiry reminders, renewal owner, escalation
    this.cat.alert_days_text = (this.cat.alert_days || []).join(', '); this.cat.renewal_user = this.cat.renewal_user_id ?? null; this.cat.escalate_user = this.cat.escalate_user_id ?? null; }
  async saveCat(): Promise<void> {
    this.busy = true; this.pr = {};
    const body = { ...this.cat, alert_days: this.cat.alert_days_text, fields: (this.cat.fields || []).filter((f: any) => f.label).map((f: any) => { const { _id, ...rest } = f; return rest; }) };
    try { if (this.cat.id) { await this.api.patch(`${P}categories/${this.cat.id}/`, body); } else { await this.api.post(P + 'categories/', body); }
      this.cat = null; this.ok('Category saved.'); await this.loadSettings(); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async delCat(): Promise<void> {
    if (!await zConfirm('Delete this category? With documents it is only made inactive.')) { return; }
    try { await this.api.del(`${P}categories/${this.cat.id}/`); this.cat = null; this.ok('Category deleted.'); await this.loadSettings(); } catch (x) { this.fail(x); }
  }
  editWf(w: any): void { this.pr = {}; this.wf = w ? JSON.parse(JSON.stringify(w)) : { name: '', stages: [{ name: 'Approval', kind: 'approve', users: [], groups: [], role: '', mode: 'any', due_days: 3 }] }; }
  async saveWf(): Promise<void> {
    this.busy = true; this.pr = {};
    try { if (this.wf.id) { await this.api.patch(`${P}workflows/${this.wf.id}/`, this.wf); } else { await this.api.post(P + 'workflows/', this.wf); }
      this.wf = null; this.ok('Workflow saved.'); await this.loadSettings(); } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async delWf(): Promise<void> {
    if (!await zConfirm('Delete this workflow?')) { return; }
    try { await this.api.del(`${P}workflows/${this.wf.id}/`); this.wf = null; this.ok('Workflow deleted.'); await this.loadSettings(); } catch (x) { this.fail(x); }
  }
}
