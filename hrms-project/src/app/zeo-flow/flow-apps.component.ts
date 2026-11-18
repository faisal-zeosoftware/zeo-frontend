/**
 * v1.67.21 (item 1.62.8) – Notifications and Approval rules for each app, and the administrator's combined view.
 *
 *  /main-sidebar/automation/app/<app>/approvals       the approval rules of one app: its built-in approval levels and
 *                                                     escalation screens, and the approval flows of its record types
 *  /main-sidebar/automation/app/<app>/notifications   the notifications of one app: its built-in e-mail templates and alerts,
 *                                                     the rules that send e-mails / in-app notifications, the templates
 *  /main-sidebar/automation/approval-rules            all apps (administrator): a row per app + every flow, filter by app
 *  /main-sidebar/automation/notifications             all apps (administrator)
 * The old addresses automation/approval-flows and automation/templates open the combined views. Nothing in how approvals or
 * e-mails run changes – the pages only group the same rules by app.
 */
import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subscription } from 'rxjs';
import { FLOW_CSS, FlowService } from './flow.service';
import { TPipe, i18nT } from '../shared-ui/i18n.service';
import { ALL_APPS, MenuItem, countryVisible, itemVisible } from '../shared-ui/menu-config';
import { flagsVisible } from '../shared-ui/zeo-flags';
import { ZListService } from '../shared-ui/z-list.service';
import { CountryPackService } from '../shared-ui/country-pack.service';
import { FlowRulesComponent, FlowTemplatesComponent } from './flow-pages.component';
import { FlowApprovalFlowsComponent } from './flow-approvals.component';

const M = '/main-sidebar/';
type Kind = 'approvals' | 'notifications';

/** The built-in screens of each app (they keep working as before; the pages only list them). Label: "<group> › <screen>". */
export const FLOW_BUILTIN: Record<string, Partial<Record<Kind, { group: string; link: string; label?: string }[]>>> = {
  hrms: {
    approvals: [
      { group: 'General requests', link: M + 'general-sidebar/approval-level' },
      { group: 'General requests', link: M + 'general-sidebar/general-request-escalation' },
      { group: 'Document requests', link: M + 'general-sidebar/document-request-level' },
      { group: 'Leave', link: M + 'leave-options/leave-approval-level' },
      { group: 'Leave', link: M + 'leave-options/leave-escalation' },
      { group: 'Late in / early out', link: M + 'attendance-sidebar/latein-earlyout-approval-level' },
      { group: 'Resignation', link: M + 'sub-sidebar/resignation-approval-level' },
      { group: 'Air tickets', link: M + 'air-ticket-options/airticket-approval-level' },
      { group: 'Air tickets', link: M + 'air-ticket-options/airticket-escalation' },
      { group: 'Asset requests', link: M + 'asset-options/asset-approval-level' },
      { group: 'Asset requests', link: M + 'asset-options/asset-escalation' },
    ],
    notifications: [
      { group: 'Alerts', link: M + 'settings/notification-settings' },
      { group: 'E-mail templates', link: M + 'settings/email-template' },
      { group: 'E-mail templates', link: M + 'settings/leave-template' },
      { group: 'E-mail templates', link: M + 'settings/latein-earlyout-email-template' },
      { group: 'E-mail templates', link: M + 'settings/document-request-email-template' },
      { group: 'E-mail templates', link: M + 'settings/doc-exp-emailtemplate' },
      { group: 'E-mail templates', link: M + 'settings/airticket-email-template' },
      { group: 'E-mail templates', link: M + 'settings/asset-email-template' },
      { group: 'E-mail templates', link: M + 'settings/resignation-email-template' },
    ],
  },
  payroll: {
    approvals: [
      { group: 'Payslips', link: M + 'salary-options/payroll-approval-level' },
      { group: 'Loans', link: M + 'loan-sidebar/loan-approval-level' },
      { group: 'Loans', link: M + 'loan-sidebar/loan-escalation' },
      { group: 'Advance salary', link: M + 'salary-options/advance-salary-approval-level' },
      { group: 'Advance salary', link: M + 'salary-options/advance-salary-escalation' },
    ],
    notifications: [
      { group: 'E-mail templates', link: M + 'settings/loan-email-template' },
      { group: 'E-mail templates', link: M + 'settings/advance-salary-emailtemplate' },
    ],
  },
  projects: {
    notifications: [{ group: 'Projects', link: M + 'zeo-projects/notifications', label: 'E-mail and to-do settings' }],
  },
  // v1.67.24: the approval and notification settings the other apps have on their own setup screens
  crm: {
    approvals: [{ group: 'Quotations', link: M + 'zeo-crm/setup', label: 'CRM setup – discount an agent may give without approval' }],
  },
  property: {
    approvals: [{ group: 'Property', link: M + 'zeo-property/setup', label: 'Property setup – approval limits (leases, sales, reservations, deposit deductions, refunds, owner maintenance)' }],
    notifications: [
      { group: 'Templates', link: M + 'zeo-property/r/message_template', label: 'Message templates (e-mail, SMS, WhatsApp per event)' },
      { group: 'Templates', link: M + 'zeo-property/r/doc_template', label: 'Document templates' },
    ],
  },
  maintenance: {
    approvals: [{ group: 'Work orders', link: M + 'zeo-maintenance/setup', label: 'Maintenance setup – manager approves jobs above a limit' }],
    notifications: [{ group: 'Work orders', link: M + 'zeo-maintenance/r/category', label: 'Categories and SLA – response and fix-time alerts' }],
  },
  assets: {
    approvals: [{ group: 'Assets', link: M + 'zeo-assets/setup', label: 'Asset Management setup – work orders above a cost and audits need approval' }],
    notifications: [{ group: 'Helpdesk', link: M + 'zeo-assets/r/sla', label: 'SLA rules – response and fix-time alerts' }],
  },
  hse: {
    approvals: [{ group: 'HSE', link: M + 'zeo-hse/setup/approval-rules', label: 'Approval matrix' }],
  },
  settings: {
    approvals: [{ group: 'Every app', link: M + 'settings/out-of-office' }],
    notifications: [
      { group: 'Every app', link: M + 'settings/email-configuration' },
      { group: 'Every app', link: M + 'settings/whatsapp-sms-push' },
    ],
  },
};

