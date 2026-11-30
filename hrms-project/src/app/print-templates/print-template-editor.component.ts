// v1.62.0 print – the print template editor: blocks and style (block editor) or the full HTML / CSS, with a live preview and versions
import { ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Subject, Subscription, debounceTime } from 'rxjs';
import { I18N_UI, i18nT } from '../shared-ui/i18n.service';
import { LANG_LABEL, PrintTemplatesApi, PtItem, PtMeta, PtPlaceholder, PtPreview, PtSettings, PtTemplate, PtVersion } from './print-templates.service';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window

@Component({
  selector: 'app-print-template-editor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule, ...I18N_UI],
  styleUrls: ['../leave-policy/leave-policy.css', './print-templates.css'],
  template: `
<div class="container pt-ed" data-no-help *ngIf="t">
  <div class="pt-edhead">
    <a class="lp-btn" [routerLink]="['/main-sidebar/settings/print-templates']" [queryParams]="{ doc: t.doc_type }"><mat-icon class="z-mirror" aria-hidden="true">arrow_back</mat-icon>{{ 'Print templates' | t }}</a>
    <div class="pt-edtitle">
      <input *ngIf="!t.is_sample" [(ngModel)]="t.name" (ngModelChange)="dirty = true" [attr.aria-label]="'Name' | t" maxlength="120">
      <h1 *ngIf="t.is_sample">{{ t.name | t }}</h1>
      <small>{{ docLabel() | t }} · {{ 'Version' | t }} {{ t.version }} · {{ (t.mode === 'html' ? 'HTML / CSS' : 'Block editor') | t }}</small>
    </div>
    <span class="pt-grow"></span>
    <button class="lp-btn" (click)="showVersions()" *ngIf="!t.is_sample"><mat-icon aria-hidden="true">history</mat-icon>{{ 'Versions' | t }}</button>
    <button class="lp-btn" (click)="openPdf()"><mat-icon aria-hidden="true">picture_as_pdf</mat-icon>PDF</button>
    <button class="lp-btn primary" *ngIf="t.is_sample" (click)="copy()"><mat-icon aria-hidden="true">content_copy</mat-icon>{{ 'Make a copy to edit' | t }}</button>
    <button class="lp-btn primary" *ngIf="!t.is_sample" (click)="save()" [disabled]="busy || !dirty"><mat-icon aria-hidden="true">save</mat-icon>{{ 'Save' | t }}</button>
  </div>
  <div class="lp-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</div>
  <div class="lp-msg pt-ro" *ngIf="t.is_sample" role="note">{{ 'This is a sample of ZEO Books – it is read only. Make a copy to change it; you can try changes here and see them in the preview.' | t }}</div>

  <div class="pt-split">
    <section class="pt-left">
      <div class="lp-tabs pt-etabs" role="tablist">
        <button role="tab" [class.on]="pane === 'blocks'" (click)="pane = 'blocks'" [disabled]="t.mode === 'html'">{{ 'Blocks' | t }}</button>
        <button role="tab" [class.on]="pane === 'style'" (click)="pane = 'style'">{{ 'Style and page' | t }}</button>
        <button role="tab" [class.on]="pane === 'html'" (click)="openHtml()">{{ 'HTML / CSS' | t }}</button>
      </div>

      <!-- blocks -->
      <div class="pt-pane" *ngIf="pane === 'blocks' && t.mode !== 'html'">
        <!-- v1.103.0 the no-code designer of the Sales, Purchase and Accounting documents -->
        <div class="lp-msg pt-copied" *ngIf="copyNotes.length" role="status">
          <b><mat-icon aria-hidden="true">auto_awesome</mat-icon>{{ 'Made from your document' | t }}</b>
          <ul><li *ngFor="let n of copyNotes">{{ n }}</li></ul>
          <small>{{ 'Check the preview with one of your documents, adjust what is not right, then Save and Set as default.' | t }}</small>
        </div>
        <div class="pt-ask" *ngIf="t.trade">
          <label for="pt-ask-box"><mat-icon aria-hidden="true">chat</mat-icon>{{ 'Tell ZEO what to change' | t }}</label>
          <div class="pt-askrow">
            <textarea id="pt-ask-box" rows="2" [(ngModel)]="askText" (keydown.control.enter)="ask()" [placeholder]="'For example: hide the discount column, make the colour green and add our bank details: Emirates NBD, IBAN AE07…' | t"></textarea>
            <button class="lp-btn primary" (click)="ask()" [disabled]="asking || !askText.trim()"><mat-icon aria-hidden="true">auto_fix_high</mat-icon>{{ (asking ? 'Changing…' : 'Change') | t }}</button>
          </div>
          <ul class="pt-asked" *ngIf="askDone.length || askMissed.length" role="status">
            <li *ngFor="let d of askDone"><mat-icon aria-hidden="true">check</mat-icon>{{ d }}</li>
            <li class="miss" *ngFor="let m of askMissed"><mat-icon aria-hidden="true">help_outline</mat-icon>{{ 'Not understood' | t }}: “{{ m }}”</li>
          </ul>
          <div class="pt-askfoot">
            <small>{{ (t.ai ? 'Uses the company AI – write it your own way, in English or Arabic.' : 'Built-in rules: hide / show / rename a column, colour, font size, move a block, add a text, bank details, title, logo side, landscape.') | t }}</small>
            <button class="lp-btn" *ngIf="undoStack.length" (click)="undo()"><mat-icon aria-hidden="true">undo</mat-icon>{{ 'Undo' | t }}</button>
          </div>
        </div>
        <p class="lp-muted">{{ (t.trade ? 'Tick the blocks to print and drag them into order. Open a block to change its columns, names, texts and when it prints.' : 'Tick the blocks to print and put them in order.') | t }}</p>
        <ul class="pt-blocks" *ngIf="t.trade">
          <ng-container *ngFor="let b of s.blocks; let i = index; let last = last">
            <li [class.off]="!b.on" [class.pt-over]="overList === 'blocks' && overIdx === i" (dragover)="dragOver('blocks', i, $event)" (drop)="drop('blocks', i, $event)" (dragleave)="overIdx = -1">
              <span class="pt-grip" draggable="true" (dragstart)="dragStart('blocks', i, $event)" (dragend)="dragEnd()" [title]="'Drag to move' | t" aria-hidden="true"><mat-icon>drag_indicator</mat-icon></span>
              <label><input type="checkbox" [(ngModel)]="b.on" (ngModelChange)="changed()"> {{ blockLabel(b.key) | t }}</label>
              <span class="lp-chip pt-whenchip" *ngIf="b.when">{{ whenLabel(b) }}</span>
              <span class="pt-grow"></span>
              <button class="pt-mv" (click)="openBlock = openBlock === b.key ? '' : b.key" [class.on]="openBlock === b.key" [attr.aria-expanded]="openBlock === b.key" [attr.aria-label]="('Change' | t) + ' ' + blockLabel(b.key)"><mat-icon aria-hidden="true">tune</mat-icon></button>
              <button class="pt-mv" (click)="move(i, -1)" [disabled]="i === 0" [attr.aria-label]="('Move up' | t) + ' ' + blockLabel(b.key)"><mat-icon aria-hidden="true">arrow_upward</mat-icon></button>
              <button class="pt-mv" (click)="move(i, 1)" [disabled]="last" [attr.aria-label]="('Move down' | t) + ' ' + blockLabel(b.key)"><mat-icon aria-hidden="true">arrow_downward</mat-icon></button>
            </li>
            <li class="pt-bedit" *ngIf="openBlock === b.key">
              <ng-container *ngIf="b.key === 'lines'"><ng-container *ngTemplateOutlet="items; context: { name: 'columns', hint: 'Columns of the lines table' }"></ng-container></ng-container>
              <ng-container *ngIf="b.key === 'info'"><ng-container *ngTemplateOutlet="items; context: { name: 'fields', hint: 'Document details' }"></ng-container></ng-container>
              <ng-container *ngIf="b.key === 'totals'"><ng-container *ngTemplateOutlet="items; context: { name: 'totals', hint: 'Totals' }"></ng-container></ng-container>
              <div class="lp-form two" *ngIf="b.key === 'title'">
                <label>{{ 'Title in English' | t }}<input [(ngModel)]="s['doc_title'].en" (ngModelChange)="changed()" maxlength="60" [placeholder]="'Empty = the title of the document' | t"></label>
                <label>{{ 'Title in Arabic' | t }}<input dir="rtl" [(ngModel)]="s['doc_title'].ar" (ngModelChange)="changed()" maxlength="60"></label>
              </div>
              <div class="lp-form two" *ngIf="isText(b.key)">
                <label>{{ 'Heading in English' | t }}<input [(ngModel)]="s['texts'][b.key].title_en" (ngModelChange)="changed()" maxlength="80"></label>
                <label>{{ 'Heading in Arabic' | t }}<input dir="rtl" [(ngModel)]="s['texts'][b.key].title_ar" (ngModelChange)="changed()" maxlength="80"></label>
                <label>{{ 'Text in English' | t }}<textarea rows="4" [(ngModel)]="s['texts'][b.key].en" (ngModelChange)="changed()" maxlength="2000"></textarea></label>
                <label>{{ 'Text in Arabic' | t }}<textarea rows="4" dir="rtl" [(ngModel)]="s['texts'][b.key].ar" (ngModelChange)="changed()" maxlength="2000"></textarea></label>
                <small class="lp-muted pt-full">{{ 'Filled in when printing:' | t }} <code *ngFor="let k of t.trade.tokens">{{ tok(k) }}</code></small>
              </div>
              <div class="lp-form two pt-whenrow">
                <label>{{ 'Print this block' | t }}<select [(ngModel)]="b.when" (ngModelChange)="changed()"><option *ngFor="let w of t.trade.when" [value]="w.key">{{ w.label | t }}</option></select></label>
                <label *ngIf="b.when === 'min'">{{ 'Total at least' | t }}<input type="number" min="0" step="100" [(ngModel)]="b.min" (ngModelChange)="changed()"></label>
              </div>
            </li>
          </ng-container>
        </ul>
        <ng-template #items let-name="name" let-hint="hint">
          <p class="lp-muted">{{ hint | t }} – {{ 'tick, rename in English and Arabic, drag into order.' | t }}</p>
          <ul class="pt-items">
            <li *ngFor="let c of list(name); let j = index" [class.off]="!c.on" [class.pt-over]="overList === name && overIdx === j" (dragover)="dragOver(name, j, $event)" (drop)="drop(name, j, $event)" (dragleave)="overIdx = -1">
              <span class="pt-grip" draggable="true" (dragstart)="dragStart(name, j, $event)" (dragend)="dragEnd()" aria-hidden="true"><mat-icon>drag_indicator</mat-icon></span>
              <input type="checkbox" [(ngModel)]="c.on" (ngModelChange)="changed()" [attr.aria-label]="('Print' | t) + ' ' + c.en">
              <input class="pt-in" [(ngModel)]="c.en" (ngModelChange)="changed()" maxlength="60" [attr.aria-label]="('English name of' | t) + ' ' + c.key">
              <input class="pt-in" dir="rtl" [(ngModel)]="c.ar" (ngModelChange)="changed()" maxlength="60" [attr.aria-label]="('Arabic name of' | t) + ' ' + c.key">
              <button class="pt-mv" (click)="moveIn(name, j, -1)" [disabled]="j === 0" [attr.aria-label]="('Move up' | t) + ' ' + c.en"><mat-icon aria-hidden="true">arrow_upward</mat-icon></button>
            </li>
          </ul>
        </ng-template>
        <ul class="pt-blocks" *ngIf="!t.trade">
          <li *ngFor="let b of s.blocks; let i = index; let last = last" [class.off]="!b.on">
            <label><input type="checkbox" [(ngModel)]="b.on" (ngModelChange)="changed()"> {{ blockLabel(b.key) | t }}</label>
            <span class="pt-grow"></span>
            <button class="pt-mv" (click)="move(i, -1)" [disabled]="i === 0" [attr.aria-label]="('Move up' | t) + ' ' + blockLabel(b.key)"><mat-icon aria-hidden="true">arrow_upward</mat-icon></button>
            <button class="pt-mv" (click)="move(i, 1)" [disabled]="last" [attr.aria-label]="('Move down' | t) + ' ' + blockLabel(b.key)"><mat-icon aria-hidden="true">arrow_downward</mat-icon></button>
          </li>
        </ul>
      </div>

      <!-- style -->
      <div class="pt-pane" *ngIf="pane === 'style'">
        <div class="lp-form two">
          <label *ngIf="t.mode !== 'html'">{{ 'Look' | t }}<select [(ngModel)]="s.look" (ngModelChange)="changed()"><option *ngFor="let l of looks()" [value]="l.key">{{ l.name | t }}</option></select></label>
          <label *ngIf="t.mode !== 'html'">{{ 'Header' | t }}<select [(ngModel)]="s.header" (ngModelChange)="changed()"><option *ngFor="let h of meta?.headers" [value]="h.key">{{ h.label | t }}</option></select></label>
          <label>{{ 'Language' | t }}<select [(ngModel)]="t.language" (ngModelChange)="changed()"><option value="en">{{ 'English' | t }}</option><option value="ar">{{ 'Arabic (right to left)' | t }}</option><option value="bi">{{ 'English + Arabic' | t }}</option></select></label>
          <label>{{ 'Logo position' | t }}<select [(ngModel)]="s.logo_position" (ngModelChange)="changed()"><option value="">{{ 'As in Branding' | t }}</option><option value="left">{{ 'Left' | t }}</option><option value="center">{{ 'Centre' | t }}</option><option value="right">{{ 'Right' | t }}</option></select></label>
          <label>{{ 'Main colour' | t }}<span class="pt-color"><input type="color" [ngModel]="s.primary || '#1f3a5f'" (ngModelChange)="s.primary = $event; changed()"><button class="lp-btn" *ngIf="s.primary" (click)="s.primary = ''; changed()">{{ 'As in Branding' | t }}</button></span></label>
          <label>{{ 'Accent colour' | t }}<span class="pt-color"><input type="color" [ngModel]="s.accent || '#c8a24a'" (ngModelChange)="s.accent = $event; changed()"><button class="lp-btn" *ngIf="s.accent" (click)="s.accent = ''; changed()">{{ 'As in Branding' | t }}</button></span></label>
          <label>{{ 'Font' | t }}<select [(ngModel)]="s.font" (ngModelChange)="changed()"><option *ngFor="let f of meta?.fonts" [value]="f.key">{{ f.label }}</option></select></label>
          <label>{{ 'Heading font' | t }}<select [(ngModel)]="s.heading_font" (ngModelChange)="changed()"><option *ngFor="let f of meta?.fonts" [value]="f.key">{{ f.label }}</option></select></label>
          <label>{{ 'Text size (pt)' | t }}<input type="number" min="6.5" max="13" step="0.5" [(ngModel)]="s.font_size" (ngModelChange)="changed()"></label>
          <label>{{ 'Paper' | t }}<select [(ngModel)]="s.paper" (ngModelChange)="changed()"><option value="A4">A4</option><option value="Letter">Letter</option></select></label>
          <label>{{ 'Orientation' | t }}<select [(ngModel)]="s.orientation" (ngModelChange)="changed()"><option value="portrait">{{ 'Portrait' | t }}</option><option value="landscape">{{ 'Landscape' | t }}</option></select></label>
        </div>
        <fieldset class="pt-margins" *ngIf="s.margins">
          <legend>{{ 'Margins (mm)' | t }}</legend>
          <label>{{ 'Top' | t }}<input type="number" min="0" max="60" [(ngModel)]="s.margins.top" (ngModelChange)="changed()"></label>
          <label>{{ 'Right' | t }}<input type="number" min="0" max="60" [(ngModel)]="s.margins.right" (ngModelChange)="changed()"></label>
          <label>{{ 'Bottom' | t }}<input type="number" min="0" max="60" [(ngModel)]="s.margins.bottom" (ngModelChange)="changed()"></label>
          <label>{{ 'Left' | t }}<input type="number" min="0" max="60" [(ngModel)]="s.margins.left" (ngModelChange)="changed()"></label>
        </fieldset>
      </div>

      <!-- html / css -->
      <div class="pt-pane pt-code" *ngIf="pane === 'html'">
        <div class="pt-modebar" *ngIf="t.mode !== 'html'">
          <p>{{ 'The HTML below is made from the blocks. Switch to HTML / CSS to change it freely – the block editor then no longer applies to this template.' | t }}</p>
          <button class="lp-btn primary" (click)="toHtml()">{{ 'Switch to HTML / CSS' | t }}</button>
        </div>
        <div class="pt-modebar" *ngIf="t.mode === 'html'">
          <p>{{ djHelp }}</p>
          <button class="lp-btn" (click)="toBlocks()">{{ 'Back to the block editor' | t }}</button>
        </div>
        <div class="pt-codetabs">
          <button [class.on]="codeTab === 'html'" (click)="codeTab = 'html'">HTML</button>
          <button [class.on]="codeTab === 'css'" (click)="codeTab = 'css'">CSS</button>
        </div>
        <textarea #htmlBox *ngIf="codeTab === 'html'" class="pt-src" spellcheck="false" [(ngModel)]="t.html" (ngModelChange)="changed()" [readonly]="t.mode !== 'html'" [attr.aria-label]="'HTML of the template' | t"></textarea>
        <textarea *ngIf="codeTab === 'css'" class="pt-src" spellcheck="false" [(ngModel)]="t.css" (ngModelChange)="changed()" [readonly]="t.mode !== 'html'" [attr.aria-label]="'CSS of the template' | t"></textarea>
        <div class="pt-ph">
          <div class="pt-phhead"><b>{{ 'Placeholders' | t }}</b><input type="search" [(ngModel)]="phq" [placeholder]="'Find…' | t" [attr.aria-label]="'Find a placeholder' | t"></div>
          <ul>
            <li *ngFor="let p of placeholders()">
              <button (click)="insert(p)" [disabled]="t.mode !== 'html' || codeTab !== 'html'" [title]="p.snippet"><code>{{ p.loop ? p.path + ' (list)' : p.path }}</code><small>{{ p.loop ? p.fields?.join(', ') : p.example }}</small></button>
            </li>
          </ul>
        </div>
      </div>
    </section>

    <section class="pt-right" [attr.aria-label]="'Preview' | t">
      <div class="pt-prevbar">
        <label>{{ 'Preview with' | t }}
          <select [(ngModel)]="recordId" (ngModelChange)="refresh()"><option [ngValue]="null">{{ 'Sample data' | t }}</option><option *ngFor="let r of records" [ngValue]="r.id">{{ r.label }}</option></select>
        </label>
        <span class="lp-muted" *ngIf="busyPrev">{{ 'Updating…' | t }}</span>
        <span class="lp-muted" *ngIf="!busyPrev && result?.page_count">{{ result?.page_count }} {{ (result?.page_count === 1 ? 'page' : 'pages') | t }}</span>
      </div>
      <div class="lp-msg err pt-tplerr" *ngIf="result && !result.ok" role="alert">{{ result.error }}<span *ngIf="result.line"> – {{ 'line' | t }} {{ result.line }}</span></div>
      <div class="pt-pages"><img *ngFor="let p of result?.pages; let i = index" [src]="'data:image/png;base64,' + p" [alt]="('Page' | t) + ' ' + (i + 1)"></div>
    </section>
  </div>

  <div class="lp-modal-back" *ngIf="versions" (click)="versions = null">
    <div class="lp-modal pt-small" role="dialog" aria-modal="true" [attr.aria-label]="'Versions' | t" (click)="$event.stopPropagation()">
      <header><h2>{{ 'Versions' | t }}</h2><span class="pt-grow"></span><button class="lp-x" (click)="versions = null" [attr.aria-label]="'Close' | t">×</button></header>
      <div class="pt-mbody">
        <table class="lp-lines">
          <thead><tr><th>#</th><th>{{ 'Saved' | t }}</th><th>{{ 'By' | t }}</th><th>{{ 'Note' | t }}</th><th></th></tr></thead>
          <tbody><tr *ngFor="let v of versions">
            <td>{{ v.version }}</td><td>{{ v.saved_at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ v.saved_by }}</td><td>{{ v.note }} <span class="lp-chip" *ngIf="v.mode === 'html'">HTML</span></td>
            <td><span class="lp-badge" *ngIf="v.current">{{ 'Current' | t }}</span><button class="lp-btn" *ngIf="!v.current" (click)="restore(v)">{{ 'Restore' | t }}</button></td>
          </tr></tbody>
        </table>
      </div>
    </div>
  </div>
</div>
<p class="lp-muted pt-loading" *ngIf="!t">{{ msg || ('Loading…' | t) }}</p>`,
})
export class PrintTemplateEditorComponent implements OnInit, OnDestroy {
  @ViewChild('htmlBox') htmlBox?: ElementRef<HTMLTextAreaElement>;
  t: PtTemplate | null = null;
  s: PtSettings = {};
  meta: PtMeta | null = null;
  pane: 'blocks' | 'style' | 'html' = 'blocks';
  codeTab: 'html' | 'css' = 'html';
  dirty = false; busy = false; busyPrev = false;
  msg = ''; err = false;
  result: PtPreview | null = null;
  records: { id: number; label: string }[] = [];
  recordId: number | null = null;
  versions: PtVersion[] | null = null;
  phq = '';
  // v1.103.0 the no-code designer
  askText = ''; asking = false; askDone: string[] = []; askMissed: string[] = [];
  undoStack: { s: PtSettings; lang: string }[] = [];
  copyNotes: string[] = [];
  openBlock = '';
  dragList = ''; dragIdx = -1; overList = ''; overIdx = -1;
  get djHelp(): string { return i18nT('Django template language: placeholders in double braces, if and for tags and the filters. The load and include tags cannot be used.'); }
  private change$ = new Subject<void>();
  private subs: Subscription[] = [];
  private seq = 0;

