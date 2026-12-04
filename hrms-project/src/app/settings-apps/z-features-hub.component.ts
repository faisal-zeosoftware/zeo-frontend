/**
 * v1.106.13 (user request 3 Dec: "by default features basic for all … then user can activate … very user friendly") – Settings › Features:
 * the features of every active app in ONE place. A new company starts with the basics of each app; here an administrator switches on the
 * rest – one app at a time (tabs) or by searching every app at once. "Basics" goes back to the standard features (those in use stay on),
 * "Everything" switches every feature of the app on, and the app's presets switch on what a kind of business needs.
 * The apps' own Features pages (Accounting › Setup › Features …) and HR features stay; they read and save the same switches.
 * API: GET / PATCH {key: bool} / POST {do: all | standard | preset, preset} on <app>/api/features/ (HR: zeo-apps/api/features/hrms/).
 */
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { filter, firstValueFrom, take, timeout } from 'rxjs';
import { environment } from '../../environments/environment';
import { TPipe } from '../shared-ui/i18n.service';
import { ZSuiteService } from '../shared-ui/z-suite.service';
import { zConfirm } from '../shared-ui/z-confirm';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';

interface HubApp { suite: string; title: string; icon: string; path: string; }
/** the apps with features to switch, in the order of the app list (ERP first, HR last) */
const HUB_APPS: HubApp[] = [
  { suite: 'accounting', title: 'Accounting', icon: 'account_balance', path: 'zeo-ledger/api/features/' },
  { suite: 'sales', title: 'Sales', icon: 'sell', path: 'zeo-sales/api/features/' },
  { suite: 'purchase', title: 'Purchase', icon: 'shopping_bag', path: 'zeo-purchase/api/features/' },
  { suite: 'inventory', title: 'Inventory', icon: 'inventory_2', path: 'zeo-inventory/api/features/' },
  { suite: 'manufacturing', title: 'Manufacturing', icon: 'precision_manufacturing', path: 'zeo-manufacturing/api/features/' },
  { suite: 'pos', title: 'Point of sale', icon: 'point_of_sale', path: 'zeo-pos/api/features/' },
  { suite: 'garage', title: 'Garage', icon: 'car_repair', path: 'zeo-garage/api/features/' },
  { suite: 'jobcosting', title: 'Job costing', icon: 'request_quote', path: 'zeo-job-costing/api/features/' },
  { suite: 'hrms', title: 'HR and payroll', icon: 'groups', path: 'zeo-apps/api/features/hrms/' },
];

