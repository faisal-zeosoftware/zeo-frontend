import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ZAppsStartComponent } from '../shared-ui/z-apps-start.component';   // v1.106.13
import { wizardAppOf } from '../shared-ui/z-app-wizard.component';
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { ZPeriodBarComponent, ZPeriodPick } from '../shared-ui/z-period-bar.component';   // v1.22.0
import { Subscription, filter } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { ZAppTitleComponent, ZModuleMenuComponent } from '../shared-ui/z-module-menu.component';
import { ZA_APPS, ZaApiService, ZaClient, appOf, base, day, when } from './za-api.service';
import { zConfirm } from '../shared-ui/z-confirm';
import { ZListService } from '../shared-ui/z-list.service';
import { ZSuiteService } from '../shared-ui/z-suite.service';   // v1.75.0 the menu follows Settings › Features
import { dashboardsAllowed, menuRefusal } from '../shared-ui/menu-rights.guard';
import { SUITE_OF_APP } from '../shared-ui/menu-config';   // v1.105.4
import { firstValueFrom } from 'rxjs';   // v1.73.6   // v1.62.10 (item 180) new-design confirm window

/** Frame of a kit app (CRM / Property / Maintenance): module menu (shared-ui/menu-config.ts) and the page.
 *  Until the app is activated every page goes to its activation step. v1.18.0 */
@Component({
  selector: 'app-za-shell',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, RouterModule, MatIconModule, MatSidenavModule, ZModuleMenuComponent, ZAppTitleComponent],
  styleUrls: ['../project-options/project-options.component.css'],
  template: `
<div class="sub-sidebar clickOutside">
  <mat-sidenav-container class="sub-sidenav-container">
    <mat-sidenav class="sub-sidenav hide-scrollbar" [opened]="isMobile ? isMenuOpen : true" [mode]="isMobile ? 'over' : 'side'" (closedStart)="isMenuOpen = false">
      <div class="wrapper">
        <div class="sidebar-top">
          <span class="sub-sidebar-title" *ngIf="isMenuOpen"><z-app-title [fallback]="title"></z-app-title></span>
          <button type="button" class="btn-collapse" (click)="isMenuOpen = !isMenuOpen" aria-label="Toggle Navigation"><mat-icon>{{ isMenuOpen ? 'chevron_left' : 'menu' }}</mat-icon></button>
        </div>
        <nav class="sidebar hide-scrollbar" [class.menu-open]="isMenuOpen" [class.menu-close]="!isMenuOpen">
          <z-module-menu [open]="isMenuOpen" (picked)="closeOnMobile()"></z-module-menu>
        </nav>
      </div>
    </mat-sidenav>
    <main class="sub-content-area">
      <button type="button" class="mobile-submenu-fab" *ngIf="isMobile && !isMenuOpen" (click)="isMenuOpen = true" aria-label="Open submenu"><mat-icon>menu</mat-icon></button>
      <router-outlet></router-outlet>
    </main>
  </mat-sidenav-container>
</div>`,
})
export class ZaShellComponent implements OnDestroy {
  private sub: Subscription;
  title = '';
  constructor(private za: ZaApiService, private router: Router) {
    this.sub = this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.check());
    this.check();
  }

  private async check(): Promise<void> {
    const app = appOf(this.router.url);
    this.title = ZA_APPS[app]?.title || '';
    if (this.router.url.includes('/activate')) return;
    try {
      const i = await this.za.for(app).info();
      if (i && i.activated === false) this.router.navigate([base(app), 'activate']);
    } catch { /* the page shows its own error */ }
  }

  ngOnDestroy(): void { this.sub.unsubscribe(); }
  isMobile = window.innerWidth <= 991.98;
  isMenuOpen = window.innerWidth > 991.98;
  @HostListener('window:resize')
  onResize(): void {
    const was = this.isMobile;
    this.isMobile = window.innerWidth <= 991.98;
    if (was && !this.isMobile) this.isMenuOpen = true;
    if (!was && this.isMobile) this.isMenuOpen = false;
  }
  closeOnMobile(): void { if (this.isMobile) this.isMenuOpen = false; }
}

