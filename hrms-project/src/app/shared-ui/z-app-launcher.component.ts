/**
 * v1.20.0 – app launcher in the top bar: the three ZEO apps (HRMS, Projects, Settings), a search over every module and page
 * the user may open, the modules used last ("Recent") and a tile per module of the chosen app. Picking a tile opens the module
 * and switches the main menu to that app.
 */
import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavigationEnd, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Subscription, filter } from 'rxjs';
import { ALL_APPS, APP_GROUPS, MAIN_GROUPS, MenuApp, SUITES, SuiteDef, appForUrl, appGroup, menuPicked } from './menu-config';
import { appLanding, suiteOfApp, visibleGroups, visibleSections } from './z-module-menu.component';
import { ZListService } from './z-list.service';
import { CountryPackService } from './country-pack.service';
import { I18N_UI, i18nT } from './i18n.service';
import { AppSuite, ZSuiteService } from './z-suite.service';
import { ZRecordService } from './z-record.service';   // v1.45.0 starred / recently viewed records

interface Tile { key: string; label: string; icon: string; link: string; suite: AppSuite; }
interface Hit { label: string; where: string; link: string; icon: string; suite: AppSuite | null; appKey: string; }

/** Icons that read better as tiles (line style, one per module). */
const TILE_ICON: Record<string, string> = {
  home: 'dashboard', mywork: 'work_history', employees: 'people_alt', attendance: 'schedule', leave: 'event_busy', payroll: 'payments',
  expense: 'receipt_long', assets: 'inventory_2', performance: 'speed', learning: 'school', recruitment: 'person_add', reports: 'query_stats',
  settings: 'domain', hrsettings: 'tune', cal: 'calendar_month', todo: 'task_alt', org: 'lan', orgstructure: 'corporate_fare',
};