function menuItem(link: string): MenuItem | undefined {
  for (const a of ALL_APPS) { for (const s of a.sections || []) { const i = s.items.find(x => x.link === link); if (i) { return i; } } }
  return undefined;
}

@Component({
  selector: 'z-flow-app', standalone: true, styles: [FLOW_CSS, `
    .fa-cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px; margin: 6px 0 14px; }
    .fa-card { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; border: 1px solid #e3e5ef; border-radius: 10px; background: #fff; color: inherit; text-decoration: none; }
    .fa-card:hover { border-color: #5b4fe0; }
    .fa-card .material-icons { color: #5b4fe0; font-size: 20px; }
    .fa-card small { display: block; color: #6b7080; }
    .fa-h2 { font-size: 15px; margin: 18px 0 4px; }
    .fa-note { color: #6b7080; margin: 0 0 6px; }
    .fa-apps td a { cursor: pointer; }
    .fa-tabs { display: flex; gap: 6px; margin: 4px 0 10px; }
    .fa-tabs a { padding: 6px 12px; border-radius: 16px; border: 1px solid #dcdfea; text-decoration: none; color: inherit; }
    .fa-tabs a.on { background: #5b4fe0; border-color: #5b4fe0; color: #fff; }
  `],
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, TPipe, FlowRulesComponent, FlowTemplatesComponent, FlowApprovalFlowsComponent],
  template: `
<div class="fw" [attr.data-fa-page]="kind" [attr.data-fa-app]="app || 'all'">
  <div class="fw-head"><div><h1 data-fa-title><ng-container *ngIf="app">{{ appLabel | t }} – {{ (kind === 'approvals' ? 'Approval rules' : 'Notifications') | t }}</ng-container><ng-container *ngIf="!app">{{ (kind === 'approvals' ? 'Approval rules' : 'Notifications') | t }} – {{ 'all apps' | t }}</ng-container></h1><p>{{ intro | t }}</p></div></div>
  <div class="fa-tabs" role="tablist">
    <a role="tab" [class.on]="kind === 'approvals'" [routerLink]="app ? base + app + '/approvals' : base0 + 'approval-rules'">{{ 'Approval rules' | t }}</a>
    <a role="tab" [class.on]="kind === 'notifications'" [routerLink]="app ? base + app + '/notifications' : base0 + 'notifications'">{{ 'Notifications' | t }}</a>
  </div>
  <p class="fw-msg err" *ngIf="msg">{{ msg }}</p>

  <!-- the administrator's combined view: one row per app of the company -->
  <ng-container *ngIf="!app && byApp">
    <div class="fw-card" style="padding:0;overflow:hidden">
      <table class="fw-table fa-apps" data-fa-apps><thead><tr><th>{{ 'App' | t }}</th>
        <ng-container *ngIf="kind === 'approvals'"><th>{{ 'Built-in approval screens' | t }}</th><th>{{ 'Approval flows' | t }}</th><th>{{ 'Waiting' | t }}</th></ng-container>
        <ng-container *ngIf="kind === 'notifications'"><th>{{ 'Built-in templates and alerts' | t }}</th><th>{{ 'Rules that notify' | t }}</th><th>{{ 'Templates' | t }}</th></ng-container><th></th></tr></thead>
        <tbody><tr *ngFor="let a of byApp.apps" [attr.data-fa-row]="a.key">
          <td><b>{{ a.label | t }}</b></td>
          <ng-container *ngIf="kind === 'approvals'"><td>{{ builtinCount(a.key) }}</td><td>{{ a.active_flows }} / {{ a.approval_flows }}</td><td>{{ a.pending }}</td></ng-container>
          <ng-container *ngIf="kind === 'notifications'"><td>{{ builtinCount(a.key) }}</td><td>{{ a.notify_rules }}</td><td>{{ a.templates }}</td></ng-container>
          <td style="text-align:right"><a class="fw-btn sm" [routerLink]="base + a.key + '/' + kind">{{ 'Open' | t }}</a> <button class="fw-btn sm" (click)="filterApp = a.key">{{ 'Show below' | t }}</button></td></tr>
          <tr *ngIf="kind === 'notifications' && byApp.general_templates"><td><b>{{ 'Every app' | t }}</b></td><td>–</td><td>–</td><td>{{ byApp.general_templates }}</td><td></td></tr>
        </tbody></table></div>
    <div class="fw-filters" style="margin-top:12px"><label>{{ 'Show' | t }}</label>
      <select [(ngModel)]="filterApp" data-fa-filter><option value="">{{ 'All apps' | t }}</option><option *ngFor="let a of byApp.apps" [value]="a.key">{{ a.label | t }}</option></select></div>
  </ng-container>

  <ng-container *ngIf="builtins.length">
    <h2 class="fa-h2">{{ (kind === 'approvals' ? 'Approval levels and escalation of the requests' : 'E-mail templates and alerts') | t }}</h2>
    <p class="fa-note">{{ (kind === 'approvals' ? 'Who approves each kind of request of this app, level by level, and when it escalates.' : 'The texts and alerts this app sends by itself.') | t }}</p>
    <div class="fa-cards" data-fa-builtin><a class="fa-card" *ngFor="let b of builtins" [routerLink]="b.link"><span class="material-icons" aria-hidden="true">{{ b.icon }}</span><div><b>{{ b.label }}</b><small>{{ b.group }}</small></div></a></div>
  </ng-container>

  <ng-container *ngIf="kind === 'approvals'">
    <h2 class="fa-h2">{{ 'Approval flows' | t }}</h2>
    <p class="fa-note">{{ 'Your own approval chains for the record types of this app (automation).' | t }}</p>
    <z-flow-approval-flows *ngIf="can('view_approvalflow', 'change_approvalflow'); else noFlows" [app]="listApp" [embedded]="true"></z-flow-approval-flows>
    <ng-template #noFlows><p class="fw-muted" data-fa-noright>{{ 'Approval flows need the right "view approval flow" – ask your administrator.' | t }}</p></ng-template>
  </ng-container>
  <ng-container *ngIf="kind === 'notifications'">
    <ng-container *ngIf="can('view_workflow', 'change_workflow'); else noRules">
    <h2 class="fa-h2">{{ 'Rules that send e-mails and notifications' | t }}</h2>
    <p class="fa-note">{{ 'Automation rules of this app with an e-mail or in-app notification step.' | t }}</p>
    <z-flow-rules [app]="listApp" [notifyOnly]="true" [embedded]="true"></z-flow-rules>
    <h2 class="fa-h2">{{ 'Notification templates' | t }}</h2>
    <p class="fa-note">{{ 'Texts the rules use – of this app and those for every app.' | t }}</p>
    <z-flow-templates [app]="listApp" [embedded]="true"></z-flow-templates>
    </ng-container>
    <ng-template #noRules><p class="fw-muted" data-fa-noright>{{ 'Automation rules and templates need the right "view workflow" – ask your administrator.' | t }}</p></ng-template>
  </ng-container>
</div>`,
})
export class FlowAppComponent implements OnInit, OnDestroy {
  readonly base = M + 'automation/app/'; readonly base0 = M + 'automation/';
  kind: Kind = 'approvals'; app = ''; filterApp = ''; appLabel = ''; intro = ''; msg = '';
  byApp: any = null; builtins: { link: string; label: string; group: string; icon: string }[] = [];
  private access: { admin: boolean; codes: Set<string> } | null = null; private labels: Record<string, string> = {};
  private subs: Subscription[] = [];
  constructor(private route: ActivatedRoute, private api: FlowService, private zlist: ZListService, private cp: CountryPackService, private cd: ChangeDetectorRef) {}

