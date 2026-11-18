/**
 * v1.73.5 – "+ Create new …" in every drop-down that lists a master, on every screen of every app.
 *
 * How it works (no change needed on the screens):
 *  1. Every list the screens load is remembered with the API it came from – HttpClient lists by ZQuickSourceInterceptor, fetch
 *     lists by a small wrapper of Response.json (the kit apps, the shared form). The list and each of its records are marked.
 *  2. ZQuickCreateDirective sits on every <select> and <mat-select>. It finds the screen's list behind the drop-down (the array
 *     of the screen whose records carry the drop-down's values), and from it the API. The server (zeo-masters/api/quick/meta/)
 *     says whether this user may add to that API, and with which fields.
 *  3. If so the drop-down gets a last entry "+ Create new <master>…". It opens a small form with the master's required fields;
 *     the record is saved through the master's own API (same checks, rights and numbering as the master screen), added to the
 *     screen's list and chosen in the drop-down.
 *
 * Not offered: filter bars and list headers, read-only / disabled drop-downs, fixed choices (no list behind them), employees,
 * users, companies and branches, and masters that need more than a quick form (the server says which).
 * A drop-down can opt out with data-zqc="off", or name its list API with data-zqc-src="/app/api/xyz/".
 */
import { AfterViewInit, ChangeDetectorRef, Directive, ElementRef, Injectable, OnDestroy, inject } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { NgControl } from '@angular/forms';
import { MatSelect } from '@angular/material/select';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { i18nMessage, i18nT } from './i18n-core';

// ------------------------------------------------------------------ where each list came from
const arraySrc = new WeakMap<object, string>();
const itemSrc = new WeakMap<object, string>();

function apiPath(url: string): string | null {
  try {
    const base = (environment.apiBaseUrl || '').replace(/\/+$/, '');
    const u = new URL(url, location.origin);
    const b = base ? new URL(base, location.origin) : null;
    if (b && u.origin !== b.origin) { return null; }
    let p = u.pathname;
    if (b && b.pathname !== '/' && p.startsWith(b.pathname)) { p = p.slice(b.pathname.replace(/\/+$/, '').length); }
    if (/\/api\/options\//.test(p) && u.searchParams.get('ids')) { return null; }   // a label lookup, not the list
    return p + (/\/api\/options\//.test(p) ? '' : '');
  } catch { return null; }
}

/** mark a JSON body (array, {results: [...]}, or an object holding a few arrays) with its API */
export function zqcMark(body: any, url: string): void {
  const p = apiPath(url);
  if (!p || !body || typeof body !== 'object') { return; }
  const mark = (arr: any[]) => {
    if (!Array.isArray(arr)) { return; }
    arraySrc.set(arr, p);
    for (let i = 0; i < arr.length && i < 5000; i++) { const x = arr[i]; if (x && typeof x === 'object' && !itemSrc.has(x)) { itemSrc.set(x, p); } }
  };
  if (Array.isArray(body)) { mark(body); return; }
  if (Array.isArray(body.results)) { mark(body.results); return; }
  if (Array.isArray(body.data)) { mark(body.data); }
  if (Array.isArray(body.rows)) { mark(body.rows); }
  // a bundle of lists (record-lookups: {branches: [...], departments: [...]}) – each list by its name
  for (const k of Object.keys(body).slice(0, 60)) {
    const v = body[k];
    if (k === 'results' || k === 'data' || k === 'rows' || !Array.isArray(v) || arraySrc.has(v)) { continue; }
    arraySrc.set(v, `${p}#${k}`);
    for (let i = 0; i < v.length && i < 3000; i++) { const x = v[i]; if (x && typeof x === 'object' && !itemSrc.has(x)) { itemSrc.set(x, `${p}#${k}`); } }
  }
}

@Injectable()
export class ZQuickSourceInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    if (req.method !== 'GET') { return next.handle(req); }
    return next.handle(req).pipe(tap(ev => { if (ev instanceof HttpResponse) { try { zqcMark(ev.body, req.urlWithParams || req.url); } catch { /* never in the way */ } } }));
  }
}

let fetchHooked = false;
/** the screens that read lists with fetch (kit apps, shared form): Response.json marks what it returns */
export function zqcHookFetch(): void {
  if (fetchHooked || typeof Response === 'undefined') { return; }
  fetchHooked = true;
  const orig = Response.prototype.json;
  Response.prototype.json = function (this: Response) {
    const url = this.url;
    return orig.call(this).then((b: any) => { try { if (url) { zqcMark(b, url); } } catch { /* never in the way */ } return b; });
  };
}

