/**
 * v1.106.13 (QA 2/16 – accessibility) – every field and every icon button has a name a screen reader can say.
 *
 * Many screens write the label next to the field (<label>Show</label><select>…) without linking the two, and icon buttons
 * (✎, 🗑, ⋮) have no text. The QA pass found such fields on about a third of the screens. Rather than change each screen, this
 * watches the page (like the "+ Create new …" helper) and gives each field or button without a name an aria-label taken from what
 * the user sees: the label next to it, the column header of its table, its placeholder or title, its icon.
 * Nothing is changed when the element already has a name (label[for], aria-label, aria-labelledby, title, text).
 */
import { i18nT } from './i18n-core';

const ICONS: Record<string, string> = {
  edit: 'Edit', edit_note: 'Edit', delete: 'Delete', delete_outline: 'Delete', close: 'Close', clear: 'Clear', cancel: 'Cancel',
  add: 'Add', add_circle: 'Add', add_circle_outline: 'Add', remove: 'Remove', search: 'Search', more_vert: 'More actions',
  more_horiz: 'More actions', menu: 'Menu', visibility: 'View', visibility_off: 'Hide', download: 'Download', file_download: 'Download',
  upload: 'Upload', file_upload: 'Upload', print: 'Print', refresh: 'Refresh', settings: 'Settings', tune: 'Settings',
  filter_list: 'Filter', filter_alt: 'Filter', chevron_left: 'Previous', chevron_right: 'Next', navigate_before: 'Previous',
  navigate_next: 'Next', first_page: 'First page', last_page: 'Last page', arrow_back: 'Back', arrow_forward: 'Next',
  expand_more: 'Show more', expand_less: 'Show less', check: 'Done', done: 'Done', save: 'Save', content_copy: 'Copy',
  attach_file: 'Attach a file', help_outline: 'Help', help: 'Help', info: 'Information', info_outline: 'Information',
  open_in_new: 'Open', launch: 'Open', drag_indicator: 'Drag to move', drag_handle: 'Drag to move', star: 'Favourite',
  star_border: 'Favourite', notifications: 'Notifications', logout: 'Sign out', calendar_today: 'Choose a date',
  event: 'Choose a date', today: 'Today', share: 'Share', send: 'Send', mail: 'E-mail', email: 'E-mail', call: 'Call',
  history: 'History', restore: 'Restore', undo: 'Undo', redo: 'Redo', fullscreen: 'Full screen', zoom_in: 'Zoom in',
  zoom_out: 'Zoom out', apps: 'Apps', home: 'Home', person: 'My account', inbox: 'Inbox', task_alt: 'To-do',
};
const ICON_SEL = 'mat-icon, .material-icons, .material-icons-outlined, .material-symbols-outlined, .material-symbols-rounded';
const FIELD_SEL = 'input:not([type=hidden]):not([type=submit]):not([type=button]), select, textarea, mat-select';
const BTN_SEL = 'button, [role=button], a[href], a.btn';

