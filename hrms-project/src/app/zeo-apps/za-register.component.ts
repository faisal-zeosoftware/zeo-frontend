import { zQuickForm, zQuickMeta } from '../shared-ui/z-quick-create';   // v1.73.5
import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ZPrintService } from '../shared-ui/z-print';   // v1.67.7 (admin) Print buttons
import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, auditTime, combineLatest } from 'rxjs';
import { ZListDirective } from '../shared-ui/z-list.directive';   // v1.22.0
import { ZaApiService, ZaClient, appOf, base, day, money, stClass, today, when } from './za-api.service';
import { ZaAssetSideComponent } from './za-asset-side.component';   // v1.33.0
import { ZaDocRowsComponent } from './za-doc-rows.component';   // v1.86.0 (#222)
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window
import { zToast } from '../shared-ui/z-toast';   // v1.67.9 (screens)
import { i18nT } from '../shared-ui/i18n-core';   // v1.67.9 (screens)
import { MatIconModule } from '@angular/material/icon';   // v1.67.9 (screens) row actions

/** One input of a kit form or action: text, number, date, choice, record picker (own app or a linked app), several records, yes/no,
 *  JSON lists (lines or a small table), a checklist to tick, inspection results. v1.18.0 */
/** v1.67.27: an industry field belongs to the record when one of its "when" conditions holds (industry / pipeline); none = always. */
export function zaWhen(f: any, v: any): boolean {
  const c = f?.when;
  if (!c || !c.length) { return true; }
  return c.some((x: any) => (x.in || []).map((y: any) => String(y)).includes(String(v?.[x.field] ?? '')));
}

@Component({
  selector: 'za-field',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  // v1.33.0: wide inputs span the form (the form grid is in the parent component)
  // v1.56.0: the form styles (.ex-form label / input) belong to the parent form, so Angular never applied them to the fields (labels beside
  // small uneven boxes): the same layout here – label above, full-width inputs, one height, text-area label on top
  styles: [`.wide { grid-column: 1 / -1; } .za-items .hs-scroll { overflow-x: auto; }
    :host > label, :host > div > label.zaf { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: #6b7185; min-width: 0; }
    :host > label > input:not([type=checkbox]):not([type=radio]), :host > label > select, :host > label > textarea {
      width: 100%; box-sizing: border-box; height: 38px; border: 1px solid #dcdfea; border-radius: 8px; padding: 0 10px; font: inherit; font-size: 13.5px;
      font-weight: 400; color: #1d2033; background: #fff; }
    :host > label > textarea { height: 76px; padding: 8px 10px; resize: vertical; }
    :host > label > input[type=search] { height: 32px; font-size: 12.5px; }
    :host > label > input:focus, :host > label > select:focus, :host > label > textarea:focus { outline: 2px solid #c9c3ff; border-color: #5b4fe0; }
    :host > label.ck { flex-direction: row; align-items: center; gap: 8px; font-weight: 500; color: #2b2f42; font-size: 13px; }
    :host > label.ck > input { width: 16px; height: 16px; accent-color: #5b4fe0; }
    :host > label .zaf-h { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
    :host > label .za-link { font-weight: 500; color: #5b4fe0; background: #eeedfd; border-radius: 10px; padding: 0 8px; }
    :host > label .zaf-help { display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; border-radius: 50%;
      background: #eeedfd; color: #5b4fe0; font-size: 10px; font-weight: 700; cursor: help; }
    .zaf-pick { position: relative; display: block; }
    .zaf-pick > input { width: 100%; box-sizing: border-box; height: 38px; border: 1px solid #dcdfea; border-radius: 8px; padding: 0 28px 0 10px;
      font: inherit; font-size: 13.5px; font-weight: 400; color: #1d2033; background: #fff; }
    .zaf-pick > input:focus { outline: 2px solid #c9c3ff; border-color: #5b4fe0; }
    .zaf-caret { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); color: #6b7185; font-size: 11px; pointer-events: none; }
    .zaf-list { position: absolute; z-index: 30; left: 0; right: 0; top: 40px; max-height: 240px; overflow-y: auto; background: #fff;
      border: 1px solid #dcdfea; border-radius: 8px; box-shadow: 0 8px 24px rgba(27,22,64,.14); padding: 4px 0; display: block; }
    .zaf-list.up { top: auto; bottom: 40px; }
    .zaf-opt, .zaf-empty { display: block; padding: 7px 12px; font-size: 13px; font-weight: 400; color: #1d2033; cursor: pointer; }
    .zaf-opt.hi, .zaf-opt:hover { background: #f4f5fa; } .zaf-opt.on { font-weight: 600; color: #5b4fe0; }
    .zaf-opt.zaf-new { font-weight: 600; color: #5b4fe0; border-top: 1px solid #eceef5; position: sticky; bottom: 0; background: #fff; }   /* v1.73.5 */
    .zaf-none { color: #6b7185; } .zaf-empty { color: #6b7185; cursor: default; }
    :host input::placeholder, :host textarea::placeholder { text-transform: none !important; color: #9aa0b4 !important; }
    :host-context([dir=rtl]) .zaf-pick > input { padding: 0 10px 0 28px; } :host-context([dir=rtl]) .zaf-caret { right: auto; left: 10px; }`],
  template: `
<ng-container [ngSwitch]="kind">
  <label *ngSwitchCase="'bool'" class="ck"><input type="checkbox" [ngModel]="!!value" (ngModelChange)="set($event)"> {{ f.label }}</label>
  <label *ngSwitchCase="'bool3'">{{ f.label }}
    <select [ngModel]="value === true ? 'y' : value === false ? 'n' : ''" (ngModelChange)="set($event === 'y' ? true : $event === 'n' ? false : null)">
      <option value="">–</option><option value="y">Yes</option><option value="n">No</option></select></label>
  <label *ngSwitchCase="'textarea'" class="wide"><span class="zaf-h">{{ f.label }}{{ f.required ? ' *' : '' }}<span class="zaf-help" *ngIf="helpText" [title]="helpText" [attr.aria-label]="helpText" tabindex="0">?</span></span><textarea [ngModel]="value" (ngModelChange)="set($event)" rows="3" [placeholder]="placeholder" [attr.maxlength]="f.max || null"></textarea></label>
  <label *ngSwitchCase="'choice'"><span class="zaf-h">{{ f.label }}{{ f.required ? ' *' : '' }}<span class="zaf-help" *ngIf="helpText" [title]="helpText" [attr.aria-label]="helpText" tabindex="0">?</span></span>
    <select [ngModel]="value" (ngModelChange)="set($event)"><option [ngValue]="''">–</option>
      <option *ngFor="let c of choices" [ngValue]="c.value">{{ c.label }}</option></select></label>
  <label *ngSwitchCase="'fk'"><span class="zaf-h">{{ f.label }}{{ f.required ? ' *' : '' }}<span class="za-link" *ngIf="f.link">{{ linkName }}</span><span class="zaf-help" *ngIf="helpText" [title]="helpText" [attr.aria-label]="helpText" tabindex="0">?</span></span>
    <!-- v1.56.1 one picker: type to search, choose from the same box (it was a search box above a drop-down) -->
    <span class="zaf-pick" (focusout)="pickBlur($event)">
      <input type="text" role="combobox" autocomplete="off" [attr.aria-expanded]="open" [value]="open ? filter : selLabel()" [placeholder]="placeholder || 'Search or choose…'"
             (focus)="openPick($event)" (click)="openPick($event)" (input)="filter = $any($event.target).value; open = true; hi = 0" (keydown)="pickKey($event)">
      <span class="zaf-caret" aria-hidden="true">▾</span>
      <span class="zaf-list" role="listbox" *ngIf="open" [class.up]="up">
        <span class="zaf-opt zaf-none" role="option" (mousedown)="choose(null, $event)">–</span>
        <span class="zaf-opt" role="option" *ngFor="let o of filtered().slice(0, 300); let i = index" [class.on]="o.id === value" [class.hi]="i === hi"
              (mousedown)="choose(o.id, $event)">{{ o.label }}</span>
        <span class="zaf-empty" *ngIf="!filtered().length">No match</span>
        <!-- v1.73.5 a new record of the list, from the picker itself (customer, project, property …) -->
        <span class="zaf-opt zaf-new" role="option" *ngIf="qc" (mousedown)="qcCreate($event)" data-zqc-entry>+ Create new {{ qc.title }}…</span>
      </span>
    </span></label>
  <div *ngSwitchCase="'m2m'" class="wide" style="display:flex;flex-direction:column;gap:4px">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <input type="search" [(ngModel)]="filter" placeholder="Filter…" style="height:30px;border:1px solid #dcdfea;border-radius:6px;padding:0 8px;font:inherit;font-size:12.5px">
    <div class="hs-multi"><label *ngFor="let o of filtered()"><input type="checkbox" [checked]="has(o.id)" (change)="toggle(o.id)"> {{ o.label }}</label></div>
  </div>
  <label *ngSwitchCase="'lines'" class="wide">{{ f.label }} <span class="hs-muted">(one per line)</span>
    <textarea [ngModel]="(value || []).join('\\n')" (ngModelChange)="set(lines($event))" rows="5"></textarea></label>
  <div *ngSwitchCase="'plan'" class="wide">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <table class="hs-table" zPlain><tr><th>Instalment</th><th class="r">%</th><th class="r">or amount</th><th>Due</th><th></th></tr>
      <tr *ngFor="let p of value || []; let i = index">
        <td><input [(ngModel)]="p.label" (ngModelChange)="set(value)"></td><td><input type="number" [(ngModel)]="p.percent" (ngModelChange)="set(value)" style="width:70px"></td>
        <td><input type="number" [(ngModel)]="p.amount" (ngModelChange)="set(value)" style="width:110px"></td><td><input type="date" [(ngModel)]="p.due" (ngModelChange)="set(value)"></td>
        <td><button type="button" class="ex-btn sm" (click)="value.splice(i, 1); set(value)">×</button></td></tr></table>
    <button type="button" class="hs-rlink" (click)="set((value || []).concat([{ label: '', percent: null, amount: null, due: '' }]))">+ Add instalment</button>
  </div>
  <div *ngSwitchCase="'table'" class="wide za-items">   <!-- v1.40.0 generic table editor (columns from the register) -->
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <div class="hs-scroll"><table class="hs-table" zPlain>
      <tr><th *ngFor="let c of f.columns" [class.r]="c.type === 'number'">{{ c.label }}</th><th></th></tr>
      <tr *ngFor="let row of value || []; let i = index">
        <td *ngFor="let c of f.columns" [ngSwitch]="c.type">
          <input *ngSwitchCase="'number'" type="number" step="any" [(ngModel)]="row[c.key]" (ngModelChange)="set(value)" class="r" style="width:100px">
          <input *ngSwitchCase="'date'" type="date" [(ngModel)]="row[c.key]" (ngModelChange)="set(value)">
          <input *ngSwitchCase="'bool'" type="checkbox" [(ngModel)]="row[c.key]" (ngModelChange)="set(value)">
          <input *ngSwitchCase="'int'" type="number" step="1" [(ngModel)]="row[c.key]" (ngModelChange)="set(value)" class="r" style="width:64px">
          <select *ngSwitchCase="'choice'" [(ngModel)]="row[c.key]" (ngModelChange)="set(value)" style="min-width:112px"><option [ngValue]="''">–</option>
            <option *ngFor="let o of colChoices(c, row[c.key])" [ngValue]="o.value">{{ o.label }}</option></select>
          <select *ngSwitchCase="'opt'" [(ngModel)]="row[c.key]" (ngModelChange)="set(value)" style="min-width:140px"><option [ngValue]="null">–</option>
            <option *ngFor="let o of colOpts[c.options] || []" [ngValue]="o.id">{{ o.label }}</option></select>
          <input *ngSwitchDefault [(ngModel)]="row[c.key]" (ngModelChange)="set(value)" [readonly]="c.type === 'ro'" [tabindex]="c.type === 'ro' ? -1 : 0"
                 [attr.style]="c.type === 'ro' ? 'border:0;background:transparent;box-shadow:none;outline:none;padding:2px 0;color:inherit;' + (c.key === 'item' || c.key === 'name' ? 'min-width:170px' : 'width:72px;min-width:0') : 'min-width:110px'"><!-- v1.106.6 'ro': shown as text, not typed -->
        </td>
        <td><button type="button" class="ex-btn sm" (click)="value.splice(i, 1); set(value)" [hidden]="!!f.fixed">×</button></td></tr></table></div>
    <button type="button" class="hs-rlink" (click)="addRow()" [hidden]="!!f.fixed">+ Add line</button>
  </div>
  <div *ngSwitchCase="'items'" class="wide za-items">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <div class="hs-scroll"><table class="hs-table" zPlain>
      <tr><th style="min-width:140px">Product</th><th style="min-width:120px">Description</th><th class="r">Qty</th><th>Unit</th><th class="r">Unit price</th><th class="r">Disc %</th><th>Tax</th><th class="r">Net</th><th></th></tr>
      <tr *ngFor="let it of value || []; let i = index">
        <td><select [(ngModel)]="it.product" (ngModelChange)="pick(it, $event)"><option [ngValue]="null">– free text –</option>
          <option *ngFor="let o of opts" [ngValue]="o.id">{{ o.label }}</option></select></td>
        <td><input [(ngModel)]="it.description" (ngModelChange)="set(value)" placeholder="Description"></td>
        <td><input type="number" step="any" [(ngModel)]="it.qty" (ngModelChange)="set(value)" style="width:60px" class="r"></td>
        <td><input [(ngModel)]="it.uom" (ngModelChange)="set(value)" style="width:52px" placeholder="PCS"></td>
        <td><input type="number" step="any" [(ngModel)]="it.unit_price" (ngModelChange)="set(value)" style="width:88px" class="r"></td>
        <td><input type="number" step="any" [(ngModel)]="it.discount_pct" (ngModelChange)="set(value)" style="width:56px" class="r"></td>
        <td><select [(ngModel)]="it.tax" (ngModelChange)="set(value)" style="min-width:88px"><option [ngValue]="null">–</option>
          <option *ngFor="let t of taxes" [ngValue]="t.id">{{ t.label }}</option></select></td>
        <td class="r" style="white-space:nowrap">{{ lineNet(it) }}</td>
        <td><button type="button" class="ex-btn sm" (click)="value.splice(i, 1); set(value)" aria-label="Remove">×</button></td></tr>
    </table></div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:4px">
      <button type="button" class="hs-rlink" (click)="set((value || []).concat([{ product: null, description: '', qty: 1, uom: '', unit_price: null, discount_pct: 0, tax: defaultTax() }]))">+ Add line</button>
      <span class="hs-muted">Net before tax: <b>{{ netTotal() }}</b> · tax and totals are worked out on save</span>
    </div>
  </div>
  <div *ngSwitchCase="'questions'" class="wide za-items">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>#</th><th style="min-width:260px">Question</th><th>Type</th><th style="min-width:140px">Options (A|B|C)</th><th>Required</th><th></th></tr>
      <tr *ngFor="let q of value || []; let i = index"><td>{{ i + 1 }}</td><td><input [(ngModel)]="q.text" (ngModelChange)="set(value)"></td>
        <td><select [(ngModel)]="q.type" (ngModelChange)="set(value)"><option value="rating">Rating 1–5</option><option value="nps">Score 0–10 (eNPS)</option><option value="yesno">Yes / no</option><option value="choice">Choice</option><option value="text">Free text</option></select></td>
        <td><input [(ngModel)]="q.options" (ngModelChange)="set(value)" [disabled]="q.type !== 'choice'"></td>
        <td style="text-align:center"><input type="checkbox" [(ngModel)]="q.required" (ngModelChange)="set(value)"></td>
        <td><button type="button" class="ex-btn sm" (click)="value.splice(i, 1); set(value)" aria-label="Remove">×</button></td></tr></table></div>
    <button type="button" class="hs-rlink" (click)="set((value || []).concat([{ text: '', type: 'rating', options: '', required: true }]))">+ Add question</button>
  </div>
  <div *ngSwitchCase="'fields'" class="wide za-items">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <div class="hs-scroll"><table class="hs-table" zPlain><tr><th style="min-width:110px">Name (key)</th><th style="min-width:180px">Label</th><th>Type</th><th style="min-width:140px">Options (A|B|C)</th><th>Required</th><th></th></tr>
      <tr *ngFor="let q of value || []; let i = index"><td><input [(ngModel)]="q.name" (ngModelChange)="set(value)" placeholder="reason"></td><td><input [(ngModel)]="q.label" (ngModelChange)="set(value)"></td>
        <td><select [(ngModel)]="q.type" (ngModelChange)="set(value)"><option value="text">Text</option><option value="textarea">Long text</option><option value="number">Number</option><option value="date">Date</option><option value="choice">Choice</option><option value="yesno">Yes / no</option><option value="file">File</option></select></td>
        <td><input [(ngModel)]="q.options" (ngModelChange)="set(value)" [disabled]="q.type !== 'choice'"></td>
        <td style="text-align:center"><input type="checkbox" [(ngModel)]="q.required" (ngModelChange)="set(value)"></td>
        <td><button type="button" class="ex-btn sm" (click)="value.splice(i, 1); set(value)" aria-label="Remove">×</button></td></tr></table></div>
    <button type="button" class="hs-rlink" (click)="set((value || []).concat([{ name: 'field' + ((value || []).length + 1), label: '', type: 'text', options: '', required: false }]))">+ Add field</button>
  </div>
  <div *ngSwitchCase="'steps'" class="wide za-items">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Done</th><th style="min-width:140px">Area</th><th style="min-width:220px">Action</th><th>Kind</th><th>Due</th><th></th></tr>
      <tr *ngFor="let q of value || []; let i = index"><td style="text-align:center"><input type="checkbox" [(ngModel)]="q.done" (ngModelChange)="set(value)"></td>
        <td><input [(ngModel)]="q.area" (ngModelChange)="set(value)"></td><td><input [(ngModel)]="q.action" (ngModelChange)="set(value)"></td>
        <td><select [(ngModel)]="q.kind" (ngModelChange)="set(value)"><option value="training">Training</option><option value="coaching">Coaching</option><option value="project">Project / assignment</option><option value="reading">Reading / e-learning</option><option value="other">Other</option></select></td>
        <td><input type="date" [(ngModel)]="q.due" (ngModelChange)="set(value)"></td>
        <td><button type="button" class="ex-btn sm" (click)="value.splice(i, 1); set(value)" aria-label="Remove">×</button></td></tr></table></div>
    <button type="button" class="hs-rlink" (click)="set((value || []).concat([{ area: '', action: '', kind: 'training', due: '', done: false }]))">+ Add action</button>
  </div>
  <div *ngSwitchCase="'qtylines'" class="wide za-items" data-qtylines>   <!-- v1.82.0 partial delivery and invoice: one row per line -->
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <div class="hs-scroll"><table class="hs-table" zPlain>
      <tr><th style="min-width:180px">Item</th><th class="r">{{ hd(0, 'Ordered') }}</th><th class="r" *ngIf="qtyInv">Delivered</th><th class="r">{{ hd(1, qtyInv ? 'Invoiced' : 'Delivered') }}</th>
        <th class="r">{{ hd(2, 'Remaining') }}</th><th class="r" style="min-width:110px">{{ hd(3, 'Quantity now') }}</th></tr>
      <tr *ngFor="let r of f.rows || []" [attr.data-line]="r.line" [style.opacity]="+r.left > 0 ? 1 : .55">
        <td>{{ r.item }}<span class="hs-muted" *ngIf="r.service"> · service</span></td>
        <td class="r">{{ +r.ordered | number:'1.0-4' }}</td><td class="r" *ngIf="qtyInv">{{ +r.delivered | number:'1.0-4' }}</td>
        <td class="r">{{ +r.done | number:'1.0-4' }}</td><td class="r"><b>{{ +r.left | number:'1.0-4' }}</b></td>
        <td class="r"><input type="number" min="0" step="any" [attr.max]="r.left" [disabled]="!(+r.left > 0)" [ngModel]="(value || {})[r.line]"
               (ngModelChange)="setQty(r.line, $event)" [attr.data-qty]="r.line" [attr.aria-label]="'Quantity now: ' + r.item"
               [style.border-color]="+((value || {})[r.line] || 0) > +r.left ? '#d33' : null" style="width:100px;text-align:end"></td></tr>
    </table></div>
    <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
      <button type="button" class="hs-rlink" (click)="qtyAll(true)">Everything left</button>
      <button type="button" class="hs-rlink" (click)="qtyAll(false)">Nothing</button>
      <span class="hs-note err" *ngIf="qtyOver" style="margin:0">{{ qtyOver }}</span>
    </div>
  </div>
  <div *ngSwitchCase="'checklist'" class="wide">
    <span style="font-size:12px;font-weight:600;color:#6b7185">{{ f.label }}</span>
    <label class="za-check" *ngFor="let c of ctx?.checklist || []; let i = index"><input type="checkbox" [checked]="has(i)" (change)="toggle(i)"> {{ c.item }}</label>
  </div>
  <div *ngSwitchCase="'results'" class="wide">
    <div class="za-res"><b>Item</b><b>OK?</b><b>Note</b><b>Cost</b>
      <ng-container *ngFor="let r of value || []">
        <span>{{ r.item }}</span>
        <span class="hs-seg"><button type="button" [class.on]="r.ok === true" class="y" (click)="r.ok = true; set(value)">OK</button><button type="button" [class.on]="r.ok === false" class="n" (click)="r.ok = false; set(value)">Not OK</button></span>
        <input [(ngModel)]="r.note" (ngModelChange)="set(value)" placeholder="Note"><input type="number" [(ngModel)]="r.cost" (ngModelChange)="set(value)" placeholder="0">
      </ng-container></div>
  </div>
  <label *ngSwitchDefault><span class="zaf-h">{{ f.label }}{{ f.required ? ' *' : '' }}<span class="zaf-help" *ngIf="helpText" [title]="helpText" [attr.aria-label]="helpText" tabindex="0">?</span></span>
    <input [type]="htmlType" [ngModel]="value" (ngModelChange)="set($event)" [step]="kind === 'decimal' ? 'any' : null" [readonly]="f.readonly" [placeholder]="placeholder" [attr.maxlength]="f.max || null"></label><!-- v1.67.19 (field check): the column's length – the server cut longer text without a word -->
</ng-container>`,
})
export class ZaFieldComponent implements OnChanges {
  @Input() f: any;
  @Input() value: any;
  @Input() api!: ZaClient;
  @Input() ctx: any = null;       // the record (for checklists, results and options of this record)
  @Input() kindOf = '';
  @Output() valueChange = new EventEmitter<any>();
  opts: any[] = [];
  choices: any[] = [];
  filter = '';
  kind = 'text';

