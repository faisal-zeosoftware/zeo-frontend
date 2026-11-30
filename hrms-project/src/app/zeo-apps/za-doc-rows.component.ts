/** v1.86.0 (#222) document rows on every transaction screen (quotations, orders, purchase orders, invoices, bills, credit / debit notes):
 *  item, section (with its subtotal, prices shown or hidden), note and text block rows; drag to order; optional rows (not in the total
 *  until accepted); cost and margin for managers with the minimum-margin warning; the unit on the row; rows pasted from Excel or copied
 *  from another document. The server keeps the order and the totals; this component only shows and sends. */
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ZaApiService, ZaClient, money } from './za-api.service';
import { zConfirm } from '../shared-ui/z-confirm';
import { zToast } from '../shared-ui/z-toast';
import { i18nT } from '../shared-ui/i18n-core';

@Component({
  selector: 'za-doc-rows',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="hs-card" data-rows [attr.data-rows-kind]="c.kind">
  <h3 class="dr-head">{{ T(c.label) }}
    <span class="dr-tools" *ngIf="c.can_edit">
      <button type="button" class="hs-rlink" (click)="add.emit(c)" data-rows-add="item">+ {{ T('Item') }}</button>
      <button type="button" class="hs-rlink" (click)="open('section')" data-rows-add="section">+ {{ T('Section heading') }}</button>
      <button type="button" class="hs-rlink" (click)="open('note')" data-rows-add="note">+ {{ T('Note') }}</button>
      <button type="button" class="hs-rlink" (click)="open('text')" data-rows-add="text">+ {{ T('Text block') }}</button>
      <button type="button" class="hs-rlink" (click)="open('paste')" data-rows-add="paste">{{ T('Paste from Excel') }}</button>
      <button type="button" class="hs-rlink" *ngIf="c.copy_from?.length" (click)="open('copy')" data-rows-add="copy">{{ T('Copy rows from…') }}</button>
    </span>
  </h3>

  <div class="dr-bar" *ngIf="mode" data-rows-bar>
    <ng-container *ngIf="mode === 'section' || mode === 'note'">
      <input class="ex-in" [(ngModel)]="text" [placeholder]="mode === 'section' ? T('Section title, e.g. Ground floor') : T('Note printed on the document')" data-rows-text (keydown.enter)="send()">
      <label *ngIf="mode === 'section'" class="dr-chk"><input type="checkbox" [(ngModel)]="hide"> {{ T('Hide the prices of this section') }}</label>
    </ng-container>
    <ng-container *ngIf="mode === 'text'">
      <select class="ex-in" [(ngModel)]="textId" (ngModelChange)="pickText()" data-rows-lib>
        <option [ngValue]="null">{{ T('Write a new text…') }}</option>
        <option *ngFor="let t of c.texts || []" [ngValue]="t.id">{{ t.title }}</option>
      </select>
      <textarea class="ex-in" rows="4" [(ngModel)]="text" [placeholder]="T('Terms, scope, exclusions …')" data-rows-text></textarea>
      <label class="dr-chk"><input type="checkbox" [(ngModel)]="keep"> {{ T('Also keep it in the standard texts') }}</label>
    </ng-container>
    <ng-container *ngIf="mode === 'paste'">
      <p class="hs-muted dr-help">{{ T('Copy the rows in Excel and paste them here: item code or name, quantity, price (and discount %). A line "# Title" makes a section, a line "> text" a note.') }}</p>
      <textarea class="ex-in" rows="6" [(ngModel)]="text" data-rows-text></textarea>
    </ng-container>
    <ng-container *ngIf="mode === 'copy'">
      <select class="ex-in" [(ngModel)]="fromId" data-rows-from>
        <option [ngValue]="null">{{ T('Choose the document') }}</option>
        <option *ngFor="let d of c.copy_from" [ngValue]="d.id">{{ d.label }}</option>
      </select>
    </ng-container>
    <span class="dr-acts">
      <button type="button" class="ex-btn primary sm" (click)="send()" [disabled]="busy" data-rows-go>{{ busy ? T('Working…') : T(mode === 'paste' ? 'Add the rows' : mode === 'copy' ? 'Copy the rows' : 'Add') }}</button>
      <button type="button" class="ex-btn sm" (click)="mode = ''">{{ T('Cancel') }}</button>
    </span>
    <p class="hs-note err" *ngIf="err" data-rows-err>{{ err }}</p>
  </div>

  <div class="hs-scroll"><table class="hs-table dr-table" zPlain>
    <tr><th *ngIf="c.can_edit" class="dr-grip-h"></th><th *ngFor="let col of cols()" [class.r]="isNum(col)">{{ col.label }}</th>
      <ng-container *ngIf="c.show_cost"><th class="r">{{ T('Cost') }}</th><th class="r">{{ T('Margin') }}</th><th class="r">%</th></ng-container><th *ngIf="c.can_edit"></th></tr>
    <ng-container *ngFor="let r of c.rows; let i = index">
      <tr [attr.data-row]="r.row_type" [attr.data-row-id]="r.id" [class.dr-over]="overId === r.id" [class.dr-opt]="r.optional"
          [attr.draggable]="c.can_edit ? 'true' : null" (dragstart)="dragId = r.id" (dragover)="$event.preventDefault(); overId = r.id" (dragleave)="overId = null"
          (drop)="$event.preventDefault(); drop(r.id)" (dragend)="dragId = null; overId = null">
        <td *ngIf="c.can_edit" class="dr-grip" [title]="T('Drag to move')">⋮⋮</td>
        <ng-container [ngSwitch]="r.row_type">
          <ng-container *ngSwitchCase="'section'">
            <td [attr.colspan]="span() - 1" class="dr-sec" (click)="openRow.emit(r)">{{ r.description }}
              <span class="dr-tag" *ngIf="r.hide_prices">{{ T('prices hidden on the document') }}</span></td>
            <td class="r dr-sec" data-row-subtotal>{{ m(r.subtotal) }}</td>
          </ng-container>
          <td *ngSwitchCase="'note'" [attr.colspan]="span()" class="dr-note" (click)="openRow.emit(r)">{{ r.description }}</td>
          <td *ngSwitchCase="'text'" [attr.colspan]="span()" class="dr-text" (click)="openRow.emit(r)">{{ r.text || r.description }}</td>
          <ng-container *ngSwitchDefault>
            <td *ngFor="let col of cols()" [class.r]="isNum(col)" (click)="openRow.emit(r)">{{ show(r, col) }}
              <span class="dr-tag" *ngIf="col === cols()[0] && r.optional">{{ T('Optional') }}</span></td>
            <ng-container *ngIf="c.show_cost"><td class="r">{{ m(r.cost) }}</td><td class="r" [class.dr-low]="r.low_margin">{{ m(r.margin) }}</td>
              <td class="r" [class.dr-low]="r.low_margin" [title]="r.low_margin ? T('Below the minimum margin of {0}%', [c.min_margin]) : ''" [attr.data-row-low]="r.low_margin ? 1 : null">{{ r.margin_pct === null || r.margin_pct === undefined ? '' : r.margin_pct + '%' }}</td></ng-container>
          </ng-container>
        </ng-container>
        <td *ngIf="c.can_edit" class="dr-row-acts">
          <button type="button" class="hs-rlink" *ngIf="r.row_type === 'item' && r.optional" (click)="op('accept', { row: r.id })" data-row-accept>{{ T('Accept') }}</button>
          <button type="button" class="hs-rlink" *ngIf="r.row_type === 'item' && !r.optional" (click)="op('set', { row: r.id, field: 'optional', value: true })" [title]="T('Offer it as an option: not in the total until accepted')">{{ T('Make optional') }}</button>
          <button type="button" class="hs-rlink" *ngIf="r.row_type === 'section'" (click)="op('set', { row: r.id, field: 'hide_prices', value: !r.hide_prices })">{{ r.hide_prices ? T('Show prices') : T('Hide prices') }}</button>
          <button type="button" class="hs-rlink" (click)="move(i, -1)" [disabled]="i === 0" [attr.aria-label]="T('Move up')">↑</button>
          <button type="button" class="hs-rlink" (click)="move(i, 1)" [disabled]="i === c.rows.length - 1" [attr.aria-label]="T('Move down')">↓</button>
          <button type="button" class="hs-rlink danger" (click)="remove(r)" data-row-del [attr.aria-label]="T('Remove')">✕</button>
        </td>
      </tr>
    </ng-container>
    <tr *ngIf="c.optional_total" class="dr-foot"><td [attr.colspan]="span()" class="r hs-muted" data-rows-opt-total>{{ T('Optional rows (not in the total): {0}', [m(c.optional_total)]) }}</td></tr>
  </table></div>
  <p class="hs-empty" *ngIf="!c.rows.length">{{ T('None yet.') }}</p>
  <p class="hs-muted dr-mm" *ngIf="c.show_cost" data-rows-min-margin>{{ T('Minimum margin %') }}
    <input class="ex-in" type="number" min="0" max="100" step="0.5" [(ngModel)]="mm" [placeholder]="c.min_margin ?? ''" style="width:90px">
    <button type="button" class="hs-rlink" (click)="op('min_margin', { value: mm })">{{ T('Save') }}</button></p>
  <p class="hs-note err" *ngIf="c.low_margin_rows" data-rows-margin-warn>{{ T('{0} rows are below the minimum margin of {1}%.', [c.low_margin_rows, c.min_margin]) }}</p>
</div>`,
  styles: [`
    .dr-head { display:flex; flex-wrap:wrap; align-items:center; gap:10px; }
    .dr-tools { display:flex; flex-wrap:wrap; gap:4px 12px; font-weight:400; font-size:13px; }
    .dr-bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; background:#f6f7fb; border:1px solid #e3e6ef; border-radius:8px; padding:10px; margin:0 0 10px; }
    .dr-bar .ex-in { flex:1 1 280px; min-width:0; }
    .dr-bar textarea.ex-in { flex-basis:100%; }
    .dr-help { flex-basis:100%; margin:0; font-size:12.5px; }
    .dr-chk { font-size:13px; display:flex; gap:6px; align-items:center; }
    .dr-acts { display:flex; gap:6px; }
    .dr-table td { cursor:pointer; }
    .dr-grip, .dr-grip-h { width:18px; color:#9aa0ad; cursor:grab; user-select:none; }
    .dr-sec { font-weight:700; background:#eef1f8; }
    .dr-note { font-style:italic; color:#4a5060; }
    .dr-text { white-space:pre-wrap; color:#30364a; }
    .dr-tag { display:inline-block; margin-left:8px; font-size:11px; font-weight:600; color:#6b4fa0; background:#f1ecfa; border-radius:10px; padding:1px 8px; }
    .dr-opt td { color:#6c7283; }
    .dr-over td { border-top:2px solid #5b4bdb; }
    .dr-low { color:#b42318; font-weight:600; }
    .dr-row-acts { white-space:nowrap; text-align:right; }
    .dr-row-acts .danger { color:#b42318; }
    .dr-mm { display:flex; align-items:center; gap:8px; font-size:12.5px; margin:8px 0 0; }
    .dr-foot td { border-top:1px solid #e3e6ef; }
  `]
})
export class ZaDocRowsComponent {
  @Input() c: any;
  @Input() api!: ZaClient;
  @Input() parentKind = '';
  @Input() parentId: any;
  @Output() changed = new EventEmitter<void>();
  @Output() add = new EventEmitter<any>();
  @Output() openRow = new EventEmitter<any>();

  mode = '';
  text = '';
  hide = false;
  keep = false;
  textId: any = null;
  fromId: any = null;
  busy = false;
  err = '';
  dragId: any = null;
  mm: any = null;
  overId: any = null;

  T(s: string, a: any[] = []): string { return i18nT(s, a); }
  m(v: any): string { return v === null || v === undefined || v === '' ? '' : money(v); }
  isNum(col: any): boolean { return col.type === 'decimal' || col.type === 'number'; }
  cols(): any[] { return (this.c.cols || []).filter((x: any) => !['row_type', 'optional', 'hide_prices', 'sequence'].includes(x.name)); }
  span(): number { return this.cols().length + (this.c.show_cost ? 3 : 0); }
  show(r: any, col: any): string {
    const v = r[col.name + '_label'] ?? r[col.name];
    if (v === null || v === undefined) return '';
    if (this.isNum(col)) return money(v);
    return String(v);
  }

  open(mode: string): void { this.mode = mode; this.text = ''; this.hide = false; this.keep = false; this.textId = null; this.fromId = null; this.err = ''; }
  pickText(): void { const t = (this.c.texts || []).find((x: any) => x.id === this.textId); if (t) this.text = t.body; }

  async op(op: string, body: any = {}): Promise<boolean> {
    this.busy = true; this.err = '';
    try {
      const r: any = await this.api.post(`rows/${this.parentKind}/${this.parentId}/`, { op, ...body });
      if (r?.message) zToast(r.message);
      this.changed.emit();
      return true;
    } catch (e) { this.err = ZaApiService.error(e); if (!this.mode) zToast(this.err); return false; } finally { this.busy = false; }
  }

  async send(): Promise<void> {
    let ok = false;
    if (this.mode === 'section' || this.mode === 'note') ok = await this.op('add', { row_type: this.mode, description: this.text, hide_prices: this.hide });
    else if (this.mode === 'text') ok = await this.op('add', { row_type: 'text', text: this.text, keep: this.keep, text_id: this.textId });
    else if (this.mode === 'paste') ok = await this.op('paste', { text: this.text });
    else if (this.mode === 'copy') ok = await this.op('copy', { from_id: this.fromId });
    if (ok) this.mode = '';
  }

  async drop(targetId: any): Promise<void> {
    const from = this.dragId; this.dragId = null; this.overId = null;
    if (from === null || from === targetId) return;
    const ids = this.c.rows.map((r: any) => r.id).filter((x: any) => x !== from);
    ids.splice(ids.indexOf(targetId), 0, from);
    await this.op('reorder', { ids });
  }

  async move(i: number, step: number): Promise<void> {
    const ids = this.c.rows.map((r: any) => r.id);
    const j = i + step;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await this.op('reorder', { ids });
  }

  async remove(r: any): Promise<void> {
    if (!(await zConfirm(i18nT('Remove this row?')))) return;
    await this.op('delete', { row: r.id });
  }
}