// ------------------------------------------------------------------ server
function api(path: string): string {
  const base = (environment.apiBaseUrl || '').replace(/\/+$/, '');
  const schema = localStorage.getItem('selectedSchema') || '';
  const sep = path.includes('?') ? '&' : '?';
  return `${base}${path}${schema && !/[?&]schema=/.test(path) ? `${sep}schema=${encodeURIComponent(schema)}` : ''}`;
}
async function call(method: string, path: string, body?: any): Promise<{ ok: boolean; status: number; data: any }> {
  const h: any = { Accept: 'application/json' };
  const t = localStorage.getItem('auth_token') || localStorage.getItem('access_token');
  if (t) { h.Authorization = 'Bearer ' + t; }
  const lang = localStorage.getItem('zeo_lang') || localStorage.getItem('lang');
  if (lang) { h['X-Language'] = lang; }
  if (body !== undefined) { h['Content-Type'] = 'application/json'; }
  try {
    const r = await fetch(api(path), { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
    const txt = await r.text();
    let data: any = txt; try { data = txt ? JSON.parse(txt) : null; } catch { /* text */ }
    return { ok: r.ok, status: r.status, data };
  } catch (e: any) { return { ok: false, status: 0, data: { detail: 'The server could not be reached.' } }; }
}

const metaCache = new Map<string, Promise<any>>();
// the names the server knows masters by (as ZeoMasters/quick.py _norm writes them)
let namesP: Promise<Set<string>> | null = null;
function knownNames(): Promise<Set<string>> {
  if (!namesP) { namesP = call('GET', '/zeo-masters/api/quick/names/').then(r => new Set<string>(r.ok ? r.data?.names || [] : [])); }
  return namesP;
}
export function zqcNorm(x: string): string {
  let n = String(x || '').toLowerCase().replace(/[^a-z]/g, '');
  for (const suf of ['master', 'mstr', 'mastr']) { if (n.endsWith(suf) && n.length > suf.length + 2) { n = n.slice(0, -suf.length); } }
  if (n.endsWith('ies')) { n = n.slice(0, -3) + 'y'; } else if (n.endsWith('ses') || n.endsWith('xes')) { n = n.slice(0, -2); } else if (n.endsWith('s') && !n.endsWith('ss')) { n = n.slice(0, -1); }
  return n;
}
async function nameKnown(alias: string[]): Promise<boolean> {
  const names = await knownNames().catch(() => new Set<string>());
  return alias.some(a => {
    const w = String(a || '').trim().split(/\s+/);
    const cand = [a, ...(w.length > 1 && ['new', 'default', 'select', 'choose', 'the', 'a'].includes(w[0].toLowerCase()) ? [w.slice(1).join(' ')] : [])];
    return cand.some(c => names.has(zqcNorm(c)));
  });
}
/** may this user add to the list behind <src> (an API path), and with which fields – cached per company */
export function zQuickMeta(src: string, alias: string[] = []): Promise<any> { return metaFor(src, alias); }
const PLACEHOLDER = /^(–|-|—|select.*|choose.*|pick.*|all.*|any.*|none|keep .*|\+ create new.*)$/i;
function metaFor(src: string, alias: string[] = [], seen: string[] = []): Promise<any> {
  const al = alias.filter(Boolean).slice(0, 4).join(',');
  const page = (location.pathname.match(/^\/main-sidebar\/zeo-[a-z-]+\//) || [''])[0];   // the screen's app: its own lists first
  const sn = seen.slice(0, 6).join('|');
  const key = (localStorage.getItem('selectedSchema') || '') + '|' + src + '|' + al + '|' + page + '|' + sn;
  if (!metaCache.has(key)) {
    metaCache.set(key, call('GET', `/zeo-masters/api/quick/meta/?src=${encodeURIComponent(src)}&alias=${encodeURIComponent(al)}&page=${encodeURIComponent(page)}&seen=${encodeURIComponent(sn)}`).then(r => (r.ok ? r.data : { ok: false })));
  }
  return metaCache.get(key)!;
}

// ------------------------------------------------------------------ the form
const QC_CSS = `
.zqc-host { position: fixed; inset: 0; z-index: 1450; display: grid; place-items: center; font-family: inherit; }
.zqc-veil { position: absolute; inset: 0; background: rgba(27,22,64,.38); }
.zqc-box { position: relative; width: min(480px, calc(100vw - 32px)); max-height: calc(100vh - 48px); display: flex; flex-direction: column;
  background: #fff; border-radius: 14px; box-shadow: 0 24px 60px rgba(27,22,64,.28); font-size: 13.5px; color: #1d2033; }
.zqc-head { padding: 18px 22px 4px; } .zqc-head h2 { margin: 0; font-size: 17px; font-weight: 600; color: #1b1640; }
.zqc-head p { margin: 4px 0 0; color: #6b6f85; font-size: 12.5px; }
.zqc-body { padding: 10px 22px 6px; overflow: auto; display: grid; gap: 12px; }
.zqc-f { display: grid; gap: 5px; } .zqc-f > span { font-weight: 600; color: #3b3f55; font-size: 12.5px; }
.zqc-f input:not([type=checkbox]), .zqc-f select, .zqc-f textarea { height: 36px; border: 1px solid #dfe1ea; border-radius: 8px; padding: 0 10px; font: inherit; background: #fff; color: inherit; min-width: 0; }
.zqc-f textarea { height: 72px; padding: 8px 10px; resize: vertical; } .zqc-f select[multiple] { height: 96px; padding: 4px; }
.zqc-f input:focus, .zqc-f select:focus, .zqc-f textarea:focus { outline: 2px solid #5b4fe033; border-color: #5b4fe0; }
.zqc-f.bad input, .zqc-f.bad select, .zqc-f.bad textarea { border-color: #c4314b; }
.zqc-f .zqc-err { color: #c4314b; font-size: 12px; } .zqc-f .zqc-help { color: #6b6f85; font-size: 12px; }
.zqc-chk { display: flex; gap: 8px; align-items: center; font-weight: 600; color: #3b3f55; font-size: 12.5px; }
.zqc-msg { margin: 0 22px 8px; padding: 8px 12px; border-radius: 8px; background: #fff3f5; color: #8b1d33; font-size: 12.5px; white-space: pre-line; }
.zqc-foot { display: flex; justify-content: flex-end; gap: 8px; padding: 12px 22px; border-top: 1px solid #eceef5; }
.zqc-btn { height: 36px; padding: 0 16px; border-radius: 8px; border: 1px solid #dfe1ea; background: #fff; font: inherit; font-weight: 600; cursor: pointer; color: #1d2033; }
.zqc-btn.primary { background: #5b4fe0; border-color: #5b4fe0; color: #fff; } .zqc-btn:disabled { opacity: .5; cursor: progress; }
.zqc-mat { display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; cursor: pointer; color: #5b4fe0; font-weight: 600;
  border-top: 1px solid #eceef5; background: #fff; position: sticky; bottom: 0; }
.zqc-mat:hover, .zqc-mat:focus { background: #f3f1ff; outline: none; }
`;
function esc(s: any): string {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as any)[c]);
}
function css(): void {
  if (!document.getElementById('zqc-css')) { const st = document.createElement('style'); st.id = 'zqc-css'; st.textContent = QC_CSS; document.head.appendChild(st); }
}
function errText(v: any): string {
  if (v == null) { return ''; }
  if (Array.isArray(v)) { return v.map(errText).filter(Boolean).join(' '); }
  if (typeof v === 'object') { return Object.values(v).map(errText).filter(Boolean).join(' '); }
  return String(v);
}
function myUserId(): number | null {
  try {
    const t = localStorage.getItem('auth_token') || localStorage.getItem('access_token') || '';
    const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return p.user_id ? Number(p.user_id) : null;
  } catch { return null; }
}
function myBranches(): number[] {
  try {
    const raw = localStorage.getItem('selectedBranchIds');
    const v = raw ? JSON.parse(raw) : [];
    return (Array.isArray(v) ? v : [v]).map((x: any) => Number(x)).filter((x: number) => !!x);
  } catch { return []; }
}

/** the small form; resolves the saved record (as the master's API returned it) or null */
export async function zQuickForm(meta: any, typed = ''): Promise<any | null> {
  css();
  const fields: any[] = meta.fields || [];
  // kit apps: pick lists of the linked fields
  for (const f of fields) {
    if ((f.type === 'fk' || f.type === 'm2m') && !f.choices && f.options && meta.options_base) {
      const r = await call('GET', `${meta.options_base}${f.options}/`);
      f.choices = (Array.isArray(r.data) ? r.data : []).map((o: any) => ({ value: o.id, label: o.label }));
    }
  }
  return new Promise(resolve => {
    const prev = document.activeElement as HTMLElement | null;
    const host = document.createElement('div');
    host.className = 'zqc-host'; host.setAttribute('data-zqc-form', '');
    if (document.documentElement.dir === 'rtl') { host.dir = 'rtl'; }
    const br = myBranches();
    // what was typed in the picker goes to the record's name (not its code)
    const firstText = fields.find(f => f.type === 'text' && f.required && /(^|_)(name|title|label)$|^n_name$/i.test(f.name))
      || fields.find(f => f.type === 'text' && f.required && !/code$/i.test(f.name)) || fields.find(f => f.type === 'text' && f.required);
    const ctl = (f: any) => {
      const id = `zqc-${f.name}`; const req = f.required ? ' required' : '';
      const dv = f.default !== undefined && f.default !== null ? f.default : (f === firstText && typed ? typed : (f.branch && br.length ? (f.type === 'm2m' ? br : br[0]) : ''));
      const opts = (sel: any) => (f.choices || []).map((c: any) => `<option value="${esc(c.value)}"${(Array.isArray(sel) ? sel.map(String).includes(String(c.value)) : String(sel) === String(c.value)) ? ' selected' : ''}>${esc(i18nT(String(c.label)))}</option>`).join('');
      switch (f.type) {
        case 'bool': return `<label class="zqc-chk"><input type="checkbox" id="${id}" data-f="${esc(f.name)}"${dv ? ' checked' : ''}> ${esc(i18nT(f.label))}</label>`;
        case 'fk': case 'choice': return `<select id="${id}" data-f="${esc(f.name)}"${req} data-zqc="off"><option value="">${esc(i18nT('Choose…'))}</option>${opts(dv)}</select>`;
        case 'm2m': return `<select id="${id}" data-f="${esc(f.name)}" multiple${req} data-zqc="off">${opts(dv)}</select>`;
        case 'textarea': return `<textarea id="${id}" data-f="${esc(f.name)}"${req}${f.max ? ` maxlength="${f.max}"` : ''} dir="auto">${esc(dv)}</textarea>`;
        default: {
          const t = ({ int: 'number', decimal: 'number', date: 'date', datetime: 'datetime-local', time: 'time', email: 'email' } as any)[f.type] || 'text';
          return `<input type="${t}" id="${id}" data-f="${esc(f.name)}"${req}${t === 'number' && f.type === 'decimal' ? ' step="any"' : ''}${f.max ? ` maxlength="${f.max}"` : ''} value="${esc(dv)}" dir="auto" autocomplete="off">`;
        }
      }
    };
    host.innerHTML = `<div class="zqc-veil"></div>
<form class="zqc-box" role="dialog" aria-modal="true" aria-labelledby="zqc-t" novalidate>
  <div class="zqc-head"><h2 id="zqc-t">${esc(i18nT('New {0}', [i18nT(meta.title)]))}</h2><p>${esc(i18nT('It is added to the list and chosen here. More details can be added on its own screen later.'))}</p></div>
  <div class="zqc-body">${fields.map(f => f.type === 'bool' ? `<div class="zqc-f" data-w="${esc(f.name)}">${ctl(f)}</div>`
      : `<label class="zqc-f" data-w="${esc(f.name)}" for="zqc-${esc(f.name)}"><span>${esc(i18nT(f.label))}${f.required ? ' *' : ''}</span>${ctl(f)}${f.help ? `<small class="zqc-help">${esc(i18nT(f.help))}</small>` : ''}<small class="zqc-err"></small></label>`).join('')}</div>
  <p class="zqc-msg" hidden></p>
  <div class="zqc-foot"><button type="button" class="zqc-btn" data-zqc-cancel>${esc(i18nT('Cancel'))}</button><button type="submit" class="zqc-btn primary" data-zqc-save>${esc(i18nT('Save'))}</button></div>
</form>`;
    const form = host.querySelector('form') as HTMLFormElement;
    const msg = host.querySelector('.zqc-msg') as HTMLElement;
    const save = host.querySelector('[data-zqc-save]') as HTMLButtonElement;
    let done = false;
    const finish = (v: any) => {
      if (done) { return; } done = true;
      document.removeEventListener('keydown', onKey, true); host.remove();
      try { prev?.focus?.(); } catch { /* gone */ }
      resolve(v);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(null); } };
    const read = () => {
      const out: any = {};
      for (const f of fields) {
        const el = host.querySelector(`[data-f="${f.name}"]`) as any;
        if (!el) { continue; }
        if (f.type === 'bool') { out[f.name] = !!el.checked; continue; }
        if (f.type === 'm2m') { out[f.name] = Array.from(el.selectedOptions).map((o: any) => isNaN(+o.value) ? o.value : +o.value); continue; }
        let v: any = el.value;
        if (v === '' || v === null) { if (f.required) { out[f.name] = ''; } continue; }
        if (f.type === 'int') { v = parseInt(v, 10); } else if (f.type === 'fk' && /^\d+$/.test(v)) { v = +v; }
        out[f.name] = v;
      }
      for (const [k, how] of Object.entries(meta.auto || {})) {
        if (how === 'user') { const u = myUserId(); if (u) { out[k] = u; } }
      }
      return out;
    };
    const showErrs = (errs: any) => {
      host.querySelectorAll('.zqc-f').forEach(w => { w.classList.remove('bad'); const e = w.querySelector('.zqc-err'); if (e) { e.textContent = ''; } });
      const rest: string[] = [];
      if (errs && typeof errs === 'object' && !Array.isArray(errs)) {
        for (const [k, v] of Object.entries(errs)) {
          const w = host.querySelector(`[data-w="${k}"]`);
          if (w) { w.classList.add('bad'); const e = w.querySelector('.zqc-err'); if (e) { e.textContent = i18nMessage(errText(v)); } } else { rest.push(errText(v)); }
        }
      } else { rest.push(errText(errs) || 'Not saved.'); }
      msg.hidden = !rest.filter(Boolean).length; msg.textContent = rest.filter(Boolean).map(x => i18nMessage(x)).join('\n');
    };
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const data = read();
      const miss: any = {};
      for (const f of fields) { if (f.required && f.type !== 'bool' && (data[f.name] === '' || data[f.name] === undefined || (Array.isArray(data[f.name]) && !data[f.name].length))) { miss[f.name] = i18nT('Required.'); } }
      if (Object.keys(miss).length) { showErrs(miss); return; }
      save.disabled = true; save.textContent = i18nT('Saving…');
      const r = await call('POST', meta.post, data);
      save.disabled = false; save.textContent = i18nT('Save');
      if (!r.ok) { showErrs(r.data || { detail: `Not saved (${r.status}).` }); return; }
      finish(r.data);
    });
    host.querySelector('.zqc-veil')!.addEventListener('click', () => finish(null));
    host.querySelector('[data-zqc-cancel]')!.addEventListener('click', () => finish(null));
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(host);
    setTimeout(() => (host.querySelector('input:not([type=checkbox]), select, textarea') as HTMLElement | null)?.focus(), 0);
  });
}

