// v1.73.9 – Document Center phase 4: Checklists, Upload requests (the external portal), Templates & forms, Signatures.
// One component for the four tabs of the Document Center (part = the tab); API zeo-apps/dms/… (ZeoDocs/phase4_views.py).
import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, Output, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ZApi } from '../shared-ui/z-api';
import { zAsk, zConfirm } from '../shared-ui/z-confirm';

const P = 'zeo-apps/dms/';
type Part = 'checklists' | 'requests' | 'templates' | 'signatures' | 'none';

@Component({
  selector: 'z-dms-p4',
  standalone: true,
  imports: [CommonModule, FormsModule],
  // v1.105.1 (the Documents full test): the page's buttons, tables and windows (ex-btn, ex-modal, hs-table …) – this part of the page
  // had none of them (its styles stay inside the Document Center component), so its buttons and windows showed unstyled
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css'],
  styles: [`
    /* v1.105.1 (the Documents full test): the windows open below the top bar – on a lower screen the document panel reached the top
       and its × sat under the bar (the page sits under the bar's layer), so it could not be closed */
    .ex-back { padding-top: 76px; } .ex-modal { max-height: calc(100dvh - 88px); padding: 16px 20px; overflow: auto; }
    .p4-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px 14px; }
    .p4-grid label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: #6b7185; }
    .p4-grid label.wide { grid-column: 1 / -1; }
    .p4-in { border: 1px solid #dcdfea; border-radius: 8px; padding: 7px 9px; font: inherit; font-size: 13px; color: #1d2033; background: #fff; }
    textarea.p4-in { min-height: 70px; } textarea.p4-body { min-height: 260px; font-family: ui-monospace, Menlo, monospace; font-size: 12.5px; }
    .p4-err { color: #b42318; font-size: 12px; font-weight: 500; }
    .p4-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 4px 0; }
    .p4-acts { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 12px; }
    .p4-st { display: inline-block; font-size: 11.5px; font-weight: 600; padding: 2px 8px; border-radius: 10px; background: #eef0f4; color: #3b3f55; }
    .p4-st.ok { background: #e6f5ec; color: #16794a; } .p4-st.bad { background: #fdecea; color: #b42318; } .p4-st.warn { background: #fff4dc; color: #9a6200; }
    .p4-link { font-family: ui-monospace, Menlo, monospace; font-size: 11.5px; word-break: break-all; background: #f6f7fb; border-radius: 6px; padding: 4px 6px; }
    .p4-prev { border: 1px solid #e3e5ef; border-radius: 10px; padding: 14px 18px; background: #fff; max-height: 420px; overflow: auto; }
    canvas.p4-sig { border: 1px dashed #9fa6c0; border-radius: 8px; width: 100%; height: 150px; touch-action: none; background: #fff; }
    .p4-sub { display: flex; gap: 4px; margin-bottom: 10px; flex-wrap: wrap; }
    .p4-sub button { border: 1px solid #dcdfea; background: #fff; border-radius: 16px; padding: 4px 12px; font: inherit; font-size: 12.5px; cursor: pointer; }
    .p4-sub button.on { background: #ecebff; border-color: #c7c3fb; color: #3b33a8; font-weight: 600; }
    @media (max-width: 900px) { .p4-grid { grid-template-columns: minmax(0, 1fr); } }
  `],
  template: `
<p class="p4-err" *ngIf="err" role="alert" data-p4-err>{{ err }}</p>
<p class="z26-pill ok" *ngIf="msg" role="status" data-p4-msg style="display:inline-block;margin:0 0 8px">{{ msg }}</p>

<!-- ======================= CHECKLISTS ======================= -->
<div *ngIf="part === 'checklists'" data-p4-checklists>
  <div class="p4-sub">
    <button type="button" [class.on]="sub === 'gaps'" (click)="sub = 'gaps'; loadGaps()" data-p4-sub="gaps">Missing documents</button>
    <button type="button" [class.on]="sub === 'lists'" (click)="sub = 'lists'" data-p4-sub="lists">Checklists</button>
  </div>
  <div class="ex-panel" *ngIf="sub === 'gaps'">
    <h3 class="ex-h">Missing documents</h3>
    <p class="hs-muted" style="font-size:12px">Records whose required documents are missing, expired or still to review. Ask for them through an upload link – the person uploads straight into the record's folder.</p>
    <div class="p4-acts"><select class="p4-in" [(ngModel)]="gapProvider" (change)="loadGaps()" aria-label="Record Type" data-p4-gapprov><option *ngFor="let p of providers" [value]="p.key">{{ p.label }}</option></select></div>
    <p class="hs-muted" *ngIf="gaps && !gaps.length" data-p4-nogaps>Nothing is missing.</p>
    <table class="hs-table z26-tbl" zPlain *ngIf="gaps?.length" data-p4-gaps>
      <tr><th>Record</th><th>Checklist</th><th>Complete</th><th>Missing</th><th></th></tr>
      <tr *ngFor="let g of gaps" [attr.data-p4-gap]="g.record"><td>{{ g.record }}</td><td>{{ g.checklist.name }}</td><td class="num">{{ g.percent }}%</td>
        <td><span *ngFor="let m of g.missing" class="p4-st" [ngClass]="m.state === 'to_review' ? 'warn' : 'bad'" style="margin:1px 3px">{{ m.label }} · {{ stateLabel(m.state) }}</span></td>
        <td><button type="button" class="ex-btn" *ngIf="g.folder" (click)="askFor(g)" data-p4-askfor>Ask for them</button></td></tr>
    </table>
  </div>
  <div class="ex-panel" *ngIf="sub === 'lists'">
    <h3 class="ex-h">Checklists</h3>
    <p class="hs-muted" style="font-size:12px">The documents each kind of record must have – one document category per item. A record's folder shows its checklist; Missing documents lists the gaps.</p>
    <div class="p4-acts" *ngIf="lk?.dms_admin"><button type="button" class="ex-btn primary" (click)="editCl(null)" data-p4-newcl>New checklist</button></div>
    <table class="hs-table z26-tbl" zPlain *ngIf="lists.length">
      <tr><th>Name</th><th>For</th><th>Documents</th><th>Active</th><th></th></tr>
      <tr *ngFor="let c of lists" [attr.data-p4-cl]="c.name"><td>{{ c.name }}</td><td>{{ c.provider_label }}</td>
        <td>{{ itemsText(c) }}</td><td>{{ c.active ? 'Yes' : 'No' }}</td>
        <td><button type="button" class="ex-btn" *ngIf="lk?.dms_admin" (click)="editCl(c)">Edit</button>
          <button type="button" class="ex-btn" *ngIf="lk?.dms_admin" (click)="delCl(c)">Delete</button></td></tr>
    </table>
    <p class="hs-muted" *ngIf="!lists.length">No checklists yet.</p>
  </div>
</div>

<!-- ======================= UPLOAD REQUESTS ======================= -->
<div *ngIf="part === 'requests'" data-p4-requests>
  <div class="ex-panel" *ngIf="reqs">
    <h3 class="ex-h">Waiting for review <span class="hs-muted">({{ reqs.to_review.length }})</span></h3>
    <p class="hs-muted" style="font-size:12px">Documents sent through an upload link count only once accepted.</p>
    <table class="hs-table z26-tbl" zPlain *ngIf="reqs.to_review.length">
      <tr><th>Document</th><th>Folder</th><th>File</th><th></th></tr>
      <tr *ngFor="let d of reqs.to_review" [attr.data-p4-review]="d.title"><td><a href="javascript:void(0)" (click)="openDoc.emit(d.id)">{{ d.number }} {{ d.title }}</a></td>
        <td class="hs-muted">{{ d.folder_path }}</td><td>{{ d.file_name }}</td>
        <td><button type="button" class="ex-btn primary" (click)="review(d, true)" data-p4-accept>Accept</button>
          <button type="button" class="ex-btn" (click)="review(d, false)" data-p4-reject>Reject</button></td></tr>
    </table>
    <p class="hs-muted" *ngIf="!reqs.to_review.length">Nothing to review.</p>
  </div>
  <div class="ex-panel" *ngIf="reqs">
    <h3 class="ex-h">Upload links</h3>
    <p class="hs-muted" style="font-size:12px">A link someone outside the company opens to upload the documents you ask for – no account needed. Open a record's folder and choose "Ask for documents", or ask from Checklists › Missing documents.</p>
    <table class="hs-table z26-tbl" zPlain *ngIf="reqs.requests.length">
      <tr><th>For</th><th>Folder</th><th>Documents</th><th>State</th><th>Until</th><th>Link</th><th></th></tr>
      <tr *ngFor="let r of reqs.requests" [attr.data-p4-req]="r.recipient_name"><td>{{ r.recipient_name }}<div class="hs-muted" style="font-size:12px">{{ r.recipient_email }}</div></td>
        <td class="hs-muted">{{ r.folder_path }}</td>
        <td><span *ngFor="let i of r.items" class="p4-st" [class.ok]="got(r, i.key)" style="margin:1px 3px">{{ i.label }}</span></td>
        <td><span class="p4-st" [ngClass]="r.state === 'completed' ? 'ok' : r.state === 'open' ? '' : 'bad'">{{ reqState(r.state) }}</span></td>
        <td class="num">{{ dmy(r.expires_at) }}</td>
        <td><div class="p4-link" *ngIf="r.state === 'open'" [attr.data-p4-link]="r.recipient_name">{{ full(r.link) }}</div>
          <button type="button" class="ex-btn" *ngIf="r.state === 'open'" (click)="copy(full(r.link))">Copy</button></td>
        <td><button type="button" class="ex-btn" *ngIf="r.state === 'open'" (click)="revoke(r)" data-p4-revoke>Withdraw</button></td></tr>
    </table>
    <p class="hs-muted" *ngIf="!reqs.requests.length">No upload links yet.</p>
  </div>
</div>

<!-- ======================= TEMPLATES ======================= -->
<div *ngIf="part === 'templates'" data-p4-templates>
  <div class="ex-panel">
    <h3 class="ex-h">Templates and forms</h3>
    <p class="hs-muted" style="font-size:12px">Controlled templates: a letter, a certificate or a form with merge fields ({{ '{' }}{{ '{' }} employee.name {{ '}' }}{{ '}' }}) and questions to fill in. Only the published version makes documents – a PDF saved in the record's folder; changes wait until published again and every version is kept.</p>
    <div class="p4-acts" *ngIf="lk?.dms_admin"><button type="button" class="ex-btn primary" (click)="editTpl(null)" data-p4-newtpl>New template</button></div>
    <table class="hs-table z26-tbl" zPlain *ngIf="tpls.length">
      <tr><th>Name</th><th>For</th><th>Category</th><th>Version</th><th>State</th><th></th></tr>
      <tr *ngFor="let t of tpls" [attr.data-p4-tpl]="t.name"><td>{{ t.name }}</td><td>{{ provLabel(t.provider) }}</td><td>{{ t.category_name || '–' }}</td>
        <td class="num">{{ t.version || '–' }}</td>
        <td><span class="p4-st" [ngClass]="t.state === 'published' ? 'ok' : t.state === 'retired' ? 'bad' : ''">{{ t.state === 'published' ? 'Published' : t.state === 'retired' ? 'Retired' : 'Draft' }}</span>
          <span class="p4-st warn" *ngIf="t.changed" style="margin-inline-start:4px">changes not published</span></td>
        <td><button type="button" class="ex-btn primary" *ngIf="t.state === 'published'" (click)="startGen(t)" [attr.data-p4-make]="t.name">Make a document</button>
          <button type="button" class="ex-btn" *ngIf="lk?.dms_admin" (click)="editTpl(t)">Edit</button>
          <button type="button" class="ex-btn" *ngIf="lk?.dms_admin && t.state !== 'published' || lk?.dms_admin && t.changed" (click)="tplAct(t, 'publish')" [attr.data-p4-publish]="t.name">Publish</button></td></tr>
    </table>
    <p class="hs-muted" *ngIf="!tpls.length">No templates yet.</p>
  </div>
</div>

<!-- ======================= SIGNATURES ======================= -->
<div *ngIf="part === 'signatures'" data-p4-signatures>
  <div class="ex-panel" *ngIf="sigs">
    <h3 class="ex-h">Waiting for my signature <span class="hs-muted">({{ sigs.to_sign.length }})</span></h3>
    <table class="hs-table z26-tbl" zPlain *ngIf="sigs.to_sign.length">
      <tr><th>Document</th><th>Message</th><th></th></tr>
      <tr *ngFor="let s of sigs.to_sign" [attr.data-p4-tosign]="s.document.title"><td>{{ s.document.number }} {{ s.document.title }}</td><td class="hs-muted">{{ s.message || '–' }}</td>
        <td><button type="button" class="ex-btn primary" (click)="startSign(s)" data-p4-sign>Sign</button></td></tr>
    </table>
    <p class="hs-muted" *ngIf="!sigs.to_sign.length">Nothing to sign.</p>
  </div>
  <div class="ex-panel" *ngIf="sigs">
    <h3 class="ex-h">Signature requests</h3>
    <p class="hs-muted" style="font-size:12px">Send a document for signature from its panel (Ask for signatures). Signers inside the company sign here; signers outside get a link. When everyone has signed, the signed copy with its signature certificate becomes a new version.</p>
    <div class="p4-acts"><button type="button" class="ex-btn" (click)="startVerify()" data-p4-verify>Verify a file</button></div>
    <table class="hs-table z26-tbl" zPlain *ngIf="sigs.requests.length">
      <tr><th>Document</th><th>Signers</th><th>State</th><th>Sent</th><th></th></tr>
      <tr *ngFor="let r of sigs.requests" [attr.data-p4-sr]="r.document.title"><td><a href="javascript:void(0)" (click)="openDoc.emit(r.document.id)">{{ r.document.number }} {{ r.document.title }}</a>
          <div class="hs-muted" style="font-size:12px">Version {{ r.version }}<span *ngIf="r.signed_version"> → signed {{ r.signed_version }}</span></div></td>
        <td><div *ngFor="let s of r.signers" class="p4-row" style="margin:2px 0"><span class="p4-st" [ngClass]="s.state === 'signed' ? 'ok' : s.state === 'declined' ? 'bad' : s.state === 'pending' ? 'warn' : ''">{{ s.order }}. {{ s.name }} · {{ signerState(s.state) }}</span>
          <span class="p4-link" *ngIf="s.link && s.state === 'pending' && r.state === 'out'" [attr.data-p4-slink]="s.name">{{ full(s.link) }}</span>
          <button type="button" class="ex-btn" *ngIf="s.link && s.state === 'pending' && r.state === 'out'" (click)="copy(full(s.link))">Copy</button></div></td>
        <td><span class="p4-st" [ngClass]="r.state === 'completed' ? 'ok' : r.state === 'out' ? 'warn' : 'bad'">{{ srState(r.state) }}</span></td>
        <td class="num">{{ dmy(r.created_at) }}</td>
        <td><button type="button" class="ex-btn" *ngIf="r.mine && r.state === 'out'" (click)="cancelSr(r)" data-p4-cancelsr>Cancel</button></td></tr>
    </table>
    <p class="hs-muted" *ngIf="!sigs.requests.length">No signature requests yet.</p>
  </div>
</div>

<!-- ======================= dialogs ======================= -->
<div class="ex-back" *ngIf="cl" (click)="cl = null"><div data-zr-off class="ex-modal" style="width:min(820px,100%)" (click)="$event.stopPropagation()" data-p4-clform>
  <h3 class="ex-h">{{ cl.id ? 'Edit checklist' : 'New checklist' }}</h3>
  <div class="p4-grid">
    <label>Name<input class="p4-in" [(ngModel)]="cl.name" data-p4-f="clname"><span class="p4-err">{{ pr['name'] }}</span></label>
    <label>For<select class="p4-in" [(ngModel)]="cl.provider" data-p4-f="clprov"><option *ngFor="let p of providers" [value]="p.key">{{ p.label }}</option></select></label>
    <label class="wide">Description<input class="p4-in" [(ngModel)]="cl.description"></label>
  </div>
  <h4 style="margin:12px 0 4px;font-size:13px">Documents</h4><span class="p4-err">{{ pr['items'] }}</span>
  <div *ngFor="let it of cl.items; let i = index" class="p4-row" [attr.data-p4-clitem]="i">
    <input class="p4-in" [(ngModel)]="it.label" placeholder="e.g. Passport" style="flex:1;min-width:160px">
    <select class="p4-in" [(ngModel)]="it.category_id" style="min-width:180px"><option [ngValue]="null">Category</option><option *ngFor="let c of lk?.categories" [ngValue]="c.id">{{ c.name }}</option></select>
    <label style="font-size:12.5px;display:flex;gap:4px;align-items:center"><input type="checkbox" [(ngModel)]="it.required"> required</label>
    <label style="font-size:12.5px;display:flex;gap:4px;align-items:center"><input type="checkbox" [(ngModel)]="it.needs_expiry"> needs an expiry date</label>
    <button type="button" class="ex-btn" (click)="cl.items.splice(i, 1)">Remove</button><span class="p4-err">{{ pr['items.' + i] }}</span>
  </div>
  <button type="button" class="ex-btn" (click)="cl.items.push({ label: '', category_id: null, required: true, needs_expiry: false })" data-p4-additem>+ Add a document</button>
  <label style="display:flex;gap:6px;align-items:center;margin-top:10px;font-size:13px"><input type="checkbox" [(ngModel)]="cl.active"> Active</label>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="cl = null">Cancel</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="saveCl()" data-p4-savecl>Save</button></div>
</div></div>

<div class="ex-back" *ngIf="ask" (click)="ask = null"><div data-zr-off class="ex-modal" style="width:min(720px,100%)" (click)="$event.stopPropagation()" data-p4-askform>
  <h3 class="ex-h">Ask for documents</h3>
  <p class="hs-muted" style="font-size:12px">{{ ask.folder_path }} – the person gets a link (no account) and uploads into this folder; each file waits for your review.</p>
  <div class="p4-grid">
    <label>Name of the person<input class="p4-in" [(ngModel)]="ask.recipient_name" data-p4-f="rname"><span class="p4-err">{{ pr['recipient_name'] }}</span></label>
    <label>E-mail (optional)<input class="p4-in" [(ngModel)]="ask.recipient_email" data-p4-f="remail"><span class="p4-err">{{ pr['recipient_email'] }}</span></label>
    <label>The link works for (days)<input class="p4-in" type="number" min="1" max="90" [(ngModel)]="ask.days"><span class="p4-err">{{ pr['days'] }}</span></label>
    <label class="wide">Message<textarea class="p4-in" [(ngModel)]="ask.message"></textarea></label>
  </div>
  <h4 style="margin:12px 0 4px;font-size:13px">Documents asked for</h4><span class="p4-err">{{ pr['items'] }}</span>
  <div *ngFor="let it of ask.items; let i = index" class="p4-row" [attr.data-p4-askitem]="i">
    <input class="p4-in" [(ngModel)]="it.label" placeholder="e.g. Passport copy" style="flex:1;min-width:160px">
    <select class="p4-in" [(ngModel)]="it.category_id" style="min-width:180px"><option [ngValue]="null">Category (optional)</option><option *ngFor="let c of lk?.categories" [ngValue]="c.id">{{ c.name }}</option></select>
    <button type="button" class="ex-btn" (click)="ask.items.splice(i, 1)">Remove</button>
  </div>
  <button type="button" class="ex-btn" (click)="ask.items.push({ label: '', category_id: null })" data-p4-askadd>+ Add a document</button>
  <div *ngIf="made" class="ex-panel" style="margin-top:10px" data-p4-made><b>Link made</b> – send it to {{ made.recipient_name }}:<div class="p4-link" style="margin-top:4px">{{ full(made.link) }}</div>
    <button type="button" class="ex-btn" style="margin-top:6px" (click)="copy(full(made.link))">Copy</button></div>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="ask = null">{{ made ? 'Close' : 'Cancel' }}</button>
    <button type="button" class="ex-btn primary" *ngIf="!made" [disabled]="busy" (click)="sendAsk()" data-p4-sendask>Make the link</button></div>
</div></div>

<div class="ex-back" *ngIf="tpl" (click)="tpl = null"><div data-zr-off class="ex-modal" style="width:min(980px,100%)" (click)="$event.stopPropagation()" data-p4-tplform>
  <h3 class="ex-h">{{ tpl.id ? 'Edit template' : 'New template' }}</h3>
  <div class="p4-grid">
    <label>Name<input class="p4-in" [(ngModel)]="tpl.name" data-p4-f="tname"><span class="p4-err">{{ pr['name'] }}</span></label>
    <label>Made for<select class="p4-in" [(ngModel)]="tpl.provider" data-p4-f="tprov"><option value="">No record (your own folder)</option><option *ngFor="let p of providers" [value]="p.key">{{ p.label }}</option></select></label>
    <label>Category of the documents made<select class="p4-in" [(ngModel)]="tpl.category"><option [ngValue]="null">None</option><option *ngFor="let c of lk?.categories" [ngValue]="c.id">{{ c.name }}</option></select><span class="p4-err">{{ pr['category'] }}</span></label>
    <label>Merge fields<span class="hs-muted" style="font-weight:400;font-size:12px">{{ fieldsText() }}</span></label>
    <label class="wide">Text (HTML)<textarea class="p4-in p4-body" [(ngModel)]="tpl.body" data-p4-f="tbody"></textarea><span class="p4-err">{{ pr['body'] }}</span></label>
  </div>
  <h4 style="margin:12px 0 4px;font-size:13px">Questions to fill in (use as {{ '{' }}{{ '{' }} answer.key {{ '}' }}{{ '}' }})</h4>
  <div *ngFor="let q of tpl.questions; let i = index" class="p4-row" [attr.data-p4-q]="i">
    <input class="p4-in" [(ngModel)]="q.key" placeholder="key" style="width:110px"><input class="p4-in" [(ngModel)]="q.label" placeholder="Question" style="flex:1;min-width:160px">
    <select class="p4-in" [(ngModel)]="q.field_type"><option value="text">Text</option><option value="textarea">Long text</option><option value="number">Number</option><option value="date">Date</option><option value="select">List</option></select>
    <input class="p4-in" *ngIf="q.field_type === 'select'" [(ngModel)]="q.optionsText" placeholder="Options, comma between" style="min-width:160px">
    <label style="font-size:12.5px;display:flex;gap:4px;align-items:center"><input type="checkbox" [(ngModel)]="q.required"> required</label>
    <button type="button" class="ex-btn" (click)="tpl.questions.splice(i, 1)">Remove</button><span class="p4-err">{{ pr['questions.' + i] }}</span>
  </div>
  <button type="button" class="ex-btn" (click)="tpl.questions.push({ key: '', label: '', field_type: 'text', required: false, optionsText: '' })" data-p4-addq>+ Add a question</button>
  <div *ngIf="previewHtml" style="margin-top:10px"><h4 style="margin:0 0 4px;font-size:13px">Preview</h4><div class="p4-prev" [innerHTML]="previewHtml" data-p4-preview></div></div>
  <div *ngIf="tpl.history?.length" class="hs-muted" style="font-size:12px;margin-top:8px">Published versions: <span *ngFor="let h of tpl.history">{{ h.version }} ({{ dmy(h.published_at) }}, {{ h.published_by }}) </span></div>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="tpl = null">Cancel</button>
    <button type="button" class="ex-btn" *ngIf="tpl.id" (click)="preview()" data-p4-previewbtn>Preview</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="saveTpl()" data-p4-savetpl>Save</button></div>
</div></div>

<div class="ex-back" *ngIf="gen" (click)="gen = null"><div data-zr-off class="ex-modal" style="width:min(720px,100%)" (click)="$event.stopPropagation()" data-p4-genform>
  <h3 class="ex-h">Make a document – {{ gen.t.name }} (version {{ gen.t.version }})</h3>
  <div class="p4-grid">
    <label class="wide" *ngIf="gen.t.provider">{{ provLabel(gen.t.provider) }}<span class="p4-row"><input class="p4-in" [(ngModel)]="gen.q" (input)="findRecords()" placeholder="Search" style="flex:1" data-p4-f="gq">
      <select class="p4-in" [(ngModel)]="gen.record" style="flex:2" data-p4-f="grec"><option [ngValue]="null">Choose</option><option *ngFor="let r of gen.records" [ngValue]="r.id">{{ r.name }}</option></select></span>
      <span class="p4-err">{{ pr['record'] }}</span></label>
    <label class="wide">Title<input class="p4-in" [(ngModel)]="gen.title" [placeholder]="gen.t.name"></label>
    <label *ngFor="let q of gen.t.published_questions" [class.wide]="q.field_type === 'textarea'">{{ q.label }}<span *ngIf="q.required"> *</span>
      <input *ngIf="q.field_type === 'text' || q.field_type === 'number'" class="p4-in" [type]="q.field_type === 'number' ? 'number' : 'text'" [(ngModel)]="gen.answers[q.key]" [attr.data-p4-ans]="q.key">
      <input *ngIf="q.field_type === 'date'" class="p4-in" type="date" [(ngModel)]="gen.answers[q.key]" [attr.data-p4-ans]="q.key">
      <textarea *ngIf="q.field_type === 'textarea'" class="p4-in" [(ngModel)]="gen.answers[q.key]" [attr.data-p4-ans]="q.key"></textarea>
      <select *ngIf="q.field_type === 'select'" class="p4-in" [(ngModel)]="gen.answers[q.key]" [attr.data-p4-ans]="q.key"><option value="">Choose</option><option *ngFor="let o of q.options" [value]="o">{{ o }}</option></select>
      <span class="p4-err">{{ pr[q.key] }}</span></label>
  </div>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="gen = null">Cancel</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="doGen()" data-p4-dogen>Make the PDF</button></div>
</div></div>

<div class="ex-back" *ngIf="sr" (click)="sr = null"><div data-zr-off class="ex-modal" style="width:min(760px,100%)" (click)="$event.stopPropagation()" data-p4-srform>
  <h3 class="ex-h">Ask for signatures – {{ sr.title }}</h3>
  <p class="hs-muted" style="font-size:12px">The version in force is signed. Signers in ZEO sign in Document Center › Signatures; the others get a link.</p>
  <div *ngFor="let s of sr.signers; let i = index" class="p4-row" [attr.data-p4-signer]="i">
    <span class="num" style="width:18px">{{ i + 1 }}.</span>
    <select class="p4-in" [(ngModel)]="s.kind" style="width:130px"><option value="user">ZEO user</option><option value="ext">Outside</option></select>
    <select class="p4-in" *ngIf="s.kind === 'user'" [(ngModel)]="s.user_id" style="flex:1;min-width:180px" [attr.data-p4-suser]="i"><option [ngValue]="null">Choose</option><option *ngFor="let u of lk?.users" [ngValue]="u.id">{{ u.name }}</option></select>
    <input class="p4-in" *ngIf="s.kind === 'ext'" [(ngModel)]="s.name" placeholder="Name" style="flex:1;min-width:140px" [attr.data-p4-sname]="i">
    <input class="p4-in" *ngIf="s.kind === 'ext'" [(ngModel)]="s.email" placeholder="E-mail (optional)" style="flex:1;min-width:140px">
    <button type="button" class="ex-btn" (click)="sr.signers.splice(i, 1)">Remove</button><span class="p4-err">{{ pr['signers.' + i] }}</span>
  </div>
  <button type="button" class="ex-btn" (click)="sr.signers.push({ kind: 'user', user_id: null, name: '', email: '' })" data-p4-addsigner>+ Add a signer</button>
  <span class="p4-err">{{ pr['signers'] }}</span>
  <div class="p4-grid" style="margin-top:10px">
    <label>Order<select class="p4-in" [(ngModel)]="sr.sequential"><option [ngValue]="true">One after another</option><option [ngValue]="false">All at once</option></select></label>
    <label>Open for (days)<input class="p4-in" type="number" min="1" max="90" [(ngModel)]="sr.days"><span class="p4-err">{{ pr['days'] }}</span></label>
    <label class="wide">Message<textarea class="p4-in" [(ngModel)]="sr.message"></textarea></label>
  </div>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="sr = null">Cancel</button>
    <button type="button" class="ex-btn primary" [disabled]="busy" (click)="sendSr()" data-p4-sendsr>Send for signature</button></div>
</div></div>

<div class="ex-back" *ngIf="signing" (click)="signing = null"><div data-zr-off class="ex-modal" style="width:min(640px,100%)" (click)="$event.stopPropagation()" data-p4-signform>
  <h3 class="ex-h">Sign {{ signing.document.number }} {{ signing.document.title }}</h3>
  <p><button type="button" class="ex-btn" (click)="openSignerFile()" data-p4-openfile>Open the document</button></p>
  <div class="p4-grid">
    <label class="wide">Type your full name<input class="p4-in" [(ngModel)]="signing.typed_name" data-p4-f="typed"><span class="p4-err">{{ pr['typed_name'] }}</span></label>
    <label class="wide">Draw your signature (optional)<canvas #pad class="p4-sig" width="560" height="150" (mousedown)="padDown($event)" (mousemove)="padMove($event)" (mouseup)="pd = false" (mouseleave)="pd = false"
      (touchstart)="padDown($event)" (touchmove)="padMove($event)" (touchend)="pd = false" data-p4-pad></canvas>
      <span class="p4-row"><button type="button" class="ex-btn" (click)="padClear()">Clear</button></span><span class="p4-err">{{ pr['image'] }}</span></label>
    <label class="wide" style="flex-direction:row;align-items:center;gap:6px;font-weight:500"><input type="checkbox" [(ngModel)]="signing.agree" data-p4-agree> I have read the document and I sign it electronically.</label>
    <label class="wide">Or decline – the reason<textarea class="p4-in" [(ngModel)]="signing.reason"></textarea><span class="p4-err">{{ pr['reason'] }}</span></label>
  </div>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="signing = null">Cancel</button>
    <button type="button" class="ex-btn" [disabled]="busy" (click)="doSign(false)" data-p4-decline>Decline</button>
    <button type="button" class="ex-btn primary" [disabled]="busy || !signing.agree" (click)="doSign(true)" data-p4-dosign>Sign</button></div>
</div></div>

<div class="ex-back" *ngIf="ver" (click)="ver = null"><div data-zr-off class="ex-modal" style="width:min(560px,100%)" (click)="$event.stopPropagation()" data-p4-verform>
  <h3 class="ex-h">Verify a file</h3>
  <p class="hs-muted" style="font-size:12px">Choose a copy you received: ZEO says whether it is exactly a version in the Document Center (same SHA-256), and who signed it.</p>
  <input type="file" (change)="verFile($event)" data-p4-verfile>
  <div *ngIf="ver.res" class="ex-panel" style="margin-top:10px" data-p4-verres>
    <p *ngIf="!ver.res.found"><span class="p4-st bad">Not found</span> – this file is not a version in the Document Center (it may have been changed).</p>
    <ng-container *ngIf="ver.res.found"><p><span class="p4-st ok">Found</span> <span *ngIf="ver.res.document">{{ ver.res.document.number }} {{ ver.res.document.title }}, version {{ ver.res.version }}</span>
      <span *ngIf="ver.res.signed_copy"> – the signed copy</span><span *ngIf="ver.res.note"> {{ ver.res.note }}</span></p>
      <div *ngFor="let s of ver.res.signers" style="font-size:13px">{{ s.name }} ({{ s.typed_name || '–' }}) · {{ signerState(s.state) }} {{ dmy(s.signed_at) }}</div></ng-container>
    <div class="p4-link">SHA-256 {{ ver.res.sha256 }}</div>
  </div>
  <div class="p4-acts" style="justify-content:flex-end"><button type="button" class="ex-btn" (click)="ver = null">Close</button></div>
</div></div>
`,
})
export class DmsPhase4Component implements OnChanges {
  @Input() part: Part = 'checklists';
  @Input() lk: any = null;
  @Output() openDoc = new EventEmitter<number>();
  @ViewChild('pad') pad?: ElementRef<HTMLCanvasElement>;
  api: ZApi; err = ''; msg = ''; busy = false; pr: Record<string, string> = {};
  sub: 'gaps' | 'lists' = 'gaps';
  providers: any[] = []; lists: any[] = []; gaps: any[] | null = null; gapProvider = 'employee';
  reqs: any = null; tpls: any[] = []; tplFields: string[] = []; sigs: any = null;
  cl: any = null; ask: any = null; made: any = null; tpl: any = null; previewHtml = ''; gen: any = null; sr: any = null; signing: any = null; ver: any = null;
  pd = false; padUsed = false;

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }

  async ngOnChanges(): Promise<void> { await this.load(); }

  private fail(x: any): void {
    const e = x?.error; this.pr = (e && e.problems) || {}; this.err = (e && e.detail) || ZApi.err(x); this.msg = ''; this.cd.markForCheck();
  }
  private ok(t: string): void { this.msg = t; this.err = ''; this.pr = {}; this.cd.markForCheck(); setTimeout(() => { this.msg = ''; this.cd.markForCheck(); }, 4000); }
  dmy(v: any): string { if (!v) { return ''; } const d = new Date(v); return isNaN(+d) ? String(v) : d.toLocaleDateString('en-GB'); }
  stateLabel(s: string): string { return ({ missing: 'missing', expired: 'expired', to_review: 'to review', no_expiry: 'no expiry date', ok: 'received' } as any)[s] || s; }
  reqState(s: string): string { return ({ open: 'Open', completed: 'All received', revoked: 'Withdrawn', expired: 'Expired' } as any)[s] || s; }
  srState(s: string): string { return ({ out: 'Out for signature', completed: 'Signed', declined: 'Declined', cancelled: 'Cancelled', expired: 'Expired' } as any)[s] || s; }
  signerState(s: string): string { return ({ waiting: 'waiting', pending: 'to sign', signed: 'signed', declined: 'declined' } as any)[s] || s; }
  provLabel(k: string): string { return k ? (this.providers.find(p => p.key === k)?.label || k) : 'No record'; }
  itemsText(c: any): string { return (c.items || []).map((i: any) => i.label + (i.required ? '' : ' (optional)')).join(', '); }
  got(r: any, key: string): boolean { return (r.received || []).some((x: any) => x.key === key); }
  fieldsText(): string { return this.tplFields.map(f => `{{ ${f} }}`).join('  '); }
  /** the API gives the page's path (/zeo-apps/dms/…?schema=…): the full address on this server */
  full(p: string): string { return p && p.startsWith('/') ? this.api.url(p) : p; }
  copy(t: string): void { try { navigator.clipboard.writeText(t); this.ok('Copied.'); } catch { /* the link is shown to copy by hand */ } }

  async load(): Promise<void> {
    this.err = '';
    try {
      if (this.part === 'checklists') {
        const d = await this.api.get(P + 'checklists/'); this.lists = d.checklists; this.providers = d.providers;
        if (this.sub === 'gaps') { await this.loadGaps(); }
      }
      if (this.part === 'requests') { this.reqs = await this.api.get(P + 'upload-requests/'); }
      if (this.part === 'templates') { const d = await this.api.get(P + 'templates/'); this.tpls = d.templates; this.providers = d.providers; this.tplFields = d.fields; }
      if (this.part === 'signatures') { this.sigs = await this.api.get(P + 'sign-requests/'); }
    } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }

  // ---------------- checklists
  async loadGaps(): Promise<void> {
    try { if (!this.providers.length) { const d = await this.api.get(P + 'checklists/'); this.providers = d.providers; this.lists = d.checklists; }
      this.gaps = (await this.api.get(P + 'checklists/gaps/', { provider: this.gapProvider })).rows; } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  editCl(c: any): void {
    this.pr = {};
    this.cl = c ? { ...c, items: c.items.map((i: any) => ({ ...i })) } : { name: '', provider: 'employee', description: '', active: true, items: [{ label: '', category_id: null, required: true, needs_expiry: false }] };
  }
  async saveCl(): Promise<void> {
    this.busy = true;
    try {
      if (this.cl.id) { await this.api.put(`${P}checklists/${this.cl.id}/`, this.cl); } else { await this.api.post(P + 'checklists/', this.cl); }
      this.cl = null; this.ok('Saved.'); await this.load();
    } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async delCl(c: any): Promise<void> {
    if (!await zConfirm(`Delete the checklist ${c.name}?`)) { return; }
    try { const r: any = await this.api.del(`${P}checklists/${c.id}/`); this.ok(r?.detail || 'Deleted.'); await this.load(); } catch (x) { this.fail(x); }
  }
  askFor(g: any): void {
    this.pr = {}; this.made = null;
    this.ask = { folder: g.folder, folder_path: g.record, checklist: g.checklist.id, recipient_name: '', recipient_email: '', message: '', days: 14,
      items: g.missing.map((m: any) => ({ key: m.key, label: m.label, category_id: m.category_id })) };
  }
  /** from the folder view: ask for documents into a folder */
  startAsk(folder: any): void {
    this.pr = {}; this.made = null;
    this.ask = { folder: folder.id, folder_path: folder.path || folder.name, recipient_name: '', recipient_email: '', message: '', days: 14, items: [{ label: '', category_id: null }] };
    this.cd.markForCheck();
  }
  async sendAsk(): Promise<void> {
    this.busy = true;
    try { this.made = await this.api.post(P + 'upload-requests/', { ...this.ask, items: this.ask.items.filter((i: any) => i.label || i.category_id) }); this.ok('Link made.'); if (this.part === 'requests') { await this.load(); } }
    catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async revoke(r: any): Promise<void> {
    if (!await zConfirm(`Withdraw the link for ${r.recipient_name}?`)) { return; }
    try { await this.api.post(`${P}upload-requests/${r.id}/`, { action: 'revoke' }); this.ok('Withdrawn.'); await this.load(); } catch (x) { this.fail(x); }
  }
  async review(d: any, accept: boolean): Promise<void> {
    let reason = '';
    if (!accept) { reason = ((await zAsk('Why is it rejected? (the item is asked again)')) || '').trim(); if (!reason) { return; } }
    try { await this.api.post(`${P}documents/${d.id}/review-upload/`, { decision: accept ? 'accept' : 'reject', reason }); this.ok(accept ? 'Accepted.' : 'Rejected.'); await this.load(); }
    catch (x) { this.fail(x); }
  }

  // ---------------- templates
  editTpl(t: any): void {
    this.pr = {}; this.previewHtml = '';
    const qs = (t?.questions || []).map((q: any) => ({ ...q, optionsText: (q.options || []).join(', ') }));
    this.tpl = t ? { ...t, questions: qs } : { name: '', provider: 'employee', category: null, body: '<h2>Salary certificate</h2>\n<p>This is to certify that {{ employee.name }} ({{ employee.code }}) works with {{ company }} as {{ employee.designation }} since {{ employee.joined }}.</p>\n<p>This certificate is given at the request of the employee for {{ answer.purpose }}.</p>\n<p>{{ today }}</p>', questions: [{ key: 'purpose', label: 'Purpose', field_type: 'text', required: true, optionsText: '' }] };
  }
  private tplBody(): any {
    return { ...this.tpl, questions: this.tpl.questions.map((q: any) => ({ ...q, options: q.field_type === 'select' ? String(q.optionsText || '').split(',').map((s: string) => s.trim()).filter((s: string) => s) : [] })) };
  }
  async saveTpl(): Promise<void> {
    this.busy = true;
    try {
      const r = this.tpl.id ? await this.api.put(`${P}templates/${this.tpl.id}/`, this.tplBody()) : await this.api.post(P + 'templates/', this.tplBody());
      this.ok(r.state === 'published' ? 'Saved – publish it to use the changes.' : 'Saved – publish it to make documents.'); this.tpl = null; await this.load();
    } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async preview(): Promise<void> {
    try { this.previewHtml = (await this.api.post(`${P}templates/${this.tpl.id}/`, { action: 'preview' })).html; } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  async tplAct(t: any, action: string): Promise<void> {
    if (action === 'publish' && !await zConfirm(`Publish ${t.name}? Documents are made from the published version.`)) { return; }
    try { await this.api.post(`${P}templates/${t.id}/`, { action }); this.ok('Published.'); await this.load(); } catch (x) { this.fail(x); }
  }
  async startGen(t: any): Promise<void> {
    this.pr = {}; this.gen = { t, record: null, records: [], q: '', title: '', answers: {} };
    if (t.provider) { await this.findRecords(); }
    this.cd.markForCheck();
  }
  async findRecords(): Promise<void> {
    try { this.gen.records = await this.api.get(P + 'templates/records/', { provider: this.gen.t.provider, q: this.gen.q }); } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
  async doGen(): Promise<void> {
    this.busy = true;
    try {
      const d = await this.api.post(`${P}templates/${this.gen.t.id}/`, { action: 'generate', record: this.gen.record, answers: this.gen.answers, title: this.gen.title });
      this.gen = null; this.ok(`Made ${d.number} ${d.title}.`); this.openDoc.emit(d.id);
    } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }

  // ---------------- signatures
  /** from the document panel */
  startSr(doc: any): void { this.pr = {}; this.sr = { document: doc.id, title: `${doc.number} ${doc.title}`, sequential: true, days: 14, message: '', signers: [{ kind: 'user', user_id: null, name: '', email: '' }] }; this.cd.markForCheck(); }
  async sendSr(): Promise<void> {
    this.busy = true;
    try {
      const signers = this.sr.signers.map((s: any) => s.kind === 'user' ? { user_id: s.user_id } : { name: s.name, email: s.email });
      await this.api.post(P + 'sign-requests/', { document: this.sr.document, signers, sequential: this.sr.sequential, days: this.sr.days, message: this.sr.message });
      this.sr = null; this.ok('Sent for signature.'); if (this.part === 'signatures') { await this.load(); }
    } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async cancelSr(r: any): Promise<void> {
    if (!await zConfirm('Cancel this signature request?')) { return; }
    try { await this.api.post(`${P}sign-requests/${r.id}/`, { action: 'cancel' }); this.ok('Cancelled.'); await this.load(); } catch (x) { this.fail(x); }
  }
  startSign(s: any): void { this.pr = {}; this.padUsed = false; this.signing = { ...s, typed_name: '', agree: false, reason: '' }; this.cd.markForCheck(); }
  async openSignerFile(): Promise<void> { try { await this.api.download(`${P}signers/${this.signing.signer}/file/`, {}, 'document'); } catch (x) { this.fail(x); } }
  private pt(e: any): [number, number] {
    const c = this.pad!.nativeElement, r = c.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
    return [(t.clientX - r.left) * c.width / r.width, (t.clientY - r.top) * c.height / r.height];
  }
  padDown(e: any): void { if (!this.pad) { return; } this.pd = true; this.padUsed = true; const x = this.pad.nativeElement.getContext('2d')!; const [a, b] = this.pt(e); x.lineWidth = 2.2; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); e.preventDefault(); }
  padMove(e: any): void { if (!this.pd || !this.pad) { return; } const x = this.pad.nativeElement.getContext('2d')!; const [a, b] = this.pt(e); x.lineTo(a, b); x.stroke(); e.preventDefault(); }
  padClear(): void { if (this.pad) { const c = this.pad.nativeElement; c.getContext('2d')!.clearRect(0, 0, c.width, c.height); } this.padUsed = false; }
  async doSign(sign: boolean): Promise<void> {
    this.busy = true;
    try {
      const body = sign ? { decision: 'sign', typed_name: this.signing.typed_name, image: this.padUsed && this.pad ? this.pad.nativeElement.toDataURL('image/png') : '' }
        : { decision: 'decline', reason: this.signing.reason };
      await this.api.post(`${P}signers/${this.signing.signer}/sign/`, body);
      this.signing = null; this.ok(sign ? 'Signed.' : 'Declined – the sender is told.'); await this.load();
    } catch (x) { this.fail(x); }
    this.busy = false; this.cd.markForCheck();
  }
  startVerify(): void { this.ver = { res: null }; }
  async verFile(e: any): Promise<void> {
    const f: File | undefined = e.target?.files?.[0]; if (!f) { return; }
    const fd = new FormData(); fd.append('file', f);
    try { this.ver.res = await this.api.post(P + 'verify/', fd); } catch (x) { this.fail(x); }
    this.cd.markForCheck();
  }
}
