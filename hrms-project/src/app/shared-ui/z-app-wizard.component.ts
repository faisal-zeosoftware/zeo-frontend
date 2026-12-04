/**
 * v1.102.0 (user request 27 Nov) – the setup wizard of the app the user opens.
 *
 * Every app has its own wizard (Settings › Apps › <app> › Setup; HR and payroll: the HR setup guide). When a company administrator
 * opens an app whose setup is not finished, its wizard asks first – and before it the wizards of the apps it is linked to, in priority
 * order (Sales: Accounting → Inventory → Sales). The steps come one at a time: Open (the page that does the step – the wizard waits as a
 * small "Continue the setup" bar), Mark as done, Skip this step (where a step can be skipped). "Skip for now" closes it until the next
 * sign-in; the app's entries still wait (409 setup_required) until the wizard is finished. Users who are not administrators get a
 * notice that the app is being set up.
 * v1.106.13 (user request 3 Dec: "very user friendly"): the wizard no longer opens by itself over a page. An app whose setup is not finished
 * shows the small "Continue the setup" bar; the wizard opens from that bar, from Get started (z-apps-start, on Home and the app's home) or
 * from Settings › Apps › Setup. Before, it waited for What's new to close and then opened over whatever page the user had gone to.
 * API: GET /zeo-apps/api/apps/<app>/wizard/ → {app, title, queue: [{app, title, kind: app|guide, steps, done, total, link, home}], can_manage};
 *      POST /zeo-apps/api/apps/<app>/setup/ {step, status}.
 */
