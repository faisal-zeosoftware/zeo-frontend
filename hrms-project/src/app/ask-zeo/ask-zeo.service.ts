import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

/** v1.71.0 / v1.72.0 – Ask ZEO API (/ask-zeo/api/…). Every call carries the selected company (?schema=). */
@Injectable({ providedIn: 'root' })
export class AskZeoApi {
  constructor(private http: HttpClient) {}

  private url(p: string): string {
    const s = encodeURIComponent(localStorage.getItem('selectedSchema') || '');
    return `${environment.apiBaseUrl}/ask-zeo/api/${p}${p.includes('?') ? '&' : '?'}schema=${s}`;
  }

  get<T = any>(p: string): Promise<T> { return firstValueFrom(this.http.get<T>(this.url(p))); }
  post<T = any>(p: string, body: any): Promise<T> { return firstValueFrom(this.http.post<T>(this.url(p), body)); }
  patch<T = any>(p: string, body: any): Promise<T> { return firstValueFrom(this.http.patch<T>(this.url(p), body)); }
  del(p: string): Promise<any> { return firstValueFrom(this.http.delete(this.url(p))); }

  /** v1.81.1 a PDF the agent prepared (a /zeo-<app>/api/r/<kind>/<id>/pdf/ path), with the user's sign-in. */
  pdf(path: string): Promise<Blob> {
    const s = encodeURIComponent(localStorage.getItem('selectedSchema') || '');
    return firstValueFrom(this.http.get(`${environment.apiBaseUrl}${path}?schema=${s}`, { responseType: 'blob' }));
  }
  home() { return this.get('home/'); }
  ask(question: string, conversation: number | null, uploads: number[], suite = '', branch = '') {
    return this.post('ask/', { question, conversation, uploads, suite, branch, screen: '/main-sidebar/ask-zeo' });   // v1.81.0 the screen, for the agent's log
  }
  conversation(id: number) { return this.get(`conversations/${id}/`); }
  deleteConversation(id: number) { return this.del(`conversations/${id}/`); }
  upload(file: File) {
    const fd = new FormData(); fd.append('file', file, file.name);
    return firstValueFrom(this.http.post<any>(this.url('uploads/'), fd));
  }
  change(id: number, action: 'confirm' | 'undo' | 'cancel' | 'reject') { return this.post(`changes/${id}/${action}/`, {}); }
  guided(body: any) { return this.post('guided/payroll/', body); }
  form(form: string, values: any, conversation: number | null) { return this.post(`forms/${form}/`, { values, conversation }); }
  history() { return this.get('history/'); }
  usage() { return this.get('usage/'); }
  settings() { return this.get('settings/'); }
  saveSettings(body: any) { return this.patch('settings/', body); }
  // v1.72.0
  documents() { return this.get('documents/'); }
  addDocument(file: File, title: string, kind: string, access: string, branches = '') {
    const fd = new FormData(); fd.append('file', file, file.name); fd.append('title', title); fd.append('kind', kind); fd.append('access', access);
    if (branches) { fd.append('branches', branches); }
    return firstValueFrom(this.http.post<any>(this.url('documents/'), fd));
  }
  saveDocument(id: number, body: any) { return this.patch(`documents/${id}/`, body); }
  deleteDocument(id: number) { return this.del(`documents/${id}/`); }
  summary(send = false) { return this.post('summary/', { send }); }
  async download(id: number, name: string): Promise<void> {
    const b = await firstValueFrom(this.http.get(this.url(`uploads/${id}/file/`), { responseType: 'blob' }));
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name || 'file'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  static error(e: any, fallback = 'Something went wrong.'): string {
    const d = e?.error;
    if (!d) { return fallback; }
    if (typeof d === 'string') { return d.slice(0, 300); }
    if (d.detail) { return String(d.detail); }
    const k = Object.keys(d)[0];
    return k ? `${Array.isArray(d[k]) ? d[k].join(' ') : d[k]}` : fallback;
  }
}
