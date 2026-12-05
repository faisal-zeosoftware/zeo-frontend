/**
 * v1.106.16 (QA 2/16 – captions) English captions in Title Case: "New leave request" → "New Leave Request".
 *
 * The code and the language packs keep their sentence-case English; the change is made on the page, like a translation, by the
 * runtime translator (DomTranslator) with this function and `isCaption` – so the original text stays known (column keys, Arabic) and
 * switching to Arabic restores it first. Only captions are changed: labels, column headers, buttons, links, headings, tabs, menu
 * items, choices and titles, and the placeholder / tooltip / aria-label of any element. Never data cells, fields, codes or sentences:
 * a text ending in . ! ? (a message), longer than 10 words, or holding @ / \ _ :// is left as it is; acronyms (VAT, ZEO), mixed case
 * (iPhone, eInvoice), numbers and units (kg, ml) keep their form; small words (and, of, to …) stay small inside the caption.
 */
// articles, conjunctions and short prepositions; particles (up, off, over, out) are capitalised: "Fill Up To", "Month Over Month"
const MINOR = new Set(['a', 'an', 'the', 'and', 'but', 'or', 'nor', 'for', 'as', 'at', 'by', 'in', 'of', 'on', 'per',
  'to', 'via', 'vs', 'vs.', 'from', 'into', 'with']);
const KEEP = new Set(['kg', 'g', 'mg', 'ml', 'l', 'km', 'm', 'cm', 'mm', 'hrs', 'hr', 'h', 'min', 'mins', 'sec', 'pcs', 'x', 'e.g.', 'i.e.', 'etc.',
  'px', 'pt', 'kb', 'mb', 'gb', 'sqft', 'sqm']);
const DATA_LIKE = /[@\\_]|:\/\/|\/\/|\w\/\w.*\w\/\w/;
const SENTENCE = /[.!?]["')\]]*\s*$/;

function word(w: string, first: boolean, last: boolean, afterBreak: boolean): string {
  if (/^[A-Za-z]+(\/[A-Za-z]+)+$/.test(w)) {   // Late/early → Late/Early; In/out → In/Out
    return w.split('/').map((p, i) => word(p, first && i === 0, last, afterBreak || i > 0)).join('/');
  }
  if (w.includes('-') && /^[A-Za-z]+(-[A-Za-z]+)+$/.test(w) && !/[A-Z]/.test(w.slice(1).replace(/-./g, ''))) {   // Self-service → Self-Service; e-mail → E-mail
    const parts = w.split('-');
    return parts.map((p, i) => i === 0 ? cap(p) : (parts[0].length === 1 || MINOR.has(p.toLowerCase()) ? p : cap(p))).join('-');
  }
  if (!w || !/[a-z]/.test(w[0])) { return w; }                    // already capital, a digit, a symbol, Arabic
  if (/[A-Z]/.test(w.slice(1))) { return w; }                      // iPhone, eInvoice
  const bare = w.toLowerCase().replace(/[^a-z.]/g, '');
  if (KEEP.has(bare)) { return w; }
  if (!first && !last && !afterBreak && MINOR.has(bare)) { return w; }
  return cap(w);
}
function cap(p: string): string { return p ? p[0].toUpperCase() + p.slice(1) : p; }

/** The Title Case of a caption, or null when it is not a caption to change (a sentence, data, nothing to change). */
export function titleCase(s: string): string | null {
  const t = (s || '').trim();
  if (!t || t.length > 90 || !/[a-z]/.test(t) || SENTENCE.test(t) || DATA_LIKE.test(t)) { return null; }
  const parts = t.split(/(\s+)/);
  const words = parts.filter(p => p.trim());
  if (words.length > 10) { return null; }
  let i = 0, brk = false;
  const out = parts.map(p => {
    if (!p.trim()) { return p; }
    const k = i++;
    const lead = (p.match(/^[(“"'‘]+/) || [''])[0];
    const res = lead + word(p.slice(lead.length), k === 0, k === words.length - 1, brk || lead.includes('('));
    brk = /[:–—(]$/.test(p) || p === '-';
    return res;
  }).join('');
  const fin = canon(out);
  return fin === t ? null : fin;
}

/** v1.106.16 (QA 2/16) one spelling of a term on every screen: the captions said "Email" on 95 screens and "E-mail" on 110,
 *  "Pay Slip" / "Payslip", "Time Sheet" / "Timesheet", "Organization" / "Organisation" (UK spelling, as the rest of ZEO). */
const CANON: [RegExp, string][] = [
  [/\bEmails\b/g, 'E-mails'], [/\bEmail\b/g, 'E-mail'], [/\bPay Slips\b/g, 'Payslips'], [/\bPay Slip\b/g, 'Payslip'],
  [/\bTime Sheets\b/g, 'Timesheets'], [/\bTime Sheet\b/g, 'Timesheet'], [/\bOrganizations\b/g, 'Organisations'], [/\bOrganization\b/g, 'Organisation'],
];
function canon(s: string): string {
  for (const [rx, to] of CANON) { s = s.replace(rx, to); }
  return s;
}

const CAPTION = 'label, th, button, a, h1, h2, h3, h4, h5, h6, legend, option, optgroup, dt, summary, mat-label, mat-option, ' +
  '[role=tab], [role=menuitem], [role=option], [role=button], .mat-mdc-tab, .mat-mdc-menu-item, .mat-mdc-button, .sub-sidebar-title, ' +
  '[class*="title"], [class*="heading"], [class*="caption"]';
/** Is this element (the parent of a text) a caption? Data cells are left out by the translator itself. */
export function isCaption(el: Element): boolean {
  return !!el.closest(CAPTION) && !el.closest('[contenteditable], [data-no-title-case], .zl-data, .zl-cell-data');
}
