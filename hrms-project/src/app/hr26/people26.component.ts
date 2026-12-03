import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm } from '../shared-ui/z-confirm';

const STYLES = ['../expense/expense.css', '../zeo-apps/za.css', './z26.css'];

/** v1.67.26 (item 235) – OKR alignment: company › department › team › individual objectives with their progress. */
@Component({
  selector: 'z26-okr-tree',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Objectives and key results</h1>
    <p class="ex-desc">How the objectives support each other, with the progress of their key results. Open an objective to check in on its key results.</p></div>
    <div class="ex-actions"><label class="hs-muted">On <input type="date" [(ngModel)]="on" (change)="load()" data-okr-on></label>
      <a class="ex-btn primary" routerLink="/main-sidebar/zeo-people/r/okr" [queryParams]="{ new: 1 }" data-okr-new>New objective</a></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err">{{ err }}</p>
    <div class="hs-kv3" *ngIf="d" style="margin-bottom:12px"><div class="hs-card"><small>Objectives</small><b style="font-size:24px">{{ d.count }}</b></div>
      <div class="hs-card"><small>Average progress</small><b style="font-size:24px">{{ d.avg }}%</b></div></div>
    <ng-template #node let-list>
      <ul class="z26-tree"><li *ngFor="let o of list" [attr.data-okr]="o.number">
        <div class="z26-node"><div><b><a class="za-a" (click)="open(o)">{{ o.title }}</a></b><br><small>{{ o.number }} · {{ o.level_label }}{{ o.owner ? ' · ' + o.owner : '' }}{{ o.department ? ' · ' + o.department : '' }} · {{ o.krs }} key results</small>
          <span class="z26-pill warn" *ngIf="o.at_risk" style="margin-inline-start:6px">{{ o.at_risk }} at risk</span><span class="z26-pill" *ngIf="o.status === 'draft'" style="margin-inline-start:6px">draft</span></div>
          <div class="z26-bar"><span [style.width.%]="o.progress"></span></div><b>{{ o.progress }}%</b></div>
        <ng-container *ngIf="o.children.length"><ng-container *ngTemplateOutlet="node; context: { $implicit: o.children }"></ng-container></ng-container>
      </li></ul>
    </ng-template>
    <ng-container *ngIf="d?.tree?.length"><ng-container *ngTemplateOutlet="node; context: { $implicit: d.tree }"></ng-container></ng-container>
    <p class="hs-empty" *ngIf="d && !d.tree.length">No objective covers this date yet – start with a company objective, then the department and individual ones that support it.</p>
  </div>
</div></div>`,
})
export class OkrTreeComponent implements OnInit {
  api: ZApi; d: any = null; err = ''; on = ((d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)(new Date());   // the local day (toISOString gave yesterday before 04:00 in the UAE)
  constructor(http: HttpClient, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  ngOnInit(): void { this.load(); }
  async load(): Promise<void> { try { this.d = await this.api.get('zeo-people/api/okr-tree/', { on: this.on }); this.err = ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  open(o: any): void { this.router.navigate(['/main-sidebar/zeo-people/r/okr', o.id]); }
}

/** v1.67.26 (item 236) – Self service › HR knowledge base: search, read, "did it help?". */
@Component({
  selector: 'z26-kb',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title"><button type="button" class="ex-btn sm" *ngIf="a" (click)="list()" aria-label="Back">‹</button> HR knowledge base</h1>
    <p class="ex-desc">Answers from HR – policies, how-tos and forms. Did not find it? <a class="za-a" routerLink="/main-sidebar/self-service/hr-help">Ask HR</a>.</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err">{{ err }}</p>
    <ng-container *ngIf="!a">
      <div class="z26-row" style="margin-bottom:12px"><input type="search" [(ngModel)]="q" (keyup.enter)="load()" placeholder="Search: leave, visa, salary certificate…" style="flex:1;min-width:240px;padding:9px 12px;border:1px solid #d5d8e2;border-radius:8px" data-kb-q>
        <select [(ngModel)]="cat" (change)="load()" data-kb-cat><option value="">All topics</option><option *ngFor="let c of d?.categories" [value]="c.id">{{ c.name }}</option></select>
        <button type="button" class="ex-btn primary" (click)="load()" data-kb-search>Search</button></div>
      <div class="hs-card" *ngFor="let x of d?.articles" [attr.data-kb-art]="x.id" style="cursor:pointer" (click)="open(x.id)">
        <b>{{ x.pinned ? '★ ' : '' }}{{ x.title }}</b><p class="hs-muted" style="margin:4px 0 0">{{ x.summary }}</p><small class="hs-muted">{{ x.category }}{{ x.category ? ' · ' : '' }}updated {{ x.updated }}</small></div>
      <p class="hs-empty" *ngIf="d && !d.articles.length"><ng-container *ngIf="!q">Nothing found – try other words, or ask HR.</ng-container><ng-container *ngIf="q"><span>Nothing found for</span> "{{ q }}". <span>Try other words, or ask HR.</span></ng-container></p><!-- v1.73.3: each text on its own (Arabic) -->
    </ng-container>
    <div class="hs-card" *ngIf="a" data-kb-read>
      <h2 style="margin:0 0 4px">{{ a.title }}</h2><small class="hs-muted">{{ a.number }}{{ a.category ? ' · ' + a.category : '' }} · updated {{ a.updated }}</small>
      <p *ngIf="a.summary" style="font-weight:600">{{ a.summary }}</p>
      <div class="z26-art" data-kb-body>{{ a.body }}</div>
      <div class="z26-row" style="margin-top:16px" *ngIf="!a.voted && !voted"><span>Did this answer your question?</span>
        <button type="button" class="ex-btn sm" (click)="vote(true)" data-kb-yes>Yes</button><button type="button" class="ex-btn sm" (click)="vote(false)" data-kb-no>No</button></div>
      <p class="hs-note ok" *ngIf="voted">{{ voted }}</p>
      <div *ngIf="a.related?.length" style="margin-top:14px"><b>Related</b><div *ngFor="let r of a.related"><a class="za-a" (click)="open(r.id)">{{ r.title }}</a></div></div>
    </div>
  </div>
</div></div>`,
})
export class KbComponent implements OnInit {
  api: ZApi; d: any = null; a: any = null; q = ''; cat = ''; err = ''; voted = '';
  constructor(http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  ngOnInit(): void {
    this.route.paramMap.subscribe(p => { const id = p.get('id'); id ? this.read(+id) : (this.a = null, this.load()); });
  }
  async load(): Promise<void> { try { this.d = await this.api.get('zeo-hr/api/kb/', { q: this.q, category: this.cat }); this.err = ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  open(id: number): void { this.router.navigate(['/main-sidebar/self-service/knowledge-base', id]); }
  list(): void { this.router.navigate(['/main-sidebar/self-service/knowledge-base']); }
  async read(id: number): Promise<void> { this.voted = ''; try { this.a = await this.api.get(`zeo-hr/api/kb/${id}/`); this.err = ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async vote(yes: boolean): Promise<void> { try { const r: any = await this.api.post(`zeo-hr/api/kb/${this.a.id}/`, { helpful: yes }); this.voted = r.message; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
}

/** v1.67.26 (item 236) – Self service › Calendar sync: the private iCalendar link for Google Calendar, Outlook or the phone. */
@Component({
  selector: 'z26-calendar-sync',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Calendar sync</h1>
    <p class="ex-desc">See your leave, your team's leave, public holidays and your interviews in Google Calendar, Outlook or your phone's calendar. They refresh by themselves (every few hours).</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err">{{ err }}</p><p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
    <div class="hs-card" *ngIf="d && !d.on"><p>No calendar link yet.</p><button type="button" class="ex-btn primary" (click)="save({})" data-cal-on>Make my calendar link</button></div>
    <div class="hs-card" *ngIf="d?.on">
      <h3>Your private link</h3>
      <p class="z26-mono" data-cal-url>{{ d.url }}</p>
      <div class="z26-row"><button type="button" class="ex-btn primary" (click)="copy()" data-cal-copy>Copy the link</button>
        <a class="ex-btn" [href]="d.webcal" data-cal-webcal>Open in my calendar app</a>
        <button type="button" class="ex-btn" (click)="renew()" data-cal-renew>New link</button>
        <button type="button" class="ex-btn danger" (click)="off()" data-cal-off>Turn off</button></div>
      <p class="hs-muted"><span>Keep the link to yourself – anyone with it sees what it shows. "New link" stops the old one at once.</span><ng-container *ngIf="d.last_used"> <span>Last read by a calendar</span> {{ d.last_used | date:'dd/MM/yyyy HH:mm' }}.</ng-container></p>   <!-- v1.106.10 (Arabic check): parts translated on their own -->
      <h3 style="margin-top:14px">What it shows</h3>
      <label class="ck"><input type="checkbox" [(ngModel)]="d.team" (change)="save({ team: d.team })" data-cal-team> My team's approved leave (people who report to me)</label><br>
      <label class="ck"><input type="checkbox" [(ngModel)]="d.holidays" (change)="save({ holidays: d.holidays })" data-cal-hol> Public holidays</label><br>
      <label class="ck"><input type="checkbox" [(ngModel)]="d.interviews" (change)="save({ interviews: d.interviews })" data-cal-iv> Interviews I sit on</label>
      <p class="hs-muted" style="margin-top:8px">My own leave is always shown (waiting requests marked "(waiting)").</p>
      <h3 style="margin-top:14px">How to add it</h3>
      <ol class="z26-steps"><li><b>Google Calendar</b> <span>(computer): Other calendars › + › From URL › paste the link › Add calendar.</span></li>
        <li><b>Outlook</b>: <span>Add calendar › Subscribe from web › paste the link › Import.</span></li>
        <li><b>iPhone</b>: <span>Settings › Calendar › Accounts › Add account › Other › Add subscribed calendar › paste the link.</span></li>
        <li><b>Android</b>: <span>add it in Google Calendar on a computer – it appears on the phone.</span></li></ol>
    </div>
  </div>
</div></div>`,
})
export class CalendarSyncComponent implements OnInit {
  api: ZApi; d: any = null; err = ''; ok = '';
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> { try { this.d = await this.api.get('self-service/api/calendar-feed/'); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async save(body: any): Promise<void> { try { this.d = await this.api.post('self-service/api/calendar-feed/', body); this.ok = 'Saved.'; this.err = ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async renew(): Promise<void> { if (!(await zConfirm('Make a new link? Calendars that use the old link stop showing ZEO until you add the new one.'))) { return; } await this.save({ action: 'renew' }); }
  async off(): Promise<void> { if (!(await zConfirm('Turn the calendar link off? Calendars that use it stop showing ZEO.'))) { return; } try { this.d = await this.api.del('self-service/api/calendar-feed/'); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  copy(): void { try { navigator.clipboard.writeText(this.d.url); this.ok = 'Copied.'; } catch { this.ok = ''; } this.cd.markForCheck(); }
}

/** v1.67.26 (item 237) – Settings › Integrations › Teams and Slack. */
@Component({
  selector: 'z26-chat-webhooks',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Microsoft Teams and Slack</h1>
    <p class="ex-desc">Company events posted to a channel of your Teams or Slack – who is out, new joiners, announcements, approved payrolls, new HR helpdesk questions. No salaries or personal details are sent.</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-cw-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-cw-ok>{{ ok }}</p>
    <div class="hs-card" *ngIf="d">
      <div class="z26-form">
        <label class="wide">Slack – incoming webhook address {{ d.slack_set ? '(saved: ' + d.slack + ')' : '' }}<input [(ngModel)]="slack" placeholder="https://hooks.slack.com/services/…" data-cw-slack></label>
        <label class="wide">Microsoft Teams – webhook address of the channel {{ d.teams_set ? '(saved: ' + d.teams + ')' : '' }}<input [(ngModel)]="teams" placeholder="https://….webhook.office.com/… or the Workflows address" data-cw-teams></label>
      </div>
      <h3>Send these events</h3>
      <div *ngFor="let e of d.all_events"><label class="ck"><input type="checkbox" [checked]="ev.includes(e.key)" (change)="toggle(e.key)" [attr.data-cw-ev]="e.key"> {{ e.label }}</label></div>
      <div class="z26-row" style="margin-top:12px"><button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-cw-save>Save</button>
        <button type="button" class="ex-btn" (click)="test()" [disabled]="busy || (!d.slack_set && !d.teams_set)" data-cw-test>Send a test message</button>
        <button type="button" class="ex-btn danger" *ngIf="d.slack_set" (click)="clear('slack')">Remove Slack</button>
        <button type="button" class="ex-btn danger" *ngIf="d.teams_set" (click)="clear('teams')">Remove Teams</button></div>
      <p class="hs-muted" *ngIf="lastText()">Last result: {{ lastText() }}</p>
      <!-- v1.67.28 optional by-branch channels -->
      <ng-container *ngIf="(d.all_branches || []).length > 1">
        <h3 style="margin-top:14px">A channel per branch (optional)</h3>
        <p class="hs-muted">The events of a branch with its own channel go there instead of the company channel. A branch without one uses the company channel.</p>
        <table class="hs-table z26-tbl" zPlain *ngIf="d.branches?.length">
          <tr><th>Branch</th><th>Slack</th><th>Teams</th><th></th></tr>
          <tr *ngFor="let b of d.branches" [attr.data-cwb-row]="b.branch"><td>{{ b.name }}</td><td>{{ b.slack || '–' }}</td><td>{{ b.teams || '–' }}</td>
            <td style="white-space:nowrap"><button type="button" class="ex-btn" (click)="testBranch(b.branch)" [disabled]="busy" [attr.data-cwb-test]="b.branch">Send a test</button>
              <button type="button" class="ex-btn danger" (click)="removeBranch(b.branch)" [disabled]="busy" [attr.data-cwb-del]="b.branch">Remove</button></td></tr>
        </table>
        <div class="z26-form">
          <label>Branch<select [(ngModel)]="bBranch" data-cwb-branch><option [ngValue]="null">–</option><option *ngFor="let b of d.all_branches" [ngValue]="b.id">{{ b.name }}</option></select></label>
          <label class="wide">Slack address of the branch channel<input [(ngModel)]="bSlack" placeholder="https://hooks.slack.com/services/…" data-cwb-slack></label>
          <label class="wide">Teams address of the branch channel<input [(ngModel)]="bTeams" placeholder="https://….webhook.office.com/…" data-cwb-teams></label>
        </div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="saveBranch()" [disabled]="busy || !bBranch || (!bSlack.trim() && !bTeams.trim())" data-cwb-save>Save the branch channel</button></div>
      </ng-container>
      <h3 style="margin-top:14px">Where to get the address</h3>
      <ol class="z26-steps"><li><b>Slack</b>: api.slack.com › Your apps › Create app › Incoming Webhooks › On › Add new webhook to workspace › choose the channel › copy the URL.</li>
        <li><b>Teams</b>: in the channel › ⋯ › Workflows › "Post to a channel when a webhook request is received" › copy the URL (or the older Connectors › Incoming Webhook).</li></ol>
    </div>
  </div>
</div></div>`,
})
export class ChatWebhooksComponent implements OnInit {
  api: ZApi; d: any = null; slack = ''; teams = ''; ev: string[] = []; err = ''; ok = ''; busy = false;
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> { try { this.set(await this.api.get('chatter/api/chat-webhooks/')); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  set(d: any): void { this.d = d; this.ev = [...(d.events || [])]; }
  toggle(k: string): void { this.ev = this.ev.includes(k) ? this.ev.filter(x => x !== k) : [...this.ev, k]; }
  async save(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    const body: any = { events: this.ev }; if (this.slack.trim()) { body.slack = this.slack.trim(); } if (this.teams.trim()) { body.teams = this.teams.trim(); }
    try { this.set(await this.api.put('chatter/api/chat-webhooks/', body)); this.slack = this.teams = ''; this.ok = 'Saved.'; } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async clear(k: string): Promise<void> { try { this.set(await this.api.put('chatter/api/chat-webhooks/', { [k]: '' })); this.ok = 'Removed.'; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async test(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { const r: any = await this.api.post('chatter/api/chat-webhooks/test/'); this.ok = r.detail || 'Sent.'; this.set(await this.api.get('chatter/api/chat-webhooks/')); } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  bBranch: number | null = null; bSlack = ''; bTeams = '';
  async saveBranch(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    const body: any = { branch: this.bBranch }; if (this.bSlack.trim()) { body.slack = this.bSlack.trim(); } if (this.bTeams.trim()) { body.teams = this.bTeams.trim(); }
    try { this.set(await this.api.put('chatter/api/chat-webhooks/', body)); this.bSlack = this.bTeams = ''; this.bBranch = null; this.ok = 'Saved.'; } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async removeBranch(id: number): Promise<void> {
    try { this.set(await this.api.put('chatter/api/chat-webhooks/', { branch: id, remove: true })); this.ok = 'Removed – the branch uses the company channel.'; } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  async testBranch(id: number): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { const r: any = await this.api.post('chatter/api/chat-webhooks/test/', { branch: id }); this.ok = r.detail || 'Sent.'; } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  lastText(): string { const l = this.d?.last || {}; return Object.keys(l).map(k => `${k === 'slack' ? 'Slack' : 'Teams'} ${l[k].ok ? 'delivered' : 'failed (' + l[k].status + ')'}`).join(' · '); }
}

/** v1.67.26 (item 237) – Settings › Company › Custom domain. */
@Component({
  selector: 'z26-custom-domain',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Custom domain</h1>
    <p class="ex-desc">Open ZEO at your company's own address (for example hr.yourcompany.com). The sign-in page then shows your company and opens it straight away.</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-cd-err>{{ err }}</p>
    <div class="hs-card" *ngIf="d">
      <div class="z26-form"><label class="wide">Your address<input [(ngModel)]="host" placeholder="hr.yourcompany.com" data-cd-host></label></div>
      <div class="z26-row"><button type="button" class="ex-btn primary" (click)="save()" [disabled]="busy" data-cd-save>Save</button>
        <button type="button" class="ex-btn" *ngIf="d.host" (click)="check()" [disabled]="busy" data-cd-check>Check</button>
        <button type="button" class="ex-btn danger" *ngIf="d.host" (click)="remove()" [disabled]="busy">Remove</button>
        <span class="z26-pill" *ngIf="d.host" [ngClass]="d.status === 'verified' ? 'ok' : 'warn'" data-cd-status>{{ d.status === 'verified' ? 'Verified' : 'Waiting for the DNS record' }}</span></div>
      <p class="hs-muted" *ngIf="d.message" data-cd-msg>{{ d.message }}</p>
      <div *ngIf="d.host">
        <h3 style="margin-top:12px">1. Add this record at your domain's DNS provider</h3>
        <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Type</th><th>Name</th><th>Points to</th></tr>
          <tr><td>CNAME</td><td class="z26-mono">{{ d.host }}</td><td class="z26-mono" data-cd-target>{{ d.cname_target }}</td></tr></table></div>
        <h3 style="margin-top:12px">2. Press Check</h3><p class="hs-muted">DNS changes can take up to a few hours.</p>
        <h3 style="margin-top:12px">3. Your server administrator</h3><p class="hs-muted">adds the address to the web server (server name and a free Let's Encrypt certificate) and to ZEO_ALLOWED_HOSTS – see README-UPDATE "Custom domain". On ZEO Cloud the support team does it.</p>
        <p class="hs-note ok" *ngIf="d.url">Ready: <a [href]="d.url" target="_blank" rel="noopener">{{ d.url }}</a></p>
      </div>
    </div>
  </div>
</div></div>`,
})
export class CustomDomainComponent implements OnInit {
  api: ZApi; d: any = null; host = ''; err = ''; busy = false;
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> { try { this.d = await this.api.get('zeo-admin/api/custom-domain/'); this.host = this.d.host || ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async save(): Promise<void> { await this.run(() => this.api.put('zeo-admin/api/custom-domain/', { host: this.host })); }
  async check(): Promise<void> { await this.run(() => this.api.post('zeo-admin/api/custom-domain/')); }
  async remove(): Promise<void> { if (!(await zConfirm('Remove the custom domain? The company opens only at the ZEO address again.'))) { return; } this.host = ''; await this.save(); }
  async run(f: () => Promise<any>): Promise<void> { this.busy = true; this.err = ''; try { this.d = await f(); this.host = this.d.host || ''; } catch (e) { this.err = ZApi.err(e); } this.busy = false; this.cd.markForCheck(); }
}