@Component({
  selector: 'z-app-launcher',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, ...I18N_UI],
  template: `
  <div class="zal" data-no-help (click)="$event.stopPropagation()">
    <button type="button" class="zal-btn" (click)="toggle()" [attr.aria-expanded]="open" aria-haspopup="dialog"
            [title]="'Apps and modules' | t">
      <mat-icon aria-hidden="true">apps</mat-icon><span class="zal-btn-t">{{ suiteLabel(suite) | t }}</span>
    </button>
    <div class="zal-panel" *ngIf="open" role="dialog" [attr.aria-label]="'Apps and modules' | t">
      <ng-container *ngFor="let g of suiteGroups(); trackBy: trackGroup">
        <div class="zal-grp" *ngIf="suiteGroups().length > 1">{{ g.label | t }}</div>
        <div class="zal-suites" role="tablist" [attr.aria-label]="g.label | t">
          <button type="button" role="tab" *ngFor="let s of g.suites; trackBy: trackSuite" [class.on]="view === s.key" [attr.aria-selected]="view === s.key" (click)="openSuite(s.key)">
            <mat-icon aria-hidden="true">{{ s.icon }}</mat-icon><span><b>{{ s.label | t }}</b><small>{{ s.hint | t }}</small></span>
          </button>
        </div>
      </ng-container>
      <div class="zal-top">
        <label class="zal-search"><mat-icon aria-hidden="true">search</mat-icon>
          <input #box [(ngModel)]="q" (ngModelChange)="search()" (keydown.enter)="first()" [placeholder]="'Search modules and pages…' | t"
                 [attr.aria-label]="'Search modules and pages' | t"></label>
        <div class="zal-recent" *ngIf="recent.length">
          <span>{{ 'Recent:' | t }}</span>
          <button type="button" *ngFor="let r of recent" [class.cur]="r.key === current" (click)="go(r.link, r.suite, r.key)">{{ r.label }}</button>
        </div>
      </div>
      <!-- v1.45.0 starred and recently viewed records -->
      <div class="zal-recs" *ngIf="!q.trim() && (stars.starred.length || stars.recent.length)">
        <div class="zal-rc" *ngIf="stars.starred.length"><span class="zal-rh"><mat-icon aria-hidden="true">star</mat-icon>{{ 'Starred' | t }}</span>
          <button type="button" *ngFor="let r of stars.starred.slice(0, 8)" (click)="openRec(r)" [title]="r.app">{{ r.label || r.object_id }}<small>{{ r.app }}</small></button></div>
        <div class="zal-rc" *ngIf="stars.recent.length"><span class="zal-rh"><mat-icon aria-hidden="true">history</mat-icon>{{ 'Recently viewed' | t }}</span>
          <button type="button" *ngFor="let r of stars.recent.slice(0, 8)" (click)="openRec(r)" [title]="r.app">{{ r.label || r.object_id }}<small>{{ r.app }}</small></button></div>
      </div>
      <div class="zal-hits" *ngIf="q.trim()">
        <button type="button" *ngFor="let h of hits" (click)="go(h.link, h.suite, h.appKey)">
          <mat-icon aria-hidden="true">{{ h.icon }}</mat-icon><span><b>{{ h.label }}</b><small>{{ h.where }}</small></span></button>
        <p class="zal-none" *ngIf="!hits.length">{{ 'Nothing found' | t }}</p>
      </div>
      <div class="zal-grid" *ngIf="!q.trim()">
        <button type="button" *ngFor="let t of tiles(view); trackBy: trackTile" class="zal-tile" [class.cur]="t.key === current" (click)="go(t.link, t.suite, t.key)">
          <mat-icon aria-hidden="true">{{ t.icon }}</mat-icon><span>{{ t.label }}</span></button>
      </div>
    </div>
  </div>`,
  styles: [`
  :host { display: inline-block; }
  .zal { position: relative; }
  .zal-btn { display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 12px 0 10px; border-radius: 10px; border: 1px solid rgba(255,255,255,.18);
    background: rgba(255,255,255,.06); color: #fff; font: 500 14px Roboto, sans-serif; cursor: pointer; }
  .zal-btn:hover { background: rgba(255,255,255,.12); }
  .zal-btn mat-icon { font-size: 20px; width: 20px; height: 20px; }
  .zal-panel { position: absolute; top: calc(100% + 10px); left: 0; z-index: 3000; width: min(820px, calc(100vw - 24px)); background: #fff; border-radius: 14px;
    box-shadow: 0 16px 48px rgba(27,22,64,.22); padding: 16px; color: #1F2433;
    max-height: calc(100vh - 84px); overflow-y: auto; overscroll-behavior: contain; }   /* v1.28.1 short windows: the module grid scrolls instead of being cut */
  .zal-grp { font-size: 11.5px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #6B7185; margin: 2px 2px 6px; }   /* v1.105.6 */
  .zal-suites { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px; margin-bottom: 14px; }
  .zal-suites button { display: flex; align-items: center; gap: 10px; text-align: left; padding: 10px 12px; border-radius: 10px; border: 1px solid #E3E5EE; background: #fff; cursor: pointer; }
  .zal-suites button mat-icon { color: #6B7185; }
  .zal-suites button b { display: block; font-size: 14px; font-weight: 600; color: #1B1640; }
  .zal-suites button small { display: block; font-size: 11.5px; color: #6B7185; line-height: 1.3; }
  .zal-suites button.on { border-color: #5B4FE0; background: #EEEDFD; box-shadow: inset 0 0 0 1px #5B4FE0; }
  .zal-suites button.on mat-icon { color: #5B4FE0; }
  .zal-top { display: flex; align-items: center; gap: 14px; margin-bottom: 12px; flex-wrap: wrap; }
  .zal-search { flex: 1 1 300px; display: flex; align-items: center; gap: 8px; height: 38px; padding: 0 12px; border-radius: 8px; background: #F1F3F9; margin: 0; }
  .zal-search mat-icon { color: #6B7185; font-size: 20px; width: 20px; height: 20px; }
  .zal-search input { flex: 1; border: 0; background: transparent; outline: none; font-size: 14px; color: #1F2433; min-width: 0; }
  .zal-recent { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 13.5px; color: #1F2433; }
  .zal-recent button { border: 0; border-radius: 14px; padding: 4px 12px; background: #EEEDFD; color: #3F35B5; font-size: 13.5px; cursor: pointer; }
  .zal-recent button.cur { background: #FDF3E1; color: #7A4D07; }
  .zal-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; }
  .zal-tile { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 68px; padding: 10px 6px; border-radius: 8px;
    border: 1px solid transparent; background: #F5F6FA; color: #1F2433; font-size: 14px; cursor: pointer; text-align: center; }
  .zal-tile mat-icon { color: #5B4FE0; }
  .zal-tile:hover, .zal-tile:focus-visible { background: #EEEDFD; outline: none; }
  .zal-tile.cur { background: #FDF3E1; border-color: #E8B04B; color: #7A4D07; font-weight: 600; }
  .zal-tile.cur mat-icon { color: #9A6110; }
  .zal-hits { display: flex; flex-direction: column; max-height: 360px; overflow: auto; }
  .zal-hits button { display: flex; align-items: center; gap: 12px; padding: 8px 10px; border: 0; border-radius: 8px; background: none; text-align: left; cursor: pointer; }
  .zal-hits button:hover, .zal-hits button:focus-visible { background: #F1F3F9; outline: none; }
  .zal-hits mat-icon { color: #5B4FE0; }
  .zal-hits b { display: block; font-weight: 500; color: #1B1640; font-size: 14px; }
  .zal-hits small { display: block; color: #6B7185; font-size: 12px; }
  .zal-none { margin: 8px 10px; color: #6B7185; }
  .zal-recs { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 10px; margin-bottom: 12px; }
  .zal-rc { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
  .zal-rh { display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 600; color: #6B7185; margin-right: 4px; }
  .zal-rh mat-icon { font-size: 16px; width: 16px; height: 16px; color: #E0A100; }
  .zal-rc button { border: 1px solid #E3E5EE; background: #fff; border-radius: 8px; padding: 3px 9px; font-size: 12.5px; cursor: pointer; color: #1B1640;
    max-width: 230px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .zal-rc button small { color: #6B7185; margin-inline-start: 5px; font-size: 11px; }   /* v1.67.5 (bugs) Z1: right side in Arabic too */
  .zal-rc button:hover { background: #F1F3F9; }
  :host-context([dir=rtl]) .zal-panel { left: auto; right: 0; }
  :host-context([dir=rtl]) .zal-suites button, :host-context([dir=rtl]) .zal-hits button { text-align: right; }
  @media (max-width: 900px) { .zal-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  /* v1.67.5 (bugs) Z1: below 980 px the panel was placed under the button with its desktop width and ran off the right edge
     (820 px wide: 12 of 26 tiles off-screen) – it is now held inside the window with a 12 px gutter on both sides (also in
     Arabic, where a right-to-left rule had removed the gutters), and its height follows the visible height (dvh) */
  @media (max-width: 980px) {
    .zal-panel, :host-context([dir=rtl]) .zal-panel { position: fixed; top: 60px; left: 12px; right: 12px; width: auto;
      max-height: calc(100vh - 76px); max-height: calc(100dvh - 76px); }
  }
  @media (max-width: 600px) {
    .zal-btn-t { display: none; }
    .zal-panel, :host-context([dir=rtl]) .zal-panel { top: 52px; left: 8px; right: 8px; padding: 12px; max-height: calc(100vh - 60px); max-height: calc(100dvh - 60px); overflow: auto; }
    /* the apps as compact two-column buttons, so the modules are on the first screen (before: seven tall cards first) */
    .zal-suites { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-bottom: 10px; }
    .zal-suites button { padding: 8px 10px; gap: 8px; min-width: 0; }
    .zal-suites button small { display: none; }
    .zal-suites button b { font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .zal-suites button span { min-width: 0; }
    .zal-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
    .zal-tile { min-height: 62px; font-size: 13px; padding: 8px 4px; }
    .zal-recs { grid-template-columns: 1fr; }
    .zal-recent { font-size: 13px; }
  }`],
})
export class ZAppLauncherComponent implements OnInit, OnDestroy {
  open = false; q = ''; view: AppSuite = 'hrms'; suite: AppSuite = 'hrms';
  current = ''; hits: Hit[] = []; recent: { key: string; label: string; link: string; suite: AppSuite | null }[] = [];
  suites = SUITES;
  private access: { admin: boolean; codes: Set<string> } | null = null;
  private subs: Subscription[] = [];
  @ViewChild('box') box?: ElementRef<HTMLInputElement>;