  get listApp(): string { return this.app || this.filterApp; }
  /** the automation lists only for a user with their rights (the built-in screens have their own) */
  can(...codes: string[]): boolean { return !!this.access && (this.access.admin || codes.some(c => this.access!.codes.has(c))); }

  ngOnInit(): void {
    this.subs.push(this.zlist.permissions().subscribe({ next: a => { this.access = a; if (!this.app && !this.byApp) { this.load(); } else { this.build(); } }, error: () => this.build() }));
    this.subs.push(this.route.paramMap.subscribe(pm => {
      this.kind = (this.route.snapshot.data['kind'] || pm.get('kind') || 'approvals') as Kind;
      this.app = pm.get('app') || ''; this.filterApp = '';
      this.load();
    }));
  }
  ngOnDestroy(): void { this.subs.forEach(s => s.unsubscribe()); }

  async load(): Promise<void> {
    this.msg = '';
    try {
      const meta = await this.api.meta();
      this.labels = Object.fromEntries((meta.modules || []).map(m => [m.key, m.label]));
    } catch { /* the lists show their own message */ }
    if (!this.app && this.can('view_workflow', 'change_workflow', 'view_approvalflow', 'change_approvalflow')) {
      try { this.byApp = await this.api.get('by-app/'); } catch (e) { this.byApp = null; this.msg = this.api.err(e, 'The overview could not be loaded.'); }
    }
    this.build();
  }

