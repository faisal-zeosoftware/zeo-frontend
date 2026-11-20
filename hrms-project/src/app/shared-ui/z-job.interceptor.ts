import { Injectable, Injector, NgZone } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest, HttpResponse } from '@angular/common/http';
import { Observable, firstValueFrom } from 'rxjs';
import { i18nT as T } from './i18n-core';
import { environment } from '../../environments/environment';

/**
 * v1.79.1 – a large upload of a screen with its own import (monthly inputs, opening balances, roster, identity, organisation,
 * equipment, assets, opening stock, the older bulk uploads …) is answered at once by the server with a job (202) and done in the
 * background (DataTools/request_jobs.py). This interceptor follows the job – a small panel shows "Testing 1,240 of 5,000 lines"
 * with Stop – and, when it is done, hands the screen the screen's own answer, as if the request had answered directly: the screens
 * show their green / red result line by line as before. Nothing to change on the screens.
 */
@Injectable()
export class ZJobInterceptor implements HttpInterceptor {
  private http?: HttpClient;
  constructor(private inj: Injector, private zone: NgZone) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    // v1.79.2 long reports too; v1.79.3 the export of a long list (written in the background)
    if (req.method !== 'POST' && !(req.method === 'GET' && (req.url.includes('/dashboard/api/reports/') || /\/export\/?(\?|$)/.test(req.url)))) { return next.handle(req); }
    return new Observable<HttpEvent<any>>(sub => {
      const s = next.handle(req).subscribe({
        next: ev => {
          if (ev instanceof HttpResponse && ev.status === 202 && ev.body instanceof Blob) {   // v1.79.3 a file asked for: the job comes as a blob
            (ev.body as Blob).text().then(t => {
              let b: any = null; try { b = JSON.parse(t); } catch { b = null; }
              if (b?.background && b?.job?.kind === 'request') { this.follow(req, b).then(r => { sub.next(r); sub.complete(); }, e => sub.error(e)); }
              else { sub.next(ev); sub.complete(); }
            }, () => { sub.next(ev); sub.complete(); });
            return;
          }
          if (ev instanceof HttpResponse && ev.status === 202 && ev.body && typeof ev.body === 'object' && (ev.body as any).background && (ev.body as any).job?.kind === 'request') {
            this.follow(req, (ev.body as any)).then(r => { sub.next(r); sub.complete(); }, e => sub.error(e));
            return;
          }
          sub.next(ev);
          if (ev instanceof HttpResponse) { sub.complete(); }
        },
        error: e => sub.error(e),
        complete: () => { /* completed in next (or after following the job) */ },
      });
      return () => s.unsubscribe();
    });
  }

  private base(_req: HttpRequest<any>): string { return environment.apiBaseUrl; }

  private async follow(req: HttpRequest<any>, body: any): Promise<HttpResponse<any>> {
    this.http = this.http || this.inj.get(HttpClient);
    const job = body.job;
    const schema = (req.params.get('schema') || new URL(req.url, location.href).searchParams.get('schema') || '');
    const url = (x = '') => `${this.base(req)}/tools/api/import/job/${job.token}/${x}${schema ? '?schema=' + encodeURIComponent(schema) : ''}`;
    const panel = new JobPanel(this.zone, job, () => this.http!.post(url('stop/'), {}).subscribe({ error: () => undefined }));
    panel.show(body.detail || '');
    let j = job;
    let fails = 0;
    try {
      while (['queued', 'running', 'uploading'].includes(j.status)) {
        await new Promise(r => setTimeout(r, 1500));
        try { j = await firstValueFrom(this.http.get<any>(url())); fails = 0; } catch (e: any) { if (++fails > 20 || e?.status === 404) { throw e; } continue; }
        panel.update(j);
      }
      if (j.status !== 'done') {
        throw new HttpErrorResponse({ status: 409, url: req.url, error: { detail: j.message || T('The upload stopped.'), job: j } });
      }
      const full = await firstValueFrom(this.http.get<any>(url() + (schema ? '&' : '?') + 'results=1'));
      const res = full?.results || {};
      if (res.file && !res.data) {
        const blob = await firstValueFrom(this.http.get(url('file/'), { responseType: 'blob' }));
        return new HttpResponse({ status: 200, body: req.responseType === 'blob' ? blob : { file: res.file }, url: req.url });
      }
      if ((res.status || 200) >= 400) {
        throw new HttpErrorResponse({ status: res.status, url: req.url, error: res.data });
      }
      return new HttpResponse({ status: res.status || 200, body: res.data, url: req.url });
    } finally {
      panel.done(j);
    }
  }
}

/** the small panel at the bottom of the window while a background upload runs */
class JobPanel {
  private el: HTMLElement | null = null;
  private t0 = Date.now();
  private timer: any = null;
  constructor(private zone: NgZone, private job: any, private stop: () => void) {}

