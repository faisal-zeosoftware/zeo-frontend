import { Injectable, InjectionToken, Injector } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, firstValueFrom, from, of, throwError } from 'rxjs';
import { catchError, concatMap, map, shareReplay, tap } from 'rxjs/operators';
import { checkValue } from './field-types';
import { environment } from '../../environments/environment';
import { setZFormExtras } from './z-form.component';   // v1.67.19 (field check)

export interface DirEmp {
  id: number; code: string; name: string;
  branch_id: number; branch: string; department_id: number; department: string;
  designation_id: number; designation: string; category_id: number; category: string;
}

/** Token for the record service (avoids an import cycle). */
export const ZRecordServiceToken = new InjectionToken<any>('ZRecordService');

export interface RecordedList { url: string; path: string; route: string; items: any[]; at: number; }

/**
 * Shared state for the list toolbar (z-list directive) and the employee pickers:
 * - remembers which list APIs each screen loaded (so Import knows where rows go);
 * - one cached employee directory (branch, department, designation, category);
 * - the user's permission codenames (menus, import / export buttons).
 */
@Injectable({ providedIn: 'root' })
export class ZListService {
  readonly api = environment.apiBaseUrl;
  private recorded: RecordedList[] = [];
  private dir$?: Observable<DirEmp[]>;
  private dirSchema = '';
  private perms$?: Observable<{ admin: boolean; codes: Set<string> }>;
  private permsSchema = '';

  constructor(readonly http: HttpClient) {}

  get schema(): string { return localStorage.getItem('selectedSchema') || ''; }

  // ---------- list APIs the current screen loaded ----------
  record(url: string, body: any): void {
    const items = Array.isArray(body) ? body : (body && Array.isArray(body.results) ? body.results : null);
    if (!items) { return; }
    const path = url.replace(this.api, '').split('?')[0];
    if (/\/(tools|dashboard)\/|permissions\/|notification|noification|notify\//i.test(path)) { return; }   // v1.67.17: the misspelt Doc-request-noification poll (bell) is not a list of the screen
    const route = location.pathname;
    this.recorded = this.recorded.filter(r => !(r.path === path && r.route === route));
    this.recorded.push({ url, path, route, items: items.slice(0, 300), at: Date.now() });
    if (this.recorded.length > 60) { this.recorded.splice(0, this.recorded.length - 60); }
  }

  /** Lists the current screen loaded (newest last). */
  recordedLists(): RecordedList[] {
    const route = location.pathname;
    return this.recorded.filter(r => r.route === route);
  }

  /** Best matching list API for the rows shown in a table (by comparing cell text with API values). */
  endpointFor(rowTexts: string[][]): string | null {
    const route = location.pathname;
    // v1.26.0: an empty list can be imported too (before, Import appeared only once the list had a record, so the first
    // branch / department / category had to be typed). The empty table belongs to the list API that answered with no rows.
    rowTexts = (rowTexts || []).filter(r => r.filter(t => t && t.trim()).length >= 2);   // "No records found" rows are not data
    if (!rowTexts.length) {
      const empty = this.recorded.filter(r => r.route === route && !r.items.length && !/\/(branch|brnch|country|state|currency|users?)\b/i.test(r.path) && !/notify|notifi|noifi/i.test(r.path));
      // v1.67.17: prefer the empty list named like the screen (request-type → /employee/api/request-type/); before, the newest empty
      // answer won, and a poll that answered later (leave-ApprovalNotify) took the import of an empty Request types list
      const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
      const seg = norm(route.split('/').filter(Boolean).pop() || '');
      const named = seg ? empty.filter(r => norm(r.path).includes(seg)) : [];
      if (named.length) { return named[named.length - 1].path; }
      return empty.length ? empty[empty.length - 1].path : null;
    }
    const cands = this.recorded.filter(r => r.route === route && r.items.length);
    if (!cands.length) { return null; }
    const sample = rowTexts.slice(0, 40);
    let best: RecordedList | null = null; let bestScore = 0;
    for (const c of cands) {
      const vals = new Set<string>();
      for (const it of c.items.slice(0, 300)) {
        for (const v of Object.values(it || {})) {
          if (v !== null && v !== undefined && typeof v !== 'object' && String(v).trim().length > 1) { vals.add(String(v).trim().toLowerCase()); }
        }
      }
      let hit = 0;
      for (const row of sample) {
        const n = row.filter(t => t && vals.has(t.trim().toLowerCase())).length;
        if (n >= Math.min(2, row.filter(Boolean).length)) { hit++; }
      }
      const score = hit / sample.length + Math.min(c.items.length, rowTexts.length) / Math.max(c.items.length, rowTexts.length, 1) * 0.2;
      if (score > bestScore) { bestScore = score; best = c; }
    }
    if (best && bestScore >= 0.45) { return best.path; }
    // v1.106.9 cells shown in another form than the API sends them (dates, amounts, names of linked records) scored below the bar and
    // the list had no Import: the list API named like the screen that answered with as many records as the table shows
    const norm = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, '');
    const seg = norm(route.split('/').filter(Boolean).pop() || '');
    const same = seg ? cands.filter(c => norm(c.path).includes(seg) && c.items.length === rowTexts.length) : [];
    return same.length ? same[same.length - 1].path : null;
  }

