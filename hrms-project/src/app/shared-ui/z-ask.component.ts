import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { firstValueFrom, Subscription } from 'rxjs';
import { ZSuiteService } from './z-suite.service';
import { ZRecordService } from './z-record.service';

interface Msg { role: 'user' | 'assistant'; content: string; html?: SafeHtml; links?: { label: string; url: string }[]; error?: boolean; cards?: any[]; files?: any[]; attached?: string[]; }

/** Only links into the app are kept; everything else is shown as text. */
const SAFE_LINK = /^\/main-sidebar\/[\w\-./?=&%|()+,:]*$/;

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function inline(s: string): string {
  let t = esc(s);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+(?:\([^)\s]*\)[^)\s]*)*)\)/g, (_m, txt, url) => {
    const u = url.replace(/&amp;/g, '&');
    return SAFE_LINK.test(u) ? `<a href="${esc(u)}" data-go="${esc(u)}">${txt}</a>` : txt;
  });
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  // v1.106.9 (Ask ZEO check): notes written _like this_ (the AI fallback note, "Read as: …", the legal note) showed their underscores
  t = t.replace(/(^|[\s(])_([^_\s][^_]*?)_(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>');
  return t;
}

/** A small, safe markdown subset: paragraphs, bold / italic, lists, tables and in-app links. */
export function renderAnswer(md: string): string {
  const lines = (md || '').replace(/\r/g, '').split('\n');
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const l = lines[i];
    if (/^\s*\|/.test(l)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        const cells = lines[i].trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        if (!cells.every(c => /^:?-{2,}:?$/.test(c))) { rows.push(cells); }
        i++;
      }
      if (rows.length) {
        const [h, ...b] = rows;
        out.push(`<div class="za-tw"><table><thead><tr>${h.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${
          b.map(r => `<tr>${r.map((c, j) => `<td data-label="${esc((h[j] || '').replace(/\*\*/g, ''))}">${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      }
      continue;
    }
    if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) {
      const ordered = /^\s*\d/.test(l);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*•]|\d+[.)])\s+/.test(lines[i])) { items.push(lines[i].replace(/^\s*([-*•]|\d+[.)])\s+/, '')); i++; }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    if (/^#{1,4}\s/.test(l)) { out.push(`<p class="za-h">${inline(l.replace(/^#+\s/, ''))}</p>`); i++; continue; }
    if (!l.trim()) { i++; continue; }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !/^\s*(\||[-*•]\s|\d+[.)]\s|#{1,4}\s)/.test(lines[i])) { para.push(lines[i]); i++; }
    out.push(`<p>${para.map(inline).join('<br>')}</p>`);
  }
  return out.join('');
}

/**
 * v1.9.0 – Ask ZEO: questions about the company's data in plain language.
 * v1.15.1: renamed from "Ask ZEO AI" – by default it answers from the company's own reports on the server (no outside AI service).
 * The server answers from the report centre and the record view, as the user (their rights and branches).
 */
@Component({
  selector: 'z-ask',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
  <button type="button" class="za-btn" *ngIf="enabled" (click)="toggle()" [class.on]="open" aria-label="Ask ZEO – answers from your company's own data" title="Ask ZEO – answers from your company's own data">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z"/>
      <path d="M12 6.8l.9 1.9 1.9.9-1.9.9-.9 1.9-.9-1.9-1.9-.9 1.9-.9z" fill="currentColor" stroke="none"/></svg>
    <span class="za-btn-t">Ask ZEO</span>
  </button>

  <div class="za-back" *ngIf="open" (click)="open = false"></div>
  <aside class="za-panel" *ngIf="open" role="dialog" aria-label="Ask ZEO" data-no-help>
    <header class="za-head">
      <div>
        <h2>Ask ZEO</h2>
        <p>{{ mode === 'ai' ? 'Answers from the reports you may see (external AI service switched on by your administrator)' : "Answers from your company's own data in ZEO – no outside AI service" }}</p>
      </div>
      <button type="button" class="za-new" *ngIf="askzeo" (click)="go(conv ? '/main-sidebar/ask-zeo?c=' + conv : '/main-sidebar/ask-zeo', $event)" title="Open the Ask ZEO page">Full page</button>
      <button type="button" class="za-new" (click)="reset()" *ngIf="msgs.length" title="Start a new conversation">New</button>
      <button type="button" class="za-x" (click)="open = false" aria-label="Close">×</button>
    </header>

    <div class="za-body" #body>
      <div class="za-empty" *ngIf="!msgs.length">
        <p class="za-lead" *ngIf="suite === 'hrms' || !suite">Ask about employees, leave, attendance, payroll, loans, documents, assets, requests, appraisals, recruitment, training – or benefits, surveys, recognition and 360° reviews.</p>
        <p class="za-lead" *ngIf="suite === 'settings'">Ask about approvals waiting for you, workflow rules and runs, users and the active apps – or any HR figure.</p>
        <p class="za-lead" *ngIf="suite === 'hse'">Ask about incidents, near misses, permits to work, risk assessments, inspections, corrective actions and audits.</p>
        <p class="za-lead" *ngIf="suite === 'crm'">Ask about contacts, leads and opportunities, the pipeline by stage, won and lost deals by agent, lead sources, quotations and sales orders.</p>
        <p class="za-lead" *ngIf="suite === 'property'">Ask about occupancy, the rent roll, leases and renewals, bills and cheques, receipts, aged receivables, reservations, sales and commissions.</p>
        <p class="za-lead" *ngIf="suite === 'manufacturing'">Ask about orders in production, late orders, work in progress, work centre load, production costs and variances.</p>
        <p class="za-lead" *ngIf="suite === 'purchase'">Ask about purchases this month, orders waiting for approval, late deliveries, goods received and not billed, and supplier performance.</p>
        <p class="za-lead" *ngIf="suite === 'sales'">Ask about sales this month, open quotations, orders to deliver or invoice, best customers and items, and margins.</p>
        <p class="za-lead" *ngIf="suite === 'accounting'">Ask about balances, profit, customers who owe, bills to pay, VAT this period and the bank.</p>
        <p class="za-lead" *ngIf="suite === 'inventory'">Ask about stock on hand and its value, items below the reorder point, stock documents, landed costs and the stock ↔ GL reconciliation.</p>
        <p class="za-lead" *ngIf="suite === 'maintenance'">Ask about work orders, SLA by category, technician workload, preventive plans, inspections, assets and vendors.</p>
        <p class="za-lead" *ngIf="suite === 'assets'">Ask about the asset register, reservations, physical counts, depreciation, work orders, tickets, spare parts and stock movements.</p>
        <p class="za-lead" *ngIf="suite === 'projects'">Ask about support tickets, SLA, AMC contracts and renewals, projects, milestones, tasks and work logs.</p>
        <button type="button" class="za-sug" *ngFor="let s of suggestions" (click)="send(s)">{{ s }}</button>
      </div>
      <div *ngFor="let m of msgs" [class]="'za-msg ' + m.role + (m.error ? ' err' : '')" dir="auto">
        <div *ngIf="m.role === 'user'">{{ m.content }}<div class="za-files" *ngIf="m.attached?.length"><span *ngFor="let f of m.attached">📎 {{ f }}</span></div></div>
        <div *ngIf="m.role === 'assistant'" class="za-md" [innerHTML]="m.html" (click)="linkClick($event)"></div>
        <!-- v1.81.0 (#220) the AI agent's drafts: checked and confirmed here, on the screen the user is on -->
        <div class="za-card za-dl" *ngFor="let c of m.files" data-agent-download>
          <p class="za-ct">{{ c.title }}</p>
          <div class="za-cb"><button type="button" class="za-ok" (click)="download(c)" [disabled]="busy">Download PDF</button></div>
          <p class="za-cm" [class.bad]="c._bad" *ngIf="c._msg" role="status">{{ c._msg }}</p>
        </div>
        <div class="za-card" *ngFor="let c of m.cards" [attr.data-state]="c.state">
          <p class="za-ct">{{ c.title }} <span class="za-st">{{ state(c.state) }}</span></p>
          <p class="za-cs" *ngIf="c.summary">{{ c.summary }}</p>
          <div class="za-tw" *ngIf="c.rows?.length"><table><tbody><tr *ngFor="let r of c.rows"><td>{{ r.record }}</td><td>{{ r.after }}</td></tr></tbody></table></div>
          <ul class="za-cn" *ngIf="c.agent?.notes?.length"><li *ngFor="let n of c.agent.notes">{{ n }}</li></ul>
          <div class="za-cb">
            <ng-container *ngIf="c.state === 'preview'">
              <button type="button" class="za-ok" (click)="act(c, 'confirm')" [disabled]="busy || c.blocked">Confirm</button>
              <button type="button" (click)="act(c, 'cancel')" [disabled]="busy">Cancel</button></ng-container>
            <button type="button" *ngIf="c.state === 'applied' && c.undoable" (click)="act(c, 'undo')" [disabled]="busy">Undo</button>
          </div>
          <p class="za-cm" [class.bad]="c._bad" *ngIf="c._msg" role="status">{{ c._msg }}</p>
        </div>
        <div class="za-links" *ngIf="m.links?.length">
          <a *ngFor="let l of m.links" [href]="l.url" (click)="go(l.url, $event)">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>{{ l.label }}</a>
        </div>
      </div>
      <div class="za-msg assistant za-wait" *ngIf="busy"><span></span><span></span><span></span> Looking it up…</div>
    </div>

    <div class="za-pend" *ngIf="pending.length"><span *ngFor="let u of pending; let i = index">📎 {{ u.name }} <button type="button" (click)="pending.splice(i, 1)" aria-label="Remove the file">×</button></span></div>
    <form class="za-in" (ngSubmit)="send()">
      <label class="za-att" *ngIf="askzeo" title="Attach a file (a bill, a receipt photo …)">📎<input type="file" (change)="pick($event)" aria-label="Attach a file"></label>
      <textarea #box [(ngModel)]="q" name="q" rows="1" placeholder="Ask a question…" dir="auto" (keydown)="key($event)" [disabled]="busy" aria-label="Your question"></textarea>
      <button type="submit" [disabled]="busy || (!q.trim() && !pending.length)" aria-label="Send">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
    </form>
    <p class="za-foot">Answers use only the data you have access to. Check important figures in the linked report.</p>
  </aside>`,
})
export class ZAskComponent implements OnInit, OnDestroy {
  @ViewChild('body') body?: ElementRef<HTMLElement>;
  @ViewChild('box') box?: ElementRef<HTMLTextAreaElement>;
  enabled = false;
  mode = 'basic';
  open = false;
  busy = false;
  q = '';
  msgs: Msg[] = [];
  suggestions: string[] = [];
  askzeo = false;          // v1.71.0 the Ask ZEO app answers
  conv: number | null = null;
  pending: { id: number; name: string }[] = [];   // v1.81.0 files attached to the next prompt

  private sub?: Subscription;
  suite = '';

  constructor(private http: HttpClient, private rec: ZRecordService, private router: Router, private san: DomSanitizer, private cd: ChangeDetectorRef,
              private suites: ZSuiteService) {}

  private get schema(): string { return localStorage.getItem('selectedSchema') || ''; }

  ngOnInit(): void {
    if (!this.schema) { return; }
    // v1.20.1: the questions it suggests (and how it reads "ticket") follow the app in use – HRMS or Projects
    this.sub = this.suites.suite$.subscribe(s => { if (s !== this.suite) { this.suite = s; this.load(); } });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  private async load(): Promise<void> {
    try {
      const d = await firstValueFrom(this.http.get<any>(`${this.rec.api}/dashboard/api/assistant/?schema=${encodeURIComponent(this.schema)}&suite=${this.suite}`));
      this.enabled = !!d.enabled; this.mode = d.mode; this.suggestions = d.suggestions || [];
      // v1.71.0: the top-bar panel is Ask ZEO (/ask-zeo/api/) – its mode and switch win when the app is installed
      try {
        const h = await firstValueFrom(this.http.get<any>(`${this.rec.api}/ask-zeo/api/home/?schema=${encodeURIComponent(this.schema)}`));
        this.askzeo = true; this.enabled = !!h.enabled; this.mode = h.mode === 'ai' ? 'ai' : 'basic';
      } catch { this.askzeo = false; }
    } catch { this.enabled = false; }
    this.cd.markForCheck();
  }

  @HostListener('document:keydown.escape') esc(): void { this.open = false; }

  toggle(): void {
    this.open = !this.open;
    if (this.open) { setTimeout(() => { this.box?.nativeElement.focus(); this.scroll(); }, 50); }
  }

  reset(): void { this.msgs = []; this.q = ''; this.conv = null; this.pending = []; setTimeout(() => this.box?.nativeElement.focus(), 30); }

  /** v1.81.0 (#220) the screen and the record open on it – "invoice it" on an order means that order. */
  private context(): { screen: string; record: string } {
    const path = (this.router.url || '').split('?')[0];
    const m = path.match(/\/r\/([\w-]+)\/(\d+)/) || path.match(/\/([\w-]+)\/(\d+)(?:\/|$)/);
    return { screen: path, record: m ? `${m[1]} ${m[2]}` : '' };
  }

  state(s: string): string {
    return ({ preview: 'Draft – not done yet', applied: 'Done', undone: 'Undone', failed: 'Failed', cancelled: 'Cancelled', approval: 'Waiting for approval' } as any)[s] || s;
  }

  async pick(e: Event): Promise<void> {
    const inp = e.target as HTMLInputElement; const f = inp.files?.[0]; inp.value = '';
    if (!f) { return; }
    const fd = new FormData(); fd.append('file', f, f.name);
    try {
      const u = await firstValueFrom(this.http.post<any>(`${this.rec.api}/ask-zeo/api/uploads/?schema=${encodeURIComponent(this.schema)}`, fd));
      this.pending.push({ id: u.id, name: u.name });
    } catch (er: any) {
      const t = er?.error?.detail || er?.error?.file || 'The file could not be uploaded.';
      this.msgs.push({ role: 'assistant', content: String(t), html: this.san.bypassSecurityTrustHtml(renderAnswer(String(t))), error: true });
    }
    this.cd.markForCheck();
  }

  /** v1.81.1 a PDF the agent prepared: fetched with the user's sign-in and saved. */
  async download(c: any): Promise<void> {
    if (!/^\/zeo-[a-z]+(?:-[a-z]+)*\/api\/r\/[a-z_]+\/\d+\/pdf\/$/.test(c.url || '')) { return; }
    c._msg = ''; c._bad = false;
    try {
      const b = await firstValueFrom(this.http.get(`${this.rec.api}${c.url}?schema=${encodeURIComponent(this.schema)}`, { responseType: 'blob' }));
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = c.name || 'document.pdf'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      c._msg = 'Downloaded.';
    } catch { c._msg = 'The PDF could not be downloaded.'; c._bad = true; }
    this.cd.markForCheck();
  }

  /** A draft card: confirm, cancel or undo; the card shows the new state. */
  async act(c: any, action: 'confirm' | 'cancel' | 'undo'): Promise<void> {
    this.busy = true; c._msg = ''; c._bad = false;
    try {
      const d = await firstValueFrom(this.http.post<any>(`${this.rec.api}/ask-zeo/api/changes/${c.id}/${action}/?schema=${encodeURIComponent(this.schema)}`, {}));
      Object.assign(c, d.card || {});
      c._msg = action === 'confirm' ? (c.state === 'approval' ? 'Sent to approval – nothing is booked until it is approved.' : 'Done. It is recorded as made via Ask ZEO.')
        : action === 'undo' ? 'Undone.' : 'Cancelled – nothing was made.';
      if (action !== 'cancel' && this.context().record) { window.dispatchEvent(new CustomEvent('zeo-reopen-page')); }   // v1.81.1 the open record shows the change
    } catch (er: any) {
      if (er?.error?.change) { c.state = er.error.change.state; }
      c._msg = er?.error?.detail || 'It could not be done.'; c._bad = true;
    }
    this.busy = false; this.cd.markForCheck();
  }

  key(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
  }

  async send(text?: string): Promise<void> {
    let q = (text ?? this.q).trim();
    if (!q && this.pending.length) { q = 'Record this bill'; }
    if (!q || this.busy) { return; }
    this.q = '';
    const ups = this.pending.map(p => p.id);
    this.msgs.push({ role: 'user', content: q, attached: this.pending.map(p => p.name) });
    this.pending = [];
    this.busy = true; this.scroll();
    let branch = '';
    try { branch = (JSON.parse(localStorage.getItem('selectedBranchIds') || '[]') as number[]).join(','); } catch { branch = ''; }
    const history = this.msgs.filter(m => !m.error).map(m => ({ role: m.role, content: m.content })).slice(-12);
    try {
      if (this.askzeo) {   // v1.71.0 Ask ZEO: one conversation per panel; cards (tables, previews …) open on the Ask ZEO page
        const r = await firstValueFrom(this.http.post<any>(`${this.rec.api}/ask-zeo/api/ask/?schema=${encodeURIComponent(this.schema)}`, { question: q, conversation: this.conv, branch, suite: this.suite, uploads: ups, ...this.context() }));
        this.conv = r.conversation?.id || null;
        const m = r.message || {};
        const links = [...(m.links || [])];
        const drafts = (m.cards || []).filter((c: any) => c.type === 'change' && c.agent);
        const dls = (m.cards || []).filter((c: any) => c.type === 'download');   // v1.81.1 the agent's PDFs
        if ((m.cards || []).length > drafts.length + dls.length && this.conv) { links.unshift({ label: 'Show the details in Ask ZEO', url: `/main-sidebar/ask-zeo?c=${this.conv}` }); }
        this.msgs.push({ role: 'assistant', content: m.text || '', html: this.san.bypassSecurityTrustHtml(renderAnswer(m.text || '')), links, cards: drafts, files: dls });
        this.busy = false; this.cd.markForCheck(); this.scroll(); setTimeout(() => this.box?.nativeElement.focus(), 30);
        return;
      }
      const d = await firstValueFrom(this.http.post<any>(`${this.rec.api}/dashboard/api/assistant/?schema=${encodeURIComponent(this.schema)}`, { messages: history, branch, suite: this.suite }));
      this.mode = d.mode || this.mode;
      this.msgs.push({ role: 'assistant', content: d.answer, html: this.san.bypassSecurityTrustHtml(renderAnswer(d.answer)), links: d.links || [] });
    } catch (e: any) {
      const t = e?.error?.detail || 'Ask ZEO could not answer just now. Try again.';
      this.msgs.push({ role: 'assistant', content: t, html: this.san.bypassSecurityTrustHtml(renderAnswer(t)), error: true });
    }
    this.busy = false; this.cd.markForCheck(); this.scroll();
    setTimeout(() => this.box?.nativeElement.focus(), 30);
  }

  /** Links in an answer open inside the app. */
  linkClick(e: MouseEvent): void {
    const a = (e.target as HTMLElement).closest('a[data-go]') as HTMLElement | null;
    if (a) { this.go(a.dataset['go']!, e); }
  }

  go(url: string, e?: Event): void {
    e?.preventDefault();
    if (!SAFE_LINK.test(url)) { return; }
    if (window.innerWidth < 992 || url.startsWith('/main-sidebar/ask-zeo')) { this.open = false; }
    this.router.navigateByUrl(url);
  }

  private scroll(): void {
    setTimeout(() => { const b = this.body?.nativeElement; if (b) { b.scrollTop = b.scrollHeight; } }, 30);
  }
}
