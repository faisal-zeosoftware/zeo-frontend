import { Injectable } from '@angular/core';
import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Observable, from, throwError } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { rememberHttpError } from './z-toast';
import { isSetupRequired, showSetupGate } from './z-setup-gate';   // v1.62.1

/** v1.28.1 – keeps the server's reason of the last failed request so a generic "Failed …" message on any screen can
 *  show it (see withServerReason in z-toast.ts). Nothing is changed in the error itself. */
export function httpErrorText(e: any): string {
  const b = e?.error;
  if (e?.status === 0) { return 'the server could not be reached'; }
  const pick = (v: any, depth = 0): string => {
    if (v === null || v === undefined || depth > 2) { return ''; }
    if (typeof v === 'string') { return v.trim().startsWith('<') ? '' : v.trim(); }
    if (Array.isArray(v)) { return v.map(x => pick(x, depth + 1)).filter(Boolean).join(' '); }
    if (typeof v === 'object') {
      for (const k of ['detail', 'error', 'message', 'non_field_errors', 'errors']) { if (v[k] !== undefined) { const t = pick(v[k], depth + 1); if (t) { return t; } } }
      return Object.keys(v).slice(0, 4).map(k => { const t = pick(v[k], depth + 1); return t ? (depth === 0 && !/^\d+$/.test(k) ? `${k.replace(/_/g, ' ')}: ${t}` : t) : ''; }).filter(Boolean).join('; ');
    }
    return String(v);
  };
  let t = pick(b);
  if (!t && e?.status) { t = e.status === 403 ? 'you do not have permission for this' : e.status === 404 ? 'not found on the server' : e.status >= 500 ? `server error (${e.status})` : `request refused (${e.status})`; }
  return t.length > 300 ? t.slice(0, 297) + '…' : t;
}

@Injectable()
export class ZHttpErrorInterceptor implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(catchError((e0: HttpErrorResponse) => {
      // v1.106.16 (QA 2/16) a download (responseType blob) that failed has the server's JSON reason inside a Blob: the screens showed
      // "not found on the server" instead of it – the reason is read and the error goes on with it as a normal JSON error
      if (e0?.error instanceof Blob && /json/i.test(e0.error.type || e0.headers?.get?.('Content-Type') || '')) {
        return from((e0.error as Blob).text()).pipe(switchMap(t => {
          let b: any = null; try { b = JSON.parse(t); } catch { b = null; }
          const e1 = b ? new HttpErrorResponse({ error: b, headers: e0.headers, status: e0.status, statusText: e0.statusText, url: e0.url || undefined }) : e0;
          return this.handle(req, e1);
        }));
      }
      return this.handle(req, e0);
    }));
  }

  private handle(req: HttpRequest<any>, e: HttpErrorResponse): Observable<never> {
    {
      // every failed save / delete; a failed read only when the server gave a reason of its own (not a bare 404 / HTML page)
      const b = e?.error, said = b && typeof b === 'object' && (typeof b.detail === 'string' || typeof b.error === 'string');
      // v1.62.1 a new company that has not finished the required setup steps: the notice with "Continue the setup"
      // (employees: the friendly notice) instead of the screen's own error message
      if (isSetupRequired(e)) { showSetupGate(b); rememberHttpError('', 0); return throwError(() => e); }
      // v1.67.1 (companies) the open company was made inactive or deleted: back to Choose a company (once)
      if (e?.status === 403 && b && typeof b === 'object' && b.company_state && typeof location !== 'undefined'
          && !location.pathname.startsWith('/schema-selection') && !(window as any).__zeoCompanyClosed) {
        (window as any).__zeoCompanyClosed = true;
        try { localStorage.removeItem('selectedSchema'); localStorage.removeItem('zeo:lastCompany'); } catch { /* storage blocked */ }
        location.href = '/schema-selection?choose=1';
        return throwError(() => e);
      }
      if (req.method !== 'GET' || said) { rememberHttpError(httpErrorText(e), e?.status || 0); }
      return throwError(() => e);
    }
  }
}
