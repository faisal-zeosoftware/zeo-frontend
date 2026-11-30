import { Injectable, NgZone } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { i18nT as T } from './i18n-core';
import { ZCheck, ZCheckProblem, downloadProblems } from './z-import-check';

/**
 * v1.105.2 – the older bulk uploads of the HR screens (departments, designations, categories, overtime, salary structure, attendance,
 * opening leave balances, bank details, employee documents …) answered a file with a problem by "Upload failed!" or a list of
 * texts ("Row 2: Employee with code … does not exist") the screen did not show. Every such answer is now shown the way every other
 * import of ZEO shows it: each line of the file with what to fix, and **Download the rows to fix (Excel)** – the lines of the
 * file with a first column "What to fix". Nothing changes on the screens: the answer still goes to them as before.
 */
const LEGACY = /\/(bulk_upload|bulk-upload|bulkupload)\/?(\?|$)/i;
/** these number "Row 1" as the first row of data (the others as the line of the Excel file, the first data row being line 2) */
const DATA_ROWS = /import-attendance|Emp-bulkuplod-attendance|\/core\/api\//i;

function texts(x: any, out: { row: number | null; text: string }[], row: number | null = null): void {
  if (x === null || x === undefined || x === '') { return; }
  if (typeof x === 'string') {
    const s = x.trim();
    if ((s.startsWith('[') && s.endsWith(']')) || (s.startsWith('{') && s.endsWith('}'))) {
      try { texts(JSON.parse(s), out, row); return; } catch { /* a Python list: ['Row 1: …', …] */ }
      const py = s.match(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g);
      if (py && s.startsWith('[')) { py.forEach(q => texts(q.slice(1, -1), out, row)); return; }
    }
    out.push({ row, text: s });
    return;
  }
  if (Array.isArray(x)) { x.forEach(v => texts(v, out, row)); return; }
  if (typeof x === 'object') {
    const r = x.row ?? x.line ?? x.row_no ?? x.row_number;
    const own = r !== undefined && r !== null && !isNaN(Number(r)) ? Number(r) : row;
    const msg = x.error ?? x.errors ?? x.message ?? x.detail ?? x.reason;
    if (msg !== undefined && (r !== undefined || typeof msg === 'string')) { texts(msg, out, own); return; }
    Object.values(x).forEach(v => texts(v, out, own));
  }
}

/** the answer of an older upload → the lines with what to fix (null when it names no line) */
export function legacyCheck(body: any, url: string, saved: boolean): ZCheck | null {
  if (!body || typeof body !== 'object') { return null; }
  const out: { row: number | null; text: string }[] = [];
  texts(body.errors ?? body.error ?? body.error_rows ?? body.problems ?? body.details ?? (saved ? null : body.message ?? body.detail), out);
  const byLine = new Map<number, string[]>();
  const general: string[] = [];
  const shift = DATA_ROWS.test(url) ? 1 : 0;
  out.forEach(o => {
    let n = o.row;
    let t = o.text;
    const m = t.match(/^\s*row\s*(\d+)\s*[:\-–]\s*/i) || t.match(/\bin row\s*(\d+)\b/i) || t.match(/\brow\s*(\d+)\b/i);
    if (m) { n = Number(m[1]); if (/^\s*row/i.test(t)) { t = t.replace(/^\s*row\s*\d+\s*[:\-–]\s*/i, ''); } }
    if (n === null || n === undefined || isNaN(n)) { general.push(t); return; }
    const line = n + shift;
    byLine.set(line, [...(byLine.get(line) || []), t.replace(/^\[|\]$/g, '').replace(/^"|"$/g, '')]);
  });
  if (!byLine.size && !general.length) { return null; }
  const problems: ZCheckProblem[] = [...byLine.entries()].sort((a, b) => a[0] - b[0]).map(([line, errors]) => ({ line, errors }));
  const total = Number(body.total ?? body.total_rows ?? 0) || problems.length;
  const done = Number(body.created ?? body.saved ?? body.imported ?? 0) + Number(body.updated ?? 0);
  return { total: Math.max(total, problems.length + done), ok: done, problems, dry: false, saved: done, note: general.join(' · ') };
}

@Injectable()
export class ZLegacyUploadInterceptor implements HttpInterceptor {
  constructor(private zone: NgZone) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (req.method !== 'POST' || !LEGACY.test(req.url) || !(req.body instanceof FormData)) { return next.handle(req); }
    const fd = req.body as FormData;
    const file = ([...(fd as any).values()] as any[]).find(v => v instanceof File) as File | undefined;
    return next.handle(req).pipe(tap({
      next: ev => { if (ev instanceof HttpResponse) { this.show(ev.body, req.url, true, file); } },
      error: (e: HttpErrorResponse) => { this.show(e?.error, req.url, false, file); },
    }));
  }

  private show(body: any, url: string, ok: boolean, file?: File): void {
    let b = body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = { error: b.length < 400 && !/<html/i.test(b) ? b : T('The file could not be read.') }; } }
    const c = legacyCheck(b, url, ok);
    if (!c) { return; }
    this.zone.runOutsideAngular(() => setTimeout(() => panel(c, file), 0));
  }
}