  constructor(private api: PrintTemplatesApi, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.api.meta().subscribe(m => { this.meta = m; this.cd.markForCheck(); });
    this.subs.push(this.change$.pipe(debounceTime(700)).subscribe(() => this.refresh()));
    this.subs.push(this.route.paramMap.subscribe(p => this.load(Number(p.get('id')))));
    const st = (history.state || {}) as { copyNotes?: string[] };
    if (Array.isArray(st.copyNotes)) { this.copyNotes = st.copyNotes; }
  }

  ngOnDestroy(): void { this.subs.forEach(s => s.unsubscribe()); }

  load(id: number): void {
    this.api.get(id).subscribe({
      next: t => {
        this.t = t; this.s = JSON.parse(JSON.stringify(t.settings || {}));
        if (!this.s.margins) { this.s.margins = { top: 12, right: 14, bottom: 20, left: 14 }; }
        this.pane = t.mode === 'html' ? 'html' : 'blocks'; this.dirty = false;
        this.api.records(t.doc_type).subscribe(r => { this.records = r; this.cd.markForCheck(); });
        this.refresh();
      },
      error: e => this.fail(e),
    });
  }

  docLabel(): string { return this.meta?.doc_types.find(d => d.key === this.t?.doc_type)?.label || this.t?.doc_type || ''; }
  blockLabel(k: string): string { return this.t?.blocks?.find(b => b.key === k)?.label || k; }
  langLabel(l: string): string { return LANG_LABEL[l] || l; }