import { ChangeDetectorRef, Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { NavigationEnd, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Subscription, filter, firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { I18N_UI } from './i18n.service';
import { suiteForUrl } from './z-module-menu.component';
import { httpErrorText } from './z-http-error.interceptor';

/** the app (suite) of the page → the app whose wizard opens (HR and payroll share the HR setup guide) */
const WIZARD_APP: Record<string, string> = {
  accounting: 'accounting', sales: 'sales', purchase: 'purchase', inventory: 'inventory', manufacturing: 'manufacturing', garage: 'garage',
  pos: 'pos', jobcosting: 'jobcosting', projects: 'projects', crm: 'crm', property: 'property', maintenance: 'maintenance', assets: 'assets',
  hse: 'hse', hrms: 'hrms', documents: 'documents',   // v1.105.0
};

function schema(): string { try { return localStorage.getItem('selectedSchema') || ''; } catch { return ''; } }
function stepOk(s: any): boolean { return s?.status === 'done' || (!!s?.can_skip && s?.status === 'skipped'); }

@Component({
  selector: 'z-app-wizard',
  standalone: true,
  imports: [CommonModule, MatIconModule, ...I18N_UI],
  styles: [`
  .zaw-back { position: fixed; inset: 0; background: rgba(20, 22, 40, .45); z-index: 10040; }
  .zaw { position: fixed; z-index: 10041; inset-inline: 0; top: 6vh; margin: 0 auto; width: min(680px, calc(100vw - 32px)); max-height: 88vh;
    overflow: auto; background: #fff; border-radius: 16px; box-shadow: 0 20px 60px rgba(20, 22, 40, .3); color: #1f2433; font-size: 14px; }
  .zaw-band { background: linear-gradient(120deg, #5b4fe0 0%, #6a5cf0 100%); color: #fff; padding: 18px 22px 16px; position: relative; }
  .zaw-band h2 { margin: 0 0 4px; font-size: 19px; font-weight: 600; color: #fff; }
  .zaw-band p { margin: 0; font-size: 13px; color: rgba(255, 255, 255, .88); line-height: 1.45; }
  .zaw-x { position: absolute; inset-inline-end: 12px; top: 12px; border: 0; background: rgba(255, 255, 255, .16); color: #fff; border-radius: 8px;
    width: 30px; height: 30px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; }
  .zaw-chain { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; margin-top: 12px; }
  .zaw-chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px 4px 6px; border-radius: 999px; background: rgba(255, 255, 255, .16);
    font-size: 12.5px; color: #fff; }
  .zaw-chip b { width: 20px; height: 20px; border-radius: 50%; background: rgba(255, 255, 255, .25); display: inline-flex; align-items: center;
    justify-content: center; font-size: 11.5px; }
  .zaw-chip.on { background: #fff; color: #4b3fc4; font-weight: 600; } .zaw-chip.on b { background: #5b4fe0; color: #fff; }
  .zaw-arrow { color: rgba(255, 255, 255, .7); font-size: 16px; width: 16px; height: 16px; }
  .zaw-body { padding: 18px 22px 8px; }
  .zaw-app { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; } .zaw-app mat-icon { color: #5b4fe0; }
  .zaw-app h3 { margin: 0; font-size: 16px; } .zaw-app small { color: #5d6670; margin-inline-start: auto; }
  .zaw-bar { height: 7px; background: #eef0f2; border-radius: 4px; overflow: hidden; margin: 0 0 14px; } .zaw-bar span { display: block; height: 100%; background: #5b4fe0; }
  .zaw-dots { display: flex; gap: 6px; margin: 0 0 12px; flex-wrap: wrap; }
  .zaw-dot { border: 1px solid #dfe2ea; background: #f6f7fa; color: #5d6670; border-radius: 999px; font-size: 12px; padding: 3px 9px; cursor: pointer; }
  .zaw-dot.done { background: #e3f4ea; color: #1d6b37; border-color: #c4e6d1; } .zaw-dot.skipped { background: #fff4dc; color: #7a5200; border-color: #f0dcae; }
  .zaw-dot.cur { outline: 2px solid #5b4fe0; outline-offset: 1px; }
  .zaw-step { border: 1px solid #e3e6ea; border-radius: 12px; padding: 14px 16px; }
  .zaw-step h4 { margin: 0 0 4px; font-size: 15px; display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .zaw-st { font-size: 11.5px; padding: 2px 8px; border-radius: 10px; background: #fde8e6; color: #9b2c24; font-weight: 500; }
  .zaw-st.done { background: #e3f4ea; color: #1d6b37; } .zaw-st.skipped { background: #fff4dc; color: #7a5200; }
  .zaw-step p { margin: 0; color: #4a5260; line-height: 1.5; }
  .zaw-note { margin-top: 8px; padding: 8px 10px; border-radius: 8px; background: #eef3fb; color: #1f4f8a; font-size: 13px; }
  .zaw-miss { margin-top: 8px; padding: 8px 12px; border-radius: 8px; background: #fff6e5; color: #6b4a00; font-size: 12.5px; }
  .zaw-miss ul { margin: 4px 0 0; padding-inline-start: 18px; }
  .zaw-acts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
  .zaw-btn { border: 1px solid #d5d9e2; background: #fff; color: #1f2433; border-radius: 8px; padding: 7px 14px; font: inherit; font-size: 13px; cursor: pointer;
    display: inline-flex; align-items: center; gap: 4px; }
  .zaw-btn.pri { background: #5b4fe0; border-color: #5b4fe0; color: #fff; font-weight: 600; } .zaw-btn:disabled { opacity: .55; cursor: default; }
  .zaw-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }
  .zaw-foot { display: flex; gap: 10px; align-items: center; padding: 12px 22px 18px; flex-wrap: wrap; }
  .zaw-foot .grow { flex: 1; color: #5d6670; font-size: 12.5px; line-height: 1.4; }
  .zaw-msg { margin: 10px 0 0; padding: 8px 10px; border-radius: 8px; background: #fde8e6; color: #9b2c24; font-size: 13px; }
  .zaw-ok { text-align: center; padding: 26px 22px 8px; } .zaw-ok mat-icon { color: #1f8a5a; font-size: 44px; width: 44px; height: 44px; }
  .zaw-ok h3 { margin: 8px 0 4px; }
  .zaw-guide li { margin: 3px 0; }
  /* v1.106.9 (bulk test gap 24): bottom-start, clear of the side forms' Save / Create (bottom-end) on a 1440×900 screen */
  .zaw-pill { position: fixed; z-index: 10030; inset-inline-start: 84px; bottom: 16px; display: flex; align-items: center; gap: 10px; background: #fff;
    border: 1px solid #d9d4ff; border-inline-start: 5px solid #5b4fe0; border-radius: 12px; box-shadow: 0 10px 30px rgba(20, 20, 50, .18); padding: 10px 12px;
    font-size: 13px; max-width: calc(100vw - 40px); }
  .zaw-pill mat-icon { color: #5b4fe0; }
  .zaw-pill-x { border: 0; background: none; cursor: pointer; color: #6b7185; font-size: 18px; line-height: 1; padding: 0 2px; } .zaw-pill b { color: #1f2433; } .zaw-pill small { color: #5d6670; display: block; }
  .zaw-note-u { position: fixed; z-index: 10030; inset-inline-end: 20px; bottom: 20px; max-width: 420px; background: #fff8e6; border: 1px solid #f0d28a;
    border-inline-start: 5px solid #b8730f; border-radius: 12px; padding: 10px 14px; color: #5c3d00; font-size: 13px; display: flex; gap: 8px; }
  .zaw-note-u button { border: 0; background: none; cursor: pointer; color: #6b7185; font-size: 18px; line-height: 1; }`],
  template: `
<ng-container *ngIf="open && d">
  <div class="zaw-back"></div>
  <div class="zaw" role="dialog" aria-modal="true" aria-labelledby="zaw-h" data-app-wizard [attr.data-wizard-app]="cur?.app">
    <div class="zaw-band">
      <h2 id="zaw-h">{{ 'Set up {0}' | t:[d.title] }}</h2>
      <p *ngIf="d.queue.length > 1">{{ '{0} needs these setups first, one after the other. Entries open when they are finished.' | t:[d.title] }}</p>
      <p *ngIf="d.queue.length === 1">{{ 'A few steps before {0} is used. Entries open when they are finished.' | t:[cur?.title] }}</p>
      <div class="zaw-chain" *ngIf="d.queue.length > 1" data-wizard-chain>
        <ng-container *ngFor="let q of d.queue; let i = index; let last = last">
          <span class="zaw-chip" [class.on]="i === 0" [attr.data-chain-app]="q.app"><b>{{ i + 1 }}</b>{{ q.title }}</span>
          <mat-icon class="zaw-arrow" *ngIf="!last" aria-hidden="true">arrow_forward</mat-icon>
        </ng-container>
      </div>
      <button type="button" class="zaw-x" (click)="later()" [attr.aria-label]="'Later' | t"><mat-icon>close</mat-icon></button>
    </div>

    <!-- an app's own wizard: one step at a time -->
    <div class="zaw-body" *ngIf="cur?.kind === 'app'">
      <div class="zaw-app"><mat-icon aria-hidden="true">{{ cur.icon || 'apps' }}</mat-icon><h3>{{ cur.title }}</h3>
        <small>{{ '{0} of {1} done' | t:[cur.done, cur.total] }}</small></div>
      <div class="zaw-bar"><span [style.width.%]="100 * cur.done / (cur.total || 1)"></span></div>
      <div class="zaw-dots">
        <button type="button" class="zaw-dot" *ngFor="let s of cur.steps; let i = index" [class.done]="s.status === 'done'" [class.skipped]="s.status === 'skipped'"
                [class.cur]="i === idx" (click)="idx = i" [attr.data-wizard-dot]="s.key">{{ i + 1 }}. {{ s.title | t }}</button>
      </div>
      <div class="zaw-step" *ngIf="step as s" [attr.data-wizard-step]="s.key">
        <h4>{{ 'Step {0} of {1}' | t:[idx + 1, cur.steps.length] }} · {{ s.title | t }}
          <span class="zaw-st" [ngClass]="s.status">{{ statusText(s) | t }}</span></h4>
        <p>{{ s.hint | t }}</p>
        <p *ngIf="s.auto && s.status !== 'done'"><small>{{ 'This step ticks itself when the data is there.' | t }}</small></p>
        <div class="zaw-note" *ngIf="s.note">{{ s.note }}</div>
        <div class="zaw-miss" *ngIf="s.missing?.length"><b>{{ 'Missing ({0})' | t:s.missing.length }}</b><ul><li *ngFor="let m of s.missing">{{ m }}</li></ul></div>
        <div class="zaw-acts">
          <button type="button" class="zaw-btn pri" *ngIf="s.link && s.status !== 'done'" (click)="go(s.link)" data-wizard-open><mat-icon>open_in_new</mat-icon>{{ 'Open (button)' | t }}</button>
          <button type="button" class="zaw-btn" *ngIf="s.status !== 'done' && !s.auto" (click)="mark(s, 'done')" [disabled]="busy" data-wizard-done>{{ 'Mark as done' | t }}</button>
          <button type="button" class="zaw-btn" *ngIf="s.status === 'open' && s.can_skip" (click)="mark(s, 'skipped')" [disabled]="busy" data-wizard-skip-step>{{ 'Skip this step' | t }}</button>
          <button type="button" class="zaw-btn" *ngIf="s.auto && s.status !== 'done'" (click)="load()" [disabled]="busy" data-wizard-check>{{ 'Check again' | t }}</button>
        </div>
      </div>
      <div class="zaw-acts">
        <button type="button" class="zaw-btn" (click)="idx = idx - 1" [disabled]="idx <= 0"><mat-icon>chevron_left</mat-icon>{{ 'Back' | t }}</button>
        <button type="button" class="zaw-btn" (click)="idx = idx + 1" [disabled]="idx >= cur.steps.length - 1" data-wizard-next>{{ 'Next' | t }}<mat-icon>chevron_right</mat-icon></button>
      </div>
      <div class="zaw-msg" *ngIf="msg" role="alert">{{ msg }}</div>
    </div>

    <!-- HR and payroll: the HR setup guide -->
    <div class="zaw-body" *ngIf="cur?.kind === 'guide'" data-wizard-guide>
      <div class="zaw-app"><mat-icon aria-hidden="true">groups</mat-icon><h3>{{ cur.title }}</h3>
        <small>{{ '{0} of {1} done' | t:[cur.done, cur.total] }}</small></div>
      <div class="zaw-bar"><span [style.width.%]="100 * cur.done / (cur.total || 1)"></span></div>
      <p>{{ 'HR and payroll are set up with the HR setup guide – company, branches, departments, leave, shifts, payroll and the first employees, step by step.' | t }}</p>
      <div class="zaw-miss" *ngIf="cur.open?.length"><b>{{ 'Still open ({0})' | t:cur.open.length }}</b>
        <ul class="zaw-guide"><li *ngFor="let o of cur.open.slice(0, 6)">{{ o }}</li><li *ngIf="cur.open.length > 6">…</li></ul></div>
      <div class="zaw-acts"><button type="button" class="zaw-btn pri" (click)="go(cur.link)" data-wizard-open-guide><mat-icon>checklist</mat-icon>{{ 'Open the HR setup guide' | t }}</button></div>
    </div>

    <div class="zaw-foot">
      <span class="grow">{{ 'Later keeps the set-up in the small bar at the bottom and on Get started. Entries of {0} open when its steps are done.' | t:[d.title] }}</span>
      <button type="button" class="zaw-btn" (click)="later()" data-wizard-later>{{ 'Later' | t }}</button>
    </div>
  </div>
</ng-container>

<!-- finished -->
<ng-container *ngIf="open && ready">
  <div class="zaw-back" (click)="close()"></div>
  <div class="zaw" role="dialog" aria-modal="true" data-app-wizard-ready>
    <div class="zaw-ok"><mat-icon aria-hidden="true">check_circle</mat-icon><h3>{{ '{0} is ready' | t:[ready] }}</h3>
      <p>{{ 'The setup is finished – entries are open.' | t }}</p></div>
    <div class="zaw-foot"><span class="grow"></span><button type="button" class="zaw-btn pri" (click)="close()">{{ 'Start' | t }}</button></div>
  </div>
</ng-container>

<!-- doing a step: the wizard waits as a small bar -->
<div class="zaw-pill" *ngIf="!open && mini && d?.queue?.length" data-wizard-pill>
  <mat-icon aria-hidden="true">pending_actions</mat-icon>
  <div><b>{{ 'Setup of {0}' | t:[d.queue[0].title] }}</b><small>{{ '{0} of {1} done' | t:[d.queue[0].done, d.queue[0].total] }}</small></div>
  <button type="button" class="zaw-btn pri" (click)="reopen()" data-wizard-continue>{{ 'Continue the setup' | t }}</button>
  <button type="button" class="zaw-pill-x" (click)="hideBar()" [attr.aria-label]="'Hide until the next sign-in' | t" [title]="'Hide until the next sign-in' | t" data-wizard-hide>×</button>
</div>

<!-- users who are not administrators -->
<div class="zaw-note-u" *ngIf="notice" role="status" data-wizard-user-notice>
  <span>{{ '{0} is still being set up by your administrator – entries open when the setup is finished.' | t:[notice] }}</span>
  <button type="button" (click)="notice = ''" [attr.aria-label]="'Close' | t">×</button>
</div>`,
})
export class ZAppWizardComponent implements OnInit, OnDestroy {
  d: any = null; open = false; mini = false; busy = false; msg = ''; idx = 0; ready = ''; notice = '';
  private key = ''; private sub?: Subscription; private last = 0; private parked = false;
  constructor(private http: HttpClient, private router: Router, private cd: ChangeDetectorRef) {}

  get cur(): any { return this.d?.queue?.[0] || null; }
  get step(): any { return this.cur?.steps?.[this.idx] || null; }

  private onStart = (e?: Event) => {   // v1.106.13 "Start" / "Continue": open this app's wizard now
    const app = (e as CustomEvent)?.detail || '';
    this.mini = false; this.parked = false;
    if (app) { this.key = app; this.fetch(app, false).then(() => { if (this.d?.queue?.length && this.d.can_manage) { this.first(); this.open = true; } this.cd.markForCheck(); }); return; }
    this.key = ''; setTimeout(() => this.onNav(), 400);
  };
  ngOnInit(): void {
    this.sub = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.onNav());
    window.addEventListener('zeo-wizard-start', this.onStart);
    setTimeout(() => this.onNav(), 600);
  }
  ngOnDestroy(): void { this.sub?.unsubscribe(); window.removeEventListener('zeo-wizard-start', this.onStart); }

  private skipKey(app: string): string { return `zeo-wizard-later:${schema()}:${app}`; }
  private skipped(app: string): boolean { try { return sessionStorage.getItem(this.skipKey(app)) === '1'; } catch { return false; } }

  /** a page of another app: ask its wizard; inside the setup pages (doing a step) only the small bar is refreshed */
  private onNav(): void {
    const url = this.router.url || '';
    // the HR app opens on Home (shared by every user) – Home counts as HR
    const app = WIZARD_APP[suiteForUrl(url) || ''] || (/^\/main-sidebar\/home(\?|$)/.test(url) ? 'hrms' : '');
    if (this.mini && app && app !== this.key && this.parked) { this.mini = false; this.parked = false; }   // v1.106.5 the bar of another app's set-up
    if (this.mini) { if (Date.now() - this.last > 2500) { this.fetch(this.key, false); } return; }
    if (!app || app === this.key || /\/main-sidebar\/settings\/(app-setup|setup-guide)/.test(url)) { return; }
    this.key = app;
    this.fetch(app, true);
  }

  private async fetch(app: string, ask: boolean): Promise<void> {
    if (!app || !schema()) { return; }
    this.last = Date.now();
    let d: any = null;
    try { d = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/zeo-apps/api/apps/${app}/wizard/?schema=${encodeURIComponent(schema())}`)); }
    catch { return; }
    const was = this.d?.queue?.length;
    this.d = d;
    if (!d?.queue?.length) {
      // v1.106.13 the "ready" window only after the user worked on the set-up; a set-up finished in the background (steps that tick
      // themselves) while the bar only waited does not open a window over the page – the bar just goes
      if (this.mini && was && !this.parked) { this.ready = d?.title || ''; this.open = true; }
      this.mini = false; this.parked = false;
      this.cd.markForCheck();
      return;
    }
    if (!d.can_manage) {   // not an administrator: a notice once per sign-in
      if (ask && !this.skipped(app)) { this.notice = d.title; try { sessionStorage.setItem(this.skipKey(app), '1'); } catch { /* */ } }
      this.cd.markForCheck();
      return;
    }
    if (ask && !this.skipped(app)) {
      this.first();
      // v1.106.13 never over the page: the small "Continue the setup" bar (the wizard opens from it, or from Get started)
      this.mini = true; this.parked = true;
    }
    this.cd.markForCheck();
  }

  private atHome(): boolean {
    const url = (this.router.url || '').split('?')[0].replace(/\/$/, '');
    return /\/home$/.test(url) || /\/main-sidebar$/.test(url);
  }

  /** after What's new (or another dialog) is closed – never on top of it */
  private whenFree(app: string, tries: number): void {
    if (this.key !== app) { return; }
    if (document.querySelector('.zwn, [role=dialog]:not([data-app-wizard])') && tries < 120) { setTimeout(() => this.whenFree(app, tries + 1), 1000); return; }
    this.open = true;
    this.cd.markForCheck();
  }

  /** the first step not finished */
  private first(): void {
    const sts = this.cur?.steps || [];
    const i = sts.findIndex((s: any) => !stepOk(s));
    this.idx = i < 0 ? 0 : i;
  }

  statusText(s: any): string { return s.status === 'done' ? 'Done' : s.status === 'skipped' ? 'Skipped' : 'To do'; }

  async load(): Promise<void> {
    this.busy = true; this.msg = '';
    await this.fetch(this.key, false);
    if (this.d?.queue?.length) { this.first(); } else if (this.open) { this.ready = this.d?.title || ''; }
    this.busy = false; this.cd.markForCheck();
  }

  async mark(s: any, status: string): Promise<void> {
    this.busy = true; this.msg = '';
    try {
      await firstValueFrom(this.http.post(`${environment.apiBaseUrl}/zeo-apps/api/apps/${this.cur.app}/setup/?schema=${encodeURIComponent(schema())}`, { step: s.key, status }));
    } catch (e) { this.msg = httpErrorText(e); this.busy = false; this.cd.markForCheck(); return; }
    await this.fetch(this.key, false);
    if (!this.d?.queue?.length) { this.ready = this.d?.title || ''; }
    else { this.first(); }   // the next step not finished (of this app, or of the next app in the queue)
    this.busy = false; this.cd.markForCheck();
  }

  /** Open: the page that does the step; the wizard waits as a small bar */
  go(link: string): void {
    this.open = false; this.mini = true;
    this.router.navigateByUrl(link);
    this.cd.markForCheck();
  }
  reopen(): void { this.mini = false; this.parked = false; this.open = true; this.load(); }
  later(): void { this.open = false; this.mini = true; this.cd.markForCheck(); }   // v1.106.13 the bar stays
  hideBar(): void {   // v1.106.13 the bar's ×: hidden until the next sign-in (Get started still shows the set-up)
    try { sessionStorage.setItem(this.skipKey(this.key), '1'); } catch { /* storage blocked */ }
    this.open = false; this.mini = false; this.cd.markForCheck();
  }
  close(): void { this.open = false; this.ready = ''; this.mini = false; this.cd.markForCheck(); }
  /** v1.106.13 Esc closes the "ready" window */
  @HostListener('document:keydown.escape') onEsc(): void { if (this.open && this.ready) { this.close(); } }
}

/** v1.106.13 Get started / "Continue": open this app's wizard now */
export function openWizard(app: string): void {
  try { sessionStorage.removeItem(`zeo-wizard-later:${schema()}:${app}`); } catch { /* */ }
  try { window.dispatchEvent(new CustomEvent('zeo-wizard-start', { detail: app })); } catch { /* */ }
}
/** the app (wizard key) of a page – Get started on an app's home page */
export function wizardAppOf(url: string): string { return WIZARD_APP[suiteForUrl(url) || ''] || ''; }

/** used by Settings › Setup of the apps and "Start the setup": open an app so its wizard asks (a skipped wizard asks again) */
export function startWizard(app: string): void {
  try { sessionStorage.removeItem(`zeo-wizard-later:${schema()}:${app}`); } catch { /* */ }
  try { window.dispatchEvent(new CustomEvent('zeo-wizard-start', { detail: app })); } catch { /* */ }
}