function words(s: string | null | undefined): string {
  return (s || '').replace(/\s+/g, ' ').replace(/[*:]+\s*$/, '').trim().slice(0, 80);
}
function humanize(s: string): string {
  const w = s.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_\-.]+/g, ' ').trim();
  return w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : '';
}
function hasName(el: Element): boolean {
  if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.getAttribute('title')) { return true; }
  const id = el.getAttribute('id');
  if (id && el.ownerDocument.querySelector(`label[for="${CSS.escape(id)}"]`)) { return true; }
  if (el.closest('label')) { return true; }
  return false;
}
function labelText(l: Element): string {
  // the label's own words, without the text of a field inside it
  const c = l.cloneNode(true) as Element;
  c.querySelectorAll('input, select, textarea, mat-select, button').forEach(x => x.remove());
  return words((c as HTMLElement).innerText || c.textContent);
}
function nearLabel(el: Element): string {
  // 1. a label (or label-like element) just before the field, or just before its wrapper
  let node: Element | null = el;
  for (let up = 0; up < 3 && node; up++) {
    let prev = node.previousElementSibling;
    for (let k = 0; k < 3 && prev; k++) {
      if (prev.matches('label, .label, .form-label, .field-label, .zf-label, .lbl, span.k, dt, legend, h4, h5, h6, [class$="plabel"], [class*="-label"]')) {   // v1.106.16 report bars ("Columns by")
        const t = labelText(prev);
        if (t) { return t; }
      }
      if (prev.matches(FIELD_SEL) || prev.querySelector?.(FIELD_SEL)) { break; }
      prev = prev.previousElementSibling;
    }
    const parent: Element | null = node.parentElement;
    if (!parent) { break; }
    // a wrapper with exactly one field and one label inside
    const labels = parent.querySelectorAll(':scope > label, :scope > .label, :scope > .form-label, :scope > .field-label');
    if (labels.length === 1 && parent.querySelectorAll(FIELD_SEL).length === 1) {
      const t = labelText(labels[0]);
      if (t) { return t; }
    }
    node = parent;
  }
  // 2. a field in a table cell: the column header
  const td = el.closest('td, th');
  const tr = td?.parentElement;
  const table = td?.closest('table');
  if (td && tr && table) {
    const idx = Array.prototype.indexOf.call(tr.children, td);
    const head = table.querySelector('thead tr') || Array.from(table.querySelectorAll('tr')).find(r => r.querySelector('th') && !r.querySelector(FIELD_SEL));
    const th = head?.children[idx] as HTMLElement | undefined;
    const col = words(th?.innerText);
    // the row's own label: its first cell when that cell is text, not a field (Settings tables: "First name | [who changes it]")
    const first = idx > 0 ? tr.children[0] as HTMLElement : null;
    const row = first && !first.querySelector(FIELD_SEL) ? words(first.innerText) : '';
    if (row && col && row !== col) { return `${row} – ${col}`; }
    if (row || col) { return row || col; }
  }
  return '';
}
function fieldName(el: Element): string {
  const t = nearLabel(el);
  if (t) { return t; }
  const ph = el.getAttribute('placeholder') || (el as any).placeholder;
  if (ph) { return words(ph); }
  if (el.tagName === 'SELECT') {
    const first = (el as HTMLSelectElement).options?.[0];
    const ft = (first?.text || '').trim();
    // a prompt as the first choice ("Select appraisal cycle", "— Choose the branch —"); Angular gives it the value "0: null"
    if (first && ft.length > 2 && (first.value === '' || /^\d+: (null|undefined)$/.test(first.value) || /^\W*(select|choose|pick)\b/i.test(ft))) {
      return words(ft.replace(/^[\s—–\-:.]+|[\s—–\-:.]+$/g, ''));   // dashes only: \W would also strip Arabic letters
    }
    if (el.hasAttribute('data-size')) { return i18nT('Rows per page'); }
    // v1.106.16 (QA 2/16) a filter of a list bar without a label (Projects › Work logs, Automation › Notifications): "Filter"
    if (el.closest('[class*="filters"], [data-zqc-why="filter"]') || el.getAttribute('data-zqc-why') === 'filter') {
      return i18nT('Filter');   // the reader reads the chosen value itself
    }
  }
  const t2 = (el as HTMLInputElement).type;
  if (t2 === 'search') { return i18nT('Search'); }
  if (t2 === 'checkbox' && el.closest('thead')) { return i18nT('Select all'); }
  if (t2 === 'checkbox' && el.closest('tr')) { return i18nT('Select this row'); }
  if (t2 === 'file') { return i18nT('Choose a file'); }
  const n = el.getAttribute('formcontrolname') || el.getAttribute('name') || el.getAttribute('ng-reflect-name') || '';
  return n ? i18nT(humanize(n)) : '';
}
function buttonName(el: Element): string {
  const icon = el.querySelector(ICON_SEL);
  const raw = words(icon?.textContent).toLowerCase().replace(/\s+/g, '_');
  if (raw && ICONS[raw]) { return i18nT(ICONS[raw]); }
  if (raw) { return i18nT(humanize(raw)); }
  const cls = (el.getAttribute('class') || '') + ' ' + (el.querySelector('i')?.getAttribute('class') || '');
  const m = /\b(?:bi|fa)-([a-z-]+)/.exec(cls);
  if (m) {
    const k = m[1].replace(/-(fill|outline|alt|o)$/g, '').replace(/-/g, '_');
    const map: Record<string, string> = { pencil: 'Edit', pencil_square: 'Edit', trash: 'Delete', trash3: 'Delete', x: 'Close', x_lg: 'Close',
      plus: 'Add', plus_lg: 'Add', three_dots: 'More actions', three_dots_vertical: 'More actions', eye: 'View', download: 'Download',
      upload: 'Upload', printer: 'Print', search: 'Search', funnel: 'Filter', gear: 'Settings', chevron_left: 'Previous', chevron_right: 'Next' };
    return i18nT(map[k] || humanize(k));
  }
  const sym = words(el.textContent);
  if (/^[×✕✖]$/.test(sym)) { return i18nT('Close'); }
  if (/^[‹<«]$/.test(sym)) { return i18nT('Previous'); }
  if (/^[›>»]$/.test(sym)) { return i18nT('Next'); }
  if (/^[⋮⋯…]$/.test(sym)) { return i18nT('More actions'); }
  if (/^[✎✏]$/.test(sym)) { return i18nT('Edit'); }
  if (/^[🗑]$/u.test(sym)) { return i18nT('Delete'); }
  if (/^\+$/.test(sym)) { return i18nT('Add'); }
  return '';
}
function visibleText(el: Element): string {
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll(ICON_SEL).forEach(x => x.remove());
  return words(c.textContent);
}