  get linkName(): string { return ({ ZeoProperty: 'Property', ZeoCRM: 'CRM', ZeoMaintenance: 'Maintenance' } as any)[this.f.link] || ''; }

  async ngOnChanges(): Promise<void> {
    const t: string = this.f?.type || 'text';
    let opt = '';
    if (t.startsWith('choice:')) {
      this.kind = 'choice';
      this.choices = t.slice(7).split('|').map(x => { const [v, l] = x.split('='); return { value: v, label: l || v }; });
      return;
    }
    this.qcOpt = '';   // v1.73.5
    if (t.startsWith('opt:')) { this.kind = 'fk'; opt = t.slice(4); }
    else if (t.startsWith('opt-multi:')) { this.kind = 'm2m'; opt = t.slice(10); }
    else if (t === 'json') this.kind = this.f.columns?.length ? 'table' : this.f.name === 'plan' ? 'plan' : this.f.name === 'items' && /product/i.test(this.f.help || '') ? 'items' : ({ questions: 'questions', fields: 'fields', steps: 'steps' } as any)[this.f.name] || 'lines';
    else { this.kind = t; this.choices = this.f?.choices || []; if (t === 'fk' || t === 'm2m') opt = this.f.options; }
    if (this.kind === 'qtylines') {   // v1.82.0 starts with everything left on each line
      if (!this.value || typeof this.value !== 'object') { const v: any = {}; for (const r of this.f?.rows || []) v[String(r.line)] = r.start !== undefined ? +r.start : +r.left; this.set(v); }   // v1.106.5 a proposed quantity per line (Manufacturing › Return components)
      return;
    }
    if (this.kind === 'results' && !this.value && this.ctx?.results) this.set(JSON.parse(JSON.stringify(this.ctx.results)));
    if (this.kind === 'checklist' && !Array.isArray(this.value)) this.set((this.ctx?.checklist || []).map((c: any, i: number) => c.done ? i : -1).filter((i: number) => i >= 0));
    if (['questions', 'fields', 'steps'].includes(this.kind)) { if (!Array.isArray(this.value)) this.set([]); return; }   // v1.36.0 People editors
    if (this.kind === 'table') {   // v1.40.0
      if (!Array.isArray(this.value)) this.set(this.f.rows ? JSON.parse(JSON.stringify(this.f.rows)) : []);   // v1.106.6 an action's line table starts with the record's lines
      for (const c of this.f.columns) if (c.type === 'opt' && c.options && !this.colOpts[c.options]) this.colOpts[c.options] = await this.api.options(c.options).catch(() => []);
      return;
    }
    if (this.kind === 'items') {   // v1.33.0 quotation / sales order lines
      [this.opts, this.taxes] = await Promise.all([this.api.options('products').catch(() => []), this.api.options('tax-codes').catch(() => [])]);
      this.prods = {};
      if (!Array.isArray(this.value)) this.set([]);
      return;
    }
    if (opt) {
      if (this.kind === 'fk' && !opt.startsWith('link:')) { this.qcOpt = opt; this.qcTried = false; this.qc = null; }
      const parent = this.ctx && this.kindOf ? `${this.kindOf}:${this.ctx.id}` : '';
      this.opts = await (parent && t.startsWith('opt') ? this.api.get(`options/${opt}/`, { parent }) : this.api.options(opt)).catch(() => []);
      // v1.106.16 (QA 2/16) the lists offer active records only: a value the record already holds that is now inactive is still named
      const cur = (Array.isArray(this.value) ? this.value : [this.value]).filter((x: any) => x !== null && x !== undefined && x !== '' && !this.opts.some(o => o.id === x));
      if (cur.length && !opt.startsWith('link:')) {
        const got: any[] = await this.api.get(`options/${opt}/`, { ids: cur.join(',') }).catch(() => []);
        if (got.length) { this.opts = [...this.opts, ...got.map(o => ({ ...o, label: o.label + ' (' + i18nT('inactive') + ')' }))]; }
      }
    }
  }