@Component({
  selector: 'app-z-features-hub',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TPipe],
  styles: [`
  .zfh { padding: 22px 26px 40px; max-width: 1280px; color: #1f2433; }
  .zfh h1 { font-size: 22px; margin: 0 0 4px; } .zfh > p { margin: 0 0 14px; color: #5d6670; max-width: 860px; line-height: 1.5; }
  .zfh-top { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin: 0 0 12px; }
  .zfh-search { flex: 1 1 280px; max-width: 420px; display: flex; align-items: center; gap: 6px; border: 1px solid #d5d9e2; border-radius: 10px; padding: 0 10px; background: #fff; }
  .zfh-search input { border: 0; outline: 0; flex: 1; height: 38px; font: inherit; } .zfh-search mat-icon { color: #6b7185; }
  .zfh-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 14px; }
  .zfh-tab { border: 1px solid #dfe2ea; background: #fff; border-radius: 999px; padding: 6px 12px; cursor: pointer; font: inherit; font-size: 13.5px;
    display: inline-flex; align-items: center; gap: 6px; color: #1f2433; }
  .zfh-tab mat-icon { font-size: 18px; width: 18px; height: 18px; color: #5b4fe0; }
  .zfh-tab small { color: #5d6670; } .zfh-tab.on { background: #5b4fe0; border-color: #5b4fe0; color: #fff; } .zfh-tab.on mat-icon, .zfh-tab.on small { color: #fff; }
  .zfh-acts { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin: 0 0 14px; }
  .zfh-btn { border: 1px solid #d5d9e2; background: #fff; border-radius: 8px; padding: 7px 14px; font: inherit; font-size: 13px; cursor: pointer; }
  .zfh-btn:disabled { opacity: .55; cursor: default; }
  .zfh-acts select { border: 1px solid #d5d9e2; border-radius: 8px; padding: 7px 10px; font: inherit; font-size: 13px; background: #fff; }
  .zfh-grp { margin: 18px 0 8px; font-size: 14px; font-weight: 600; color: #4b3fc4; }
  .zfh-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 10px; }
  .zfh-card { background: #fff; border: 1px solid #e3e6ea; border-radius: 12px; padding: 12px 14px; display: flex; gap: 12px; align-items: flex-start; }
  .zfh-card.on { border-color: #c9c3fb; background: #faf9ff; }
  .zfh-sw { flex: 0 0 auto; width: 40px; height: 22px; border-radius: 999px; background: #cfd4dc; position: relative; border: 0; cursor: pointer; margin-top: 2px; }
  .zfh-sw::after { content: ''; position: absolute; top: 3px; inset-inline-start: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: inset-inline-start .15s; }
  .zfh-sw.on { background: #5b4fe0; } .zfh-sw.on::after { inset-inline-start: 21px; }
  .zfh-sw:disabled { opacity: .6; cursor: default; } .zfh-sw:focus-visible { outline: 2px solid #5b4fe0; outline-offset: 2px; }
  .zfh-card b { display: block; font-size: 14px; } .zfh-card p { margin: 3px 0 0; color: #4a5260; font-size: 12.5px; line-height: 1.45; }
  .zfh-tag { display: inline-block; font-size: 11px; padding: 1px 7px; border-radius: 8px; background: #eef0f6; color: #4a5260; margin: 4px 4px 0 0; }
  .zfh-tag.basic { background: #e3f4ea; color: #1d6b37; } .zfh-tag.used { background: #fff4dc; color: #7a5200; }
  .zfh-app { font-size: 11.5px; color: #5b4fe0; font-weight: 600; }
  .zfh-msg { margin: 0 0 12px; padding: 8px 12px; border-radius: 8px; font-size: 13px; } .zfh-msg.ok { background: #e3f4ea; color: #1d6b37; } .zfh-msg.err { background: #fde8e6; color: #9b2c24; }
  .zfh-none { color: #5d6670; padding: 20px 0; }`],
  template: `
<div class="zfh" data-features-hub>
  <h1>{{ 'Features' | t }}</h1>
  <p>{{ 'Every app starts with its basic features. Switch on more when you need them – their screens, fields and reports appear; switch them off and they are hidden again (the data is kept). A feature in use stays on.' | t }}</p>
  <div class="zfh-top">
    <label class="zfh-search"><mat-icon aria-hidden="true">search</mat-icon>
      <input [(ngModel)]="q" [placeholder]="'Search the features of every app' | t" [attr.aria-label]="'Search the features of every app' | t" data-features-search></label>
  </div>
  <div class="zfh-tabs" role="tablist" *ngIf="!q">
    <button type="button" role="tab" class="zfh-tab" *ngFor="let a of apps" [class.on]="a.suite === cur" [attr.aria-selected]="a.suite === cur"
            (click)="pick(a.suite)" [attr.data-features-app]="a.suite">
      <mat-icon aria-hidden="true">{{ a.icon }}</mat-icon>{{ a.title | t }}<small>{{ countOn(a.suite) }}/{{ data[a.suite]?.features?.length || 0 }}</small></button>
  </div>
  <div class="zfh-msg" [ngClass]="err ? 'err' : 'ok'" *ngIf="msg" role="status">{{ msg }}</div>

  <ng-container *ngIf="!q && data[cur] as d">
    <div class="zfh-acts" *ngIf="d.can_change !== false">
      <button type="button" class="zfh-btn" (click)="act('standard')" [disabled]="busy" data-features-basics>{{ 'Basics only' | t }}</button>
      <button type="button" class="zfh-btn" (click)="act('all')" [disabled]="busy" data-features-all>{{ 'Everything' | t }}</button>
      <select #ps *ngIf="d.presets?.length" (change)="preset(ps.value); ps.value = ''" [disabled]="busy" data-features-preset [attr.aria-label]="'Switch on for a kind of business' | t">
        <option value="">{{ 'Switch on for a kind of business…' | t }}</option>
        <option *ngFor="let p of d.presets" [value]="p.key">{{ p.label }}</option></select>
    </div>
    <ng-container *ngFor="let g of groups(d.features)">
      <div class="zfh-grp">{{ g | t }}</div>
      <div class="zfh-grid">
        <ng-container *ngFor="let f of d.features"><ng-container *ngIf="f.group === g">
          <ng-container *ngTemplateOutlet="card; context: { f: f, a: cur, can: d.can_change !== false }"></ng-container></ng-container></ng-container>
      </div>
    </ng-container>
  </ng-container>

  <ng-container *ngIf="q">
    <div class="zfh-grid">
      <ng-container *ngFor="let h of hits()"><ng-container *ngTemplateOutlet="card; context: { f: h.f, a: h.a, can: data[h.a]?.can_change !== false, show: true }"></ng-container></ng-container>
    </div>
    <p class="zfh-none" *ngIf="!hits().length">{{ 'No feature matches "{0}".' | t:[q] }}</p>
  </ng-container>
  <p class="zfh-none" *ngIf="loaded && !apps.length">{{ 'None of the active apps has features to switch.' | t }}</p>
</div>

<ng-template #card let-f="f" let-a="a" let-can="can" let-show="show">
  <div class="zfh-card" [class.on]="f.on" [attr.data-feature]="a + '.' + f.key">
    <button type="button" class="zfh-sw" role="switch" [class.on]="f.on" [attr.aria-checked]="f.on" [attr.aria-label]="f.label"
            [disabled]="busy || !can || (f.on && f.used)" [title]="f.on && f.used ? ('In use – it stays on' | t) : ''" (click)="toggle(a, f)"></button>
    <div>
      <span class="zfh-app" *ngIf="show">{{ title(a) | t }}</span>
      <b>{{ f.label }}</b>
      <p>{{ f.help }}</p>
      <span class="zfh-tag basic" *ngIf="f.standard">{{ 'Basic' | t }}</span>
      <span class="zfh-tag used" *ngIf="f.used">{{ 'In use ({0})' | t:[f.used] }}</span>
      <span class="zfh-tag" *ngIf="f.who">{{ 'For: {0}' | t:[f.who] }}</span>
      <span class="zfh-tag" *ngIf="f.needs?.length">{{ 'Needs: {0}' | t:[f.needs.join(', ')] }}</span>
    </div>
  </div>
</ng-template>`,
})
export class ZFeaturesHubComponent implements OnInit {
  apps: HubApp[] = []; data: Record<string, any> = {}; cur = ''; q = ''; msg = ''; err = false; busy = false; loaded = false;
  constructor(private http: HttpClient, private cd: ChangeDetectorRef, private suites: ZSuiteService, private route: ActivatedRoute, private router: Router) {}

