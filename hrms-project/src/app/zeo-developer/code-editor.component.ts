import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges, ViewChild } from '@angular/core';
import { EditorView, basicSetup } from 'codemirror';
import { python } from '@codemirror/lang-python';
import { EditorState, StateEffect, StateField, RangeSet } from '@codemirror/state';
import { Decoration, DecorationSet, keymap } from '@codemirror/view';
import { indentWithTab } from '@codemirror/commands';

const markLine = StateEffect.define<number | null>();
const lineMark = Decoration.line({ attributes: { style: 'background:#fde2e1' } });
const errorLine = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(markLine)) {
        if (e.value === null || e.value < 1 || e.value > tr.state.doc.lines) { deco = Decoration.none; }
        else { const l = tr.state.doc.line(e.value); deco = RangeSet.of([lineMark.range(l.from)]); }
      }
    }
    return deco;
  },
  provide: f => EditorView.decorations.from(f),
});

/** v1.74.0 ZEO Developer – the script editor (CodeMirror 6, Python highlighting, line numbers, the error line marked). */
@Component({
  selector: 'zd-code-editor',
  standalone: true,
  template: `<div #host class="zd-editor" [attr.data-zd-editor]="''" [style.min-height.px]="height"></div>`,
  styles: [`.zd-editor { border: 1px solid #d5d8e2; border-radius: 8px; overflow: hidden; background: #fff; direction: ltr; text-align: start; }
            :host ::ng-deep .cm-editor { font-size: 13px; min-height: inherit; direction: ltr; text-align: start; } :host ::ng-deep .cm-scroller { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }`],
})
export class ZdCodeEditorComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('host', { static: true }) host!: ElementRef<HTMLDivElement>;
  @Input() code = '';
  @Input() readonly = false;
  @Input() errorLine: number | null = null;
  @Input() height = 320;
  @Output() codeChange = new EventEmitter<string>();
  private view?: EditorView;

  ngAfterViewInit(): void {
    this.view = new EditorView({
      parent: this.host.nativeElement,
      state: EditorState.create({
        doc: this.code || '',
        extensions: [basicSetup, python(), EditorView.editorAttributes.of({ dir: 'ltr' }), EditorView.contentAttributes.of({ dir: 'ltr' }), keymap.of([indentWithTab]), errorLine, EditorState.readOnly.of(this.readonly), EditorState.tabSize.of(4),
          EditorView.updateListener.of(u => { if (u.docChanged) { const t = u.state.doc.toString(); this.code = t; this.codeChange.emit(t); } })],
      }),
    });
    this.mark();
  }

  ngOnChanges(ch: SimpleChanges): void {
    if (!this.view) { return; }
    if (ch['code'] && this.code !== this.view.state.doc.toString()) {
      this.view.dispatch({ changes: { from: 0, to: this.view.state.doc.length, insert: this.code || '' } });
    }
    if (ch['errorLine']) { this.mark(); }
  }

  private mark(): void { this.view?.dispatch({ effects: markLine.of(this.errorLine || null) }); }

  /** Test helpers (Playwright) and the "Insert example" button. */
  insert(text: string): void { const v = this.view; if (!v) { return; } const p = v.state.selection.main.head; v.dispatch({ changes: { from: p, insert: text } }); v.focus(); }

  ngOnDestroy(): void { this.view?.destroy(); }
}