function esc(s: string): string { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] as string)); }

function panel(c: ZCheck, file?: File): void {
  document.querySelectorAll('[data-zlu]').forEach(e => e.remove());
  if (!document.getElementById('zlu-css')) {
    const st = document.createElement('style'); st.id = 'zlu-css';
    st.textContent = `.zlu-back{position:fixed;inset:0;z-index:20010;background:rgba(17,24,39,.45);display:grid;place-items:center;padding:16px}
.zlu{background:#fff;color:#1F2933;border-radius:12px;width:min(760px,100%);max-height:calc(100dvh - 32px);display:flex;flex-direction:column;box-shadow:0 18px 48px rgba(0,0,0,.25);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
.zlu-h{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-bottom:1px solid #EEF0F3}
.zlu-ico{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;background:#C62828}
.zlu-h b{display:block}.zlu-sub{color:#5F6B7A;font-size:13px}
.zlu-b{padding:12px 16px;overflow:auto}
.zlu-t{width:100%;border-collapse:collapse;font-size:13px}.zlu-t th{background:#F7F7F9;text-align:start;padding:7px 9px;border-bottom:1px solid #E3E5EA}
.zlu-t td{padding:7px 9px;border-bottom:1px solid #EEF0F3;vertical-align:top}.zlu-t td.n{white-space:nowrap;width:1%;font-variant-numeric:tabular-nums}.zlu-t td div{color:#9B1C1C}
.zlu-f{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;padding:12px 16px;border-top:1px solid #EEF0F3}
.zlu button{border:1px solid #D9DCE3;background:#fff;border-radius:8px;padding:8px 14px;font:inherit;cursor:pointer}
.zlu button.red{background:#C62828;border-color:#C62828;color:#fff;font-weight:600}
.zlu button:focus-visible{outline:3px solid #C9B6E4;outline-offset:2px}`;
    document.head.appendChild(st);
  }
  const n = (x: number) => Number(x || 0).toLocaleString();
  const head = c.problems.length
    ? T('{0} lines of the file need fixing.', [n(c.problems.length)])
    : T('The file was not accepted.');
  const sub = [c.saved ? T('{0} rows were saved.', [n(c.saved)]) : T('Nothing was saved from the lines below.'), c.note].filter(Boolean).join(' ');
  const rows = c.problems.slice(0, 300).map(p => `<tr data-zlu-line="${p.line}"><td class="n">${p.line}</td><td>${p.errors.map(e => `<div>${esc(e)}</div>`).join('')}</td></tr>`).join('');
  const back = document.createElement('div'); back.className = 'zlu-back'; back.dataset['zlu'] = '1';
  back.innerHTML = `<div class="zlu" role="dialog" aria-modal="true" aria-label="${esc(T('Upload result'))}">
    <div class="zlu-h"><span class="zlu-ico" aria-hidden="true">✕</span><div><b>${esc(head)}</b><div class="zlu-sub">${esc(sub)}</div></div></div>
    <div class="zlu-b">${c.problems.length ? `<table class="zlu-t"><thead><tr><th>${esc(T('Line in your file'))}</th><th>${esc(T('What to fix'))}</th></tr></thead><tbody>${rows}</tbody></table>` : ''}
    ${c.problems.length > 300 ? `<p class="zlu-sub">${esc(T('The first 300 lines are shown – the Excel file has all {0}.', [n(c.problems.length)]))}</p>` : ''}</div>
    <div class="zlu-f">${c.problems.length ? `<button type="button" class="red" data-zlu-xlsx>${esc(T('Download the rows to fix (Excel)'))}</button>` : ''}<button type="button" data-zlu-close>${esc(T('Close'))}</button></div></div>`;
  document.body.appendChild(back);
  const close = () => back.remove();
  back.addEventListener('click', e => { if (e.target === back) { close(); } });
  back.addEventListener('keydown', e => { if ((e as KeyboardEvent).key === 'Escape') { close(); } });
  (back.querySelector('[data-zlu-close]') as HTMLButtonElement).onclick = close;
  const x = back.querySelector('[data-zlu-xlsx]') as HTMLButtonElement | null;
  if (x) { x.onclick = () => downloadProblems(c, file || null); x.focus(); } else { (back.querySelector('[data-zlu-close]') as HTMLButtonElement).focus(); }
}