  builtinCount(app: string): number { return this.visible(app).length; }

  private visible(app: string, withApp = false) {
    const allows = (e: string) => this.cp.allows(e);
    return (FLOW_BUILTIN[app]?.[this.kind] || []).map(b => ({ b, i: menuItem(b.link) }))
      .filter(x => x.i && itemVisible(x.i.perms, this.access, x.i.link) && countryVisible(x.i.country, allows) && flagsVisible(x.i.country))
      .map(x => ({ link: x.b.link, label: i18nT(x.b.label || x.i!.label), icon: x.i!.icon || 'tune',
                   group: (withApp ? i18nT(this.labels[app] || (app === 'settings' ? 'Company & users' : app)) + ' › ' : '') + i18nT(x.b.group) }));
  }

  private build(): void {
    this.appLabel = this.app ? (this.labels[this.app] || this.app) : '';
    this.intro = this.kind === 'approvals'
      ? (this.app ? 'Who approves the requests and records of this app.' : 'Every app of the company in one place – open an app to change its approval rules.')
      : (this.app ? 'What this app sends by e-mail and as notifications, and the texts it uses.' : 'Every app of the company in one place – open an app to change its notifications.');
    // the combined view lists the built-in screens of every app (and the company-wide ones); an app page its own
    this.builtins = this.app ? this.visible(this.app)
      : [...(this.byApp?.apps || []).map((a: any) => a.key), 'settings'].filter((k, i, arr) => arr.indexOf(k) === i).flatMap(k => this.visible(k, true));
    this.cd.markForCheck();
  }
}