  show(detail: string): void {
    this.zone.runOutsideAngular(() => {
      if (!document.getElementById('zjob-css')) {
        const st = document.createElement('style'); st.id = 'zjob-css';
        st.textContent = `.zjob{position:fixed;right:16px;bottom:16px;z-index:20002;width:min(360px,calc(100vw - 32px));background:#fff;color:#1F2933;border:1px solid #D9DCE3;border-radius:12px;box-shadow:0 12px 32px rgba(20,30,60,.18);padding:12px 14px;font:13.5px/1.4 Roboto,"Helvetica Neue",sans-serif}
.zjob b{display:block;font-size:14px;margin-bottom:2px}.zjob .zjob-sub{color:#5F6B7A;font-size:12.5px}
.zjob .zjob-bar{height:6px;border-radius:4px;background:#ECEEF3;margin:9px 0 6px;overflow:hidden}.zjob .zjob-bar i{display:block;height:100%;width:0;background:#5B4FE0;transition:width .4s}
.zjob .zjob-bar.run i{width:30%;animation:zjobrun 1.3s ease-in-out infinite}@keyframes zjobrun{0%{margin-left:-30%}100%{margin-left:100%}}
.zjob .zjob-row{display:flex;justify-content:space-between;align-items:center;gap:8px}.zjob button{border:1px solid #D9DCE3;background:#fff;border-radius:7px;padding:5px 11px;font:inherit;cursor:pointer}
.zjob button:focus-visible{outline:3px solid #C9B6E4;outline-offset:2px}@media print{.zjob{display:none}}`;
        document.head.appendChild(st);
      }
      const d = document.createElement('div'); d.className = 'zjob'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite'); d.dataset['zjob'] = this.job.token;
      d.innerHTML = `<b></b><div class="zjob-sub"></div><div class="zjob-bar run"><i></i></div><div class="zjob-row"><span class="zjob-sub zjob-t"></span><button type="button" data-zjob-stop hidden>${T('Stop')}</button></div>`;
      (d.querySelector('[data-zjob-stop]') as HTMLButtonElement).onclick = (e) => { const b = e.target as HTMLButtonElement; b.disabled = true; b.textContent = T('Stopping…'); this.stop(); };
      document.body.appendChild(d); this.el = d;
      (d.querySelector('.zjob-sub') as HTMLElement).textContent = detail;
      this.update(this.job);
      this.timer = setInterval(() => this.tick(), 1000);
    });
  }

  private tick(): void {
    if (!this.el) { return; }
    const s = Math.round((Date.now() - this.t0) / 1000);
    (this.el.querySelector('.zjob-t') as HTMLElement).textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  update(j: any): void {
    if (!this.el) { return; }
    const n = (x: number) => Number(x || 0).toLocaleString();
    const verb = j.dry_run ? T('Testing') : T('Importing');
    const head = this.el.querySelector('b') as HTMLElement;
    const bar = this.el.querySelector('.zjob-bar') as HTMLElement;
    if (j.export) {   // v1.79.3 the export of a long list
      (this.el.querySelector('[data-zjob-stop]') as HTMLElement).hidden = !j.done;
      head.textContent = j.total ? T('Writing the Excel file: {0} of {1} rows', [n(j.done), n(j.total)]) : T('Writing the Excel file: {0}', [j.label || '']);
      (this.el.querySelector('.zjob-sub') as HTMLElement).textContent = T('It is long – it downloads here when ready. You can leave this page: a notice downloads it when it is ready.');
      if (j.total) { bar.classList.remove('run'); (bar.querySelector('i') as HTMLElement).style.width = `${Math.min(100, Math.round((j.done || 0) * 100 / (j.total || 1)))}%`; }
      return;
    }
    if (j.report) {   // v1.79.2 a long report
      head.textContent = T('Preparing the report: {0}', [j.label || '']);
      (this.el.querySelector('.zjob-sub') as HTMLElement).textContent = T('It is long – it opens here when ready. You can leave this page: a notice opens it when it is ready.');
      return;
    }
    if (j.status === 'queued') { head.textContent = T('{0} {1} – waiting to start…', [verb, j.label || '']); return; }
    if (j.done) {
      (this.el.querySelector('[data-zjob-stop]') as HTMLElement).hidden = false;   // the screen counts its lines: it can be stopped
      head.textContent = T('{0} {1}: {2} of {3} lines', [verb, j.label || '', n(j.done), n(j.total)]);
      bar.classList.remove('run'); (bar.querySelector('i') as HTMLElement).style.width = `${Math.min(100, Math.round(j.done * 100 / (j.total || 1)))}%`;
    } else {
      head.textContent = T('{0} {1}: {2} lines', [verb, j.label || '', n(j.total)]);
    }
  }

  done(j: any): void {
    clearInterval(this.timer);
    if (this.el) { const e = this.el; this.el = null; e.remove(); }
  }
}