  // v1.82.0 the line table of Deliver / Invoice: {line id: quantity now}
  /** v1.106.5 the table's column names given by the action (Return components: Planned, Issued, Can come back, Return now) */
  hd(i: number, d: string): string { const h = (this.f?.rows || [])[0]?.heads; return (h && h[i]) || d; }
  get qtyInv(): boolean { return (this.f?.rows || []).some((r: any) => r.delivered !== undefined); }
  get qtyOver(): string {
    const bad = (this.f?.rows || []).filter((r: any) => +((this.value || {})[r.line] || 0) > +r.left);
    return bad.length ? bad.map((r: any) => `${r.item}: at most ${+r.left}`).join('; ') : '';
  }
  setQty(line: any, q: any): void { this.set({ ...(this.value || {}), [String(line)]: q === null || q === '' ? 0 : +q }); }
  qtyAll(on: boolean): void { const v: any = {}; for (const r of this.f?.rows || []) v[String(r.line)] = on ? +r.left : 0; this.set(v); }
  colOpts: Record<string, any[]> = {};   // v1.40.0 table editor
  colChoices(c: any, cur?: any): any[] {
    const all = (s: string) => (s || '').split('|').filter(x => x).map((x: string) => { const [v, l] = x.split('='); return { value: v, label: l || v }; });
    const list = all(c.options);
    // v1.67.8 (fixes) item 7: a stored value outside the offered choices (a role of an app that is off) stays on its own row
    if (cur && !list.some(o => o.value === cur)) { const hit = all(c.all_options).find(o => o.value === cur); list.push(hit || { value: cur, label: cur }); }
    return list;
  }
  addRow(): void { const row: any = {}; for (const c of this.f.columns) row[c.key] = c.type === 'bool' ? false : c.type === 'opt' ? null : c.type === 'number' ? null : ''; this.set((this.value || []).concat([row])); }
  get htmlType(): string { return ({ int: 'number', decimal: 'number', date: 'date', datetime: 'datetime-local', password: 'password' } as any)[this.kind] || 'text'; }
  set(v: any): void { this.value = v; this.valueChange.emit(v); }
  has(id: number): boolean { return (this.value || []).includes(id); }
  toggle(id: number): void { const v = [...(this.value || [])]; const i = v.indexOf(id); i >= 0 ? v.splice(i, 1) : v.push(id); this.set(v); }
  filtered(): any[] { const q = this.filter.toLowerCase(); return q ? this.opts.filter(o => o.label.toLowerCase().includes(q) || o.id === this.value) : this.opts; }

