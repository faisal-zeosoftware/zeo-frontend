/**
 * v1.106.13 (user request 3 Dec: "very user friendly") – "Get started": one card with the setup of every active app that is not finished,
 * on Home and on an app's home page (that app and the apps it needs first). It replaces the set-up pop-ups: nothing opens by itself any
 * more; "Continue" opens the app's wizard. Company administrators only (the overview says can_manage); nothing shows when all is set up.
 * API: GET /zeo-apps/api/setup-overview/ → {apps: [{app, title, icon, kind, pending, done, total, link, first}], can_manage}.
 */
import { ChangeDetectorRef, Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { TPipe } from './i18n.service';
import { openWizard } from './z-app-wizard.component';

@Component({
  selector: 'z-apps-start',
  standalone: true,
  imports: [CommonModule, MatIconModule, TPipe],
  styles: [`
  .zas { background: #fff; border: 1px solid #e3e6ea; border-inline-start: 4px solid #5b4fe0; border-radius: 12px; padding: 14px 16px; margin: 0 0 16px; }
  .zas h2 { margin: 0 0 2px; font-size: 16px; display: flex; align-items: center; gap: 8px; color: #1f2433; }
  .zas h2 mat-icon { color: #5b4fe0; }
  .zas > p { margin: 0 0 10px; color: #5d6670; font-size: 13px; }
  .zas-rows { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 10px; }
  .zas-r { border: 1px solid #e8eaf0; border-radius: 10px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; }
  .zas-t { display: flex; align-items: center; gap: 8px; font-weight: 600; color: #1f2433; font-size: 14px; }
  .zas-t mat-icon { color: #5b4fe0; font-size: 20px; width: 20px; height: 20px; }
  .zas-t small { margin-inline-start: auto; color: #5d6670; font-weight: 400; font-size: 12.5px; }
  .zas-bar { height: 6px; background: #eef0f2; border-radius: 4px; overflow: hidden; } .zas-bar span { display: block; height: 100%; background: #5b4fe0; }
  .zas-n { color: #5d6670; font-size: 12.5px; line-height: 1.4; }
  .zas-b { align-self: flex-start; border: 1px solid #5b4fe0; background: #5b4fe0; color: #fff; border-radius: 8px; padding: 6px 12px; font: inherit;
    font-size: 13px; font-weight: 600; cursor: pointer; }`],
  template: `
<section class="zas" *ngIf="rows.length" data-apps-start>
  <h2><mat-icon aria-hidden="true">rocket_launch</mat-icon>{{ 'Get started' | t }}</h2>
  <p>{{ 'A few set-up steps for each app. Do them when it suits you – each step opens the page that does it.' | t }}</p>
  <div class="zas-rows">
    <div class="zas-r" *ngFor="let r of rows" [attr.data-start-app]="r.app">
      <div class="zas-t"><mat-icon aria-hidden="true">{{ r.icon || 'apps' }}</mat-icon>{{ r.title }}<small>{{ '{0} of {1} done' | t:[r.done, r.total] }}</small></div>
      <div class="zas-bar"><span [style.width.%]="100 * r.done / (r.total || 1)"></span></div>
      <div class="zas-n" *ngIf="r.first?.length">{{ 'Comes after: {0}' | t:[names(r.first)] }}</div>
      <div class="zas-n" *ngIf="r.pending">{{ 'Entries of this app open when its steps are done.' | t }}</div>
      <button type="button" class="zas-b" (click)="go(r)" data-start-continue>{{ r.done ? ('Continue' | t) : ('Start' | t) }}</button>
    </div>
  </div>
</section>`,
})
export class ZAppsStartComponent implements OnInit {
  /** an app's home page: that app and the apps it needs first; empty (Home): every app */
  @Input() app = '';
  /** Home: the HR setup guide has its own card there (z-setup-card) */
  @Input() noHr = false;
  rows: any[] = [];
  private all: any[] = [];
  constructor(private http: HttpClient, private cd: ChangeDetectorRef, private router: Router) {}

  async ngOnInit(): Promise<void> {
    let schema = '';
    try { schema = localStorage.getItem('selectedSchema') || ''; } catch { /* storage blocked */ }
    if (!schema) { return; }
    try {
      const d: any = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/zeo-apps/api/setup-overview/?schema=${encodeURIComponent(schema)}`));
      if (!d?.can_manage) { return; }
      this.all = d.apps || [];
      const open = this.all.filter((r: any) => r.pending || (r.total && r.done < r.total && r.enforced));
      const own = this.app.replace(/^zeo-/, '');
      const keep = own ? new Set([own, ...((this.all.find((r: any) => r.app === own)?.first) || [])]) : null;
      this.rows = open.filter((r: any) => (!keep || keep.has(r.app)) && !(this.noHr && r.app === 'hrms'));
    } catch { this.rows = []; }
    this.cd.markForCheck();
  }

  names(keys: string[]): string { return keys.map(k => this.all.find((r: any) => r.app === k)?.title || k).join(', '); }

  go(r: any): void {
    if (r.kind === 'guide') { this.router.navigateByUrl(r.link || '/main-sidebar/settings/setup-guide'); return; }
    openWizard(r.app);
  }
}
