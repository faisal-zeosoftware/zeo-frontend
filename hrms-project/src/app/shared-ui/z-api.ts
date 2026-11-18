import { HttpClient, HttpParams } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { httpErrorText } from './z-http-error.interceptor';

/** v1.67.26 – a small promise-based API helper for the newer pages: base URL + ?schema=<selected company>. */
export class ZApi {
  constructor(private http: HttpClient) {}

  get schema(): string { try { return localStorage.getItem('selectedSchema') || ''; } catch { return ''; } }

  url(path: string): string { return `${environment.apiBaseUrl}/${path.replace(/^\//, '')}`; }

  private params(q?: Record<string, any>): HttpParams {
    let p = new HttpParams().set('schema', this.schema);
    Object.entries(q || {}).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== '') { p = p.set(k, String(v)); } });
    return p;
  }

  get<T = any>(path: string, q?: Record<string, any>): Promise<T> { return firstValueFrom(this.http.get<T>(this.url(path), { params: this.params(q) })); }
  post<T = any>(path: string, body: any = {}, q?: Record<string, any>): Promise<T> { return firstValueFrom(this.http.post<T>(this.url(path), body, { params: this.params(q) })); }
  put<T = any>(path: string, body: any = {}): Promise<T> { return firstValueFrom(this.http.put<T>(this.url(path), body, { params: this.params() })); }
  patch<T = any>(path: string, body: any = {}): Promise<T> { return firstValueFrom(this.http.patch<T>(this.url(path), body, { params: this.params() })); }
  del<T = any>(path: string, q?: Record<string, any>): Promise<T> { return firstValueFrom(this.http.delete<T>(this.url(path), { params: this.params(q) })); }

  /** Download a file the API gives (ZIP, PDF, XLSX) with the name the server sends. */
  async download(path: string, q: Record<string, any> = {}, fallback = 'download'): Promise<void> {
    const r = await firstValueFrom(this.http.get(this.url(path), { params: this.params(q), responseType: 'blob', observe: 'response' }));
    const cd = r.headers.get('Content-Disposition') || '';
    const m = /filename="?([^";]+)"?/.exec(cd);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(r.body as Blob);
    a.download = m ? m[1] : fallback;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  static err(e: any): string { return httpErrorText(e) || 'Something went wrong.'; }
}