// ------------------------------------------------------------------ the drop-down
const NOT_HERE = '[data-zqc="off"], [data-no-create], .z-filter, .zl-filters, .zl-bar, .zl-tools, .filter-bar, .filters, .list-filters, .filter-row, '
  + '.z-period-bar, .zpb, thead, .zl-head, .mat-mdc-paginator, mat-paginator, .z-topbar, header, nav, .report-filters, .rpt-filters, [role=search]';
const ITEM_ID_KEYS = ['id', 'pk', 'value'];
const ZQC = '__zqc__';

function labelOf(r: any): string {
  for (const k of ['label', 'name', 'title', 'type_name', 'dept_name', 'desgntn_job_title', 'ctgry_title', 'display_name', 'code', 'number']) { if (r?.[k]) { return String(r[k]); } }
  return String(r?.id ?? '');
}
function sameVal(a: any, b: any): boolean { return a === b || (a !== null && a !== undefined && b !== null && b !== undefined && typeof a !== 'object' && String(a) === String(b)); }

@Directive({ selector: 'select, mat-select', standalone: true })
export class ZQuickCreateDirective implements AfterViewInit, OnDestroy {
  private el: HTMLElement = inject(ElementRef).nativeElement;
  private ctl = inject(NgControl, { optional: true, self: true });
  private mat = inject(MatSelect, { optional: true, self: true });
  private cdr = inject(ChangeDetectorRef);
  private timers: any[] = [];
  private meta: any = null;
  private found: { arrs: any[]; key: string | null; src: string; alias: string[] } | null = null;
  private opt: HTMLOptionElement | null = null;
  private prevDom = '';
  private busy = false;
  private off: (() => void)[] = [];
  private dead = false;