  // ---------- employee directory ----------
  directory(): Observable<DirEmp[]> {
    const s = this.schema;
    if (!this.dir$ || this.dirSchema !== s) {
      this.dirSchema = s;
      this.dir$ = this.http.get<DirEmp[]>(`${this.api}/tools/api/directory/?schema=${s}`).pipe(
        catchError(() => of([] as DirEmp[])), shareReplay(1));
    }
    return this.dir$;
  }

  // ---------- v1.62.0 ui: sign-in name → person (lists that show gdis_rajesh show "Rajesh Menon") ----------
  private users$?: Observable<{ id: number; username: string; name: string; code: string }[]>;
  private usersSchema = '';
  userNames(): Observable<{ id: number; username: string; name: string; code: string }[]> {
    const s = this.schema;
    if (!this.users$ || this.usersSchema !== s) {
      this.usersSchema = s;
      this.users$ = this.http.get<any[]>(`${this.api}/tools/api/user-names/?schema=${s}`).pipe(
        map(l => Array.isArray(l) ? l : []), catchError(() => of([])), shareReplay(1));
    }
    return this.users$;
  }

  // ---------- permissions ----------
  permissions(): Observable<{ admin: boolean; codes: Set<string> }> {
    const s = this.schema;
    if (!this.perms$ || this.permsSchema !== s) {
      this.permsSchema = s;
      this.perms$ = this.http.get<any[]>(`${this.api}/organisation/api/permissions/?schema=${s}&me=1`).pipe(   // v1.22.0: only my own row (fast)
        map(list => {
          const me = this.userId();
          const all = Array.isArray(list) ? list : [];
          const p = all.find(x => me !== null && Number(x.profile) === me) || (all.length === 1 ? all[0] : {});
          const codes = new Set<string>();
          (p.groups || []).forEach((g: any) => (g.permissions || []).forEach((x: any) => codes.add(x.codename)));
          (p.user_permissions || []).forEach((x: any) => codes.add(x.codename));
          (p.codes || []).forEach((c: string) => codes.add(c));   // v1.38.0: compact ?me=1 answer – one list of codenames
          // only superusers receive other people's rows from this API
          const admin = !!p.is_superuser || (all.length > 1 && !all.some(x => me !== null && Number(x.profile) === me));
          return { admin, codes };
        }),
        // v1.73.2 (test run): a slow or failed rights request (cold server) was remembered as "no rights" for the whole session,
        // so pages such as Resignation approvals showed "No access" to their approver. The failure is marked and not kept.
        catchError(() => { this.perms$ = undefined; return of({ admin: false, codes: new Set<string>(), failed: true } as any); }), shareReplay(1));
    }
    return this.perms$;
  }