  stars: { starred: any[]; recent: any[] } = { starred: [], recent: [] };
  constructor(private router: Router, private zlist: ZListService, private cp: CountryPackService, private ss: ZSuiteService,
              private cd: ChangeDetectorRef, private zrec: ZRecordService) {}
  openRec(r: any): void { this.open = false; if (r.page) { this.router.navigateByUrl(r.page); } }

  ngOnInit(): void {
    this.subs.push(this.zlist.permissions().subscribe({ next: a => { this.access = a; this.buildRecent(); if (this.pendingSuite) { const k = this.pendingSuite; this.pendingSuite = null; this.openSuite(k); } }, error: () => {} }));
    this.subs.push(this.ss.suite$.subscribe(s => { this.suite = s; if (!this.open) { this.view = s; } this.cd.markForCheck(); }));
    this.subs.push(this.ss.recent$.subscribe(() => this.buildRecent()));
    this.subs.push(this.zrec.stars$.subscribe(x => { this.stars = { starred: x.starred || [], recent: (x.recent || []).filter((r: any) => r.page !== this.router.url) }; this.cd.markForCheck(); }));
    this.subs.push(this.ss.active$.subscribe(() => { this.buildRecent(); this.cd.markForCheck(); }));
    this.subs.push(this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => { this.mark(); this.open = false; }));
    this.mark();
  }
  ngOnDestroy(): void { this.subs.forEach(s => s.unsubscribe()); }

  @HostListener('document:click') outside(): void { if (this.open) { this.open = false; this.cd.markForCheck(); } }
  @HostListener('document:keydown.escape') esc(): void { this.open = false; }

  toggle(): void {
    this.open = !this.open; this.q = ''; this.view = this.suite;
    if (this.open) { this.zrec.refreshStars(); setTimeout(() => this.box?.nativeElement.focus(), 30); }
  }
  /** Apps the user has at least one module in (an employee without rights sees no Settings). */
  shownSuites() {
    // v1.21.0: only the apps active in the company (Settings → Apps) and with at least one module the user may open
    return this.suites.filter(s => this.ss.isActive(s.key) && (s.key === this.suite || this.tiles(s.key).some(t => t.key !== 'cal' && t.key !== 'todo')));
  }
  /** v1.105.6: the apps in groups – Business apps, Industry apps (Property, Garage, HSE), then HR and payroll and Settings */
  suiteGroups(): { key: string; label: string; suites: SuiteDef[] }[] {
    const shown = this.shownSuites();
    const out = APP_GROUPS.map(g => ({ key: g.key, label: g.label, suites: shown.filter(s => s.key !== 'settings' && appGroup(s.key) === g.key) }));
    const hr = out.find(g => g.key === 'hr');
    const st = shown.find(s => s.key === 'settings');
    if (hr && st) { hr.suites.push(st); if (hr.suites.length === 1) hr.label = 'Settings'; }
    return out.filter(g => g.suites.length);
  }
  /** v1.37.1: clicking an app opens it (its home page) – it used to only show the app's modules in the panel. */
  private pendingSuite: AppSuite | null = null;
  openSuite(key: AppSuite): void {
    this.view = key; this.q = '';
    if (!this.access) { this.pendingSuite = key; return; }   // v1.106.9 opened once the rights are loaded
    // v1.106.9 the app's own first page: while the rights were still loading only the shared tiles (Calendar, My team …) were there and
    // Projects, CRM, Property opened My team
    const all = this.tiles(key);
    const home = all.find(t => suiteOfApp(t.key) === key) || all.find(t => t.key !== 'cal' && t.key !== 'todo') || all[0];
    if (home) { this.go(home.link, key, home.key); }
  }
  suiteLabel(s: AppSuite): string { return SUITES.find(x => x.key === s)?.label || 'HR and payroll'; }
  private mark(): void { this.current = appForUrl(this.router.url)?.key || ''; }

  /** The module tiles of an app: every module the user may open. */
  tiles(s: AppSuite): Tile[] {
    return visibleGroups(this.access, false, s).flatMap(g => g.apps).map(a => ({
      key: a.app.key, label: i18nT(this.cp.text(a.app.label)), icon: TILE_ICON[a.app.key] || a.app.icon, link: this.landing(a.app, a.link), suite: s,
    }));
  }
  private landing(app: MenuApp, link: string): string { return app.key === 'settings' ? '/main-sidebar/settings/home' : link; }

  search(): void {
    const q = this.q.trim().toLowerCase();
    if (!q) { this.hits = []; return; }
    // v1.106.9 the best match first: a page typed by its exact menu name was missing when 14 earlier pages matched by a word of
    // their hint, or when the same page was listed earlier under another name – now exact name > name starts with > name contains
    // > hint, a page of the app you are in before the others, and one entry per page with its best name
    const score = (label: string, hint = ''): number => { const l = label.toLowerCase();
      return l === q ? 0 : l.startsWith(q) ? 1 : l.includes(q) ? 2 : hint.toLowerCase().includes(q) ? 3 : -1; };
    const best = new Map<string, Hit & { s: number }>();
    const add = (h: Hit, sc: number) => {
      if (sc < 0) { return; }
      const o = best.get(h.link);
      const mine = (x: Hit) => x.suite === this.suite ? 0 : 1;
      if (!o || sc < o.s || (sc === o.s && mine(h) < mine(o))) { best.set(h.link, { ...h, s: sc }); }
    };
    for (const g of MAIN_GROUPS) {
      for (const app of g.apps) {
        const suite = suiteOfApp(app.key);
        const appLabel = i18nT(this.cp.text(app.label));
        const where = suite ? `${appLabel} · ${i18nT(this.suiteLabel(suite))}` : appLabel;
        const items = app.sections ? visibleSections(app, this.access, this.cp).flatMap(s => s.items) : [];
        const land = appLanding(app, this.access);
        if (land) {
          add({ label: appLabel, where: i18nT(suite ? this.suiteLabel(suite) : 'All apps'), link: this.landing(app, land), icon: TILE_ICON[app.key] || app.icon, suite, appKey: app.key },
              appLabel.toLowerCase().includes(q) ? score(appLabel) : -1);
        }
        for (const it of items) {
          add({ label: it.label, where, link: it.link, icon: it.icon || app.icon, suite, appKey: app.key }, score(it.label, it.hint || ''));
        }
      }
    }
    this.hits = Array.from(best.values()).filter(h => !h.suite || this.ss.isActive(h.suite))
      .sort((a, b) => a.s - b.s || (a.suite === this.suite ? 0 : 1) - (b.suite === this.suite ? 0 : 1)).slice(0, 14)
      .map(({ s: _s, ...h }) => h);
  }
  /** v1.62.1 bug 30-10 #1: tiles() builds new objects on every check, so without trackBy each check (the mouse-down on a
   *  tile is one) re-created the buttons and the click was lost – only the search list (a stored array) opened pages. */
  trackTile(_i: number, t: Tile): string { return t.key + '|' + t.link; }
  /** v1.106.9: suiteGroups() also builds new objects on every check – without trackBy the mouse-down re-created the app buttons and
   *  the click reached a button without its handler: clicking Accounting, Sales … HR and payroll in the launcher did nothing */
  trackGroup(_i: number, g: { key: string }): string { return g.key; }
  trackSuite(_i: number, s: SuiteDef): string { return s.key; }
  first(): void { const h = this.hits[0]; if (h) { this.go(h.link, h.suite, h.appKey); } }

  go(link: string, suite: AppSuite | null, key: string): void {
    menuPicked(key);   // v1.40.1: an app picked here opens its own menu (v1.106.13 that app's, also when its first page is in another app)
    if (suite) { this.ss.set(suite); }
    this.ss.touch(key);
    this.open = false; this.q = '';
    this.router.navigateByUrl(link);
  }

  private buildRecent(): void {
    this.recent = this.ss.recent$.value
      .map(k => ALL_APPS.find(a => a.key === k))
      .filter((a): a is MenuApp => !!a)
      .map(a => ({ app: a, link: appLanding(a, this.access) }))
      .filter(x => !!x.link)
      .slice(0, 3)
      .map(x => ({ key: x.app.key, label: i18nT(this.cp.text(x.app.label)), link: this.landing(x.app, x.link as string), suite: suiteOfApp(x.app.key) }))
      .filter(x => !x.suite || this.ss.isActive(x.suite));
    this.cd.markForCheck();
  }
}