  /** a filter of a list (not a field of a record): in a filter / tool bar, or its first choice is "All …" or the field's own name */
  private isFilter(): boolean {
    let a: HTMLElement | null = this.el.parentElement;
    for (let i = 0; a && i < 5; i++, a = a.parentElement) {
      if (a.matches('form, [role=dialog], .modal-content, mat-dialog-container, .cdk-overlay-pane, [data-zqc-field]')) { break; }
      const c = typeof a.className === 'string' ? a.className : '';
      if (/(^|[\s_-])(filters?|toolbar|tools|bar|hbar|chips|search|period|stats)(?=$|[\s_-])/i.test(c)) { return true; }
    }
    if (!this.mat) {
      const o = (this.el as HTMLSelectElement).options?.[0];
      const name = (this.el.getAttribute('aria-label') || '').trim().toLowerCase();
      if (o && (/^(all|any)\b/i.test(o.text.trim()) || (o.value === '' && name && o.text.trim().toLowerCase() === name))) { return true; }
    } else if (/^(all|any)\b/i.test(this.mat.placeholder || '')) { return true; }
    return false;
  }

  ngAfterViewInit(): void {
    if (this.el.matches(NOT_HERE) || this.el.closest(NOT_HERE) || this.el.closest('[data-zqc-form]')) { return; }
    setTimeout(() => { if (this.isFilter()) { this.dead = true; this.el.setAttribute('data-zqc-why', 'filter'); } }, 0);
    const tryNow = () => { if (!this.meta && !this.dead) { this.resolve(); } };
    this.timers.push(setTimeout(tryNow, 900), setTimeout(tryNow, 3500));
    const on = (ev: string, fn: any, cap = false) => { this.el.addEventListener(ev, fn, cap); this.off.push(() => this.el.removeEventListener(ev, fn, cap)); };
    on('focus', tryNow); on('mousedown', () => { this.prevDom = (this.el as HTMLSelectElement).value; tryNow(); });
    if (this.mat) {
      const sub = this.mat.openedChange.subscribe((open: boolean) => { if (open) { tryNow(); setTimeout(() => this.matEntry(), 0); } });
      this.off.push(() => sub.unsubscribe());
    } else {
      on('change', (e: Event) => this.onChange(e), true);
      on('keydown', () => { this.prevDom = (this.el as HTMLSelectElement).value; });
    }
  }

