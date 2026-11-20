/** v1.73.20 – every multi-choice drop-down (mat-select multiple: branches, departments, categories, designations, employees …)
 * gets "Select all" and "Unselect all" at the top of its list. Before, only some screens had their own "Select All" tick box
 * (about 66 of 263 lists) and none had "Unselect all". The buttons act on the choices the list shows now (after the screen's
 * own search), skip disabled ones, and go through the select's own options so the screen's ngModel and change events follow.
 * A screen's own "Select All" tick box is hidden while the bar is there, so there is one way to do it. */
import { Directive, NgZone, OnDestroy, Optional, Self } from '@angular/core';
import { MatSelect, MatSelectChange } from '@angular/material/select';
import { Subscription } from 'rxjs';
import { i18nT } from './i18n-core';

@Directive({ selector: 'mat-select[multiple]:not([zNoAll])', standalone: true })
export class ZMultiAllDirective implements OnDestroy {
  private sub?: Subscription;

  constructor(@Optional() @Self() private sel: MatSelect, private zone: NgZone) {
    if (!sel) { return; }
    this.sub = sel.openedChange.subscribe(open => { if (open) { setTimeout(() => this.addBar(), 0); } });
  }

  private shown(): any[] {
    return (this.sel.options?.toArray() || []).filter((o: any) => !o.disabled && o._getHostElement?.()?.offsetParent !== null);
  }

  /** The new value = the old one plus / minus the choices shown. Choices a screen's search has taken out of the list keep their
   *  state (mat-select alone would drop them from the value when one shown choice changes). Then the same three things
   *  mat-select does on a click: the form control, selectionChange, valueChange. */
  private set(on: boolean): void {
    this.zone.run(() => {
      const sel: any = this.sel;
      const cmp = (a: any, b: any) => (typeof sel.compareWith === 'function' ? sel.compareWith(a, b) : a === b);
      const cur: any[] = Array.isArray(sel.value) ? [...sel.value] : [];
      const shown = this.shown().map(o => o.value);
      const has = (list: any[], v: any) => list.some(x => cmp(x, v));
      const next = on ? cur.concat(shown.filter(v => !has(cur, v))) : cur.filter(v => !has(shown, v));
      if (next.length === cur.length && next.every((v, i) => cmp(v, cur[i]))) { return; }
      sel.value = next;
      if (typeof sel._onChange === 'function') { sel._onChange(next); }
      sel.selectionChange?.emit(new MatSelectChange(sel, next));
      sel.valueChange?.emit(next);
      sel._changeDetectorRef?.markForCheck();
    });
  }

  private addBar(): void {
    const panel: HTMLElement | undefined = (this.sel as any).panel?.nativeElement;
    if (!panel || panel.querySelector(':scope > .zms-bar')) { return; }
    if ((this.sel.options?.length || 0) < 2) { return; }
    // the screen's own "Select All" tick box (a div holding a mat-checkbox) – hidden, the bar replaces it
    panel.querySelectorAll(':scope > div').forEach((d: Element) => {
      const txt = (d.textContent || '').trim().toLowerCase();
      if (d.querySelector('mat-checkbox') && (txt === 'select all' || txt === i18nT('Select All').toLowerCase())) { (d as HTMLElement).style.display = 'none'; }
    });
    const bar = document.createElement('div');
    bar.className = 'zms-bar';
    bar.setAttribute('style', 'position:sticky;top:0;z-index:2;display:flex;gap:8px;padding:6px 12px;background:#fff;border-bottom:1px solid #e6e8f0');
    const mk = (label: string, on: boolean, attr: string) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = i18nT(label);
      b.setAttribute(attr, '');
      b.setAttribute('style', 'border:1px solid #c9cde0;background:#f6f7fb;color:#3d3a8f;border-radius:6px;padding:3px 10px;font-size:13px;cursor:pointer');
      b.addEventListener('mousedown', e => e.preventDefault());   // keep the list open and the focus in it
      b.addEventListener('click', e => { e.stopPropagation(); this.set(on); });
      b.addEventListener('keydown', e => e.stopPropagation());
      return b;
    };
    bar.appendChild(mk('Select all', true, 'data-zms-all'));
    bar.appendChild(mk('Unselect all', false, 'data-zms-none'));
    panel.insertBefore(bar, panel.firstChild);
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }
}

/** v1.73.20 – the same two buttons under every plain multi-choice list box (<select multiple>: payroll run branches /
 * departments, leave setup designations, ESS officers …). Many of them sit in standalone screens, so this is one watcher on
 * the page instead of a directive each screen must import. The change goes through the box's own "change" event, so the
 * screen's ngModel follows. A box with zNoAll (or data-zms="off") is left alone. */
let nativeOn = false;
export function installNativeMultiAll(zone: NgZone): void {
  if (nativeOn || typeof document === 'undefined') { return; }
  nativeOn = true;
  const decorate = (s: HTMLSelectElement) => {
    if ((s as any).__zms || s.hasAttribute('zNoAll') || s.hasAttribute('znoall') || s.dataset['zms'] === 'off') { return; }
    (s as any).__zms = true;
    const bar = document.createElement('span');
    bar.className = 'zms-nbar';
    bar.setAttribute('style', 'display:flex;gap:10px;margin:3px 0 0;font-size:12.5px');
    const mk = (label: string, on: boolean, attr: string) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = i18nT(label); b.setAttribute(attr, '');
      b.setAttribute('style', 'border:0;background:none;padding:0;color:#5b4fe0;font-weight:600;cursor:pointer');
      b.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        if (s.disabled) { return; }
        zone.run(() => {
          let changed = false;
          Array.from(s.options).forEach(o => {
            if (o.disabled || o.hidden || (o as HTMLElement).style.display === 'none') { return; }
            if (o.selected !== on) { o.selected = on; changed = true; }
          });
          if (changed) { s.dispatchEvent(new Event('change', { bubbles: true })); s.dispatchEvent(new Event('input', { bubbles: true })); }
        });
      });
      return b;
    };
    bar.appendChild(mk('Select all', true, 'data-zms-all'));
    bar.appendChild(mk('Unselect all', false, 'data-zms-none'));
    s.insertAdjacentElement('afterend', bar);
  };
  const scan = (root: ParentNode) => {
    root.querySelectorAll?.('select[multiple]').forEach(el => decorate(el as HTMLSelectElement));
  };
  zone.runOutsideAngular(() => {
    const go = () => {
      scan(document);
      new MutationObserver(muts => {
        for (const m of muts) {
          m.addedNodes.forEach(n => {
            if (n.nodeType !== 1) { return; }
            const el = n as HTMLElement;
            if (el.tagName === 'SELECT' && (el as HTMLSelectElement).multiple) { decorate(el as HTMLSelectElement); } else { scan(el); }
          });
          if (m.type === 'attributes' && (m.target as HTMLElement).tagName === 'SELECT' && (m.target as HTMLSelectElement).multiple) { decorate(m.target as HTMLSelectElement); }
        }
        // a box removed by *ngIf takes its bar's place with it; a bar left without its box is removed
        document.querySelectorAll('.zms-nbar').forEach(b => { const p = b.previousElementSibling; if (!p || p.tagName !== 'SELECT') { b.remove(); } });
      }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['multiple'] });
    };
    if (document.body) { go(); } else { document.addEventListener('DOMContentLoaded', go); }
  });
}