  // v1.56.1 one picker (search and choose in one box), help icon and placeholder from the field's help
  open = false;
  hi = 0;
  get helpText(): string { const h = String(this.f?.help || '').trim(); return h && !/^[\[{]/.test(h) ? h : ''; }
  get placeholder(): string {
    const h = this.helpText, n = String(this.f?.name || '');
    if (this.f?.placeholder) { return this.f.placeholder; }
    if (h && h.length <= 48) { return h; }
    if (/email/.test(n)) { return 'name@company.ae'; }
    if (/phone|mobile|whatsapp/.test(n)) { return '+971 50 123 4567'; }
    if (/url|website|link/.test(n)) { return 'https://'; }
    if (this.kind === 'decimal') { return '0.00'; }
    return '';
  }
  selLabel(): string { const o = this.opts.find(x => x.id === this.value); return o ? o.label : ''; }
  up = false;
  // v1.73.5 "+ Create new …" in the picker: the server says whether this user may add to the list and with which fields
  qc: any = null;
  private qcOpt = '';
  private qcTried = false;
  private async qcLoad(): Promise<void> {
    if (this.qcTried || !this.qcOpt || !this.api?.slug) { return; }
    this.qcTried = true;
    const m = await zQuickMeta(`/${this.api.slug}/api/options/${this.qcOpt}/`).catch(() => null);
    this.qc = m?.ok ? m : null;
  }
  async qcCreate(ev: Event): Promise<void> {
    ev.preventDefault();
    const typed = this.filter;
    this.open = false; this.filter = '';
    (document.activeElement as HTMLElement | null)?.blur?.();   // the picker does not open again when the small form closes
    const rec = await zQuickForm(this.qc, typed);
    if (!rec) { return; }
    const got: any[] = await this.api.get(`options/${this.qcOpt}/`, { ids: rec.id }).catch(() => []);
    const o = (Array.isArray(got) && got[0]) || { id: rec.id, label: rec.title || rec.name || rec.number || String(rec.id) };
    this.opts = [...this.opts, o];
    await this.api.options(this.qcOpt, true).catch(() => null);   // the list again (with the new record) for this and the other pickers
    this.set(o.id);
  }

  openPick(ev?: Event): void {
    this.qcLoad();
    if (this.open) { return; }
    const el = ev?.target as HTMLElement | undefined;   // near the bottom of the pop-up / window: the list opens upwards
    if (el) { const r = el.getBoundingClientRect(); const box = (el.closest('.body, .ex-modal') as HTMLElement | null)?.getBoundingClientRect();
      const below = Math.min(window.innerHeight, box ? box.bottom : window.innerHeight) - r.bottom; const above = r.top - (box ? Math.max(0, box.top) : 0); this.up = below < 250 && above > 260 && above > below; }   // v1.77.0 room above inside the pop-up, not the window (the list went under the pop-up header)
    this.open = true; this.filter = ''; this.hi = Math.max(0, this.filtered().findIndex(o => o.id === this.value));
  }
  choose(id: any, ev?: Event): void { ev?.preventDefault(); this.set(id); this.open = false; this.filter = ''; }
  pickBlur(ev: FocusEvent): void { const to = ev.relatedTarget as Node | null; if (!to || !(ev.currentTarget as HTMLElement).contains(to)) { this.open = false; this.filter = ''; } }
  pickKey(ev: KeyboardEvent): void {
    const list = this.filtered();
    if (ev.key === 'ArrowDown') { this.open = true; this.hi = Math.min(list.length - 1, this.hi + 1); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { this.hi = Math.max(0, this.hi - 1); ev.preventDefault(); }
    else if (ev.key === 'Enter' && this.open) { if (list[this.hi]) { this.choose(list[this.hi].id); } ev.preventDefault(); }
    else if (ev.key === 'Escape' && this.open) { this.open = false; this.filter = ''; ev.preventDefault(); ev.stopPropagation(); }   // the pop-up stays open
  }
  lines(t: string): string[] { return t.split('\n').map(x => x.trim()).filter(x => x); }

  // v1.33.0 line items
  taxes: any[] = [];
  prods: Record<number, any> = {};
  defaultTax(): number | null { const t = this.taxes.find(x => /default/i.test(x.label)) || this.taxes[0]; return t ? t.id : null; }
  async pick(it: any, id: number | null): Promise<void> {
    it.product = id;
    if (id) {
      try {
        const p = this.prods[id] || (this.prods[id] = await this.api.get(`r/product/${id}/`));
        it.description = p.description || p.name || it.description;
        it.unit_price = p.sale_price;
        it.uom = (p.uom_label || '').replace(/.*\((.*)\)$/, '$1') || it.uom;
        it.tax = p.tax ?? it.tax;
        it.product_label = p.name;
      } catch { /* keep what was typed */ }
    }
    this.set(this.value);
  }
  lineNet(it: any): string { const g = Number(it.qty || 0) * Number(it.unit_price || 0); return money(g - g * Number(it.discount_pct || 0) / 100); }
  netTotal(): string { return money((this.value || []).reduce((s: number, it: any) => s + Number(it.qty || 0) * Number(it.unit_price || 0) * (1 - Number(it.discount_pct || 0) / 100), 0)); }
}

/** Create / change form of a register. */
@Component({
  selector: 'za-form',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZaFieldComponent],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="ex-back" (click)="closed.emit()">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" style="width:min(840px,100%)"
       [attr.data-zr-endpoint]="'/' + api.slug + '/api/r/' + reg.kind + '/'" [attr.data-zr-id]="id || null"><!-- v1.105.2 the form names its record: extra fields also when opened by a link or after a refresh -->
    <header><h2>{{ (id ? 'Change ' : 'New ') + label.toLowerCase() }}</h2><button type="button" (click)="closed.emit()" aria-label="Close">×</button></header>
    <div class="body">
      <p class="hs-note info" *ngIf="reg.help && !id">{{ reg.help }}</p>
      <p class="hs-note err" *ngIf="err">{{ err }}</p>
      <div class="hs-acts" *ngIf="changed"><button type="button" class="ex-btn sm primary" (click)="reload()">Reload</button>   <!-- v1.106.16 changed in another tab -->
        <button type="button" class="ex-btn sm" (click)="overwrite = true; save()">Save mine anyway</button></div>
      <div class="hs-acts" *ngIf="dup"><button type="button" class="ex-btn sm primary" *ngIf="dup.partner && hasPartnerField()" (click)="usePartner()">Use {{ dup.number }}</button>   <!-- v1.41.0 -->
        <button type="button" class="ex-btn sm" (click)="force = true; save()">{{ dup.partner ? 'Save as a new partner' : 'Save anyway' }}</button>
        <button type="button" class="ex-btn sm" (click)="openDup.emit(dup)">Open {{ dup.number }}</button></div>
      <div class="zm-credit" *ngIf="credit">   <!-- v1.44.0 credit control -->
        <b>Credit {{ credit.hold ? 'hold' : 'limit' }} – {{ credit.name }} ({{ credit.number }})</b>
        <ul><li *ngFor="let r of credit.reasons">{{ r }}</li></ul>
        <div class="hs-acts"><button type="button" class="ex-btn sm" *ngIf="credit.can_force" (click)="forceCredit = true; save()">Save anyway</button>
          <button type="button" class="ex-btn sm" (click)="statement(credit.partner)">Statement of account</button></div>
      </div>
      <div class="ex-form">
        <ng-container *ngFor="let f of fields; let i = index">
          <h3 class="za-sec" *ngIf="secTitle(i) as st">{{ st }}</h3>   <!-- v1.67.27 industry fields under their section -->
          <h3 class="za-sec" *ngIf="!secTitle(i) && moreAt > 0 && i === moreAt && !f.dyn">More details</h3>   <!-- v1.56.1 section title on long forms -->
          <za-field [f]="f" [api]="api" [value]="v[f.name]" (valueChange)="v[f.name] = $event; zPrev(f.name)" [attr.data-field]="f.name" [class.wide]="['textarea','m2m','json'].includes(f.type)"></za-field>
        </ng-container>
        <label class="wide" *ngIf="!id && reg.files">Attachments<input type="file" multiple (change)="files = toList($any($event.target).files)"></label>
      </div>
    </div>
    <footer>
      <button type="button" class="ex-btn" (click)="closed.emit()">Cancel</button>
      <button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy">{{ busy ? 'Saving…' : (id ? 'Save' : 'Create') }}</button>
    </footer>
  </div>
</div>`,
  styles: [':host ::ng-deep za-field.wide { grid-column: 1 / -1; } :host ::ng-deep za-field { display: contents; }',
    '.za-sec { grid-column: 1 / -1; margin: 10px 0 0; padding-top: 12px; border-top: 1px solid #ebedf3; font-size: 13px; font-weight: 700; color: #1b1640; }'],
})
export class ZaFormComponent implements OnInit {
  @Input() reg: any;
  @Input() api!: ZaClient;
  @Input() id: number | null = null;
  @Input() values: any = {};
  @Input() preset: any = {};
  @Input() label = '';
  @Output() closed = new EventEmitter<void>();
  @Output() saved = new EventEmitter<any>();
  @Output() openDup = new EventEmitter<any>();
  v: any = {};
  files: File[] = [];
  err = '';
  busy = false;
  dup: any = null;
  force = false;
  credit: any = null;   // v1.44.0
  forceCredit = false;
  changed = false;      // v1.106.16 (QA 2/16) the record was changed in another tab / by another user after this form was opened
  overwrite = false;
  private nav = inject(Router);
  statement(id: number): void { this.closed.emit(); this.nav.navigate(['/main-sidebar/zeo-masters/r/partner', id, 'statement']); }

  get fields(): any[] { return (this.reg?.form || []).filter((f: any) => !(f.name in this.preset) && !(f.restricted && this.values?.restricted_hidden) && !f.readonly && zaWhen(f, this.v)); }
  /** v1.67.27: the section title above the first industry field of each section */
  secTitle(i: number): string {
    const fs = this.fields; const f = fs[i];
    if (!f?.dyn || !f.section) { return ''; }
    const p = fs[i - 1];
    return p?.dyn && p.section === f.section ? '' : f.section;
  }
  /** v1.56.1: long forms (more than 10 fields) get a "More details" title after the last required field (at least the first 6 fields stay on top) */
  get moreAt(): number {
    const fs = this.fields; if (fs.length <= 10) { return 0; }
    let last = -1; fs.forEach((f: any, i: number) => { if (f.required) { last = i; } });
    const at = Math.max(6, last + 1); return at < fs.length - 2 ? at : 0;
  }

  ngOnInit(): void {
    this.label = this.label || this.reg.label;
    for (const f of this.reg.form) {
      let val = this.values?.[f.name];
      if (val === undefined && this.id === null && f.default !== undefined && f.default !== null) val = f.default;   // v1.58.0 model default
      if (val === undefined) val = f.type === 'bool' ? (f.dyn ? null : false) : f.type === 'm2m' ? [] : f.type === 'json' ? [] : (f.type === 'fk' || f.type === 'bool3') ? null : '';
      if (val === null && ['choice', 'text', 'textarea'].includes(f.type)) val = '';
      if (f.type === 'date' && !val && !this.id && f.required) val = today();
      if (f.type === 'json') val = JSON.parse(JSON.stringify(val || []));
      this.v[f.name] = val;
    }
    if (this.id === null && 'is_active' in this.v && this.values?.is_active === undefined) this.v.is_active = true;
  }

  toList(fl: FileList | null): File[] { return fl ? Array.from(fl) : []; }

  /** v1.41.0: the form belongs to a business partner (CRM contact, tenant, owner, vendor…). */
  hasPartnerField(): boolean { return this.fields.some(f => f.name === 'partner'); }
  /** v1.41.0: use the partner the duplicate check found – its name, phones, e-mail and ID fill this record. */
  /** v1.106.9 (bulk test gap 26): an item picked on a new line fills the empty price, unit and VAT code as the server would save them
   *  (POST r/<kind>/preview/ – nothing is saved); they stayed empty until the line was saved */
  zPrev(k: string): void {
    if (this.id || !['product', 'item'].includes(k) || !this.v[k] || !this.reg) { return; }
    const F = ['price', 'unit_price', 'uom', 'unit', 'tax_code', 'tax', 'description', 'account'];
    this.api.post(`r/${this.reg.kind}/preview/`, { ...this.v, ...(this.preset || {}) }).then((r: any) => {
      if (!r || !r.preview) { return; }
      for (const f of F) {
        const c = this.v[f];
        if ((c === '' || c === null || c === undefined || ((f === 'price' || f === 'unit_price') && +c === 0)) && r[f] !== undefined && r[f] !== null
            && (this.fields || []).some((x: any) => x.name === f)) { this.v[f] = r[f]; }
      }
    }).catch(() => {});
  }
  usePartner(): void { if (!this.dup) { return; } this.v['partner'] = this.dup.id; this.dup = null; this.save(); }

  async save(): Promise<void> {
    if (this.busy) { return; }   // v1.106.16 a second click (or Enter) while the first save is on its way
    this.err = ''; this.dup = null; this.credit = null; this.changed = false;
    // v1.41.0: with a business partner chosen, the master fields come from the partner (the server fills them)
    const fromPartner = !this.id && this.hasPartnerField() && !!this.v['partner'];
    const miss = this.fields.filter(f => f.required && !(fromPartner && f.type !== 'fk' && f.type !== 'choice') && (this.v[f.name] === '' || this.v[f.name] === null || this.v[f.name] === undefined));
    if (miss.length) { this.err = miss.map(f => f.label).join(', ') + ' required.'; return; }
    this.busy = true;
    const body: any = { ...this.v, ...this.preset };
    if (this.force) body.force_duplicate = true;
    if (this.forceCredit) body.force_credit = true;
    if (this.id && this.values?._stamp) body._stamp = this.values._stamp;   // v1.106.16 what the form was opened with
    if (this.overwrite) body.force_overwrite = true;
    try {
      const r = this.id ? await this.api.patch(`r/${this.reg.kind}/${this.id}/`, body)
        : await this.api.post(`r/${this.reg.kind}/`, this.files.length ? ZaApiService.form(body, this.files) : body);
      this.saved.emit(r);
    } catch (e: any) { this.err = ZaApiService.error(e); this.dup = e?.error?.duplicate || null; this.credit = e?.error?.credit || null; if (this.credit) this.err = '';
      this.changed = e?.status === 409 && e?.error?.code === 'changed'; }
    this.overwrite = false;
    this.busy = false;
  }

  /** v1.106.16 the latest values of the record in the form (what was typed here is replaced) */
  async reload(): Promise<void> {
    if (!this.id) { return; }
    try {
      this.values = await this.api.get(`r/${this.reg.kind}/${this.id}/`);
      this.v = {}; this.ngOnInit(); this.changed = false; this.err = '';
    } catch (e: any) { this.err = ZaApiService.error(e); }
  }
}

/** Dialog of a workflow action. */
@Component({
  selector: 'za-action',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZaFieldComponent],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="ex-back" (click)="closed.emit()">
  <div class="ex-modal" (click)="$event.stopPropagation()" role="dialog" aria-modal="true" [style.width]="wide ? 'min(900px,100%)' : 'min(620px,100%)'">
    <header><h2>{{ act.label }}</h2><button type="button" (click)="closed.emit()" aria-label="Close">×</button></header>
    <div class="body">
      <p class="hs-note err" *ngIf="err">{{ err }}</p>
      <div class="ex-form">
        <za-field *ngFor="let f of act.fields" [f]="f" [api]="api" [ctx]="rec" [kindOf]="kind" [(value)]="v[f.name]"
                  [class.wide]="['textarea','checklist','results','qtylines'].includes(f.type) || !!f.columns"></za-field>
      </div>
      <p class="hs-muted" *ngIf="!act.fields.length || act.confirm">{{ act.confirm || ('Confirm: ' + act.label.toLowerCase() + '.') }}</p><!-- v1.106.5 the confirmation text in the dialog -->
    </div>
    <footer>
      <button type="button" class="ex-btn" (click)="closed.emit()">Cancel</button>
      <button type="button" class="ex-btn" [class.primary]="act.style !== 'danger'" [class.danger]="act.style === 'danger'" (click)="run()" [disabled]="busy">{{ busy ? 'Working…' : act.label }}</button>
    </footer>
  </div>
</div>`,
  styles: [':host ::ng-deep za-field.wide { grid-column: 1 / -1; } :host ::ng-deep za-field { display: contents; }',
    '.za-sec { grid-column: 1 / -1; margin: 10px 0 0; padding-top: 12px; border-top: 1px solid #ebedf3; font-size: 13px; font-weight: 700; color: #1b1640; }'],
})
export class ZaActionComponent implements OnInit {
  @Input() act: any;
  @Input() api!: ZaClient;
  @Input() kind = '';
  @Input() rec: any;
  @Output() closed = new EventEmitter<void>();
  @Output() done = new EventEmitter<any>();
  v: any = {};
  err = '';
  busy = false;
  get wide(): boolean { return this.act.fields.some((f: any) => f.type === 'results' || f.type === 'qtylines' || !!f.columns); }

  ngOnInit(): void {
    for (const f of this.act.fields) this.v[f.name] = f.type === 'bool' ? false : f.type === 'date' && f.required ? today() : (f.type.startsWith('opt:') ? null : f.type.startsWith('opt-multi') ? [] : undefined);
  }

  async run(): Promise<void> {
    this.err = '';
    const miss = this.act.fields.filter((f: any) => f.required && f.type !== 'bool' && (this.v[f.name] === '' || this.v[f.name] === null || this.v[f.name] === undefined));
    if (miss.length) { this.err = miss.map((f: any) => f.label).join(', ') + ' required.'; return; }
    // v1.106.5 the dialog is the confirmation (its text is shown in it) – no second "Please confirm" window (Confirm, Post … asked twice)
    this.busy = true;
    const body: any = {};
    Object.entries(this.v).forEach(([k, x]) => { if (x !== undefined) body[k] = x; });
    try { this.done.emit(await this.api.post(`r/${this.kind}/${this.rec.id}/do/${this.act.name}/`, body)); }
    catch (e) { this.err = ZaApiService.error(e); }
    this.busy = false;
  }
}

const BOARDS: Record<string, string> = { opportunity: 'stage_label', work_order: 'status_label', unit: 'status_label', lease: 'status_label', reservation: 'status_label',
  lead: 'status_label', quotation: 'status_label', sales_order: 'status_label',
  job: 'status_label', appointment: 'status_label' };   // v1.83.0 Garage: the job queue and the appointments as boards   // v1.33.0 leads, quotations and orders have a board too

/** Any register of a kit app: list (table or board) with filters and Excel export; record page with details, workflow actions,
 *  linked records in the other apps, children, files and history. Route: /main-sidebar/<app>/r/<kind>[/<id>]. */
@Component({
  selector: 'app-za-register',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, ZaFormComponent, ZaActionComponent, ZListDirective, ZaAssetSideComponent, ZaDocRowsComponent, MatIconModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <p class="hs-note err" *ngIf="msg" style="margin:16px">{{ msg }}</p>
    <ng-container *ngIf="reg && !id">
      <div class="header_section">
        <div class="ex-head">
          <div><h1 class="page-title">{{ term(reg.plural) }}</h1><p class="ex-desc">{{ reg.help }}</p></div>
          <div class="ex-actions">
            <span class="hs-tabs2" *ngIf="boardKey || kind === 'activity'"><button type="button" [class.on]="!board && !cal" (click)="cal = false; showBoard(false)">List</button>
              <button type="button" *ngIf="boardKey" [class.on]="board" (click)="cal = false; showBoard(true)">Board</button>
              <button type="button" *ngIf="kind === 'activity'" [class.on]="cal" (click)="showCal()">Calendar</button></span>
            <button type="button" class="ex-btn primary" *ngIf="reg.can_create" (click)="creating = true">+ New {{ lowerWords(term(reg.label)) }}</button><!-- v1.62.0 ui: HR / PRO stay capitals -->
          </div>
        </div>
        <div class="hs-filters">
          <label class="ck" *ngIf="hasStatus"><input type="checkbox" [(ngModel)]="openOnly" (ngModelChange)="load()"> Open only</label>
          <span class="hs-b" *ngIf="span" style="cursor:pointer" (click)="span = null; load()" title="Show all">{{ span.from }} – {{ span.to }} ✕</span>
          <span class="hs-b" *ngIf="hasCardFlt()" style="cursor:pointer" (click)="cardFlt = {}; load()" data-card-filter title="Show all">{{ cardLabel }} ✕</span>
          <ng-container *ngFor="let f of reg.filters"><span class="hs-b" *ngIf="flt[f.name]" style="cursor:pointer" (click)="flt[f.name] = ''; load()" title="Remove">{{ f.label }}: {{ fltLabel(f) }} ✕</span></ng-container>
        </div>
      </div>
      <div class="com_list mt-4">
        <p class="ex-muted" *ngIf="loading">Loading…</p>
        <!-- v1.33.0 month calendar of activities (by due date) -->
        <div *ngIf="!loading && cal" class="za-cal-wrap">
          <div class="ex-head" style="margin-bottom:8px"><div><b>{{ calTitle() }}</b></div><div class="ex-actions">
            <button type="button" class="ex-btn sm" (click)="calMove(-1)">‹</button><button type="button" class="ex-btn sm" (click)="calToday()">Today</button><button type="button" class="ex-btn sm" (click)="calMove(1)">›</button></div></div>
          <div class="za-cal"><div class="h" *ngFor="let w of ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']">{{ w }}</div>
            <div class="c" *ngFor="let c of calCells()" [class.off]="!c.inMonth" [class.today]="c.today">
              <div class="n">{{ c.day }}</div>
              <div class="e" *ngFor="let r of c.rows" (click)="open(r.id)" [class.done]="r.status === 'done'" [class.late]="r.status === 'open' && c.past" [title]="r.subject">
                <span class="k">{{ (r.kind_label || '').slice(0, 1) }}</span> {{ r.subject }}<span class="t" *ngIf="r.due_at"> {{ r.due_at.slice(11, 16) }}</span></div></div></div>
        </div>
        <div class="za-kanban" *ngIf="!loading && board && !cal">
          <div class="za-col" *ngFor="let g of groups()"><h4>{{ g.key || '–' }} <span>{{ g.rows.length }}</span></h4>
            <div class="za-tile" *ngFor="let r of g.rows" (click)="open(r.id)"><b>{{ r._title }}</b><div class="m">{{ r._subtitle }}</div>
              <div class="m" *ngIf="r.value">{{ money(r.value) }}</div><div class="m" *ngIf="r.total">{{ money(r.total) }}</div><div class="m" *ngIf="r.owner_label">{{ r.owner_label }}</div>
              <div class="m" *ngIf="r.score !== undefined"><span class="hs-b" [ngClass]="r.rating === 'hot' ? 'bad' : r.rating === 'warm' ? 'wait' : ''">{{ r.rating_label || '' }}</span> score {{ r.score }}</div>
              <div class="m" *ngIf="r.technician_label">{{ r.technician_label }}</div>
              <div class="m" *ngIf="r.customer_label && kind === 'job'">{{ r.customer_label }}</div>
              <div class="m" *ngIf="r.job_type_label">{{ r.job_type_label }}<span *ngIf="r.bay_label"> · {{ r.bay_label }}</span></div>
              <div class="m za-due" *ngIf="r.promised && kind === 'job'">Promised {{ r.promised | date:'dd/MM HH:mm' }}</div></div></div>
        </div>
        <div class="hs-scroll" *ngIf="!loading && !board && !cal">
          <ng-container *ngFor="let k of [reg.kind]">
          <!-- v1.22.0: the HRMS list – search, filters (Branch…), group by, export, columns, views, saved views -->
          <table class="hs-table za-list" [attr.data-zl-server]="count" (zl-server-search)="serverSearch($event)" (zl-server-export)="excel()" (zl-server-all)="loadAll()" [attr.data-zl-loading-all]="loadingAll ? '' : null">   <!-- v1.79.3 search and export every row on the server -->
            <thead><tr><th *ngFor="let c of reg.cols" [class.r]="c.type === 'decimal'" [attr.data-ztype]="isMoney(c) ? 'money' : null">{{ c.label }}</th><th *ngIf="reg.print_doc"></th><th>Actions</th></tr></thead><!-- v1.62.0 ui: amounts right-aligned with AED; v1.67.9 (screens) item 16: row actions -->
            <tbody>
            <tr class="click" *ngFor="let r of rows" (click)="rowClick($event, r.id)">
              <td *ngFor="let c of reg.cols; let i = index" [class.r]="c.type === 'decimal'">
                <!-- v1.38.0: choice labels, yes / no and status badges are texts of the application, so they follow the user's language (data-translate);
                     v1.73.1: so do the texts of rows that came from an industry pack (r.pack) – product content, as on the HSE pack screens -->
                <span *ngIf="c.name === 'status' || c.name === 'review_status'" class="hs-b" [ngClass]="cls(r[c.name])" data-translate>{{ show(r, c) }}</span>
                <span *ngIf="c.name !== 'status' && c.name !== 'review_status'" [class.hs-code]="i === 0 && (c.name === 'number' || c.name === 'code')"
                      [attr.data-translate]="c.type === 'choice' || c.type === 'bool' || c.type === 'bool3' || c.choices || (r.pack && (c.type === 'text' || c.type === 'textarea' || !c.type)) ? '' : null">{{ show(r, c) }}</span>
              </td>
              <td *ngIf="reg.print_doc"><button type="button" class="ex-btn sm" (click)="zprint.open(reg.print_doc, r.id, $event)" data-print-row>Print</button></td>   <!-- v1.67.7 (admin) the company design -->
              <!-- v1.67.9 (screens) item 16: Edit on every row (opens the record ready to change); Delete where the register allows it
                   (set-up records – documents are cancelled / archived instead); a used record answers "in use" and the shared
                   list offers Make inactive -->
              <td class="za-acts" style="white-space:nowrap">
                <button type="button" class="z-row-btn" (click)="editRow($event, r.id)" title="Edit" aria-label="Edit" data-z-row-edit><mat-icon>edit</mat-icon></button>
                <button type="button" class="z-row-btn danger" *ngIf="reg.deletable" (click)="deleteRow($event, r)" title="Delete" aria-label="Delete" data-z-row-delete><mat-icon>delete</mat-icon></button>
              </td>
            </tr>
            </tbody>
          </table>
          </ng-container>
          <p class="hs-empty" *ngIf="!rows.length">Nothing here yet.</p>
          <div class="hs-acts" style="margin-top:10px" *ngIf="count > rows.length"><button type="button" class="ex-btn" (click)="load(true)">Show more ({{ rows.length }} of {{ count }})</button></div>
        </div>
      </div>
    </ng-container>

    <ng-container *ngIf="reg && id && d">
      <div class="header_section">
        <div class="ex-head">
          <div>
            <h1 class="page-title"><button type="button" class="ex-btn sm" (click)="back()" aria-label="Back">‹</button>
              {{ term(reg.label) }} <span class="hs-code">{{ d.number || d.code || '' }}</span> {{ d._title !== (d.number || d.code) ? d._title : '' }}
              <span class="hs-b" *ngIf="d.status_label" [ngClass]="cls(d.status)" style="margin-left:6px">{{ d.status_label }}</span></h1>
            <p class="ex-desc">{{ d._subtitle }}</p>
          </div>
          <div class="ex-actions">
            <button type="button" class="ex-btn" *ngIf="d.can_edit" (click)="editing = true">Edit</button>
            <button type="button" class="ex-btn" *ngIf="reg.can_duplicate" (click)="duplicate()" title="A copy with a new number">Duplicate</button>   <!-- v1.45.0 -->
            <button type="button" class="ex-btn" *ngIf="d.pdf && !d.totals" (click)="pdf()">{{ d.pdf }} PDF</button>   <!-- v1.40.0 -->
            <button type="button" class="ex-btn" *ngIf="d.print_doc" (click)="router.navigate(['/main-sidebar/print-view', d.print_doc, id])" data-print-design>Print</button>   <!-- v1.67.6 (setup) item 6: the company's design -->
            <button type="button" class="ex-btn" *ngIf="d.partner && app !== 'zeo-masters'" (click)="openPartner(d.partner)" [title]="d.partner_label || ''">Business partner</button>   <!-- v1.41.0 -->
            <button type="button" *ngFor="let a of d.actions" class="ex-btn" [class.primary]="a.style === 'primary'" [class.danger]="a.style === 'danger'" (click)="ok = ''; msg = ''; action = a">{{ a.label }}</button>
          </div>
        </div>
      </div>
      <!-- v1.83.0 Garage: where the job is (check-in → delivered), and what needs attention -->
      <div class="com_list mt-3 za-stages" *ngIf="d.stages?.length" data-stages>
        <div class="za-stage" *ngFor="let s of d.stages; let i = index" [class.done]="s.done" [class.cur]="s.current">
          <span class="dot">{{ s.done ? '✓' : i + 1 }}</span><span class="lb">{{ s.label }}</span></div>
      </div>
      <div class="com_list mt-3 za-warns" *ngIf="d.warnings?.length" data-warnings>
        <div class="za-warn" *ngFor="let w of d.warnings">{{ w }}</div>
      </div>
      <!-- v1.41.0 business partner: the app records of this partner, and a possible duplicate side by side -->
      <div class="com_list mt-3 zmst" *ngIf="app === 'zeo-masters' && d.used_in?.length">
        <h3 class="zmst-h">Used in apps</h3>
        <div class="zmst-chips"><button type="button" class="ex-btn sm" *ngFor="let u of d.used_in" (click)="openUse(u)" [disabled]="!u.url && !u.id">{{ u.app }} · {{ u.record }} {{ u.number }}<small *ngIf="u.roles"> – {{ u.roles }}</small></button></div>
      </div>
      <!-- v1.44.0 balances, credit and e-invoice readiness of a business partner -->
      <div class="com_list mt-3 zmst" *ngIf="app === 'zeo-masters' && reg.kind === 'partner' && (d.balances || d.einvoice)">
        <div class="ex-head" style="margin-bottom:6px"><h3 class="zmst-h">Balance{{ d.balances?.company ? ' (company ' + d.balances.company + ')' : '' }}</h3>
          <button type="button" class="ex-btn sm" *ngIf="d.statement" (click)="openStatement(d.statement)">Statement of account</button></div>
        <div class="zm-cards" *ngIf="d.balances">
          <div class="zm-card"><span>Receivable</span><b>{{ money(d.balances.receivable) }}</b></div>
          <div class="zm-card"><span>Payable</span><b>{{ money(d.balances.payable) }}</b></div>
          <div class="zm-card" [class.bad]="d.balances.overdue > 0"><span>Overdue</span><b>{{ money(d.balances.overdue) }}</b></div>
          <div class="zm-card" *ngIf="d.balances.open_orders"><span>Open sales orders</span><b>{{ money(d.balances.open_orders) }}</b></div>
          <div class="zm-card" *ngIf="d.balances.credit_limit !== null && d.balances.credit_limit !== undefined" [class.bad]="d.balances.available < 0"><span>Credit available</span><b>{{ money(d.balances.available) }}</b></div>
          <div class="zm-card bad" *ngIf="d.balances.credit_hold"><span>Credit</span><b>On hold</b></div>
        </div>
        <p class="zm-einv mt-2" *ngIf="d.einvoice" [class.ok]="!d.einvoice.missing.length" [class.miss]="d.einvoice.missing.length">
          E-invoicing{{ d.einvoice.country ? ' (' + d.einvoice.country + ')' : '' }}: {{ d.einvoice.missing.length ? 'missing ' + d.einvoice.missing.join(', ') : 'ready' }}</p>
      </div>
      <div class="com_list mt-3 zmst" *ngIf="app === 'zeo-masters' && d.compare?.length === 2">
        <h3 class="zmst-h">Side by side</h3>
        <div class="hs-scroll"><table class="hs-table" zPlain>
          <tr><th></th><th>First</th><th>Second</th></tr>
          <tr *ngFor="let k of compareKeys"><th>{{ k[1] }}</th><td [class.zmst-same]="d.compare[0][k[0]] && d.compare[0][k[0]] === d.compare[1][k[0]]">{{ d.compare[0][k[0]] || '–' }}</td>
            <td [class.zmst-same]="d.compare[1][k[0]] && d.compare[0][k[0]] === d.compare[1][k[0]]">{{ d.compare[1][k[0]] || '–' }}</td></tr>
        </table></div>
      </div>
      <div class="com_list mt-4">
        <p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
        <div class="hs-split">
          <div style="display:flex;flex-direction:column;gap:14px;min-width:0">
            <div class="hs-card">
              <h3>Details</h3>
              <p class="hs-note info" *ngIf="d.restricted_hidden">Some details are restricted and hidden for you.</p>
              <dl class="hs-kv">
                <ng-container *ngFor="let f of viewFields()"><dt>{{ f.label }}</dt>
                  <dd style="white-space:pre-wrap">{{ show(d, f) || '–' }}</dd></ng-container>
              </dl>
            </div>
            <div class="hs-card" *ngFor="let s of dynSections()" data-industry-section>   <!-- v1.67.27 industry fields -->
              <h3>{{ s.title }}</h3>
              <dl class="hs-kv">
                <ng-container *ngFor="let f of s.fields"><dt>{{ f.label }}</dt>
                  <dd style="white-space:pre-wrap">{{ show(d, f) || '–' }}</dd></ng-container>
              </dl>
            </div>
            <div class="hs-card" *ngIf="d.checklist?.length"><h3>Checklist · {{ doneCount(d.checklist) }}/{{ d.checklist.length }}</h3>
              <div class="za-check" *ngFor="let c of d.checklist"><span>{{ c.done ? '☑' : '☐' }}</span> {{ c.item }}</div></div>
            <div class="hs-card" *ngIf="d.results?.length"><h3>Inspection checklist</h3>
              <table class="hs-table" zPlain><tr><th>Item</th><th>Result</th><th>Note</th><th class="r" *ngIf="!d.results[0]?.status">Cost</th></tr>
                <tr *ngFor="let r of d.results" [attr.data-insp]="r.status || null"><td>{{ r.item }} <span class="hs-muted" *ngIf="r.group">· {{ r.group }}</span></td>
                  <td *ngIf="r.status !== undefined"><span class="za-light" [ngClass]="'za-' + (r.status || 'na')">{{ inspLabel(r.status) }}</span></td>   <!-- v1.83.0 Garage: green / amber / red -->
                  <td *ngIf="r.status === undefined"><span class="hs-b" [ngClass]="r.ok === true ? 'ok' : r.ok === false ? 'bad' : ''">{{ r.ok === true ? 'OK' : r.ok === false ? 'Not OK' : '–' }}</span></td>
                  <td>{{ r.note }}</td><td class="r" *ngIf="!d.results[0]?.status">{{ r.cost ? money(r.cost) : '' }}</td></tr></table></div>
            <div class="hs-card" *ngIf="d.tyres?.length"><h3>Tyres</h3>
              <table class="hs-table" zPlain><tr><th>Tyre</th><th class="r">Tread (mm)</th><th class="r">Pressure (psi)</th><th>Note</th></tr>
                <tr *ngFor="let t of d.tyres"><td>{{ t.position }}</td><td class="r"><span [class.za-tread-low]="t.tread !== '' && t.tread !== null && +t.tread < 3">{{ t.tread }}</span></td><td class="r">{{ t.pressure }}</td><td>{{ t.note }}</td></tr></table></div>
            <!-- v1.36.0 People -->
            <div class="hs-card" *ngIf="d.answers?.length"><h3>Answers</h3>
              <dl class="hs-kv"><ng-container *ngFor="let a of d.answers"><dt>{{ a.label }}</dt><dd style="white-space:pre-wrap">{{ a.type === 'yesno' ? (a.value ? 'Yes' : 'No') : (a.value || '–') }}</dd></ng-container></dl></div>
            <div class="hs-card" *ngIf="d.summary?.competencies?.length"><h3>360° summary <span class="hs-b ok" *ngIf="d.overall">overall {{ d.overall }}</span></h3>
              <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Competency</th><th class="r">Self</th><th class="r">Manager</th><th class="r">Peers</th><th class="r">Reports</th><th class="r">Others</th><th class="r">Weighted</th></tr>
                <tr *ngFor="let c of d.summary.competencies"><td>{{ c.name }} <span class="hs-muted">· {{ c.group }}</span></td><td class="r">{{ c.by_relation.self ?? '' }}</td><td class="r">{{ c.by_relation.manager ?? '' }}</td>
                  <td class="r">{{ c.by_relation.peer ?? '' }}</td><td class="r">{{ c.by_relation.subordinate ?? '' }}</td><td class="r">{{ c.by_relation.customer ?? '' }}</td><td class="r"><b>{{ c.avg ?? '' }}</b></td></tr></table></div>
              <div class="hs-kv3" style="margin-top:10px"><div *ngFor="let k of objKeys(d.summary.counts)"><small>{{ d.summary.counts[k].label }}</small><b>{{ d.summary.counts[k].done }} / {{ d.summary.counts[k].total }} answered</b></div></div>
              <h4 *ngIf="d.summary.strengths?.length" style="margin:12px 0 4px">Strengths</h4><div class="hs-ev" *ngFor="let x of d.summary.strengths"><div class="t">{{ x.text }}</div><div class="m">{{ x.who || x.relation }}</div></div>
              <h4 *ngIf="d.summary.improve?.length" style="margin:12px 0 4px">What could improve</h4><div class="hs-ev" *ngFor="let x of d.summary.improve"><div class="t">{{ x.text }}</div><div class="m">{{ x.who || x.relation }}</div></div>
              <h4 *ngIf="d.summary.answers?.length" style="margin:12px 0 4px">Open questions</h4><div class="hs-ev" *ngFor="let x of d.summary.answers"><div class="t"><i>{{ x.q }}</i><br>{{ x.text }}</div><div class="m">{{ x.who || x.relation }}</div></div></div>
            <div class="hs-card" *ngIf="d.steps?.length"><h3>Actions · {{ d.progress || 0 }}%</h3><div class="za-bar"><span [style.width.%]="d.progress || 0"></span></div>
              <div class="za-check" *ngFor="let x of d.steps" style="margin-top:6px"><span>{{ x.done ? '☑' : '☐' }}</span> <b>{{ x.area }}</b> – {{ x.action }} <span class="hs-muted">{{ x.kind }}{{ x.due ? ' · due ' + dd(x.due) : '' }}</span></div></div>
            <div class="hs-card" *ngIf="d.questions?.length && kind === 'survey'"><h3>Questions</h3><ol style="padding-left:18px;font-size:13.5px"><li *ngFor="let q of d.questions">{{ q.text }} <span class="hs-muted">({{ q.type }})</span></li></ol></div>
            <div class="hs-card" *ngIf="isList(d.items) && d.items.length && !hasTable('items')"><h3>Lines</h3>   <!-- v1.67.31: a text "items" (onboarding checklist steps) is not a list of lines -->
              <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>#</th><th>Product / description</th><th class="r">Qty</th><th>Unit</th><th class="r">Unit price</th><th class="r">Disc %</th><th class="r">Tax %</th><th class="r">Net</th><th class="r">Total</th></tr>
                <tr *ngFor="let l of d.items; let i = index"><td>{{ i + 1 }}</td><td><b>{{ l.product_label }}</b><div class="hs-muted" *ngIf="l.description && l.description !== l.product_label">{{ l.description }}</div>
                  <span class="hs-b bad" *ngIf="l.below_min">below minimum price</span></td>
                  <td class="r">{{ l.qty }}</td><td>{{ l.uom }}</td><td class="r">{{ money(l.unit_price) }}</td><td class="r">{{ l.discount_pct || '' }}</td><td class="r">{{ l.tax_rate }}</td><td class="r">{{ money(l.net) }}</td><td class="r">{{ money(l.total) }}</td></tr></table></div></div>
            <div class="hs-card" *ngFor="let t of tablesShown()"><h3>{{ t.label }}</h3>   <!-- v1.40.0 table fields -->
              <div class="hs-scroll"><table class="hs-table" zPlain><tr><th *ngFor="let c of t.columns" [class.r]="c.type === 'number'">{{ c.label }}</th></tr>
                <tr *ngFor="let row of t.rows"><td *ngFor="let c of t.columns" [class.r]="c.type === 'number'">
                  <a *ngIf="c.type === 'link' && row[c.key]" [href]="row[c.key]" target="_blank" rel="noopener" class="za-walink">Open</a><ng-container *ngIf="c.type !== 'link'">{{ tv(c, row) }}</ng-container></td></tr></table></div>
              <p class="hs-muted" *ngIf="t.count > t.rows.length" data-table-more style="margin:8px 0 0">{{ T('Showing {0} of {1}.', [num(t.rows.length), num(t.count)]) }}
                <a class="hs-rlink" *ngIf="t.more_link" [href]="t.more_link" (click)="$event.preventDefault(); router.navigateByUrl(t.more_link)">{{ T('The full list: {0}', [T(t.more_label)]) }}</a></p></div>
            <div class="hs-card" *ngIf="d.preview" data-fr-preview><h3>Preview · {{ d.preview.note }}</h3>   <!-- v1.79.4 financial report designer -->
              <div class="hs-scroll"><table class="hs-table" zPlain><tr><th *ngFor="let c of d.preview.columns" [class.r]="c.type === 'number'">{{ c.label }}</th></tr>
                <tr *ngFor="let row of d.preview.rows" [style.font-weight]="row._b ? 700 : null" [style.height.px]="row._k === 'blank' ? 10 : null">
                  <td *ngFor="let c of d.preview.columns" [class.r]="c.type === 'number'"
                      [style.border-top]="c.type === 'number' && row._t ? '1px solid #1f2430' : null"
                      [style.border-bottom]="c.type === 'number' && row._t === 'total' ? '3px double #1f2430' : null">{{ c.type === 'number' ? (row[c.key] === null || row[c.key] === undefined ? '' : (row[c.key] | number:'1.0-2')) : row[c.key] }}</td></tr></table></div></div>
            <div class="hs-card" *ngIf="d.lines?.length && kind !== 'finreport'"><h3>Statement lines</h3>
              <table class="hs-table" zPlain><tr><th>Date</th><th>Unit</th><th>Line</th><th class="r">Amount</th></tr>
                <tr *ngFor="let l of d.lines"><td>{{ dd(l.date) }}</td><td>{{ l.unit }}</td><td>{{ l.text }}</td><td class="r" [style.color]="l.amount < 0 ? '#b42318' : null">{{ money(l.amount) }}</td></tr></table></div>
            <ng-container *ngFor="let c of d.children"><za-doc-rows *ngIf="c.rows_mode" [c]="c" [api]="api" [parentKind]="kind" [parentId]="id" style="display:contents"
                (changed)="reload()" (add)="addChild($event)" (openRow)="goRec(c.kind, $event.id)"></za-doc-rows></ng-container>   <!-- v1.86.0 (#222) document rows -->
            <div class="hs-card" *ngFor="let c of plainChildren()">
              <h3>{{ term(c.label) }} <button type="button" class="hs-rlink" *ngIf="c.can_add" (click)="addChild(c)">+ Add</button></h3>
              <div class="hs-scroll"><table class="hs-table" zPlain>
                <tr><th *ngFor="let col of c.cols" [class.r]="col.type === 'decimal'">{{ col.label }}</th></tr>
                <tr class="click" *ngFor="let r of c.rows" (click)="goRec(c.kind, r.id)">
                  <td *ngFor="let col of c.cols" [class.r]="col.type === 'decimal'"><span [class.hs-b]="col.name === 'status'" [ngClass]="col.name === 'status' ? cls(r.status) : ''">{{ show(r, col) }}</span></td>
                </tr></table></div>
              <p class="hs-empty" *ngIf="!c.rows.length">None yet.</p>
              <p class="hs-muted" *ngIf="c.count > c.rows.length" data-child-more style="margin:8px 0 0">{{ T('Showing {0} of {1}.', [num(c.rows.length), num(c.count)]) }}
                <button type="button" class="hs-rlink" (click)="moreChild(c)" [disabled]="c.loading">{{ c.loading ? T('Loading…') : T('Show {0} more', [num(Math.min(1000, c.count - c.rows.length))]) }}</button></p>
            </div>
          </div>
          <div class="hs-side">
            <za-asset-side *ngIf="app === 'zeo-assets'" [kind]="kind" [d]="d" [api]="api" style="display:contents"></za-asset-side>
            <div class="hs-card" *ngIf="d.sign_page || d.take_page || d.results_page || d.my_sheet || d.points_available !== undefined || (d.rate !== undefined && d.question_count !== undefined)"><h3>{{ kind === 'survey' ? 'Survey' : kind === 'review_360' ? 'Review' : kind === 'reward' ? 'Points' : 'Signing' }}</h3>
              <div class="hs-kv3" *ngIf="d.rate !== undefined && d.question_count !== undefined"><div><small>Responses</small><b>{{ d.responses }} / {{ d.invited }}</b></div><div><small>Rate</small><b>{{ d.rate }}%</b></div><div><small>Questions</small><b>{{ d.question_count }}</b></div></div>
              <div class="hs-kv3" *ngIf="d.reviewers_total !== undefined"><div><small>Reviewers answered</small><b>{{ d.reviewers_done }} / {{ d.reviewers_total }}</b></div></div>
              <p *ngIf="d.points_available !== undefined">Available: <b>{{ d.points_available }}</b> points</p>
              <div class="hs-acts" style="margin-top:6px">
                <button type="button" class="ex-btn primary sm" *ngIf="d.can_sign && d.sign_page" (click)="go(d.sign_page)">Sign now</button>
                <button type="button" class="ex-btn sm" *ngIf="d.signed_file" (click)="api.file('sign/' + id + '/document/', d.number + '-signed.pdf', { signed: 1 })">Signed PDF</button>
                <button type="button" class="ex-btn primary sm" *ngIf="d.can_take && d.take_page" (click)="go(d.take_page)">Take the survey</button>
                <button type="button" class="ex-btn sm" *ngIf="d.results_page && reg.manages" (click)="go(d.results_page)">Results</button>
                <button type="button" class="ex-btn primary sm" *ngIf="d.my_sheet" (click)="go(d.my_sheet)">Give my review</button></div>
              <p class="hs-muted" *ngIf="d.public_link" style="font-size:12px;margin-top:6px">Outside signer link: {{ d.public_link }}</p></div>
            <div class="hs-card" *ngIf="d.open_report" data-fr-card><h3>Report</h3>
              <p class="hs-muted" style="font-size:12.5px;margin:0 0 6px">Under Reports with period, drill down, Excel and PDF on the letterhead.</p>
              <button type="button" class="ex-btn primary sm" (click)="go(d.open_report)" data-fr-open>{{ d.open_report_label || 'Open the report' }}</button></div>
            <div class="hs-card" *ngIf="d.totals"><h3>Totals · {{ d.totals.currency }}</h3>
              <dl class="hs-kv"><dt>Subtotal</dt><dd>{{ money(d.totals.subtotal) }}</dd><dt *ngIf="d.totals.discount">Discount</dt><dd *ngIf="d.totals.discount">-{{ money(d.totals.discount) }}</dd>
                <dt>Tax</dt><dd>{{ money(d.totals.tax) }}</dd><dt><b>Total</b></dt><dd><b>{{ money(d.totals.total) }}</b></dd></dl>
              <p class="hs-note err" *ngIf="d.approval_note && d.status === 'approval'">{{ d.approval_note }}</p>
              <button type="button" class="ex-btn sm" *ngIf="d.pdf && !d.pdfs" (click)="pdf()" style="margin-top:6px">PDF</button>
              <div class="za-pdfs" *ngIf="d.pdfs?.length" data-pdfs><small>Print</small>   <!-- v1.83.0 several printed documents (Garage: job card, estimate, quotation, tax invoice) -->
                <button type="button" class="ex-btn sm" *ngFor="let x of d.pdfs" (click)="pdf(x.doc)" [attr.data-pdf]="x.doc">{{ x.label }}</button></div></div>
            <div class="hs-card" *ngIf="d.attainment"><h3>Attainment</h3>
              <div class="hs-kv3"><div><small>Target</small><b>{{ money(d.attainment.target) }}</b></div><div><small>Actual</small><b>{{ money(d.attainment.actual) }}</b></div>
                <div><small>%</small><b [style.color]="d.attainment.pct >= 100 ? '#1f7a4d' : null">{{ d.attainment.pct }}%</b></div></div>
              <div class="za-bar"><span [style.width.%]="d.attainment.pct > 100 ? 100 : d.attainment.pct"></span></div></div>
            <div class="hs-card" *ngIf="d.forecast"><h3>Forecast</h3>
              <div class="hs-kv3"><div><small>Probability</small><b>{{ d.forecast.probability }}%</b></div><div><small>Weighted</small><b>{{ money(d.forecast.weighted) }}</b></div></div></div>
            <div class="hs-card" *ngIf="d.money"><h3>Money</h3>
              <div class="hs-kv3"><div><small>Billed</small><b>{{ money(d.money.billed) }}</b></div><div><small>Paid</small><b>{{ money(d.money.paid) }}</b></div>
                <div><small>Overdue</small><b [style.color]="d.money.overdue ? '#b42318' : null">{{ money(d.money.overdue) }}</b></div></div></div>
            <div class="hs-card" *ngIf="d.sla"><h3>Service level</h3>
              <dl class="hs-kv"><dt>Respond by</dt><dd [style.color]="d.sla.response_late ? '#b42318' : null">{{ w(d.sla.response_due) }}</dd>
                <dt>Fix by</dt><dd [style.color]="d.sla.resolve_late ? '#b42318' : null">{{ w(d.sla.resolve_due) }}</dd>
                <ng-container *ngIf="d.cost_total !== undefined"><dt>Cost so far</dt><dd>{{ money(d.cost_total) }}</dd></ng-container>
                <ng-container *ngIf="d.sla.state"><dt>Now</dt><dd [style.color]="d.sla.state.includes('late') ? '#b42318' : '#1d6b37'">{{ d.sla.state }}</dd></ng-container></dl></div>
            <div class="hs-card" *ngIf="d.conversation?.length" data-conversation><h3>Conversation</h3>   <!-- v1.51.0 HR helpdesk -->
              <div *ngFor="let m of d.conversation" style="padding:6px 0;border-bottom:1px solid #eef0f2;white-space:pre-wrap;font-size:13px">
                <div class="hs-muted">{{ m.from_employee ? 'Employee' : (m.by || 'HR') }}{{ m.internal ? ' · internal note' : '' }}{{ m.kind === 'resolved' ? ' · solution' : '' }} · {{ w(m.at) }}</div>{{ m.text }}</div></div>
            <div class="hs-card" *ngIf="d.tenant"><h3>Tenant (Property)</h3><b>{{ d.tenant.name }}</b><div class="hs-muted">{{ d.tenant.lease }} · {{ d.tenant.phone }} {{ d.tenant.email }}</div></div>
            <div class="hs-card" *ngIf="d.current"><h3>Current lease</h3><b>{{ d.current.tenant }}</b><div class="hs-muted">{{ d.current.lease }} · ends {{ dd(d.current.end) }} · rent {{ money(d.current.rent) }}</div></div>
            <div class="hs-card" *ngIf="d.work_orders?.length"><h3>Maintenance</h3>
              <div class="za-row" *ngFor="let w of d.work_orders"><span>{{ w.number }} {{ w.title }}</span><span class="bd">{{ w.status }}</span></div></div>
            <div class="hs-card" *ngIf="linkList().length"><h3>Linked in ZEO</h3>
              <div *ngFor="let l of linkList()" style="font-size:13px;margin:3px 0"><span class="hs-muted">{{ l.k }}:</span> {{ l.v }}</div></div>
            <div class="hs-card" *ngIf="d.versions?.length"><h3>Versions</h3>
              <div class="za-row" *ngFor="let v of d.versions" (click)="open(v.id)"><span>{{ v.number }}</span><span class="bd">{{ v.status }}</span></div></div>
            <div class="hs-card" *ngIf="reg.files">
              <h3>Files</h3>
              <div class="hs-files"><button type="button" class="hs-file" *ngFor="let f of d.files" (click)="api.download(f.id, f.name)">📎 {{ f.name }}{{ f.portal ? ' · portal' : '' }}</button></div>
              <p class="hs-empty" *ngIf="!d.files?.length">No files.</p>
              <label class="ex-btn sm" style="margin-top:6px;cursor:pointer">Attach…<input type="file" multiple hidden (change)="attach($any($event.target).files, false)"></label>
              <label class="ex-btn sm" style="margin:6px 0 0 6px;cursor:pointer" *ngIf="app === 'zeo-property'">Attach for the portal…<input type="file" multiple hidden (change)="attach($any($event.target).files, true)"></label>
            </div>
            <div class="hs-card"><h3>History</h3>
              <div class="hs-ev" *ngFor="let h of d.history"><div class="t">{{ h.text }}</div><div class="m">{{ h.by }}<br>{{ w(h.at) }}</div></div></div>
          </div>
        </div>
      </div>
    </ng-container>
  </div>
</div>
<za-form *ngIf="creating && reg" [reg]="reg" [api]="api" [values]="newValues()" [label]="term(reg.label)" (closed)="creating = false" (saved)="created($event)" (openDup)="creating = false; open($event.id)"></za-form>
<za-form *ngIf="editing && reg" [reg]="reg" [api]="api" [id]="id" [values]="d" [label]="term(reg.label)" (closed)="editing = false" (saved)="d = $event; editing = false; ok = 'Saved.'"></za-form>
<za-form *ngIf="child" [reg]="child.reg" [api]="api" [preset]="child.preset" (closed)="child = null" (saved)="child = null; reload()"></za-form>
<za-action *ngIf="action" [act]="action" [api]="api" [kind]="kind" [rec]="d" (closed)="action = null" (done)="acted($event)"></za-action>`,
})
export class ZaRegisterComponent implements OnInit, OnDestroy {
  zprint = inject(ZPrintService);   // v1.67.7 (admin) the Print row action (reg.print_doc: the app is active and the user may print it)
  app = '';
  api!: ZaClient;
  info: any = null;
  regs: any[] = [];
  reg: any = null;
  kind = '';
  id: number | null = null;
  rows: any[] = [];
  count = 0;
  q = '';
  flt: Record<string, string> = {};
  fopts: Record<string, any[]> = {};
  openOnly = false;
  loading = true;
  board = false;
  d: any = null;
  msg = '';
  ok = '';
  creating = false;
  editing = false;
  action: any = null;
  child: any = null;
  w = when; dd = day; cls = stClass; money = money;
  private sub?: Subscription;
  private timer: any;

  constructor(private za: ZaApiService, private route: ActivatedRoute, public router: Router) {}

  get boardKey(): string { return BOARDS[this.kind] || ''; }
  get hasStatus(): boolean { return this.reg?.cols.some((c: any) => c.name === 'status'); }

  ngOnInit(): void {
    document.addEventListener('zeo-list-changed', this.listChanged);
    // v1.105.8 the query too: Goods receipts → Deliveries (r/doc?kind=receipt → ?kind=delivery) is the same route with another
    // query – with the path only, the list stayed on the first one ("every option opens the same screen")
    this.sub = combineLatest([this.route.paramMap, this.route.queryParamMap]).pipe(auditTime(0)).subscribe(async ([pm]) => {
      this.app = appOf(this.router.url);
      this.api = this.za.for(this.app);
      this.kind = pm.get('kind') || '';
      this.id = pm.get('id') ? Number(pm.get('id')) : null;
      this.msg = ''; this.ok = ''; this.d = null; this.board = false;
      // v1.105.8 the last list goes at once – it stayed on screen while the next one loaded
      if (this.reg && this.reg.kind !== this.kind) { this.reg = null; }
      this.rows = [];
      try {
        [this.info, this.regs] = await Promise.all([this.api.info(), this.api.registers()]);
        this.reg = this.regs.find(r => r.kind === this.kind) || null;
        if (!this.reg) {
          // v1.106.11 the server's reason: a list of a feature that is switched off said "You have no access" (Sales › Commission statements)
          let why = '';
          try { await this.api.get(`r/${this.kind}/`, { limit: 1 }); } catch (e: any) { why = (e?.error?.detail || '').toString(); }
          this.msg = /switched off/i.test(why) ? why : 'You have no access to this list.';
          return;
        }
        if (this.id) {
          await this.reload();
          // v1.67.9 (screens): opened by the list's Edit – the form at once
          if (this.route.snapshot.queryParamMap.get('edit') === '1' && this.d?.can_edit) { this.editing = true; }
        }
        else {
          const qp = this.route.snapshot.queryParamMap;
          this.flt = {};
          for (const f of this.reg.filters) {
            this.flt[f.name] = qp.get(f.name) || '';
            if (f.type === 'fk' && f.options) this.fopts[f.name] = await this.api.options(f.options).catch(() => []);
          }
          this.openOnly = qp.get('open') === '1';
          // v1.22.0: a dashboard figure opens its records for the same period
          this.span = qp.get('date_field') ? { date_field: qp.get('date_field'), from: qp.get('from') || '', to: qp.get('to') || '' } : null;
          // v1.106.9 (test 11) a dashboard card's own conditions: overdue only, one branch, no record without a branch – the list adds up to the card
          this.cardFlt = {};
          for (const k of ['overdue', 'branch', 'branch_only']) { const v = qp.get(k); if (v && /^[0-9,]+$/.test(v)) { this.cardFlt[k] = v; } }
          this.creating = !!qp.get('new');
          const ej = qp.get('exportjob');   // v1.79.3 the notice "Export ready" downloads the file
          if (ej) { this.api.jobFile(ej, `${this.kind}.xlsx`).catch(() => this.msg = i18nT('The file is no longer kept – export again.')); }
          await this.load();
        }
      } catch (e) { this.msg = ZaApiService.error(e); }
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); document.removeEventListener('zeo-list-changed', this.listChanged); }
  /** v1.45.0: ticking a row's checkbox (list selection for mass actions) does not open the record. */
  rowClick(ev: Event, id: number): void {
    const t = ev.target as HTMLElement;
    if (t.closest('td.zl-selcell, input, label')) { return; }
    // v1.46.0: with "edit cells in the list" on, a double-click edits the cell – wait a moment before opening the record
    if (t.closest('table.zl-inline')) {
      clearTimeout(this.clickTimer);
      if ((ev as MouseEvent).detail > 1) { return; }
      this.clickTimer = setTimeout(() => { if (!document.querySelector('input.zl-cellin')) { this.open(id); } }, 320);
      return;
    }
    this.open(id);
  }
  private clickTimer: any = null;
  /** v1.45.0: a mass action on the list changed rows – load them again. */
  private listChanged = () => { if (!this.id && this.reg) { this.load(); } };
  /** v1.45.0 Duplicate: a copy of this record with a new number; it opens. */
  async duplicate(): Promise<void> {
    this.msg = ''; this.ok = '';
    try {
      const r = await this.api.post(`r/${this.kind}/${this.id}/duplicate/`, {});
      this.router.navigate([base(this.app), 'r', this.kind, r.id]);
      setTimeout(() => this.ok = 'Copy made – check it and save your changes.', 600);
    } catch (e) { this.msg = ZaApiService.error(e); }
  }

  isMoney(c: any): boolean {   // v1.62.0 ui
    if (c?.dyn) { return !!c.money; }
    // v1.106.13 (QA 11) the field name too: in Arabic the label never matched, so every number column was marked as money; minutes, cycles,
    // units and factors were "(AED)" in English as well
    const t = `${c?.name || ''} ${c?.label || ''}`;
    return c?.type === 'decimal' && !/(hour|day|qty|quantity|rate|%|percent|score|\bkm\b|point|weight|size|area|sq|level|age|minute|_min\b|\bmin\b|cycle|\bunits\b|_units\b|factor|ratio|count|lead_time|duration|capacity|efficiency|yield|_pct\b|_hours?\b|_days?\b)/i.test(t);
  }
  lowerWords(s: string): string { return (s || '').split(' ').map(w => /^[A-Z0-9]{2,}$/.test(w) ? w : w.toLowerCase()).join(' '); }   // v1.62.0 ui
  term(label: string): string {
    const t = this.info?.terms || {};
    const k = (label || '').toLowerCase();
    return t[k] || label;
  }

  appName(label: string): string { return ({ ZeoProperty: 'Property', ZeoCRM: 'CRM', ZeoMaintenance: 'Maintenance' } as any)[label] || ''; }
  soon(): void { clearTimeout(this.timer); this.timer = setTimeout(() => this.load(), 300); }
  span: any = null;   // v1.22.0
  /** v1.106.9 the conditions of the dashboard card that opened the list (overdue, branch, branch_only) */
  cardFlt: Record<string, string> = {};
  hasCardFlt(): boolean { return Object.keys(this.cardFlt).length > 0; }
  readonly cardLabel = i18nT('As on the dashboard card');
  fltLabel(f: any): string {
    const v = this.flt[f.name];
    if (f.type === 'choice') return (f.choices || []).find((c: any) => c.value === v)?.label || v;
    if (f.type === 'fk') return (this.fopts[f.name] || []).find((o: any) => String(o.id) === String(v))?.label || v;
    return v === '1' ? 'Yes' : v === '0' ? 'No' : v;
  }

  async load(more = false, quiet = false): Promise<void> {
    this.loading = !more && !quiet;   // v1.79.3 a server search keeps the list (and its search box) on the page
    try {
      const r = await this.api.get(`r/${this.kind}/`, { q: this.q, ...this.flt, ...(this.span || {}), ...this.cardFlt, open: this.openOnly ? 1 : '', offset: more ? this.rows.length : 0, limit: 1000 });
      this.rows = more ? this.rows.concat(r.results) : r.results;
      this.count = r.count;
    } catch (e) { this.msg = ZaApiService.error(e); }
    this.loading = false;
  }

  /** Board columns in their natural order (stages of the chosen pipeline, or the status list), empty ones included. */
  groups(): { key: string; rows: any[] }[] {
    const out: { key: string; rows: any[] }[] = this.columns().map(k => ({ key: k, rows: [] as any[] }));
    for (const r of this.rows) {
      const k = r[this.boardKey] || '';
      let g = out.find(x => x.key === k);
      if (!g) { g = { key: k, rows: [] }; out.push(g); }
      g.rows.push(r);
    }
    return out;
  }

  stageOpts: any[] = [];

  // v1.33.0 calendar of activities
  cal = false;
  calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  async showCal(): Promise<void> { this.cal = true; this.board = false; this.openOnly = false; await this.load(); }
  calTitle(): string { return this.calMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); }
  calMove(n: number): void { this.calMonth = new Date(this.calMonth.getFullYear(), this.calMonth.getMonth() + n, 1); }
  calToday(): void { this.calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1); }
  calCells(): any[] {
    const first = new Date(this.calMonth.getFullYear(), this.calMonth.getMonth(), 1);
    const start = new Date(first); start.setDate(first.getDate() - ((first.getDay() + 6) % 7));
    const t = new Date(); const tk = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    const byDay: Record<string, any[]> = {};
    for (const r of this.rows) { if (r.due_at) { const k = String(r.due_at).slice(0, 10); (byDay[k] = byDay[k] || []).push(r); } }
    const out: any[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({ day: d.getDate(), inMonth: d.getMonth() === this.calMonth.getMonth(), today: k === tk, past: k < tk,
        rows: (byDay[k] || []).sort((a, b) => String(a.due_at).localeCompare(String(b.due_at))) });
    }
    return out;
  }

  columns(): string[] {
    if (this.kind === 'opportunity') {
      const p = (this.fopts['pipeline'] || []).find(x => String(x.id) === String(this.flt['pipeline']));
      return p ? this.stageOpts.filter(s => s.label.startsWith(p.label + ' ›')).map(s => s.label) : [];
    }
    if (this.kind === 'lead') return ['New', 'Working', 'Nurturing', 'Qualified', 'Converted', 'Disqualified'].filter(l => !this.openOnly || !['Converted', 'Disqualified'].includes(l));
    const st = (this.reg?.filters || []).find((f: any) => f.name === 'status');
    return st ? st.choices.map((c: any) => c.label).filter((l: string) => !this.openOnly || !['Closed', 'Cancelled', 'Lost', 'Ended', 'Expired'].includes(l)) : [];
  }

  async showBoard(on: boolean): Promise<void> {
    this.board = on;
    if (on && this.kind === 'opportunity') {
      this.stageOpts = await this.api.options('stages').catch(() => []);
      if (!this.flt['pipeline'] && this.fopts['pipeline']?.length) this.flt['pipeline'] = String(this.fopts['pipeline'][0].id);
    }
    await this.load();
  }

  async reload(): Promise<void> {
    try { this.d = await this.api.get(`r/${this.kind}/${this.id}/`); } catch (e) { this.msg = ZaApiService.error(e); }
  }

  show(r: any, c: any): string {
    const v = r[c.name + '_label'] !== undefined && r[c.name + '_label'] !== '' ? r[c.name + '_label'] : r[c.name];
    if (v === null || v === undefined || v === '') return '';
    if (c.name === 'review_status') return v === 'to_review' ? 'To review' : 'Reviewed';
    if (c.type === 'bool' || c.type === 'bool3') return v === true ? 'Yes' : v === false ? 'No' : '';
    if (c.type === 'date') return day(v);
    if (c.type === 'datetime') return when(v);
    if (c.dyn && c.type === 'decimal') return c.money ? money(v) : Number(v).toLocaleString('en', { maximumFractionDigits: 3 });   // v1.67.27 industry numbers
    if (c.type === 'decimal') return money(v);
    if (Array.isArray(v)) return v.map(x => typeof x === 'object' ? Object.values(x).join(' ') : x).join(', ');
    return String(v);
  }

  viewFields(): any[] {
    const seen = new Set<string>();
    return [...this.reg.cols, ...this.reg.form, ...(this.d?.info || [])]
      .filter((f: any) => (f.type !== 'json' || f.name === 'tags') && f.name !== 'status' && f.name !== 'review_status' && !seen.has(f.name) && seen.add(f.name)
        && !f.dyn   // v1.67.27 industry fields: their own cards (dynSections)
        && (f.required || this.show(this.d, f) !== ''));   // empty optional fields are left out of the record page
  }

  /** v1.67.27: the industry fields of the record, one card per section (only the record's industry; empty ones left out unless required). */
  dynSections(): { title: string; fields: any[] }[] {
    const out: { title: string; fields: any[] }[] = [];
    const seen = new Set<string>();
    for (const f of (this.reg?.form || [])) {
      if (!f.dyn || seen.has(f.name) || !zaWhen(f, this.d)) { continue; }
      seen.add(f.name);
      if (!(f.required || this.show(this.d, f) !== '')) { continue; }
      const t = f.section || 'More details';
      let s = out.find(x => x.title === t);
      if (!s) { s = { title: t, fields: [] }; out.push(s); }
      s.fields.push(f);
    }
    return out;
  }

  linkList(): { k: string; v: string }[] {
    const l = this.d?.links || {};
    const names: Record<string, string> = { unit: 'Unit', reservation: 'Reservation', renewal_lease: 'Lease to renew', inspection: 'Inspection',
      crm: 'CRM opportunity', bill: 'Billing record', first_contact_due: 'First contact due', first_contacted_at: 'First contact',
      previous: 'Revised from', sales_order: 'Sales order', quotation: 'Quotation', sign_request: 'Signature' };
    return Object.entries(l).filter(([k, v]) => v && k !== 'late').map(([k, v]) => ({ k: names[k] || k, v: /_(due|at)$/.test(k) ? when(v) : String(v) }));
  }

  doneCount(c: any[]): number { return c.filter(x => x.done).length; }
  open(id: number): void { this.router.navigate([base(this.app), 'r', this.kind, id]); }
  /** v1.67.9 (screens) item 16: the row's Edit – the record opens with its form */
  editRow(ev: Event, id: number): void { ev.stopPropagation(); this.router.navigate([base(this.app), 'r', this.kind, id], { queryParams: { edit: 1 } }); }
  /** v1.67.9 (screens) item 16: the row's Delete – asks first; a record in use is refused with the reason (make it inactive instead) */
  async deleteRow(ev: Event, r: any): Promise<void> {
    ev.stopPropagation();
    if (!(await zConfirm(i18nT('Delete "{0}"?', [r._title || r.number || r.code || r.id])))) { return; }
    try { await this.api.del(`r/${this.kind}/${r.id}/`); zToast(i18nT('Deleted.')); await this.load(); }
    catch (e: any) {
      // v1.73.1 (1.73 screen rules): a used record – the server says what uses it; offer "Make inactive" when it has an active flag
      const b = e?.error || {};
      if (e?.status === 409 && b.code === 'used' && b.active_field) {
        if (await zConfirm(b.detail)) {
          try { await this.api.patch(`r/${this.kind}/${r.id}/`, { [b.active_field]: false }); zToast(i18nT('Made inactive.')); await this.load(); }
          catch (e2) { zToast(ZaApiService.error(e2), 'err'); }
        }
        return;
      }
      zToast(ZaApiService.error(e), 'err');
    }
  }
  goRec(kind: string, id: number): void { this.router.navigate([base(this.app), 'r', kind, id]); }
  /** v1.79.3 a record with many lines (a stock document of 375 items): the first 300 come with the record, the rest 1,000 at a time */
  readonly T = i18nT;
  readonly Math = Math;
  num(n: number): string { return Number(n || 0).toLocaleString(); }
  async moreChild(c: any): Promise<void> {
    c.loading = true;
    try {
      const r: any = await this.api.get(`r/${c.kind}/`, { parent: `${c.fk}:${this.id}`, limit: 1000, offset: c.rows.length });
      c.rows = [...c.rows, ...(r.results || [])];
      c.count = r.count ?? c.count;
    } catch (e) { this.msg = ZaApiService.error(e); }
    c.loading = false;
  }
  /** v1.41.0 business partners */
  readonly compareKeys: [string, string][] = [['number', 'Number'], ['name', 'Name'], ['kind', 'Individual / company'], ['mobile', 'Mobile'], ['email', 'E-mail'],
    ['id_number', 'ID number'], ['tax_id', 'Tax no.'], ['roles', 'Roles'], ['used_in', 'Used in'], ['created', 'Created']];
  openPartner(id: number): void { this.router.navigate(['/main-sidebar/zeo-masters/r/partner', id]); }
  openStatement(id: number): void { this.router.navigate(['/main-sidebar/zeo-masters/r/partner', id, 'statement']); }   // v1.44.0
  openUse(u: any): void {
    if (u?.url) { this.router.navigateByUrl(u.url); return; }   // v1.42.0 Projects, HSE, HRMS pages
    if (u?.slug && u?.kind && u?.id) { this.router.navigate(['/main-sidebar', u.slug, 'r', u.kind, u.id]); }
  }
  back(): void { this.router.navigate([base(this.app), 'r', this.kind]); }
  created(r: any): void { this.creating = false; this.open(r.id); }
  /** v1.106.9 + New on a list opened with a filter starts with that filter: Accounting › Credit notes (r/doc?kind=credit) made a
   *  customer invoice, Supplier bills an invoice, Payments a receipt – the kind of the screen is now chosen in the form (it can be changed) */
  private newVals: any = null; private newKey = '';
  newValues(): any {
    const key = JSON.stringify(this.flt || {});
    if (this.newVals && key === this.newKey) { return this.newVals; }
    const out: any = {};
    for (const f of (this.reg?.form || [])) {
      const v = (this.flt || {})[f.name];
      if (v === undefined || v === null || v === '' || f.readonly || f.name === 'status') { continue; }
      if (f.type === 'choice') { out[f.name] = v; }
      else if (f.type === 'fk' && /^\d+$/.test(String(v))) { out[f.name] = +v; }
    }
    this.newVals = out; this.newKey = key; return out;
  }
  isList(v: any): boolean { return Array.isArray(v); }   // v1.67.31

  acted(r: any): void {
    const label = this.action?.label;
    this.action = null;
    if (r?.created && r.created.app === this.app && (r.created.kind !== this.kind || r.created.id !== this.id)) {
      this.router.navigate([base(this.app), 'r', r.created.kind, r.created.id]);
      return;
    }
    this.d = r;
    this.ok = r?.result?.message || `${label}: done.`;
    if (r?.result?.password) this.ok += ` Password: ${r.result.password} (also e-mailed).`;
    const dl = r?.result?.download;   // v1.96.0 a file made by the action (EDI, e-invoice JSON, CSR …)
    if (dl?.data && dl?.name) {
      const bin = atob(dl.data); const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: dl.mime || 'application/octet-stream' })); a.download = dl.name; a.click();
    }
    if (r?.result?.open_url && /^https:\/\//.test(r.result.open_url)) window.open(r.result.open_url, '_blank', 'noopener');   // v1.96.0 punch-out catalogue
    if (typeof r?.result?.open === 'string' && /^r\/[a-z_]+\/\d+$/.test(r.result.open)) this.router.navigateByUrl(`${base(this.app)}/${r.result.open}`);   // v1.96.0 the record made
    else if (typeof r?.result?.open === 'string' && /^\/main-sidebar\/[a-z-]+\/[a-z0-9_/-]+$/.test(r.result.open)) this.router.navigateByUrl(r.result.open);   // v1.106.5 a record of another app (CRM → Sales, Projects)
  }

  plainChildren(): any[] { return (this.d?.children || []).filter((c: any) => !c.rows_mode); }   // v1.86.0 (#222)

  addChild(c: any): void {
    const reg = this.regs.find(x => x.kind === c.kind);
    if (reg) this.child = { reg, preset: { [c.fk]: this.id } };
  }

  async attach(fl: FileList | null, portal: boolean): Promise<void> {
    if (!fl?.length) return;
    try { this.d = await this.api.post(`r/${this.kind}/${this.id}/files/`, ZaApiService.form({ portal }, Array.from(fl))); this.ok = 'File attached.'; }
    catch (e) { this.msg = ZaApiService.error(e); }
  }

  go(url: string): void { this.router.navigateByUrl(url); }   // v1.36.0
  objKeys(o: any): string[] { return Object.keys(o || {}); }
  /** v1.83.0: an inspection's results and tyres are drawn with their green / amber / red lights above – not again as plain tables */
  tablesShown(): any[] { const t = this.d?.tables || []; return this.d?.results?.[0]?.status !== undefined ? t.filter((x: any) => x.name !== 'results' && x.name !== 'tyres') : t; }
  inspLabel(s: string): string { return ({ green: 'OK (green)', amber: 'Soon (amber)', red: 'Now (red)', na: 'Not checked' } as any)[s || 'na'] || '–'; }   // v1.83.0
  hasTable(n: string): boolean { return (this.d?.tables || []).some((t: any) => t.name === n); }   // v1.40.0
  tv(c: any, row: any): string {   // v1.40.0 a table cell on the record page
    const v = row[c.key];
    if (c.type === 'opt') return row[c.key + '_label'] || v || '';
    if (c.type === 'number') return v === null || v === undefined || v === '' ? '' : money(v);
    if (c.type === 'bool') return v ? 'Yes' : 'No';
    if (c.type === 'date') return v ? this.dd(v) : '';
    if (c.type === 'choice' && v) { const hit = ((c.options || '') + '|' + (c.all_options || '')).split('|').map((x: string) => x.split('=')).find((x: string[]) => x[0] === v); return hit ? (hit[1] || hit[0]) : v; }   // v1.67.8 (fixes) item 7: labels of stored values too
    return v === null || v === undefined ? '' : String(v);
  }

  pdf(doc = ''): void {   // v1.33.0 quotation / sales order PDF; v1.83.0 doc = which printed document of the record
    const name = `${this.d?.number || this.d?.quote_number || this.kind}${doc && doc !== 'jobcard' ? '-' + doc : ''}.pdf`;
    const path = this.kind === 'quotation' ? `quotation/${this.id}/pdf/` : this.kind === 'sales_order' ? `sales-order/${this.id}/pdf/` : `r/${this.kind}/${this.id}/pdf/`;   // v1.40.0 any register with a printed document
    this.api.file(path, name, doc ? { doc } : undefined).catch(e => this.msg = ZaApiService.error(e));
  }

  /** v1.106.9 Filter / Sort / Group by / Totals of the shared list tools on a long list: the rest of the rows, 1,000 a call, up to
   *  ALL_LIMIT (the footer of the list says so when the list is longer) */
  static readonly ALL_LIMIT = 20000;
  loadingAll = false;
  async loadAll(): Promise<void> {
    if (this.loadingAll) { return; }
    this.loadingAll = true;
    try {
      while (this.rows.length < this.count && this.rows.length < ZaRegisterComponent.ALL_LIMIT) {
        const had = this.rows.length;
        await this.load(true, true);
        if (this.rows.length <= had) { break; }
      }
    } finally { this.loadingAll = false; }
  }

  /** v1.79.3 the list's search (all columns) runs on the server – every row, not only the 1,000 loaded */
  serverSearch(e: Event): void {
    const q = String((e as CustomEvent).detail || '');
    if (q === this.q) { return; }
    this.q = q;
    this.load(false, true);
  }

  excel(): void {
    this.api.file(`r/${this.kind}/export/`, `${this.kind}.xlsx`, { q: this.q, ...this.flt, open: this.openOnly ? 1 : '' }).catch(e => this.msg = ZaApiService.error(e));
  }
}