function fix(root: ParentNode): void {
  root.querySelectorAll(FIELD_SEL).forEach(el => {
    if (el.hasAttribute('data-za11y') || hasName(el)) { return; }
    const n = fieldName(el);
    if (n) { el.setAttribute('aria-label', n); el.setAttribute('data-za11y', ''); }
  });
  root.querySelectorAll(BTN_SEL).forEach(el => {
    if (el.hasAttribute('data-za11y') || el.getAttribute('title')) { return; }
    if (visibleText(el)) { return; }
    // v1.106.16 (QA 2/16) an icon-only button: a name for screen readers and a tooltip (title) for the mouse
    const n = el.getAttribute('aria-label') || buttonName(el);
    if (n) {
      if (!el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby')) { el.setAttribute('aria-label', n); }
      if (!el.closest('[title]')) { el.setAttribute('title', n); }
      el.setAttribute('data-za11y', '');
    }
  });
  // v1.106.16 (QA 2/16) every image has alt text: its title / aria-label, the name of its file (a logo, a photo), or empty when it is
  // only decoration (a background, a spacer) – screen readers then skip it
  root.querySelectorAll('img:not([alt])').forEach(el => {
    const src = (el.getAttribute('src') || '').split(/[?#]/)[0];
    const file = /^(data|blob):/.test(src) ? '' : decodeURIComponent(src.split('/').pop() || '').replace(/\.[a-z0-9]+$/i, '');
    const n = el.getAttribute('title') || el.getAttribute('aria-label') || (el.closest('[class*="logo"]') || /logo/i.test(file) ? i18nT('Logo') : '') ||
      (file && !/^[0-9a-f-]{16,}$/i.test(file) ? humanize(file) : '');
    el.setAttribute('alt', n);
  });
}

let started = false;
export function startA11y(): void {
  if (started || typeof document === 'undefined' || typeof MutationObserver === 'undefined') { return; }
  started = true;
  let queued = false;
  const run = () => { queued = false; try { fix(document.body); } catch { /* never in the way */ } };
  const later = () => {
    if (queued) { return; }
    queued = true;
    const ric = (window as any).requestIdleCallback;
    ric ? ric(run, { timeout: 600 }) : setTimeout(run, 250);
  };
  const go = () => {
    later();
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
    // v1.106.16 (QA 2/16) a text shortened with "…" (a long leave type in a narrow column, a calendar chip) shows in full as a tooltip
    // when pointed at or reached with the keyboard – checked at that moment only, so nothing runs while the page is idle
    const full = (ev: Event) => {
      const t = ev.target as HTMLElement | null;
      if (!t || !(t instanceof HTMLElement) || t.hasAttribute('title') || t.closest('[title]') || t.childElementCount > 1) { return; }
      const txt = (t.innerText || '').trim();
      if (txt.length < 4 || txt.length > 400) { return; }
      if (t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 2 && getComputedStyle(t).overflow !== 'visible') {
        t.setAttribute('title', txt);
      }
    };
    document.addEventListener('mouseover', full, { passive: true, capture: true });
    document.addEventListener('focusin', full, { passive: true, capture: true });
  };
  document.body ? go() : document.addEventListener('DOMContentLoaded', go, { once: true });
}