  ngOnDestroy(): void { this.dead = true; this.timers.forEach(t => clearTimeout(t)); this.off.forEach(f => f()); }

  private host(): any { return (this.cdr as any)?.context; }

  /** the texts shown for the options (to tell the list apart from another list with the same ids) */
  private texts(): string[] {
    const norm = (x: any) => String(x ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (this.mat) { return (this.mat.options?.toArray() || []).map(o => norm(o.viewValue)).filter(Boolean); }
    return Array.from((this.el as HTMLSelectElement).options || []).filter(o => o.value !== ZQC).map(o => norm(o.text)).filter(Boolean);
  }

  /** the drop-down's current values (what each option stands for) */
  private values(): any[] {
    if (this.mat) { return (this.mat.options?.toArray() || []).map(o => o.value).filter(v => v !== null && v !== undefined && v !== ''); }
    const acc: any = this.ctl?.valueAccessor;
    if (acc && acc._optionMap instanceof Map) { return Array.from(acc._optionMap.values()).filter(v => v !== null && v !== undefined && v !== ''); }
    return Array.from((this.el as HTMLSelectElement).options || []).filter(o => o.value !== ZQC && o.value !== '').map(o => o.value);
  }

  private candidates(): { arr: any[]; name: string }[] {
    const h = this.host(); const out: { arr: any[]; name: string }[] = [];
    if (!h || typeof h !== 'object') { return out; }
    const seen = new Set<any>();
    const take = (v: any, name: string) => { if (Array.isArray(v) && !seen.has(v)) { seen.add(v); out.push({ arr: v, name }); } };
    for (const k of Object.keys(h)) {
      let v: any; try { v = h[k]; } catch { continue; }
      if (Array.isArray(v)) { take(v, k); }
      else if (v && typeof v === 'object' && !(v instanceof Node) && Object.getPrototypeOf(v) === Object.prototype) {
        for (const k2 of Object.keys(v).slice(0, 200)) { try { take(v[k2], k + '.' + k2); } catch { /* getter */ } }
      }
    }
    return out;
  }

  private labelText(): string {
    const e = this.el;
    let lab: Element | null = (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)) || e.closest('label') || e.closest('mat-form-field')?.querySelector('mat-label') || null;
    for (let x = e.previousElementSibling; !lab && x; x = x.previousElementSibling) { if (/^(LABEL|SPAN|B|STRONG|P|H\d|DIV)$/.test(x.tagName) && (x as HTMLElement).innerText?.trim()) { lab = x; } }
    if (!lab) { const pp = e.parentElement?.previousElementSibling; if (pp && (pp as HTMLElement).innerText?.trim().length < 60) { lab = pp; } }
    const t = ((lab as HTMLElement)?.innerText || e.getAttribute('aria-label') || e.getAttribute('name') || e.getAttribute('placeholder') || '');
    return t.split('\n')[0].replace(/[*:]/g, '').trim().toLowerCase();
  }