  /** Logged-in user id from the JWT (no extra request). */
  userId(): number | null {
    try {
      const tok = localStorage.getItem('auth_token') || '';
      const body = JSON.parse(atob(tok.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      return Number(body.user_id ?? body.id ?? null);
    } catch { return null; }
  }

  // ---------- import ----------
  fields(endpoint: string): Observable<any> {
    return this.http.get(`${this.api}/tools/api/fields/?endpoint=${encodeURIComponent(endpoint)}&schema=${this.schema}`);
  }

  /** Standard departments / designations / categories (v1.7.2). */
  standardList(kind: string): Observable<any> {
    return this.http.get(`${this.api}/organisation/api/masters/standard/?kind=${kind}&schema=${this.schema}`);
  }

  loadStandardList(kind: string): Observable<any> {
    return this.http.post(`${this.api}/organisation/api/masters/standard/?schema=${this.schema}`, { kind });
  }

  /**
   * v1.79.1: a file of more than 200 rows is checked / imported as ONE job in the background: the window shows the count
   * ("1,240 of 5,000 rows") from `onProgress`, the import goes on when the window is closed (a notice says when it is done),
   * and it can be stopped or continued. Before, the parts of 200 rows were sent one after the other with nothing on the
   * screen – minutes for 1,000+ rows, and a part that reached the server's time limit stopped the import half-way.
   */
  importRows(endpoint: string, rows: any[], dryRun: boolean, extra: any = {}, onProgress?: (job: any) => void): Observable<any> {
    const url = `${this.api}/tools/api/import/?schema=${this.schema}`;
    const PART = 200;
    if (rows.length <= PART) {
      return this.http.post(url, { endpoint, rows, dry_run: dryRun, ...extra });
    }
    // v1.79.1: the file goes in pieces of about 1.5 MB (a request may carry 2.5 MB; a file of 500,000 rows is far more)
    const pieces: any[][] = [];
    { let cur: any[] = [], size = 0;
      for (const r of rows) { const n = JSON.stringify(r).length + 1; if (cur.length && (size + n > 1_500_000 || cur.length >= 20000)) { pieces.push(cur); cur = []; size = 0; } cur.push(r); size += n; }
      if (cur.length) { pieces.push(cur); } }
    const body = { endpoint, rows: pieces[0], dry_run: dryRun, background: true, page: location.pathname, total: rows.length, more: pieces.length > 1, ...extra };
    return new Observable<any>(sub => {
      let stopped = false;
      (async () => {
        try {
          const st: any = await firstValueFrom(this.http.post(url, body));
          const job = st?.job;
          if (!job?.token) { sub.next(st); sub.complete(); return; }   // an older server answered in one go
          let sent = pieces[0].length;
          for (let k = 1; k < pieces.length; k++) {
            onProgress?.({ ...job, status: 'uploading', received: sent });
            await firstValueFrom(this.http.post(`${this.api}/tools/api/import/job/${job.token}/rows/?schema=${this.schema}`, { rows: pieces[k], last: k === pieces.length - 1 }));
            sent += pieces[k].length;
          }
          onProgress?.(job);
          const final = await this.followImport(job.token, onProgress, () => stopped);
          if (final) { sub.next(final); sub.complete(); }
        } catch (e) { sub.error(e); }
      })();
      return () => { stopped = true; };
    });
  }

  /** v1.79.1 – follows a background import until it ends; the result has the shape of a one-request import. */
  async followImport(token: string, onProgress?: (job: any) => void, cancelled: () => boolean = () => false): Promise<any> {
    const ju = (x = '') => `${this.api}/tools/api/import/job/${token}/${x}?schema=${this.schema}`;
    for (;;) {
      await new Promise(r => setTimeout(r, 1500));
      if (cancelled()) { return null; }
      let j: any;
      try { j = await firstValueFrom(this.http.get(ju())); } catch (e: any) { if (e?.status === 404) { throw e; } continue; }   // a missed poll is retried
      onProgress?.(j);
      if (!['queued', 'running'].includes(j.status)) {
        const full: any = await firstValueFrom(this.http.get(ju() + '&results=1'));
        if (full.status === 'failed' || full.status === 'stalled') {
          throw { error: { detail: full.message, job: full } };
        }
        return { dry_run: full.dry_run, total: full.total, ok: full.ok, failed: full.failed, results: full.results || [], batch: full.batch,
                 only_problems: !!full.only_problems, stopped: full.status === 'stopped', message: full.message, job: full };
      }
    }
  }

  stopImport(token: string): Observable<any> {
    return this.http.post(`${this.api}/tools/api/import/job/${token}/stop/?schema=${this.schema}`, {});
  }

  continueImport(token: string): Observable<any> {
    return this.http.post(`${this.api}/tools/api/import/job/${token}/continue/?schema=${this.schema}`, {});
  }

  /** v1.52.0 – the column mapping remembered for this file layout, and undo of an import. */
  importMapping(endpoint: string, headers: string[]): Observable<any> {
    return this.http.get(`${this.api}/zeo-admin/api/import-mapping/?schema=${this.schema}&endpoint=${encodeURIComponent(endpoint)}&headers=${encodeURIComponent(JSON.stringify(headers))}`);
  }
  undoImport(batch: number): Observable<any> {
    return this.http.post(`${this.api}/zeo-admin/api/imports/${batch}/undo/?schema=${this.schema}`, {});
  }
}

/**
 * Watches the screens' API calls:
 * - records list responses (Import, row → record);
 * - tells the record panel which record a form belongs to;
 * - extra designer fields: blocks a save while a required one is empty, and saves them after the screen's own save;
 * - shows duplicate / access messages from the server on every screen.
 */
@Injectable()
export class ZListRecorderInterceptor implements HttpInterceptor {
  constructor(private z: ZListService, private injector: Injector) { setZFormExtras(this); }   // v1.67.19 (field check)

  /** v1.67.19 (field check): the forms that save with fetch (z-form) – the same checks as for the screens' own calls. */
  async beforeSave(method: string, url: string): Promise<{ snap: any[]; msg: string }> {
    const rec = this.rec;
    const forms = rec ? rec.formsFor(method, url) : [];
    for (const f of forms) {
      const errs: string[] = f.check ? f.check() : f.fields.map((d: any) => checkValue(d, f.values[d.name])).filter(Boolean);
      if (errs.length) { f.onError(errs.join(' ')); return { snap: [], msg: errs.join(' ') }; }
    }
    const snap = forms.map((f: any) => ({ f, values: { ...f.values } }));
    if (!snap.length) { return { snap, msg: '' }; }
    const msg = await this.preCheck(rec, { url } as HttpRequest<any>, snap);
    if (msg) { snap.forEach((x: any) => x.f.onError(msg)); }
    return { snap, msg };
  }

  async afterSave(method: string, url: string, body: any, snap: any[]): Promise<void> {
    if (snap.length && this.rec) { await this.saveExtras(this.rec, { url } as HttpRequest<any>, body, snap); }
  }

  private get rec(): any {
    // lazy: the record service also uses HttpClient
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return this.injector.get(ZRecordServiceToken, null);
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const rec = this.rec;
    if (req.method !== 'GET') {
      const forms = rec && ['POST', 'PUT', 'PATCH'].includes(req.method) ? rec.formsFor(req.method, req.url) : [];
      for (const f of forms) {
        const errs: string[] = f.check ? f.check() : f.fields.map((d: any) => checkValue(d, f.values[d.name])).filter(Boolean);
        if (errs.length) {
          f.onError(errs.join(' '));
          const err = new HttpErrorResponse({ status: 400, url: req.url, error: { detail: errs.join(' ') } });
          this.notify(err, true);
          return throwError(() => err);
        }
      }
      const snap = forms.map((f: any) => ({ f, values: { ...f.values } }));
      // v1.12.0: the server checks the extra fields BEFORE the screen's record is saved
      // (so a wrong extra value no longer leaves a half-saved record behind)
      if (snap.length) {
        return from(this.preCheck(rec, req, snap)).pipe(concatMap(msg => {
          if (msg) {
            snap.forEach((x: any) => x.f.onError(msg));
            const err = new HttpErrorResponse({ status: 400, url: req.url, error: { detail: msg } });
            this.notify(err, true);
            return throwError(() => err);
          }
          return this.send(rec, req, next, snap);
        }));
      }
      return this.send(rec, req, next, snap);
    }
    return next.handle(req).pipe(tap(ev => {
      if (ev instanceof HttpResponse) {
        try { this.z.record(req.urlWithParams, ev.body); } catch { /* never break the screen */ }
        try { rec?.seen('GET', req.url, ev.body, true); } catch { /* never break the screen */ }
      }
    }));
  }

  /** Server check of the extra fields; returns the problems as one message, or '' (also when the check is not available). */
  private async preCheck(rec: any, req: HttpRequest<any>, snap: { f: any; values: any }[]): Promise<string> {
    const path = req.url.replace(this.z.api, '').split('?')[0];
    const m = /^(.*\/)(\d+)\/?$/.exec(path);
    const endpoint = m ? m[1] : (path.endsWith('/') ? path : path + '/');
    const msgs: string[] = [];
    for (const { values } of snap) {
      const send: Record<string, any> = {};
      for (const [k, v] of Object.entries(values)) { send[k] = v && typeof v === 'object' && (v as any).pending instanceof File ? { pending: true, name: (v as any).name } : v; }
      try {
        await new Promise((res, rej) => rec.checkValues(endpoint, m ? m[2] : null, send).subscribe({ next: res, error: rej }));
      } catch (e: any) {
        if (e?.status === 400 && e?.error?.errors) { msgs.push(...e.error.errors); }
      }
    }
    return msgs.join(' ');
  }

  private send(rec: any, req: HttpRequest<any>, next: HttpHandler, snap: { f: any; values: any }[]): Observable<HttpEvent<any>> {
      return next.handle(req).pipe(
        tap(ev => {
          if (ev instanceof HttpResponse && rec) {
            try { rec.seen(req.method, req.url, ev.body, true); } catch { /* never break the screen */ }
          }
        }),
        // the screen gets its answer only after the extra fields are stored (many screens reload right away)
        concatMap(ev => ev instanceof HttpResponse && snap.length && ev.ok
          ? from(this.saveExtras(rec, req, ev.body, snap)).pipe(map(() => ev))
          : of(ev)),
        catchError((err: any) => {
          if (err instanceof HttpErrorResponse && !req.url.includes('/tools/api/') && !req.url.includes('/chatter/api/')) { this.notify(err); }
          return throwError(() => err);
        }));
  }

  /** After the screen saved its record: store the extra field values of the form(s) that belong to it. */
  private async saveExtras(rec: any, req: HttpRequest<any>, body: any, snap: { f: any; values: any }[]): Promise<void> {
    const path = req.url.replace(this.z.api, '').split('?')[0];
    const m = /^(.*\/)(\d+)\/?$/.exec(path);
    let endpoint = m ? m[1] : (path.endsWith('/') ? path : path + '/');
    let id: string | null = m ? m[2] : (body && typeof body === 'object' && body.id !== undefined ? String(body.id) : null);
    if (!id && body && typeof body === 'object') {
      const inner = body.data || body.result || body.employee || null;
      if (inner && inner.id !== undefined) { id = String(inner.id); }
    }
    if (!id) {  // the screen's API does not return the new record: take the newest one of the list
      try {
        const list: any = await new Promise((res, rej) => this.z.http.get(`${this.z.api}${endpoint}?schema=${this.z.schema}`).subscribe({ next: res, error: rej }));
        const items: any[] = Array.isArray(list) ? list : (list?.results || []);
        const ids = items.map(i => Number(i?.id)).filter(n => !isNaN(n));
        if (ids.length) { id = String(Math.max(...ids)); }
      } catch { /* leave it */ }
    }
    const create = !m;
    for (const { f, values } of snap) {
      if (!id) { this.toastMsg('The extra fields could not be saved: the screen did not return the new record.', true); return; }
      const has = Object.values(values).some(v => v !== null && v !== undefined && v !== '' && !(Array.isArray(v) && !v.length));
      try {
        if (has || create) {   // a new record: the server also fills in defaults (v1.12.0)
          const ready = await rec.resolveFiles(endpoint, id, values);
          await new Promise((res, rej) => rec.saveValues(endpoint, id, ready, create).subscribe({ next: res, error: rej }));
        }
        f.onSaved(endpoint, id);
      } catch (e: any) {
        const msg = e?.error?.detail || 'The extra fields were not saved.';
        f.onError(msg); this.toastMsg(msg, true);
      }
    }
  }

  private toastMsg(msg: string, bad = false): void {
    const t = document.createElement('div');
    t.className = 'zl-toast' + (bad ? ' bad' : ''); t.setAttribute('role', 'alert'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 6000);
  }

  private notify(err: HttpErrorResponse, force = false): void {
    const msgs: string[] = [];
    const walk = (v: any) => {
      if (typeof v === 'string') { msgs.push(v); } else if (Array.isArray(v)) { v.forEach(walk); } else if (v && typeof v === 'object') { Object.values(v).forEach(walk); }
    };
    walk(err.error);
    const show = force ? msgs : msgs.filter(m => /already exists|only (raise|work|delete|change)|do not have (permission|access)|not have access/i.test(m));
    if (!show.length) { return; }
    const t = document.createElement('div');
    t.className = 'zl-toast bad'; t.setAttribute('role', 'alert');
    t.textContent = Array.from(new Set(show)).slice(0, 3).join('\n');
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 6000);
  }
}