  changed(): void { this.dirty = true; this.change$.next(); }

  // ---------------------------------------------------------------- v1.103.0 the no-code designer
  looks() { return (this.meta?.looks || []).filter(l => this.t?.trade || !['formal', 'minimal'].includes(l.key)); }
  tok(k: string): string { return '{' + k + '}'; }
  list(name: string): PtItem[] { return (this.s as any)[name] || []; }
  isText(k: string): boolean { return ['bank', 'text1', 'text2', 'text3'].includes(k) && !!this.s['texts']?.[k]; }
  whenLabel(b: { when?: string; min?: number }): string {
    const w = this.t?.trade?.when.find(x => x.key === b.when);
    return w ? i18nT(w.label) + (b.when === 'min' ? ' ' + (b.min || 0).toLocaleString() : '') : '';
  }

  dragStart(name: string, i: number, ev: DragEvent): void {
    this.dragList = name; this.dragIdx = i;
    try { ev.dataTransfer?.setData('text/plain', name + ':' + i); if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = 'move'; } } catch { /* some browsers */ }
  }
  dragOver(name: string, i: number, ev: DragEvent): void {
    if (this.dragList !== name) { return; }
    ev.preventDefault();
    this.overList = name; this.overIdx = i;
  }
  drop(name: string, i: number, ev: DragEvent): void {
    ev.preventDefault();
    if (this.dragList !== name || this.dragIdx < 0 || this.dragIdx === i) { this.dragEnd(); return; }
    const arr = name === 'blocks' ? this.s.blocks! : this.list(name);
    const [x] = arr.splice(this.dragIdx, 1);
    arr.splice(i, 0, x);
    this.dragEnd();
    this.changed();
  }
  dragEnd(): void { this.dragList = ''; this.dragIdx = -1; this.overList = ''; this.overIdx = -1; }
  moveIn(name: string, j: number, d: number): void {
    const a = this.list(name); const k = j + d;
    if (k < 0 || k >= a.length) { return; }
    [a[j], a[k]] = [a[k], a[j]];
    this.changed();
  }

  ask(): void {
    const t = this.t;
    const text = this.askText.trim();
    if (!t || !text || this.asking) { return; }
    this.asking = true;
    this.api.ask({ template_id: t.id, settings: this.s, language: t.language, text }).subscribe({
      next: r => {
        this.undoStack.push({ s: JSON.parse(JSON.stringify(this.s)), lang: t.language });
        this.s = r.settings; t.language = r.language;
        this.askDone = r.changes; this.askMissed = r.not_understood; this.asking = false;
        if (r.changes.length) { this.askText = ''; this.changed(); }
        this.cd.markForCheck();
      },
      error: e => { this.asking = false; this.fail(e); },
    });
  }
  undo(): void {
    const u = this.undoStack.pop();
    if (!u || !this.t) { return; }
    this.s = u.s; this.t.language = u.lang; this.askDone = []; this.askMissed = [];
    this.changed();
  }

  move(i: number, d: number): void {
    const b = this.s.blocks!; const j = i + d;
    [b[i], b[j]] = [b[j], b[i]];
    this.changed();
  }

  body(): any {
    const t = this.t!;
    return { template_id: t.id, settings: this.s, mode: t.mode, html: t.html, css: t.css, language: t.language, record_id: this.recordId, width: 760 };
  }

  refresh(): void {
    if (!this.t) { return; }
    const n = ++this.seq;
    this.busyPrev = true;
    this.api.preview(this.body()).subscribe({
      next: r => { if (n !== this.seq) { return; } this.result = r; this.busyPrev = false; this.cd.markForCheck(); },
      error: e => { if (n !== this.seq) { return; } this.result = { ok: false, error: e?.error?.detail || i18nT('The preview could not be made.') }; this.busyPrev = false; this.cd.markForCheck(); },
    });
  }

  openHtml(): void {
    this.pane = 'html';
    if (this.t && this.t.mode !== 'html') {   // the HTML made from the current blocks
      this.api.get(this.t.id).subscribe(x => {
        if (!this.dirty && this.t) { this.t.html = x.html; this.t.css = x.css; this.cd.markForCheck(); }
      });
    }
  }

  toHtml(): void {
    if (!this.t) { return; }
    if (this.dirty && !this.t.is_sample) { this.msg = i18nT('Save the block changes first – the HTML is made from the saved blocks.'); this.err = true; return; }
    this.t.mode = 'html'; this.changed();
  }

  async toBlocks(): Promise<void> {
    if (!this.t || !(await zConfirm(i18nT('Go back to the block editor? Your HTML / CSS changes are kept in the versions but no longer used.')))) { return; }
    this.t.mode = 'blocks'; this.pane = 'blocks'; this.changed();
  }

  placeholders(): PtPlaceholder[] {
    const q = this.phq.trim().toLowerCase();
    return (this.t?.placeholders || []).filter(p => !q || p.path.toLowerCase().includes(q));
  }

  insert(p: PtPlaceholder): void {
    const box = this.htmlBox?.nativeElement;
    if (!box || !this.t) { return; }
    const a = box.selectionStart ?? this.t.html!.length, b = box.selectionEnd ?? a;
    this.t.html = this.t.html!.slice(0, a) + p.snippet + this.t.html!.slice(b);
    this.changed();
    setTimeout(() => { box.focus(); box.selectionStart = box.selectionEnd = a + p.snippet.length; });
  }

  save(): void {
    const t = this.t!;
    this.busy = true;
    this.api.save(t.id, { name: t.name, settings: this.s, mode: t.mode, html: t.mode === 'html' ? t.html : '', css: t.mode === 'html' ? t.css : '', language: t.language } as any).subscribe({
      next: x => { this.t = x; this.s = JSON.parse(JSON.stringify(x.settings || {})); this.dirty = false; this.busy = false; this.ok(i18nT('Saved as version {0}.', [x.version])); this.refresh(); },
      error: e => { this.busy = false; this.fail(e); },
    });
  }

  copy(): void {
    this.api.copy(this.t!.id).subscribe({ next: c => this.router.navigate(['/main-sidebar/settings/print-templates', c.id]), error: e => this.fail(e) });
  }

  showVersions(): void { this.api.versions(this.t!.id).subscribe({ next: v => { this.versions = v; this.cd.markForCheck(); }, error: e => this.fail(e) }); }

  restore(v: PtVersion): void {
    this.api.restore(this.t!.id, v.version).subscribe({
      next: x => { this.versions = null; this.load(x.id); this.ok(i18nT('Version {0} restored.', [v.version])); },
      error: e => this.fail(e),
    });
  }

  openPdf(): void {
    this.api.previewPdf(this.body()).subscribe({ next: b => { if (b.type === 'application/pdf') { window.open(URL.createObjectURL(b), '_blank'); } } });
  }

  private ok(m: string): void { this.msg = m; this.err = false; this.cd.markForCheck(); }
  private fail(e: any): void { this.msg = e?.error?.detail || e?.message || i18nT('Something went wrong.'); this.err = true; this.cd.markForCheck(); }
}