  private findList(): { arrs: any[]; key: string | null; src: string; alias: string[] } | null {
    const explicit = this.el.getAttribute('data-zqc-src');
    const vals = this.values();
    const txt = new Set(this.texts());
    const cands = this.candidates();
    let best: { arr: any[]; key: string | null; score: number } | null = null;
    const shown = (it: any) => Object.values(it).some(v => typeof v === 'string' && txt.has(v.replace(/\s+/g, ' ').trim().toLowerCase()))
      || Array.from(txt).some(t => Object.values(it).some(v => typeof v === 'string' && v.length > 1 && t.includes(v.trim().toLowerCase())));
    // v1.73.13 merge: the option texts are compared with the list's records to tell two lists with the same ids apart; when the
    // screen shows the records translated (Arabic) no text matches – then a single list whose ids cover the values is taken
    const pick = (useText: boolean) => {
      let found: { arr: any[]; key: string | null; score: number } | null = null; let n = 0;
      const all: { arr: any[]; key: string | null; score: number }[] = [];
      for (const c of cands) {
        if (!c.arr.length || typeof c.arr[0] !== 'object' || c.arr[0] === null) { continue; }
        let score = 0; const keys: Record<string, number> = {};
        for (const it of c.arr.slice(0, 3000)) {
          if (!it || typeof it !== 'object') { continue; }
          if (vals.includes(it)) { score++; keys['@'] = (keys['@'] || 0) + 1; continue; }
          if (useText && txt.size && !shown(it)) { continue; }   // the same id in another list (branch 1 / department 1) is not this list
          for (const k of Object.keys(it)) {
            const v = it[k];
            if (v !== null && typeof v !== 'object' && vals.some(x => sameVal(x, v))) { score++; keys[k] = (keys[k] || 0) + 1; break; }
          }
        }
        const need = Math.max(1, Math.ceil(vals.length * (useText ? 0.6 : 1)));
        if (score >= need) {
          const key = Object.entries(keys).sort((a, b) => (b[1] - a[1]) || (ITEM_ID_KEYS.includes(b[0]) ? 1 : 0) - (ITEM_ID_KEYS.includes(a[0]) ? 1 : 0))[0]?.[0] || null;
          // a record is chosen by its id (or the record itself); a list matched on another field (a category's "kind") is not the list
          if (key === '@' || (key && (ITEM_ID_KEYS.includes(key) || /(^|_)id$|code$/i.test(key)))) {
            n++; all.push({ arr: c.arr, key: key === '@' ? null : key, score });
            if (!found || score > found.score) { found = { arr: c.arr, key: key === '@' ? null : key, score }; }
          }
        }
      }
      if (useText || n === 1) { return found; }
      const exact = all.filter(x => x.arr.length === vals.length);   // several lists with these ids: the one of exactly these records
      return exact.length === 1 ? exact[0] : null;
    };
    if (vals.length) {
      best = pick(true) || (txt.size ? pick(false) : null);
    }
    // the list itself, one of its records, or (lists turned into {value, label, raw} by the shared form) the record inside
    const srcOf = (arr: any[]): string | null => {
      if (arraySrc.has(arr)) { return arraySrc.get(arr)!; }
      for (const x of arr.slice(0, 50)) {
        if (!x || typeof x !== 'object') { continue; }
        if (itemSrc.has(x)) { return itemSrc.get(x)!; }
        if (x.raw && typeof x.raw === 'object' && itemSrc.has(x.raw)) { return itemSrc.get(x.raw)!; }
      }
      return null;
    };
    const label = this.labelText();
    if (best) {
      const src = explicit || srcOf(best.arr) || '';
      const name = (cands.find(c => c.arr === best!.arr)?.name || '').split('.').pop() || '';
      // a list the screen re-shaped ({value, label}) cannot be traced to its API: the list's own name says which master it is –
      // records chosen by number (fixed choices such as "late_in", "AED", "full_time" are not a master's records)
      const alias = src ? [] : [name];
      if (!src && (!name || !vals.every(v => typeof v === 'number' || /^\d+$/.test(String(v))))) { return null; }
      const same = src ? cands.filter(c => c.arr === best!.arr || (c.arr.length && srcOf(c.arr) === src)).map(c => c.arr) : [best.arr];
      return { arrs: same, key: best.key, src, alias };
    }
    // an empty drop-down (nothing created yet): the screen's empty list named like the field (request types → "Request type");
    // the field's label names the master
    if (!vals.length && label) {
      const flat = (x: string) => x.toLowerCase().replace(/centre/g, 'center').replace(/[^a-z]/g, '').replace(/(ies)$/, 'y').replace(/s$/, '');
      const want = flat(label);
      const named = cands.filter(c => !c.arr.length && want.length > 2 && flat(c.name.split('.').pop() || '') === want);
      if (named.length === 1) {
        return { arrs: [named[0].arr], key: 'id', src: explicit || arraySrc.get(named[0].arr) || '', alias: [label] };
      }
      if (explicit) { return { arrs: [], key: 'id', src: explicit, alias: [label] }; }
    }
    if (explicit) { return { arrs: [], key: 'id', src: explicit, alias: [] }; }
    // no list of the screen found: the field's label names the master (the server knows only exact master names: "Weekend
    // calendar", "Asset type", "Course" …); the new record is added to the drop-down itself
    if (!this.mat && !vals.length && label && label.length > 2) { return { arrs: [], key: 'id', src: '', alias: [label] }; }
    return null;
  }