/** Activation: the industry comes from the company master; the manager is asked whether to change it for this app only. */
@Component({
  selector: 'app-za-activate',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">{{ a && !a.can_activate && !a.activated ? a.title : 'Activate ' + (a?.title || '') }}</h1>
    <p class="ex-desc" *ngIf="!a || a.can_activate || a.activated">{{ a?.title }} fills its lists (stages, types, charges, checklists …) from an industry pack. What it adds is marked "to review" until a manager confirms it.</p>
  </div></div></div>
  <div class="com_list mt-4" *ngIf="a">
    <p class="hs-note err" *ngIf="msg">{{ msg }}</p>
    <ng-container *ngIf="a.activated">
      <div class="hs-note ok">{{ a.title }} is active – industry <b>{{ a.industry_label }}</b>{{ a.activated_by ? ', activated by ' + a.activated_by : '' }}.</div>
      <button type="button" class="ex-btn primary" (click)="go(['home'])">Open {{ a.title }}</button>
    </ng-container>
    <div class="hs-note info" *ngIf="!a.activated && !a.can_activate">{{ a.title }} is not activated in this company yet. The {{ a.title }} manager or an administrator activates it and chooses its industry.</div>
    <ng-container *ngIf="!a.activated && a.can_activate">
      <div class="hs-card" style="max-width:860px">
        <h3>Industry for {{ a.title }}</h3>
        <p style="font-size:14px;margin:6px 0 4px">Company industry (company master): <b>{{ a.company_industry_label || 'not set' }}</b></p>
        <p style="font-size:14px;margin:0 0 12px">{{ a.title }} will use the <b>{{ label(a.suggested) }}</b> pack{{ a.suggested === 'general' ? ' – no industry-specific setup for this industry' : '' }}.</p>
        <ng-container *ngIf="!changing">
          <p style="font-size:15px;font-weight:600;margin:14px 0 10px">Do you want to change the industry for {{ a.title }}?</p>
          <div class="hs-acts">
            <button type="button" class="ex-btn primary" [disabled]="busy" (click)="activate(a.suggested)">No – use {{ label(a.suggested) }}</button>
            <button type="button" class="ex-btn" (click)="changing = true; pick = a.suggested">Yes, change it</button>
          </div>
        </ng-container>
      </div>
      <ng-container *ngIf="changing">
        <div class="hs-section">Choose the industry for {{ a.title }} only (the company master does not change)</div>
        <div class="za-grid2">
          <div class="za-pack" *ngFor="let p of a.packs" [class.on]="pick === p.code" (click)="pick = p.code" role="radio" [attr.aria-checked]="pick === p.code" tabindex="0" (keyup.enter)="pick = p.code">
            <b>{{ p.label }}{{ p.code === a.suggested ? ' · company industry' : '' }}</b><div class="hs-muted">{{ p.description }}</div>
            <ul><li *ngFor="let h of p.highlights">{{ h }}</li></ul></div>
        </div>
        <div class="hs-acts" style="margin-top:14px">
          <button type="button" class="ex-btn primary" [disabled]="busy || !pick" (click)="activate(pick)">Activate {{ a.title }} with {{ label(pick) }}</button>
          <button type="button" class="ex-btn" (click)="changing = false">Back</button>
        </div>
      </ng-container>
      <p class="hs-muted" style="margin-top:14px">Later you can add another pack in Setup › Industry pack; nothing you changed is overwritten.</p>
    </ng-container>
  </div>
</div></div>`,
})
export class ZaActivateComponent implements OnInit {
  app = '';
  api!: ZaClient;
  a: any = null;
  changing = false;
  pick = '';
  busy = false;
  msg = '';
  constructor(private za: ZaApiService, private router: Router) {}
  async ngOnInit(): Promise<void> {
    this.app = appOf(this.router.url);
    this.api = this.za.for(this.app);
    try { this.a = await this.api.get('activate/'); } catch (e) { this.msg = ZaApiService.error(e); }
  }
  label(code: string): string { return this.a?.packs?.find((p: any) => p.code === code)?.label || 'General'; }
  go(p: any[]): void { this.router.navigate([base(this.app), ...p]); }
  async activate(code: string): Promise<void> {
    if (!(await zConfirm(`Activate ${this.a.title} with the ${this.label(code)} pack?`))) return;
    this.busy = true; this.msg = '';
    try {
      this.a = await this.api.post('activate/', { industry: code });
      this.api.clear();
      this.router.navigate([base(this.app), 'setup', 'pack']);
    } catch (e) { this.msg = ZaApiService.error(e); }
    this.busy = false;
  }
}

/** Home of a kit app: figures, charts and lists from the app's dashboard, and "my work".
 *  v1.73.6: the same look as Reports › Dashboards – a themed banner with "View dashboard", coloured KPI tiles (the first four),
 *  icon tiles, gradient bars with their share, list rows with a coloured initial; every figure still opens its records. */
const ZH_STYLES = `
  .zh2 { padding: 18px 22px 28px; max-width: 1360px; }
  .zh2-hero { border-radius: 20px; padding: 22px 26px; color: #fff; display: flex; gap: 16px; align-items: center; justify-content: space-between; flex-wrap: wrap; position: relative; overflow: hidden; box-shadow: 0 12px 30px rgba(43,26,110,.22); }
  .zh2-hero:before { content: ''; position: absolute; right: -80px; top: -120px; width: 320px; height: 320px; border-radius: 50%; background: rgba(255,255,255,.10); }
  .zh2-hero:after { content: ''; position: absolute; right: 200px; bottom: -150px; width: 240px; height: 240px; border-radius: 50%; background: rgba(255,255,255,.07); }
  .zh2-hero > * { position: relative; z-index: 1; }
  .zh2-hl { display: flex; align-items: center; gap: 16px; }
  .zh2-logo { width: 54px; height: 54px; border-radius: 16px; background: rgba(255,255,255,.18); display: flex; align-items: center; justify-content: center; }
  .zh2-logo mat-icon { font-size: 30px; width: 30px; height: 30px; color: #fff; }
  .zh2-hero h1 { margin: 0; font-size: 26px; font-weight: 700; color: #fff; letter-spacing: -.01em; }
  .zh2-hero p { margin: 4px 0 0; font-size: 13px; opacity: .88; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .zh2-chip { background: rgba(255,255,255,.16); border-radius: 999px; padding: 2px 10px; font-size: 12px; }
  .zh2-chip.off { opacity: .55; }
  .zh2-act { display: flex; gap: 8px; flex-wrap: wrap; }
  .zh2-btn { display: inline-flex; align-items: center; gap: 6px; border-radius: 10px; padding: 9px 14px; font-weight: 600; font-size: 13px; cursor: pointer; background: rgba(255,255,255,.14); color: #fff; border: 1px solid rgba(255,255,255,.3); }
  .zh2-btn.solid { background: #fff; color: #1B1640; border-color: #fff; }
  .zh2-btn mat-icon { font-size: 18px; width: 18px; height: 18px; }
  .zh2-bar { background: #fff; border-radius: 14px; padding: 8px 14px; margin: 14px 0 16px; box-shadow: 0 1px 2px rgba(27,22,64,.06), 0 6px 18px rgba(27,22,64,.05); }
  .zh2-kpis { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
  .zh2-k { position: relative; overflow: hidden; background: #fff; border-radius: 16px; padding: 14px 16px; min-height: 104px; box-shadow: 0 1px 2px rgba(27,22,64,.06), 0 8px 22px rgba(27,22,64,.06); transition: transform .15s ease, box-shadow .15s ease; display: flex; flex-direction: column; }
  .zh2-k.link { cursor: pointer; } .zh2-k.link:hover { transform: translateY(-2px); box-shadow: 0 2px 4px rgba(27,22,64,.08), 0 14px 30px rgba(27,22,64,.10); }
  .zh2-k .top { display: flex; align-items: center; gap: 8px; font-size: 12.5px; color: #4A4F66; font-weight: 600; }
  .zh2-k .ic { width: 28px; height: 28px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; flex: none; }
  .zh2-k .ic mat-icon { font-size: 17px; width: 17px; height: 17px; opacity: 1 !important; color: inherit !important; }
  .zh2-k .v { font-size: 28px; font-weight: 700; color: #1B1640; margin: 8px 0 2px; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
  .zh2-k .h { font-size: 11.5px; color: #8A90A2; }
  .zh2-k .go { position: absolute; right: 10px; bottom: 8px; font-size: 18px; width: 18px; height: 18px; color: #C9CCE0; }
  .zh2-k.bad .v { color: #C2334F; } .zh2-k.ok .v { color: #1E8E50; }
  .zh2-k.bad { box-shadow: inset 3px 0 0 #E3567A, 0 1px 2px rgba(27,22,64,.06), 0 8px 22px rgba(27,22,64,.06); }
  .zh2-k.fill { color: #fff; } .zh2-k.fill .top, .zh2-k.fill .h { color: rgba(255,255,255,.88); } .zh2-k.fill .v { color: #fff !important; font-size: 32px; }
  .zh2-k.fill .ic { background: rgba(255,255,255,.2) !important; color: #fff !important; } .zh2-k.fill .go { color: rgba(255,255,255,.7); }
  .zh2-k.fill:before { content: ''; position: absolute; right: -30px; top: -34px; width: 120px; height: 120px; border-radius: 50%; background: rgba(255,255,255,.13); }
  .zh2-filt { display: flex; flex-wrap: wrap; gap: 10px; margin: 10px 0 4px; }
  .zh2-filt label { display: flex; flex-direction: column; font-size: 12px; color: #5b5a72; gap: 3px; min-width: 160px; }
  .zh2-filt select { border: 1px solid #dcdbe8; border-radius: 10px; padding: 6px 10px; background: #fff; font-size: 13px; max-width: 280px; }
  .zh2-kpis.sm .zh2-k { min-height: 82px; }
  .zh2-tc { margin-top: 18px; }
  .zh2-tw { overflow-x: auto; }
  .zh2-t { width: 100%; border-collapse: collapse; font-size: 13px; }
  .zh2-t th { text-align: left; font-weight: 600; color: #5b5a72; border-bottom: 1px solid #ecebf3; padding: 7px 8px; white-space: nowrap; }
  .zh2-t td { border-bottom: 1px solid #f3f2f8; padding: 7px 8px; }
  .zh2-t .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .zh2-t tr.link { cursor: pointer; } .zh2-t tr.link:hover td { background: #f7f6fc; }
  .zh2-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 16px; margin-top: 18px; }
  .zh2-c { background: #fff; border-radius: 16px; padding: 16px 18px; box-shadow: 0 1px 2px rgba(27,22,64,.06), 0 8px 24px rgba(27,22,64,.06); }
  .zh2-c h3 { margin: 0 0 12px; font-size: 14px; font-weight: 600; color: #1B1640; display: flex; align-items: center; gap: 8px; }
  .zh2-c h3 .ic { width: 28px; height: 28px; border-radius: 9px; display: inline-flex; align-items: center; justify-content: center; }
  .zh2-c h3 .ic mat-icon { font-size: 17px; width: 17px; height: 17px; opacity: 1 !important; color: inherit !important; }
  .zh2-b { display: grid; grid-template-columns: 1fr auto; gap: 3px 10px; font-size: 12.5px; margin-bottom: 10px; }
  .zh2-b span { color: #3A3F55; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .zh2-b b { color: #1B1640; font-variant-numeric: tabular-nums; }
  .zh2-b small { color: #8A90A2; font-weight: 500; margin-left: 4px; }
  .zh2-b .t { grid-column: 1 / -1; height: 8px; border-radius: 99px; background: #F0F1F6; overflow: hidden; } .zh2-b .t i { display: block; height: 100%; border-radius: 99px; }
  .zh2-r { display: flex; align-items: center; gap: 10px; padding: 8px 6px; border-radius: 10px; cursor: pointer; }
  .zh2-r:hover { background: #F6F3FF; }
  .zh2-r .av { width: 32px; height: 32px; border-radius: 10px; flex: none; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 13px; }
  .zh2-r .tx { flex: 1; min-width: 0; } .zh2-r .tx div { font-size: 13px; color: #1B1640; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .zh2-r .tx small { font-size: 11.5px; color: #8A90A2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; }
  .zh2-r .bd { font-size: 11.5px; font-weight: 600; padding: 3px 9px; border-radius: 999px; background: #F1EDFF; color: #5B3BF0; white-space: nowrap; }
  .zh2-empty { font-size: 12.5px; color: #8A90A2; padding: 6px; display: flex; align-items: center; gap: 6px; } .zh2-empty mat-icon { font-size: 18px; width: 18px; height: 18px; color: #2EAD6B; }
  .zh2-sec { font-size: 11.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #8A90A2; margin: 22px 0 -4px; }
`;
const ZH_THEMES: Record<string, { hero: string; kpi: string[]; pal: string[] }> = {
  ocean: { hero: 'linear-gradient(120deg,#062A4D 0%,#0B5FA5 55%,#2FB5E8 100%)', kpi: ['#1C5FC4,#4FA0F5', '#0B7F80,#28C2B5', '#4B2FD6,#8B6CFF', '#D9821A,#F6B955'], pal: ['#2F80ED', '#12A4A0', '#6D4AFF', '#F2A33A', '#E3567A', '#2EAD6B', '#56CCF2', '#5B6478'] },
  sunset: { hero: 'linear-gradient(120deg,#5A1430 0%,#C2334F 50%,#F6B955 100%)', kpi: ['#C2334F,#F07A96', '#D9821A,#F6B955', '#4B2FD6,#8B6CFF', '#0B7F80,#28C2B5'], pal: ['#E3567A', '#F2A33A', '#8E6CEF', '#12A4A0', '#2F80ED', '#2EAD6B', '#5B6478', '#6D4AFF'] },
  emerald: { hero: 'linear-gradient(120deg,#063D33 0%,#0E7A62 55%,#3CCB8F 100%)', kpi: ['#1E8E50,#46C98A', '#0B7F80,#28C2B5', '#1C5FC4,#4FA0F5', '#D9821A,#F6B955'], pal: ['#2EAD6B', '#12A4A0', '#2F80ED', '#F2A33A', '#8E6CEF', '#E3567A', '#5B6478', '#6D4AFF'] },
  aurora: { hero: 'linear-gradient(120deg,#22155E 0%,#5B3BF0 55%,#B76CF0 100%)', kpi: ['#4B2FD6,#8B6CFF', '#0B7F80,#28C2B5', '#1C5FC4,#4FA0F5', '#D9821A,#F6B955'], pal: ['#6D4AFF', '#12A4A0', '#2F80ED', '#F2A33A', '#E3567A', '#2EAD6B', '#8E6CEF', '#5B6478'] },
};
const ZH_APP_THEME: Record<string, string> = { 'zeo-crm': 'ocean', 'zeo-property': 'sunset', 'zeo-maintenance': 'ocean', 'zeo-assets': 'emerald', 'zeo-people': 'aurora', 'zeo-hr': 'aurora', 'zeo-inventory': 'emerald', 'zeo-ledger': 'ocean', 'zeo-sales': 'sunset', 'zeo-purchase': 'emerald', 'zeo-manufacturing': 'ocean', 'zeo-garage': 'sunset', 'zeo-pos': 'emerald', 'zeo-job-costing': 'emerald' };
const ZH_ICONS: [RegExp, string][] = [[/lead/i, 'person_search'], [/pipeline|opportunit|won|sales|deal/i, 'trending_up'], [/quotation|offer/i, 'request_quote'], [/lost/i, 'trending_down'],
  [/contact|first contact|follow/i, 'call'], [/activit/i, 'event_note'], [/viewing/i, 'visibility'], [/complaint/i, 'report_problem'], [/enquir/i, 'help_center'],
  [/contract/i, 'description'], [/onboarding/i, 'rocket_launch'], [/churn|risk/i, 'warning'], [/conversation|message/i, 'forum'], [/campaign/i, 'campaign'], [/suggestion|ai/i, 'auto_awesome'],
  [/target/i, 'flag'], [/unit/i, 'apartment'], [/occupan/i, 'pie_chart'], [/lease/i, 'key'], [/reservation/i, 'event_available'], [/overdue|past|late/i, 'schedule'],
  [/cheque/i, 'payments'], [/billed|collect|refund|cost|value|book/i, 'payments'], [/listing/i, 'sell'], [/document/i, 'description'], [/waiting/i, 'hourglass_top'],
  [/meter/i, 'speed'], [/work order|job/i, 'build'], [/inspection/i, 'fact_check'], [/asset/i, 'inventory_2'], [/check(ed)? out|return/i, 'assignment_return'],
  [/maintenance/i, 'handyman'], [/stolen|lost/i, 'report'], [/count/i, 'checklist'], [/part/i, 'settings'], [/ticket/i, 'support_agent'], [/request/i, 'inbox'],
  [/construction/i, 'construction'], [/closed|done|resolved/i, 'task_alt'], [/approv/i, 'approval']];

@Component({
  selector: 'app-za-home',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, ZPeriodBarComponent, MatIconModule, ZAppsStartComponent],
  styleUrls: ['../expense/expense.css', './za.css'],
  styles: [ZH_STYLES],
  template: `
<div class="zh2" data-app-home>
  <div class="zh2-hero" [style.background]="th.hero">
    <div class="zh2-hl"><div class="zh2-logo"><mat-icon>{{ appIcon }}</mat-icon></div>
      <div><h1>{{ info?.title }}</h1>
        <p><span>{{ info?.industry_label }}</span><span *ngFor="let l of info?.links" class="zh2-chip" [class.off]="!l.working" [title]="l.what">{{ l.title }} · {{ l.working ? 'linked' : !l.installed ? 'not installed' : !l.activated ? 'not activated' : 'off' }}</span></p></div></div>
    <div class="zh2-act">
      <button type="button" class="zh2-btn" *ngIf="info?.to_review && info?.can_setup" (click)="go(['setup', 'pack'])"><mat-icon>fact_check</mat-icon>{{ info.to_review }} pack item(s) to review</button>
      <button type="button" class="zh2-btn solid" *ngIf="dashId" (click)="openDash()" data-view-dashboard><mat-icon>insights</mat-icon>View dashboard</button></div>
  </div>
  <z-apps-start [app]="wizApp"></z-apps-start>   <!-- v1.106.13 Get started: this app's set-up (and the apps it needs first) -->
  <!-- v1.22.0: period presets and branch, like the HRMS dashboards; figures open their records for the same period -->
  <div class="zh2-bar" *ngIf="app"><z-period-bar [name]="app" (changed)="period($event)"></z-period-bar></div>
  <div class="zh2-filt" *ngIf="dash?.filters?.length" data-home-filters>
    <label *ngFor="let f of dash.filters">{{ f.label }}<select [value]="fv[f.name] ?? f.value" (change)="filter(f.name, $any($event.target).value)">
      <option *ngFor="let o of f.options" [value]="o.value" [selected]="(fv[f.name] ?? f.value) == o.value">{{ o.label }}</option></select></label></div>
  <p class="hs-note err" *ngIf="msg">{{ msg }}</p>
  <div class="zh2-kpis" *ngIf="dash" data-kpis>
    <div class="zh2-k" *ngFor="let c of dash.cards; let i = index" [ngClass]="[c.tone || '', i < 4 ? 'fill' : '']" [class.link]="c.link" [style.background]="i < 4 ? kbg(i) : null"
         (click)="c.link && link(c.link)" [attr.title]="c.link ? 'Open the records' : null" [attr.data-kpi]="c.label">
      <div class="top"><span class="ic" [style.background]="pal(i) + '1A'" [style.color]="pal(i)"><mat-icon>{{ icon(c.label) }}</mat-icon></span>{{ c.label }}</div>
      <div class="v">{{ c.value }}</div><div class="h" *ngIf="c.hint">{{ c.hint }}</div>
      <mat-icon class="go" *ngIf="c.link">chevron_right</mat-icon></div>
  </div>
  <!-- v1.99.0 more figures in groups and tables (apps that send them, e.g. Job Costing) -->
  <div class="zh2-gp" *ngFor="let g of dash?.groups; let gi = index" data-home-group><div class="zh2-sec">{{ g.title }}</div>
    <div class="zh2-kpis sm"><div class="zh2-k" *ngFor="let c of g.cards; let i = index" [ngClass]="c.tone || ''" [class.link]="c.link" (click)="c.link && link(c.link)" [attr.data-kpi]="c.label">
      <div class="top"><span class="ic" [style.background]="pal(i + gi) + '1A'" [style.color]="pal(i + gi)"><mat-icon>{{ icon(c.label) }}</mat-icon></span>{{ c.label }}</div>
      <div class="v">{{ c.value }}</div><div class="h" *ngIf="c.hint">{{ c.hint }}</div></div></div></div>
  <div class="zh2-c zh2-tc" *ngFor="let t of dash?.tables" data-home-table><h3><span class="ic" [style.background]="pal(1) + '1A'" [style.color]="pal(1)"><mat-icon>table_chart</mat-icon></span>{{ t.label }}</h3>
    <div class="zh2-tw"><table class="zh2-t"><thead><tr><th *ngFor="let col of t.columns" [class.num]="col.type === 'number'">{{ col.label }}</th></tr></thead>
      <tbody><tr *ngFor="let r of t.rows" [class.link]="t.link_key && r[t.link_key]" (click)="t.link_key && r[t.link_key] && link(r[t.link_key])">
        <td *ngFor="let col of t.columns" [class.num]="col.type === 'number'">{{ col.type === 'number' ? num(r[col.key], t.rows, col.key) : r[col.key] }}</td></tr></tbody></table>
      <p class="zh2-empty" *ngIf="!t.rows?.length">Nothing yet.</p></div></div>
  <div class="zh2-grid" *ngIf="dash">
    <div class="zh2-c" *ngFor="let b of dash.bars; let bi = index" data-home-bars><h3><span class="ic" [style.background]="pal(bi) + '1A'" [style.color]="pal(bi)"><mat-icon>bar_chart</mat-icon></span>{{ b.title }}</h3>
      <div class="zh2-b" *ngFor="let it of b.items; let k = index"><span [title]="it.label">{{ it.label }}</span><b>{{ barValue(it.value, b.money) }}<small>{{ share(it.value, b.items) }}</small></b>
        <div class="t"><i [style.width.%]="pct(it.value, b.items)" [style.background]="'linear-gradient(90deg,' + pal(k) + 'AA,' + pal(k) + ')'"></i></div></div>
      <p class="zh2-empty" *ngIf="!b.items?.length">Nothing yet.</p></div>
    <div class="zh2-c" *ngFor="let l of dash.lists; let li = index" data-home-list><h3><span class="ic" [style.background]="pal(li + 2) + '1A'" [style.color]="pal(li + 2)"><mat-icon>{{ icon(l.title) }}</mat-icon></span>{{ l.title }}</h3>
      <div class="zh2-r" *ngFor="let r of l.rows; let k = index" (click)="rec(l.kind, r.id)"><span class="av" [style.background]="pal(k)">{{ initial(r.title) }}</span>
        <div class="tx"><div>{{ r.title }}</div><small>{{ r.sub }}</small></div><span class="bd" *ngIf="badge(r.badge)">{{ badge(r.badge) }}</span></div>
      <p class="zh2-empty" *ngIf="!l.rows.length"><mat-icon>check_circle</mat-icon>Nothing waiting.</p></div>
  </div>
  <div class="zh2-sec" *ngIf="mine?.length">My work</div>
  <div class="zh2-grid" *ngIf="mine?.length">
    <div class="zh2-c" *ngFor="let l of mine; let li = index" data-home-mine><h3><span class="ic" [style.background]="pal(li + 4) + '1A'" [style.color]="pal(li + 4)"><mat-icon>{{ icon(l.title) }}</mat-icon></span>{{ l.title }}</h3>
      <div class="zh2-r" *ngFor="let r of l.rows; let k = index" (click)="rec(l.kind, r.id)"><span class="av" [style.background]="pal(k + 3)">{{ initial(r.title) }}</span>
        <div class="tx"><div>{{ r.title }}</div><small>{{ r.sub }}</small></div><span class="bd" *ngIf="badge(r.badge)">{{ badge(r.badge) }}</span></div>
      <p class="zh2-empty" *ngIf="!l.rows.length"><mat-icon>check_circle</mat-icon>Nothing waiting.</p></div>
  </div>
</div>`,
})
export class ZaHomeComponent implements OnInit {
  app = '';
  api!: ZaClient;
  info: any = null;
  dash: any = null;
  mine: any[] = [];
  msg = '';
  dashId: number | null = null;   // v1.73.6 the app's default dashboard
  th = ZH_THEMES['aurora'];
  appIcon = 'apps';
  wizApp = '';   // v1.106.13 the app's set-up key (accounting, sales …) for Get started
  constructor(private za: ZaApiService, private router: Router, private zlist: ZListService) { this.wizApp = wizardAppOf(this.router.url) || 'none'; }
  async ngOnInit(): Promise<void> {
    this.app = appOf(this.router.url);
    this.api = this.za.for(this.app);
    this.th = ZH_THEMES[ZH_APP_THEME[this.app] || 'aurora'];
    this.appIcon = (ZA_APPS as any)[this.app]?.icon || 'apps';
    try {
      this.info = await this.api.info(true);
      this.mine = await this.api.get('my/');
    } catch (e) { this.msg = ZaApiService.error(e); }
    try {   // only when the person may open Reports › Dashboards and may run cards of it
      const suite = SUITE_OF_APP[this.app];   // v1.105.4 the app's own Reports › Dashboards (an accountant has no HR reports)
      const acc: any = suite ? await firstValueFrom(this.zlist.permissions()).catch(() => null) : null;
      const ok = (suite && acc && !menuRefusal('/main-sidebar/report-options/dashboards/' + suite, acc)) || await dashboardsAllowed(this.zlist);
      const d: any = ok ? await this.za.for('insights').get(`dashboards/for-app/${this.app.replace(/^zeo-/, '')}/`) : null;
      this.dashId = d?.id || null;
    } catch { this.dashId = null; }
  }
  pick: ZPeriodPick | null = null;
  async period(p: ZPeriodPick): Promise<void> {
    this.pick = p;
    try { this.dash = await this.api.get('dashboard/', { from: p.from, to: p.to, branch: p.branch || '', ...this.fv }); } catch (e) { this.msg = ZaApiService.error(e); }
  }
  fv: { [k: string]: string } = {};   // v1.99.0 the dashboard's own filters (job, customer, status …)
  filter(name: string, v: string): void { this.fv = { ...this.fv, [name]: v }; if (this.pick) this.period(this.pick); }
  /** a figure of a dashboard table: counts (a column of small whole numbers) as they are, amounts with 2 decimals */
  num(v: any, rows: any[] = [], key = ''): string {
    const n = +v;
    if (v === null || v === undefined || v === '') return '';
    if (isNaN(n)) return String(v);
    const counts = rows.every(r => { const x = +r[key]; return isNaN(x) || (Number.isInteger(x) && Math.abs(x) < 1000); });
    return n.toLocaleString('en-US', { minimumFractionDigits: counts ? 0 : 2, maximumFractionDigits: 2 });
  }
  badge(b: any): string { return typeof b === 'string' && /^\d{4}-\d{2}-\d{2}/.test(b) ? (b.length > 10 ? when(b) : day(b)) : (b ?? ''); }
  pct(v: number, items: any[]): number { const m = Math.max(1, ...items.map(i => +i.value || 0)); return Math.max(2, Math.round(100 * (+v || 0) / m)); }
  /** v1.105.3 a bar's figure: thousands separators; an amount (b.money) with two decimals (the bank balances showed "-1606.5") */
  barValue(v: any, money?: boolean): string {
    if (typeof v !== 'number') { return v ?? ''; }
    return money ? v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  share(v: number, items: any[]): string { const t = items.reduce((a, i) => a + (+i.value || 0), 0); return t ? Math.round(100 * (+v || 0) / t) + '%' : ''; }
  pal(i: number): string { return this.th.pal[((i % this.th.pal.length) + this.th.pal.length) % this.th.pal.length]; }
  kbg(i: number): string { return `linear-gradient(135deg, ${this.th.kpi[i % this.th.kpi.length]})`; }
  icon(label: string): string { return (ZH_ICONS.find(([r]) => r.test(label || '')) || [null, 'insights'])[1] as string; }
  initial(t: string): string { const w = String(t || '').replace(/^[A-Z]{2,4}-\d+\s*/, '').trim(); return (w[0] || '•').toUpperCase(); }
  openDash(): void {   // v1.105.4 in the app (its Reports › Dashboards), not in HR's
    const suite = SUITE_OF_APP[this.app];
    this.router.navigate([suite ? '/main-sidebar/report-options/dashboards/' + suite : '/main-sidebar/report-options/dashboards'], { queryParams: { d: this.dashId } });
  }
  go(p: any[]): void { this.router.navigate([base(this.app), ...p]); }
  rec(kind: string, id: number): void { if (id) this.router.navigate([base(this.app), 'r', kind, id]); else this.router.navigate([base(this.app), 'r', kind]); }
  link(l: string): void {
    // v1.22.0: the dashboard branch goes with the figure to its list
    const b = this.pick?.branch ? (l.includes('?') ? '&' : '?') + 'branch=' + this.pick.branch : '';
    // v1.106.9 a card may open a report of the report centre (an address from the root, e.g. Profit this year → Profit and loss)
    this.router.navigateByUrl((l.startsWith('/') ? l : base(this.app) + '/' + l) + b);
  }
}

/** Setup of a kit app: industry pack and review, settings and wording, links with the other apps, roles. */
@Component({
  selector: 'app-za-setup',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">{{ info ? info.title + ' setup' : 'Setup' }}</h1><!-- v1.106.9 not " setup" while the app loads -->
    <p class="ex-desc">Industry {{ info?.industry_label }}{{ info?.industry_source === 'chosen' ? ' (chosen for this app)' : ' (company industry)' }}</p></div></div>
    <div class="hs-tabs2" style="margin-top:8px">
      <button type="button" *ngFor="let t of tabs" [class.on]="tab === t.k" (click)="setTab(t.k)">{{ t.l }}</button></div>
  </div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="msg">{{ msg }}</p><p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
    <ng-container *ngIf="tab === 'pack' && pack">
      <div class="hs-card" *ngIf="pack.to_review.length">
        <h3>To review ({{ pack.to_review.length }})</h3>
        <p class="hs-muted">These came from an industry pack. Confirm them, or switch off what you do not use. They can be changed in their lists.</p>
        <label class="za-check"><input type="checkbox" [checked]="sel.size === pack.to_review.length" (change)="all($any($event.target).checked)"> <b>All</b></label>
        <label class="za-check" *ngFor="let x of pack.to_review"><input type="checkbox" [checked]="sel.has(x.key + ':' + x.id)" (change)="tog(x)">
          <span class="hs-b">{{ x.label }}</span> {{ x.name }} <span class="hs-muted">{{ x.code }}</span></label>
        <div class="hs-acts" style="margin-top:8px"><button type="button" class="ex-btn primary" [disabled]="!sel.size" (click)="review('reviewed')">Confirm selected</button>
          <button type="button" class="ex-btn danger" [disabled]="!sel.size" (click)="review('off')">Switch selected off</button></div>
      </div>
      <div class="za-grid2">
        <div class="za-pack" *ngFor="let p of pack.packs" [class.on]="pack.installed.includes(p.code)">
          <b>{{ p.label }}</b> <span class="hs-b ok" *ngIf="p.code === pack.industry">Main industry pack</span><!-- v1.62.0 ui wording -->
          <span class="hs-b" *ngIf="pack.installed.includes(p.code) && p.code !== pack.industry">installed</span>
          <div class="hs-muted">{{ p.description }}</div><ul><li *ngFor="let h of p.highlights">{{ h }}</li></ul>
          <div class="hs-acts" style="margin-top:8px" *ngIf="pack.can_setup">
            <button type="button" class="ex-btn sm" *ngIf="!pack.installed.includes(p.code)" (click)="install(p.code, false)">Add this pack</button>
            <button type="button" class="ex-btn sm" *ngIf="p.code !== pack.industry" (click)="install(p.code, true)">Use as the main industry pack</button></div>
        </div>
      </div>
    </ng-container>
    <ng-container *ngIf="tab === 'features' && feats">
      <p class="hs-muted" style="max-width:820px">A new company starts with the standard features. Switch on what you need – its screens, fields and reports appear;
        switch it off and they are hidden again (the data is kept). A feature in use stays on.</p>
      <div class="hs-acts" style="margin:6px 0 10px" *ngIf="feats.can_change">
        <button type="button" class="ex-btn" (click)="featDo('all')" data-feat-all>Activate all</button>
        <button type="button" class="ex-btn" (click)="featDo('standard')" data-feat-standard>Back to standard</button>
        <select #ps (change)="featPreset(ps.value); ps.value = ''" data-feat-preset><option value="">Apply a preset…</option>
          <option *ngFor="let p of feats.presets" [value]="p.key">{{ p.label }}</option></select>
      </div>
      <div class="za-grid2">
        <div class="hs-card" *ngFor="let g of featGroups()"><h3>{{ g }}</h3>
          <div *ngFor="let f of featsOf(g)" class="za-feat" style="padding:6px 0;border-bottom:1px solid var(--hs-line, #e5e7eb)">
            <label class="ck"><input type="checkbox" [checked]="f.on" [disabled]="!feats.can_change || (f.on && f.used)" (change)="featSet(f.key, $any($event.target).checked)" [attr.data-feat]="f.key">
              <b>{{ f.label }}</b> <span class="hs-b ok" *ngIf="f.standard">standard</span> <span class="hs-b" *ngIf="f.used">in use ({{ f.used }})</span></label>
            <div class="hs-muted" style="font-size:12.5px;margin-left:24px">{{ f.help }}<span *ngIf="f.needs.length"> · Needs: {{ f.needs.join(', ') }}</span></div>
          </div>
        </div>
      </div>
    </ng-container>
    <ng-container *ngIf="tab === 'settings' && info">
      <div class="hs-card" style="max-width:760px">
        <div class="ex-form">
          <label class="ck wide"><input type="checkbox" [(ngModel)]="s.require_review"> Pack items can be used only after a manager reviewed them</label>
          <ng-container *ngFor="let f of info.settings_meta">
            <label class="ck" *ngIf="f.type === 'bool'"><input type="checkbox" [(ngModel)]="s[f.name]"> {{ f.label }}</label>
            <label *ngIf="f.type === 'choice'">{{ f.label }}<select [(ngModel)]="s[f.name]"><option *ngFor="let c of f.choices" [value]="c.value">{{ c.label }}</option></select></label>
            <label *ngIf="f.type === 'json'">{{ f.label }}<input [ngModel]="jsonText(s[f.name])" (ngModelChange)="s[f.name] = jsonParse($event, s[f.name])" [placeholder]="f.help || '90, 60, 30, 7'"></label>
            <label *ngIf="f.type === 'date'">{{ f.label }}<input type="date" [(ngModel)]="s[f.name]"></label>
            <label *ngIf="f.type === 'textarea'" class="wide">{{ f.label }}<textarea rows="3" [(ngModel)]="s[f.name]"></textarea></label>
            <label *ngIf="!['bool','choice','json','textarea','date'].includes(f.type)">{{ f.label }}<input [type]="f.type === 'int' || f.type === 'decimal' ? 'number' : 'text'" [(ngModel)]="s[f.name]" [step]="f.type === 'decimal' ? 'any' : null"></label>
          </ng-container>
          <label *ngIf="s.secret_set !== undefined">Provider API key (SMS / WhatsApp) <span class="hs-muted">{{ s.secret_set ? '· set – kept encrypted, enter again to change' : '· not set' }}</span>
            <input type="password" [(ngModel)]="s.secret" autocomplete="new-password" placeholder="Leave empty to keep"></label>   <!-- v1.40.0 -->
        </div>
        <h3 style="margin-top:16px">Wording</h3>
        <p class="hs-muted">Change what the screens call things, e.g. opportunity → Enquiry.</p>
        <div class="ex-form"><ng-container *ngFor="let t of termRows"><label>{{ t.k }}<input [(ngModel)]="t.v" placeholder="(standard)"></label></ng-container></div>
        <div class="hs-acts" style="margin-top:12px"><button type="button" class="ex-btn primary" [disabled]="!info.can_setup" (click)="saveSettings()">Save settings</button></div>
      </div>
    </ng-container>
    <ng-container *ngIf="tab === 'links' && info">
      <p class="hs-muted">{{ info.title }} works on its own. When another ZEO app below is installed and activated in this company, they work together; you can switch a link off here.</p>
      <div class="za-grid2">
        <div class="hs-card" *ngFor="let l of info.links"><h3>{{ l.title }}</h3>
          <p style="font-size:13px">{{ l.what }}</p>
          <p><span class="hs-b" [ngClass]="l.working ? 'ok' : 'wait'">{{ l.working ? 'Working' : !l.installed ? 'App not installed' : !l.activated ? 'App not activated' : 'Switched off' }}</span></p>
          <label class="ck" *ngIf="l.installed && info.can_setup"><input type="checkbox" [checked]="!l.off" (change)="link(l.app, $any($event.target).checked)"> Link on</label>
        </div>
      </div>
    </ng-container>
    <ng-container *ngIf="tab === 'roles' && info">
      <div class="hs-card" style="max-width:760px"><h3>Roles</h3>
        <p class="hs-muted">Give roles with the permission groups "{{ info.title }} – role" (Settings › Permission groups). Company administrators have every role.
          The groups are made with <code>python manage.py {{ cmd }} --roles</code>.</p>
        <table class="hs-table"><tr><th>Role</th><th>Permission code</th><th>You</th></tr>
          <tr *ngFor="let r of info.roles"><td>{{ r.label }}</td><td class="hs-code">{{ r.code }}</td><td>{{ info.rights[r.code] ? '✓' : '' }}</td></tr></table></div>
    </ng-container>
  </div>
</div></div>`,
})
export class ZaSetupComponent implements OnInit {
  app = '';
  api!: ZaClient;
  info: any = null;
  pack: any = null;
  tab = 'pack';
  tabs = [{ k: 'pack', l: 'Industry pack' }, { k: 'settings', l: 'Settings' }, { k: 'links', l: 'Links with other apps' }, { k: 'roles', l: 'Roles' }];
  feats: any = null;   // v1.75.0 Settings › Features
  s: any = {};
  termRows: { k: string; v: string }[] = [];
  sel = new Set<string>();
  msg = '';
  ok = '';
  constructor(private za: ZaApiService, private router: Router, private route: ActivatedRoute, private suite: ZSuiteService) {}

  get cmd(): string { return this.app.replace('-', '') + '_setup'; }

  async ngOnInit(): Promise<void> {
    this.app = appOf(this.router.url);
    this.api = this.za.for(this.app);
    this.tab = this.route.snapshot.paramMap.get('tab') || 'pack';
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.info = await this.api.info(true);
      this.s = { ...this.info.settings, require_review: this.info.require_review };
      const regs = await this.api.registers(true);
      const words = Array.from(new Set(regs.flatMap((r: any) => [r.label.toLowerCase(), r.plural.toLowerCase()])));
      this.termRows = words.map(k => ({ k, v: this.info.terms[k] || '' }));
      this.pack = await this.api.get('pack/');
      this.sel.clear();
      try {   // v1.75.0 apps with Settings › Features
        const f = await this.api.get('features/');
        if (f && f.features && f.features.length) {
          this.feats = f;
          if (!this.tabs.some(t => t.k === 'features')) { this.tabs.splice(1, 0, { k: 'features', l: 'Features' }); }
        }
      } catch { this.feats = null; }
    } catch (e) { this.msg = ZaApiService.error(e); }
  }

  featGroups(): string[] { return Array.from(new Set((this.feats?.features || []).map((f: any) => f.group))) as string[]; }
  featsOf(g: string): any[] { return (this.feats?.features || []).filter((f: any) => f.group === g); }
  private async featDone(r: any, what: string): Promise<void> { this.feats = r; this.ok = what; this.api.clear(); this.suite.loadActive(true); this.info = await this.api.info(true); this.s = { ...this.info.settings, require_review: this.info.require_review }; }
  async featSet(key: string, on: boolean): Promise<void> {
    this.msg = ''; this.ok = '';
    try { await this.featDone(await this.api.patch('features/', { [key]: on }), on ? 'Switched on – its screens are in the menu.' : 'Switched off.'); }
    catch (e) { this.msg = ZaApiService.error(e); this.feats = await this.api.get('features/'); }
  }
  async featDo(d: string): Promise<void> {
    if (!(await zConfirm(d === 'all' ? 'Switch every feature on?' : 'Back to standard: the features not in use are switched off (their data is kept).'))) return;
    try { await this.featDone(await this.api.post('features/', { do: d }), d === 'all' ? 'Every feature is on.' : 'Back to the standard features (and those in use).'); }
    catch (e) { this.msg = ZaApiService.error(e); }
  }
  async featPreset(k: string): Promise<void> {
    const p = (this.feats?.presets || []).find((x: any) => x.key === k);
    if (!p || !(await zConfirm(`${p.label}: switches on ${p.features.join(', ')}.`))) return;
    try { await this.featDone(await this.api.post('features/', { do: 'preset', preset: k }), `${p.label} applied.`); }
    catch (e) { this.msg = ZaApiService.error(e); }
  }
  jsonText(v: any): string {
    if (!Array.isArray(v)) { return v ? JSON.stringify(v) : ''; }
    return v.map((x: any) => Array.isArray(x) ? x.join(':') : x).join(', ');
  }
  jsonParse(t: string, old: any): any {
    const parts = t.split(/[ ,;]+/).filter(Boolean);
    if (parts.some(p => p.includes(':'))) { return parts.map(p => p.split(':').map(x => parseFloat(x))).filter(a => a.every(n => !isNaN(n))); }
    return parts.map(x => parseInt(x, 10)).filter(x => !isNaN(x));
  }

  setTab(t: string): void { this.tab = t; this.router.navigate([base(this.app), 'setup', t]); }
  all(on: boolean): void { this.sel = new Set(on ? this.pack.to_review.map((x: any) => x.key + ':' + x.id) : []); }
  tog(x: any): void { const k = x.key + ':' + x.id; this.sel.has(k) ? this.sel.delete(k) : this.sel.add(k); }
  nums(t: string): number[] { return t.split(/[ ,;]+/).map(x => parseInt(x, 10)).filter(x => !isNaN(x)); }

  async review(action: string): Promise<void> {
    const items = Array.from(this.sel).map(k => { const [key, id] = k.split(':'); return { key, id: Number(id) }; });
    try { const r = await this.api.post('pack/review/', { items, action }); this.ok = `${r.done} item(s) ${action === 'off' ? 'switched off' : 'confirmed'}.`; await this.load(); }
    catch (e) { this.msg = ZaApiService.error(e); }
  }

  async install(code: string, primary: boolean): Promise<void> {
    if (!(await zConfirm(primary ? 'Make this the industry of the app? Its items are added (nothing is overwritten).' : 'Add this pack? Its items are added as "to review".'))) return;
    try { const r = await this.api.post('pack/', { code, primary }); this.ok = 'Added: ' + (Object.entries(r.added || {}).map(([k, v]) => `${v} ${k}`).join(', ') || 'nothing new'); this.api.clear(); await this.load(); }
    catch (e) { this.msg = ZaApiService.error(e); }
  }

  async saveSettings(): Promise<void> {
    this.msg = ''; this.ok = '';
    const terms: any = {};
    this.termRows.filter(t => t.v.trim()).forEach(t => terms[t.k] = t.v.trim());
    try { await this.api.patch('app/', { ...this.s, terms }); this.ok = 'Settings saved.'; this.api.clear(); await this.load(); }
    catch (e) { this.msg = ZaApiService.error(e); }
  }

  async link(app: string, on: boolean): Promise<void> {
    try { await this.api.post('links/', { app, on }); this.api.clear(); this.ok = `Link ${on ? 'on' : 'off'}.`; await this.load(); }
    catch (e) { this.msg = ZaApiService.error(e); }
  }
}