  private url(a: string): string {
    let s = '';
    try { s = localStorage.getItem('selectedSchema') || ''; } catch { /* storage blocked */ }
    const p = HUB_APPS.find(x => x.suite === a)!.path;
    return `${environment.apiBaseUrl}/${p}?schema=${encodeURIComponent(s)}`;
  }

  async ngOnInit(): Promise<void> {
    this.suites.loadActive();
    try { await firstValueFrom(this.suites.active$.pipe(filter(x => !!x), take(1), timeout(15000))); } catch { /* shown as none */ }
    const act = HUB_APPS.filter(a => this.suites.isActive(a.suite as any));
    await Promise.all(act.map(async a => {
      try { this.data[a.suite] = await firstValueFrom(this.http.get(this.url(a.suite))); } catch { /* the app's own page explains */ }
    }));
    this.apps = act.filter(a => this.data[a.suite]?.features?.length);
    const want = this.route.snapshot.queryParamMap.get('app') || '';
    this.cur = this.apps.find(a => a.suite === want)?.suite || this.apps[0]?.suite || '';
    this.loaded = true;
    this.cd.markForCheck();
  }

  title(a: string): string { return HUB_APPS.find(x => x.suite === a)?.title || a; }
  countOn(a: string): number { return (this.data[a]?.features || []).filter((f: any) => f.on).length; }
  groups(fs: any[]): string[] { return [...new Set((fs || []).map((f: any) => f.group || ''))]; }
  pick(a: string): void { this.cur = a; this.msg = ''; this.router.navigate([], { queryParams: { app: a }, replaceUrl: true }); }

  hits(): { a: string; f: any }[] {
    const w = this.q.trim().toLowerCase();
    if (!w) { return []; }
    const out: { a: string; f: any }[] = [];
    for (const a of this.apps) {
      for (const f of this.data[a.suite]?.features || []) {
        if (`${f.label} ${f.help} ${f.group} ${f.who || ''} ${a.title}`.toLowerCase().includes(w)) { out.push({ a: a.suite, f }); }
      }
    }
    return out;
  }

  private async run(a: string, call: Promise<any>, ok: string): Promise<void> {
    this.busy = true; this.msg = ''; this.err = false;
    try {
      const r: any = await call;
      this.data[a] = r?.features ? { ...this.data[a], ...r } : await firstValueFrom(this.http.get(this.url(a)));
      this.msg = ok;
      this.suites.loadActive(true);   // the menu follows
    } catch (e) {
      this.msg = httpErrorText(e); this.err = true;
      try { this.data[a] = await firstValueFrom(this.http.get(this.url(a))); } catch { /* keep */ }
    }
    this.busy = false; this.cd.markForCheck();
  }

  toggle(a: string, f: any): void {
    const on = !f.on;
    this.run(a, firstValueFrom(this.http.patch(this.url(a), { [f.key]: on })), on ? `${f.label}: on – its screens are in the menu.` : `${f.label}: off.`);
  }
  async act(d: 'all' | 'standard'): Promise<void> {
    const a = this.cur;
    const ask = d === 'all' ? `Switch every feature of ${this.title(a)} on?` : `Back to the basics of ${this.title(a)}? Features in use stay on.`;
    if (!(await zConfirm(ask))) { return; }
    this.run(a, firstValueFrom(this.http.post(this.url(a), { do: d })), d === 'all' ? 'Every feature is on.' : 'Back to the basics (and the features in use).');
  }
  preset(k: string): void {
    if (!k) { return; }
    const a = this.cur;
    const p = (this.data[a]?.presets || []).find((x: any) => x.key === k);
    this.run(a, firstValueFrom(this.http.post(this.url(a), { do: 'preset', preset: k })), `${p?.label || k}: switched on.`);
  }
}