  private async resolve(): Promise<void> {
    if (this.busy || this.meta) { return; }
    if ((this.el as any).disabled || this.el.getAttribute('aria-disabled') === 'true' || this.mat?.disabled) { return; }
    if (this.isFilter()) { this.dead = true; this.el.setAttribute('data-zqc-why', 'filter'); return; }   // its options are there now
    const f = this.findList();
    if (!f) { return; }
    this.busy = true;
    if (!f.src && !(await nameKnown(f.alias))) { this.busy = false; this.el.setAttribute('data-zqc-why', 'not a master'); this.dead = true; return; }
    // a list traced only by its name: a few of its shown names, so the server can tell it is that master's list
    const seen = f.src ? [] : this.texts().filter(t => !PLACEHOLDER.test(t)).slice(0, 6);
    const m = await metaFor(f.src, f.alias, seen).catch(() => null);
    this.busy = false;
    if (this.dead) { return; }
    this.el.setAttribute('data-zqc-list', f.src || ('~' + f.alias.join('/')));   // what the drop-down lists (and below, why it cannot be added to) – for support
    if (!m?.ok) { this.el.setAttribute('data-zqc-why', String(m?.reason || 'no')); return; }
    this.meta = m; this.found = f;
    this.el.setAttribute('data-zqc-new', m.title);
    if (!this.mat) { this.addOption(); }
  }

  private entryText(): string { return '+ ' + i18nT('Create new {0}…', [i18nT(this.meta.title)]); }

  private addOption(): void {
    const sel = this.el as HTMLSelectElement;
    if (this.opt && this.opt.parentElement === sel) { return; }
    const o = document.createElement('option');
    o.value = ZQC; o.textContent = this.entryText(); o.setAttribute('data-zqc-entry', '');
    o.style.fontWeight = '600'; o.style.color = '#5b4fe0';
    sel.appendChild(o); this.opt = o;
    // keep it last when the screen's list changes
    const mo = new MutationObserver(() => { if (this.opt && sel.lastElementChild !== this.opt) { sel.appendChild(this.opt); } });
    mo.observe(sel, { childList: true }); this.off.push(() => mo.disconnect());
  }

  private onChange(e: Event): void {
    const sel = this.el as HTMLSelectElement;
    if (sel.value !== ZQC && !(sel.multiple && this.opt?.selected)) { this.prevDom = sel.value; return; }
    e.stopImmediatePropagation(); e.preventDefault();
    if (this.opt) { this.opt.selected = false; }
    if (!sel.multiple) { sel.value = this.prevDom; }
    this.create();
  }

