/**
 * v1.106.17 – Help & support (/main-sidebar/support): the company's ZEO Books support tickets to Adept. Raise a ticket
 * (subject, app, priority, description, screenshots), follow it and reply. The company, user, version and the screen the
 * user came from are added by ZEO. Who may raise tickets is decided in the Admin console (Support tickets) and by the
 * company's administrators (Who can contact support).
 */
import { ChangeDetectorRef, Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { I18N_UI, i18nT } from './i18n.service';
import { APP_VERSION } from './version';

const API = () => `${environment.apiBaseUrl}/cloud/api/support`;
/** every call names the open company (the cloud API runs in the shared schema) */
const SCH = (extra: Record<string, string> = {}) => ({ params: { schema: localStorage.getItem('selectedSchema') || '', ...extra } });
const T = (s: string, ...a: any[]) => i18nT(s, a.length ? a : null);
const MAX_FILES = 5, MAX_MB = 10;

@Component({
  selector: 'z-support',
  standalone: true,
  imports: [CommonModule, FormsModule, ...I18N_UI],
  encapsulation: ViewEncapsulation.None,
  template: `
<div class="zs-page" data-support-page>
  <div class="zs-head">
    <div><h1>{{ 'Help & support' | t }}</h1>
      <p class="zs-sub" *ngIf="st">{{ 'Raise a ticket to the ZEO Books support team and follow it here.' | t }}
        <ng-container *ngIf="st.subscriber"> · {{ st.subscriber }}<ng-container *ngIf="st.plan"> ({{ st.plan }})</ng-container></ng-container></p></div>
    <span class="zs-sp"></span>
    <button type="button" class="zs-btn primary" *ngIf="st?.may_raise && view !== 'new'" (click)="openNew()" data-support-new>+ {{ 'New ticket' | t }}</button>
  </div>
  <div class="zs-msg" *ngIf="msg" [class.err]="bad" role="status">{{ msg }}</div>
  <div class="zs-card zs-load" *ngIf="!st && !msg">{{ 'Loading…' | t }}</div>

  <!-- not allowed: why, and how to reach Adept -->
  <div class="zs-card zs-block" *ngIf="st && (!st.allowed || !st.may_raise)" data-support-blocked>
    <h2>{{ (st.allowed ? 'Ask your administrator' : 'Support tickets are not available') | t }}</h2>
    <p *ngIf="!st.allowed">{{ st.reason }}</p>
    <p *ngIf="st.allowed && !st.may_raise">{{ 'Only your company\\'s administrators and the users they choose can contact ZEO support. Ask your administrator to add you.' | t }}</p>
    <p class="zs-contact">{{ 'Contact us' | t }}: <a [href]="'mailto:' + st.contact.email" dir="ltr">{{ st.contact.email }}</a>
      <ng-container *ngIf="st.contact.phone"> · <a [href]="'tel:' + st.contact.phone.replace(' ', '')" dir="ltr">{{ st.contact.phone }}</a></ng-container></p>
  </div>

  <ng-container *ngIf="st?.allowed && st?.may_raise">
    <div class="zs-tabs" role="tablist">
      <button type="button" role="tab" [class.on]="view === 'list' || view === 'one'" (click)="go('list')">{{ (st.is_admin ? 'Company tickets' : 'My tickets') | t }}</button>
      <button type="button" role="tab" [class.on]="view === 'new'" (click)="openNew()">{{ 'New ticket' | t }}</button>
      <button type="button" role="tab" *ngIf="st.is_admin && st.admins_only" [class.on]="view === 'people'" (click)="go('people')" data-support-people>{{ 'Who can contact support' | t }}</button>
    </div>

    <!-- list -->
    <div class="zs-card" *ngIf="view === 'list'">
      <div class="zs-row"><div class="zs-seg">
        <button type="button" *ngFor="let f of filters" [class.on]="state === f.k" (click)="state = f.k; load()">{{ f.t | t }}</button></div></div>
      <table class="zs-table" *ngIf="tickets.length" data-support-list>
        <tr><th>{{ 'Ticket' | t }}</th><th>{{ 'Subject' | t }}</th><th>{{ 'Status' | t }}</th><th>{{ 'Priority' | t }}</th>
          <th *ngIf="st.is_admin">{{ 'Raised by' | t }}</th><th>{{ 'Last change' | t }}</th></tr>
        <tr *ngFor="let x of tickets" (click)="open(x.id)" tabindex="0" (keydown.enter)="open(x.id)">
          <td><b dir="ltr">{{ x.number }}</b></td><td>{{ x.subject }}</td>
          <td><span class="zs-chip" [ngClass]="x.open ? (x.stage === 'waiting_customer' ? 'you' : 'open') : 'done'">{{ (x.stage === 'waiting_customer' ? 'Waiting for you' : x.stage_label) | t }}</span></td>
          <td><span class="zs-pri" [ngClass]="x.priority">{{ x.priority_label | t }}</span></td>
          <td *ngIf="st.is_admin">{{ x.contact }}</td><td>{{ (x.updated_at || x.created_at) | date:'dd/MM/yyyy HH:mm' }}</td></tr>
      </table>
      <div class="zs-empty" *ngIf="loaded && !tickets.length">{{ 'No tickets here yet.' | t }}
        <button type="button" class="zs-btn" (click)="openNew()">+ {{ 'New ticket' | t }}</button></div>
    </div>

    <!-- new ticket -->
    <form class="zs-card zs-form" *ngIf="view === 'new'" (ngSubmit)="create()" data-support-form>
      <h2>{{ 'New ticket' | t }}</h2>
      <label class="wide">{{ 'Subject' | t }} *<input name="subject" [(ngModel)]="nw.subject" maxlength="230" required
        [placeholder]="'e.g. Payslips print the wrong month' | t"></label>
      <label>{{ 'App' | t }}<select name="app" [(ngModel)]="nw.app"><option *ngFor="let a of st.apps" [value]="a.value">{{ a.label | t }}</option></select></label>
      <label>{{ 'Priority' | t }}<select name="priority" [(ngModel)]="nw.priority"><option *ngFor="let p of st.priorities" [value]="p.value">{{ p.label | t }}</option></select></label>
      <label class="wide">{{ 'What happened?' | t }} *<textarea name="description" [(ngModel)]="nw.description" rows="7" required
        [placeholder]="'What did you do, what did you expect and what happened instead? Add the employee, document or month if it helps.' | t"></textarea></label>
      <label class="wide">{{ 'Screenshots or files' | t }} <small>({{ 'up to {0} files, {1} MB each' | t:maxFiles:maxMb }})</small>
        <input type="file" multiple (change)="pick($event, 'new')" data-support-files></label>
      <ul class="zs-files" *ngIf="files.length"><li *ngFor="let f of files; let i = index">{{ f.name }} <button type="button" (click)="files.splice(i, 1)" [attr.aria-label]="'Remove' | t">×</button></li></ul>
      <p class="zs-note">{{ 'ZEO adds your company, your name, the version and the screen you came from, so we can start at once.' | t }}
        <span *ngIf="from" dir="ltr"> ({{ from }})</span></p>
      <div class="zs-act"><button type="button" class="zs-btn" (click)="go('list')">{{ 'Cancel' | t }}</button>
        <button type="submit" class="zs-btn primary" [disabled]="busy || !nw.subject.trim() || !nw.description.trim()" data-support-send>{{ (busy ? 'Sending…' : 'Send ticket') | t }}</button></div>
    </form>

    <!-- one ticket -->
    <div class="zs-card" *ngIf="view === 'one' && t" data-support-ticket>
      <button type="button" class="zs-link" (click)="go('list')">‹ {{ 'All tickets' | t }}</button>
      <div class="zs-row zs-th"><h2><span dir="ltr">{{ t.number }}</span> · {{ t.subject }}</h2><span class="zs-sp"></span>
        <span class="zs-chip" [ngClass]="t.open ? (t.stage === 'waiting_customer' ? 'you' : 'open') : 'done'">{{ (t.stage === 'waiting_customer' ? 'Waiting for you' : t.stage_label) | t }}</span></div>
      <p class="zs-meta">{{ 'Priority' | t }}: {{ t.priority_label | t }} · {{ 'Raised by' | t }} {{ t.contact }} · {{ t.created_at | date:'dd/MM/yyyy HH:mm' }}
        <ng-container *ngIf="t.assigned_to"> · {{ 'Handled by' | t }} {{ t.assigned_to }}</ng-container>
        <ng-container *ngIf="t.response_target"> · {{ 'Reply within' | t }} {{ t.response_target }}</ng-container></p>
      <div class="zs-desc">{{ t.description }}</div>
      <p class="zs-files-line" *ngIf="t.files?.length">{{ 'Files' | t }}: <span *ngFor="let f of t.files; let l = last">{{ f.name }}{{ l ? '' : ', ' }}</span></p>
      <div class="zs-thread">
        <div class="zs-m" *ngFor="let m of t.messages" [class.me]="m.from_customer">
          <div class="zs-mh"><b>{{ m.from_customer ? m.author : ('ZEO support' | t) + (m.author ? ' – ' + m.author : '') }}</b> · {{ m.at | date:'dd/MM/yyyy HH:mm' }}</div>
          <div class="zs-mb">{{ m.body }}</div>
          <div class="zs-mf" *ngIf="m.files?.length"><span *ngFor="let f of m.files">📎 {{ f.name }} </span></div></div>
        <div class="zs-empty" *ngIf="!t.messages?.length">{{ 'No replies yet – the support team will answer here and by e-mail.' | t }}</div>
      </div>
      <div class="zs-reply" *ngIf="t.stage !== 'closed'">
        <textarea [(ngModel)]="reply" rows="4" [placeholder]="'Write a reply…' | t" data-support-reply></textarea>
        <div class="zs-row"><input type="file" multiple (change)="pick($event, 'reply')"><span class="zs-sp"></span>
          <button type="button" class="zs-btn primary" (click)="send()" [disabled]="busy || (!reply.trim() && !rfiles.length)">{{ 'Send reply' | t }}</button></div>
        <p class="zs-note" *ngIf="t.stage === 'resolved'">{{ 'Resolved – reply if the problem is still there and the ticket opens again.' | t }}</p>
      </div>
      <p class="zs-note" *ngIf="t.stage === 'closed'">{{ 'This ticket is closed. Raise a new ticket if you need more help.' | t }}</p>
    </div>

    <!-- who can contact support (company administrators) -->
    <div class="zs-card" *ngIf="view === 'people'" data-support-people-card>
      <h2>{{ 'Who can contact support' | t }}</h2>
      <p class="zs-note">{{ 'Administrators always can. Tick the other users who may raise ZEO support tickets for the company.' | t }}</p>
      <table class="zs-table"><tr><th></th><th>{{ 'User' | t }}</th><th>{{ 'E-mail' | t }}</th></tr>
        <tr *ngFor="let u of people"><td><input type="checkbox" [(ngModel)]="u.chosen" [disabled]="u.admin" [attr.aria-label]="u.name"></td>
          <td>{{ u.name }} <small *ngIf="u.admin" class="zs-chip open">{{ 'Administrator' | t }}</small></td><td dir="ltr">{{ u.email }}</td></tr></table>
      <div class="zs-act"><button type="button" class="zs-btn primary" (click)="savePeople()" [disabled]="busy">{{ 'Save' | t }}</button></div>
    </div>
  </ng-container>
</div>`,
  styles: [`
  .zs-page { padding: 80px 24px 24px 72px; max-width: 1180px; color: #1F2340; box-sizing: border-box; }
  [dir=rtl] .zs-page { padding: 80px 72px 24px 24px; }
  .zs-head { display: flex; align-items: flex-start; gap: 12px; margin-bottom: 14px; }
  .zs-head h1 { font-size: 22px; margin: 0 0 4px; font-weight: 700; }
  .zs-sub, .zs-note, .zs-meta { color: #6B7280; font-size: 13px; margin: 0; }
  .zs-sp { flex: 1; }
  .zs-card { background: #fff; border: 1px solid #E5E7EB; border-radius: 12px; padding: 16px 18px; margin-bottom: 14px; }
  .zs-card h2 { font-size: 16px; margin: 0 0 10px; }
  .zs-block { border-left: 4px solid #F59E0B; }
  .zs-contact a { color: #4F46E5; font-weight: 600; }
  .zs-btn { border: 1px solid #D1D5DB; background: #fff; border-radius: 8px; padding: 8px 14px; font-weight: 600; cursor: pointer; color: #1F2340; }
  .zs-btn.primary { background: #4F46E5; border-color: #4F46E5; color: #fff; }
  .zs-btn:disabled { opacity: .55; cursor: default; }
  .zs-link { background: none; border: 0; color: #4F46E5; cursor: pointer; padding: 0; margin-bottom: 8px; font-weight: 600; }
  .zs-tabs { display: flex; gap: 4px; border-bottom: 1px solid #E5E7EB; margin-bottom: 14px; }
  .zs-tabs button { background: none; border: 0; padding: 10px 14px; font-weight: 600; color: #6B7280; cursor: pointer; border-bottom: 2px solid transparent; }
  .zs-tabs button.on { color: #4F46E5; border-bottom-color: #4F46E5; }
  .zs-row { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .zs-seg { display: inline-flex; border: 1px solid #D1D5DB; border-radius: 8px; overflow: hidden; margin-bottom: 10px; }
  .zs-seg button { background: #fff; border: 0; padding: 6px 12px; cursor: pointer; font-size: 13px; }
  .zs-seg button.on { background: #EEF0FF; color: #4F46E5; font-weight: 700; }
  .zs-table { width: 100%; border-collapse: collapse; font-size: 13.5px; }
  .zs-table th { text-align: start; color: #6B7280; font-weight: 600; padding: 8px; border-bottom: 1px solid #E5E7EB; }
  .zs-table td { padding: 9px 8px; border-bottom: 1px solid #F3F4F6; }
  .zs-table tr:hover td { background: #FAFAFF; cursor: pointer; }
  .zs-chip { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 12px; font-weight: 600; }
  .zs-chip.open { background: #EEF0FF; color: #4338CA; } .zs-chip.you { background: #FEF3C7; color: #92400E; } .zs-chip.done { background: #DCFCE7; color: #166534; }
  .zs-pri { font-size: 12.5px; font-weight: 600; } .zs-pri.high { color: #C2410C; } .zs-pri.critical { color: #B91C1C; } .zs-pri.low { color: #6B7280; }
  .zs-empty { color: #6B7280; padding: 18px 4px; display: flex; gap: 12px; align-items: center; }
  .zs-form { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 16px; }
  .zs-form h2, .zs-form .wide, .zs-form .zs-files, .zs-form .zs-note, .zs-form .zs-act { grid-column: 1 / -1; }
  .zs-form label { display: flex; flex-direction: column; gap: 5px; font-weight: 600; font-size: 13px; }
  .zs-form input:not([type=file]), .zs-form select, .zs-form textarea, .zs-reply textarea { border: 1px solid #D1D5DB; border-radius: 8px; padding: 8px 10px; font: inherit; font-weight: 400; }
  .zs-files { list-style: none; padding: 0; margin: 0; display: flex; gap: 8px; flex-wrap: wrap; }
  .zs-files li { background: #F3F4F6; border-radius: 6px; padding: 3px 8px; font-size: 12.5px; }
  .zs-files button { border: 0; background: none; cursor: pointer; }
  .zs-act { display: flex; gap: 10px; justify-content: flex-end; }
  .zs-th h2 { margin: 0; }
  .zs-desc { white-space: pre-wrap; background: #F9FAFB; border-radius: 8px; padding: 12px; margin: 12px 0; font-size: 13.5px; }
  .zs-thread { display: flex; flex-direction: column; gap: 10px; margin: 12px 0; }
  .zs-m { max-width: 80%; background: #EEF0FF; border-radius: 10px; padding: 10px 12px; align-self: flex-start; }
  .zs-m.me { background: #F3F4F6; align-self: flex-end; }
  .zs-mh { font-size: 12px; color: #6B7280; margin-bottom: 4px; } .zs-mb { white-space: pre-wrap; font-size: 13.5px; } .zs-mf { font-size: 12px; margin-top: 4px; }
  .zs-reply { display: flex; flex-direction: column; gap: 8px; border-top: 1px solid #E5E7EB; padding-top: 12px; }
  .zs-msg { padding: 10px 12px; border-radius: 8px; background: #DCFCE7; color: #166534; margin-bottom: 12px; }
  .zs-msg.err { background: #FEE2E2; color: #991B1B; }
  @media (max-width: 700px) { .zs-page, [dir=rtl] .zs-page { padding: 72px 14px 14px; } .zs-form { grid-template-columns: 1fr; } .zs-m { max-width: 95%; } }
  `],
})
export class ZSupportComponent implements OnInit {
  st: any = null; view = 'list'; state = 'open'; tickets: any[] = []; loaded = false; t: any = null; people: any[] = [];
  nw = { subject: '', app: 'general', priority: 'medium', description: '' }; files: File[] = []; rfiles: File[] = []; reply = '';
  msg = ''; bad = false; busy = false; from = ''; maxFiles = MAX_FILES; maxMb = MAX_MB;
  filters = [{ k: 'open', t: 'Open' }, { k: 'closed', t: 'Resolved and closed' }, { k: '', t: 'All' }];

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) {}

  async ngOnInit(): Promise<void> {
    const q = this.route.snapshot.queryParamMap;
    this.from = (q.get('from') || '').slice(0, 200);
    try { this.st = await firstValueFrom(this.http.get(`${API()}/status/`, SCH())); }
    catch (e) { this.say(this.err(e, T('Help & support could not be loaded.')), true); return; }
    if (q.get('new') === '1' && this.st.allowed && this.st.may_raise) { this.openNew(); }
    else if (q.get('ticket')) { this.open(+(q.get('ticket') || 0)); }
    else if (this.st.allowed && this.st.may_raise) { this.load(); }
    this.cd.markForCheck();
  }

  go(v: string): void { this.view = v; this.msg = ''; if (v === 'list') { this.load(); } if (v === 'people') { this.loadPeople(); } }
  openNew(): void { this.view = 'new'; this.msg = ''; }

  async load(): Promise<void> {
    this.loaded = false;
    try { const r: any = await firstValueFrom(this.http.get(`${API()}/tickets/`, SCH({ state: this.state }))); this.tickets = r.tickets || []; }
    catch (e) { this.say(this.err(e, T('Not loaded.')), true); }
    this.loaded = true; this.cd.markForCheck();
  }

  async open(id: number): Promise<void> {
    this.msg = '';
    try { this.t = await firstValueFrom(this.http.get(`${API()}/tickets/${id}/`, SCH())); this.view = 'one'; }
    catch (e) { this.say(this.err(e, T('Not loaded.')), true); }
    this.cd.markForCheck();
  }

  pick(ev: Event, which: 'new' | 'reply'): void {
    const list = Array.from((ev.target as HTMLInputElement).files || []);
    const big = list.find(f => f.size > MAX_MB * 1024 * 1024);
    if (big) { this.say(T('{0} is larger than {1} MB.', big.name, MAX_MB), true); return; }
    const all = [...(which === 'new' ? this.files : this.rfiles), ...list].slice(0, MAX_FILES);
    if (which === 'new') { this.files = all; } else { this.rfiles = all; }
    (ev.target as HTMLInputElement).value = '';
  }

  async create(): Promise<void> {
    const fd = new FormData();
    fd.append('subject', this.nw.subject.trim()); fd.append('description', this.nw.description.trim());
    fd.append('app', this.nw.app); fd.append('priority', this.nw.priority);
    fd.append('page', this.from); fd.append('version', APP_VERSION);
    this.files.forEach(f => fd.append('files', f, f.name));
    this.busy = true;
    try {
      const t: any = await firstValueFrom(this.http.post(`${API()}/tickets/`, fd, SCH()));
      this.nw = { subject: '', app: 'general', priority: 'medium', description: '' }; this.files = [];
      this.t = t; this.view = 'one';
      this.say(T('Ticket {0} is sent. We reply here and by e-mail.', t.number), false);
    } catch (e) { this.say(this.err(e, T('The ticket was not sent.')), true); }
    this.busy = false; this.cd.markForCheck();
  }

  async send(): Promise<void> {
    const fd = new FormData();
    fd.append('body', this.reply.trim());
    this.rfiles.forEach(f => fd.append('files', f, f.name));
    this.busy = true;
    try { this.t = await firstValueFrom(this.http.post(`${API()}/tickets/${this.t.id}/`, fd, SCH())); this.reply = ''; this.rfiles = []; this.say(T('Reply sent.'), false); }
    catch (e) { this.say(this.err(e, T('The reply was not sent.')), true); }
    this.busy = false; this.cd.markForCheck();
  }

  async loadPeople(): Promise<void> {
    try { const r: any = await firstValueFrom(this.http.get(`${API()}/people/`, SCH())); this.people = r.users || []; }
    catch (e) { this.say(this.err(e, T('Not loaded.')), true); }
    this.cd.markForCheck();
  }

  async savePeople(): Promise<void> {
    this.busy = true;
    try { const r: any = await firstValueFrom(this.http.put(`${API()}/people/`, { users: this.people.filter(u => u.chosen && !u.admin).map(u => u.id) }, SCH()));
      this.people = r.users || []; this.say(T('Saved.'), false); }
    catch (e) { this.say(this.err(e, T('Not saved.')), true); }
    this.busy = false; this.cd.markForCheck();
  }

  private say(m: string, bad: boolean): void { this.msg = m; this.bad = bad; this.cd.markForCheck(); }
  private err(e: any, d: string): string { return (e && e.error && (e.error.detail || e.error.message)) || d; }
}
