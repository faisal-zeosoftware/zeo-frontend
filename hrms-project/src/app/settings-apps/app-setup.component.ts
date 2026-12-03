// v1.67.6 (setup) item 5 – Settings › Apps › <app> › Setup: the required setup of Projects, CRM, Property, Maintenance,
// Asset Management, People and HSE (HR and Payroll keep the setup guide). Until it is complete the app's transactions wait
// (409 setup_required) – the administrator can allow them earlier, as in HR.
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule, Routes } from '@angular/router';
import { startWizard } from '../shared-ui/z-app-wizard.component';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { I18N_UI } from '../shared-ui/i18n.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { zConfirm } from '../shared-ui/z-confirm';

@Component({
  selector: 'app-app-setup',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, ...I18N_UI],
  styleUrls: ['../leave-policy/leave-policy.css', './settings-apps.css'],
  styles: [`
    .as-list { display: flex; flex-direction: column; gap: 10px; }
    .as-step { display: flex; gap: 12px; align-items: flex-start; background: #fff; border: 1px solid #e3e6ea; border-radius: 12px; padding: 12px 14px; }
    .as-no { width: 30px; height: 30px; border-radius: 50%; background: #eef0f2; color: #3c4450; display: flex; align-items: center; justify-content: center; font-weight: 600; flex: none; }
    .as-step.done .as-no { background: #e3f4ea; color: #1d6b37; } .as-step.skipped .as-no { background: #fff4dc; color: #7a5200; }
    .as-body { flex: 1; } .as-body b { display: block; color: #1f2433; } .as-body small { color: #5d6670; }
    /* v1.67.8 (fixes) item 8 */
    .as-body .as-note { display: block; margin-top: 6px; padding: 8px 10px; border-radius: 8px; background: #eef3fb; color: #1f4f8a; }
    .as-miss { margin-top: 8px; padding: 8px 12px; border-radius: 8px; background: #fff6e5; color: #6b4a00; font-size: 12.5px; }
    .as-miss b { color: #6b4a00 !important; font-size: 12.5px; } .as-miss ul { margin: 4px 0 0; padding-inline-start: 18px; } .as-miss li { margin: 2px 0; }
    .as-st { font-size: 12px; padding: 2px 8px; border-radius: 10px; background: #eef0f2; } .as-st.done { background: #e3f4ea; color: #1d6b37; }
    .as-st.skipped { background: #fff4dc; color: #7a5200; } .as-st.open { background: #fde8e6; color: #9b2c24; }
    .as-acts { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
    .as-bar { height: 8px; background: #eef0f2; border-radius: 4px; overflow: hidden; margin: 6px 0 14px; } .as-bar span { display: block; height: 100%; background: #5b4fe0; }
    .as-allow { display: flex; gap: 10px; align-items: center; background: #fff; border: 1px dashed #cfd5dc; border-radius: 12px; padding: 12px 14px; margin-top: 14px; }`],
  template: `
<div class="container sa-wrap" data-app-setup-page *ngIf="d">
  <div class="lp-head">
    <div>
      <h1 class="page-title">{{ 'Setup of {0}' | t:[d.title] }}</h1>
      <p class="lp-desc">{{ 'Finish these steps before the app is used for transactions. Steps marked "automatic" tick themselves when the data is there.' | t }}</p>
    </div>
    <a class="lp-btn" routerLink="/main-sidebar/settings/apps">{{ 'Back to Apps' | t }}</a>
  </div>
  <div class="lp-msg err" *ngIf="msg" role="alert">{{ msg }}</div>
  <div class="sa-core" *ngIf="!d.enforced" data-setup-complete><mat-icon aria-hidden="true">check_circle</mat-icon>
    <span>{{ 'This app is not waiting for its setup: it was in use already, or the setup is complete. The steps below stay as a checklist.' | t }}</span></div>
  <div class="sa-core" *ngIf="d.enforced && d.blocked" data-setup-blocked><mat-icon aria-hidden="true">pending_actions</mat-icon>
    <span>{{ 'Transactions of {0} wait until these steps are done: {1}.' | t:[d.title, (d.open || []).concat(d.first_titles || []).join(', ')] }}<!-- v1.106.9 gap 35: the linked apps it waits for --></span></div>
  <div class="sa-core" *ngIf="d.enforced && !d.blocked && d.allow"><mat-icon aria-hidden="true">lock_open</mat-icon>
    <span>{{ 'Transactions are allowed before the setup is finished (switched on by an administrator).' | t }}</span></div>
  <!-- v1.102.0 linked apps first -->
  <div class="sa-core" *ngIf="d.first?.length" data-setup-first><mat-icon aria-hidden="true">low_priority</mat-icon>
    <span>{{ "Set up {0} first – this app's entries need it." | t:[firstNames()] }}</span></div>
  <div class="as-acts" style="margin:0 0 12px" *ngIf="d.can_manage && d.enforced && (d.blocked || d.first?.length)">
    <button type="button" class="lp-btn primary" (click)="wizard()" data-open-wizard>{{ 'Open the setup wizard' | t }}</button></div>
  <div class="as-bar" [attr.aria-label]="done() + ' / ' + d.steps.length"><span [style.width.%]="100 * done() / d.steps.length"></span></div>
  <div class="as-list">
    <div class="as-step" *ngFor="let s of d.steps; let i = index" [class.done]="s.status === 'done'" [class.skipped]="s.status === 'skipped'" [attr.data-step]="s.key">
      <div class="as-no">{{ s.status === 'done' ? '✓' : i + 1 }}</div>
      <div class="as-body">
        <b>{{ s.title | t }} <span class="as-st" [ngClass]="s.status">{{ statusText(s.status) | t }}</span> <small *ngIf="s.auto">· {{ 'automatic' | t }}</small></b>
        <small>{{ s.hint | t }}</small>
        <!-- v1.67.8 (fixes) item 8: why the Accounts step was skipped, or the accounts that are missing (texts in the user's language) -->
        <small class="as-note" *ngIf="s.note" data-step-note>{{ s.note }}</small>
        <div class="as-miss" *ngIf="s.missing?.length" data-step-missing>
          <b>{{ 'Missing ({0})' | t:s.missing.length }}</b>
          <ul><li *ngFor="let m of s.missing">{{ m }}</li></ul>
        </div>
        <div class="as-acts" *ngIf="d.can_manage">
          <a class="lp-btn" *ngIf="s.link" [routerLink]="s.link">{{ 'Open (button)' | t }}<!-- v1.67.9 (screens): the action word, not the state --></a>
          <button type="button" class="lp-btn" *ngIf="s.status !== 'done' && !s.auto" (click)="mark(s, 'done')" [disabled]="busy" data-step-done>{{ 'Mark as done' | t }}</button>
          <button type="button" class="lp-btn" *ngIf="s.status === 'open' && s.can_skip" (click)="mark(s, 'skipped')" [disabled]="busy" data-step-skip>{{ 'Skip' | t }}</button>
          <button type="button" class="lp-btn" *ngIf="(s.status === 'skipped' && !s.note) || (s.status === 'done' && !s.auto)" (click)="mark(s, 'open')" [disabled]="busy">{{ 'Open again' | t }}</button>
        </div>
      </div>
    </div>
  </div>
  <!-- v1.102.0 (user request 27 Nov): no entries before the wizard is finished – "Allow now" is gone; an allow given before can be withdrawn -->
  <div class="as-allow" *ngIf="d.can_manage && d.enforced && d.allow">
    <span style="flex:1">{{ 'Transactions were allowed before the setup was finished (before 1.102.0).' | t }}</span>
    <button type="button" class="lp-btn" (click)="allow(false)" [disabled]="busy" data-setup-allow>{{ 'Wait for the setup again' | t }}</button>
  </div>
</div>
<p class="lp-muted container" *ngIf="!d && !msg">{{ 'Loading…' | t }}</p>
<div class="lp-msg err container" *ngIf="!d && msg">{{ msg }}</div>`,
})
export class AppSetupComponent implements OnInit {
  d: any = null; msg = ''; busy = false; key = '';
  constructor(private http: HttpClient, private route: ActivatedRoute, private cd: ChangeDetectorRef, private router: Router) {}
  firstNames(): string { return (this.d?.first_titles || this.d?.first || []).join(', '); }
  /** v1.102.0 the wizard asks when the app is opened */
  wizard(): void { startWizard(this.key); if (this.d?.home) { this.router.navigateByUrl(this.d.home); } }
  private u(): string { let s = ''; try { s = localStorage.getItem('selectedSchema') || ''; } catch { s = ''; } return `${environment.apiBaseUrl}/zeo-apps/api/apps/${this.key}/setup/?schema=${encodeURIComponent(s)}`; }
  ngOnInit(): void { this.route.paramMap.subscribe(p => { this.key = p.get('app') || ''; this.load(); }); }
  done(): number { return (this.d?.steps || []).filter((s: any) => s.status === 'done' || s.status === 'skipped').length; }
  statusText(s: string): string { return ({ done: 'Done', skipped: 'Skipped', open: 'To do' } as any)[s] || s; }
  async load(): Promise<void> { this.msg = ''; try { this.d = await firstValueFrom(this.http.get(this.u())); } catch (e) { this.msg = httpErrorText(e); } this.cd.markForCheck(); }
  async mark(s: any, status: string): Promise<void> {
    this.busy = true;
    try { this.d = await firstValueFrom(this.http.post(this.u(), { step: s.key, status })); } catch (e) { this.msg = httpErrorText(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async allow(on: boolean): Promise<void> {
    if (on && !(await zConfirm('Allow transactions of this app before its setup is finished?'))) { return; }
    this.busy = true;
    try { this.d = await firstValueFrom(this.http.post(this.u(), { allow: on })); } catch (e) { this.msg = httpErrorText(e); }
    this.busy = false; this.cd.markForCheck();
  }
}

/** v1.102.0 Settings › Setup of the apps: every active app's wizard in priority order – ERP first, HR last; linked apps come first */
@Component({
  selector: 'app-setup-overview',
  standalone: true,
  imports: [CommonModule, RouterModule, MatIconModule, ...I18N_UI],
  styleUrls: ['../leave-policy/leave-policy.css', './settings-apps.css'],
  styles: [`
    .so-list { display: flex; flex-direction: column; gap: 10px; }
    .so-row { display: flex; gap: 12px; align-items: center; background: #fff; border: 1px solid #e3e6ea; border-radius: 12px; padding: 12px 14px; flex-wrap: wrap; }
    .so-row mat-icon.ic { color: #5b4fe0; } .so-row .grow { flex: 1; min-width: 200px; } .so-row b { display: block; color: #1f2433; }
    .so-row small { color: #5d6670; } .so-bar { height: 6px; width: 140px; background: #eef0f2; border-radius: 4px; overflow: hidden; }
    .so-bar span { display: block; height: 100%; background: #5b4fe0; }
    .so-st { font-size: 12px; padding: 2px 8px; border-radius: 10px; } .so-st.ok { background: #e3f4ea; color: #1d6b37; } .so-st.wait { background: #fde8e6; color: #9b2c24; }
    .so-st.free { background: #eef0f2; color: #3c4450; }`],
  template: `
<div class="container sa-wrap" data-setup-overview>
  <div class="lp-head"><div>
    <h1 class="page-title">{{ 'Setup of the apps' | t }}</h1>
    <p class="lp-desc">{{ 'Each app has its own setup wizard; it asks when the app is opened, after the apps it is linked to (Accounting before Sales and Purchase, HR before Payroll). Entries of an app open when its wizard is finished.' | t }}</p>
  </div></div>
  <div class="lp-msg err" *ngIf="msg" role="alert">{{ msg }}</div>
  <div class="so-list" *ngIf="rows">
    <div class="so-row" *ngFor="let r of rows; let i = index" [attr.data-setup-app]="r.app">
      <mat-icon class="ic" aria-hidden="true">{{ r.icon }}</mat-icon>
      <div class="grow"><b>{{ i + 1 }}. {{ r.title }}</b>
        <small *ngIf="r.first?.length">{{ 'After: {0}' | t:[names(r.first)] }} · </small>
        <small>{{ '{0} of {1} steps done' | t:[r.done, r.total] }}</small></div>
      <div class="so-bar"><span [style.width.%]="100 * r.done / (r.total || 1)"></span></div>
      <span class="so-st" [ngClass]="r.pending ? 'wait' : (r.enforced ? 'ok' : 'free')">{{ (r.pending ? 'Entries wait' : (r.enforced ? 'Finished' : 'In use before')) | t }}</span>
      <button type="button" class="lp-btn primary" *ngIf="r.pending && can" (click)="start(r)" data-setup-start>{{ 'Start the wizard' | t }}</button>
      <a class="lp-btn" [routerLink]="r.link">{{ 'Steps' | t }}</a>
    </div>
  </div>
  <p class="lp-muted" *ngIf="!rows && !msg">{{ 'Loading…' | t }}</p>
</div>`,
})
export class AppSetupOverviewComponent implements OnInit {
  rows: any[] | null = null; msg = ''; can = false;
  constructor(private http: HttpClient, private router: Router, private cd: ChangeDetectorRef) {}
  async ngOnInit(): Promise<void> {
    let sc = ''; try { sc = localStorage.getItem('selectedSchema') || ''; } catch { sc = ''; }
    try { const r: any = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/zeo-apps/api/setup-overview/?schema=${encodeURIComponent(sc)}`)); this.rows = r.apps; this.can = r.can_manage; }
    catch (e) { this.msg = httpErrorText(e); }
    this.cd.markForCheck();
  }
  names(keys: string[]): string { return keys.map(k => this.rows?.find(x => x.app === k)?.title || k).join(', '); }
  /** open the app: its wizard (with the linked apps first) asks there */
  start(r: any): void { startWizard(r.app); this.router.navigateByUrl(r.home); }
}

export const APP_SETUP_ROUTES: Routes = [
  { path: 'app-setup', component: AppSetupOverviewComponent, data: { title: 'Setup of the apps' } },   // v1.102.0
  { path: 'app-setup/:app', component: AppSetupComponent, data: { title: 'App setup' } },
];