  private matEntry(): void {
    if (!this.meta || !this.mat) { return; }
    const panel: HTMLElement | null = (this.mat as any).panel?.nativeElement || null;
    if (!panel || panel.querySelector('[data-zqc-entry]')) { return; }
    const d = document.createElement('div');
    d.className = 'zqc-mat'; d.tabIndex = 0; d.setAttribute('role', 'option'); d.setAttribute('data-zqc-entry', '');
    d.textContent = this.entryText(); css();
    const go = (ev: Event) => { ev.preventDefault(); ev.stopPropagation(); this.mat!.close(); this.create(); };
    d.addEventListener('click', go); d.addEventListener('keydown', (ev: KeyboardEvent) => { if (ev.key === 'Enter' || ev.key === ' ') { go(ev); } });
    panel.appendChild(d);
  }

  private async create(): Promise<void> {
    if (!this.meta) { return; }
    const rec = await zQuickForm(this.meta);
    if (!rec) { return; }
    // the record in the shape of the drop-down's list
    let item: any = rec;
    const id = rec?.id ?? rec?.pk;
    if (this.meta.read && (this.meta.kind === 'kit') || this.meta.read && (this.found?.arrs[0]?.[0] && !Object.keys(this.found.arrs[0][0]).every(k => k in rec))) {
      const r = await call('GET', String(this.meta.read).replace('{id}', String(id)));
      if (r.ok) { const d = Array.isArray(r.data) ? r.data[0] : (Array.isArray(r.data?.results) ? r.data.results[0] : r.data); if (d && typeof d === 'object') { item = { ...rec, ...d }; } }
    }
    const f = this.found!;
    const sample = f.arrs[0]?.find((x: any) => x && typeof x === 'object');
    if (sample && sample.raw && typeof sample.raw === 'object' && 'value' in sample) {   // the shared form's {value, label, raw}
      const vk = Object.keys(sample.raw).find(k => sameVal(sample.raw[k], sample.value)) || 'id';
      const lk = Object.keys(sample.raw).find(k => sample.raw[k] === sample.label);
      item = { value: item[vk], label: lk ? item[lk] : labelOf(item), raw: item };
    } else if (!f.src || (sample && !Object.keys(sample).some(k => k in item && k !== 'id'))) {
      // a list the screen re-shaped ({value, label}, {id, name} …): a record in the same shape
      const shaped: any = {};
      const keys = sample ? Object.keys(sample) : ['value', 'label'];
      for (const k of keys) {
        if (k === f.key || ITEM_ID_KEYS.includes(k)) { shaped[k] = id; }
        else if (k in item) { shaped[k] = item[k]; }
        else if (/label|name|title|text|display/i.test(k)) { shaped[k] = labelOf(item); }
        else { shaped[k] = null; }
      }
      item = shaped;
    }
    const keysOf = (x: any) => (x && typeof x === 'object' ? Object.keys(x) : []);
    const fits = (a: any[]) => { const x0 = a.find((x: any) => x && typeof x === 'object'); if (!x0) { return true; }
      const k0 = keysOf(x0), ki = keysOf(item); return k0.filter(k => ki.includes(k)).length >= Math.min(k0.length, ki.length) * 0.6; };
    const vOf = (x: any) => (x && typeof x === 'object' ? (f.key ? x[f.key] : x) : x);
    f.arrs.forEach((a: any[], i: number) => {
      if (i > 0 && !fits(a)) { return; }
      try { if (!a.some((x: any) => sameVal(vOf(x), vOf(item)))) { a.push(item); } } catch { /* frozen */ }
    });
    const value = f.key ? item[f.key] : item;
    try { this.cdr.detectChanges(); } catch { /* destroyed */ }
    this.choose(value, item);
    const { zToast } = await import('./z-toast');
    zToast(i18nT('{0} added.', [i18nT(this.meta.title)]), 'success' as any);
  }

  private choose(value: any, item: any): void {
    const multi = this.mat ? this.mat.multiple : (this.el as HTMLSelectElement).multiple;
    const cur = this.ctl ? this.ctl.value : (this.mat ? this.mat.value : (this.el as HTMLSelectElement).value);
    const v = multi ? [...(Array.isArray(cur) ? cur : []), value] : value;
    if (this.ctl) {
      this.ctl.control?.setValue(v);
      this.ctl.control?.markAsDirty();
      (this.ctl as any).viewToModelUpdate?.(v);
      try { this.cdr.detectChanges(); } catch { /* destroyed */ }
    } else if (this.mat) {
      this.mat.value = v;
      this.mat.valueChange.emit(v);
    }
    if (!this.mat) {
      const sel = this.el as HTMLSelectElement;
      // the screen's own option for the new record (when its list showed it); otherwise one of ours
      const acc: any = this.ctl?.valueAccessor;
      const has = Array.from(sel.options).some(o => o.value !== ZQC && (o.selected || o.value === String(value)));
      if (!has) {
        const o = document.createElement('option');
        o.value = String(value); o.textContent = labelOf(item) || String(value);
        sel.insertBefore(o, this.opt); o.selected = true;
      } else if (!this.ctl) {
        sel.value = String(value);
      }
      if (!this.ctl || !acc) { sel.dispatchEvent(new Event('change', { bubbles: true })); }
    } else {
      setTimeout(() => (this.mat as any)?._onChange?.(v), 0);
    }
  }
}
