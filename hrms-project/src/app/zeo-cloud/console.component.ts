// v1.67.9 (screens) item 19: dates dd/MM/yyyy (date-times dd/MM/yyyy HH:mm)
// v1.62.0 ui: dates dd/MM/yyyy
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule, Routes } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { I18N_UI, i18nT } from '../shared-ui/i18n.service';
import { APP_VERSION } from '../shared-ui/version';
import { ZConsoleEnterpriseComponent } from './console-enterprise.component';   // v1.28.0
import { ZCloudDatabasesComponent } from './databases.component';
import { ZJobProgressComponent } from '../shared-ui/z-job-progress.component';   // v1.62.1 progress of the moves
import { zConfirm, zPrompt } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window; v1.106.16 zPrompt for a refusal
import { ZConsoleOpsComponent } from './console-ops.component';   // v1.107.0 health, failed jobs, trials, programs, countries, removed databases, log

const T = (t: string, ...a: any[]) => i18nT(t, a.length ? a : null);
const API = () => `${environment.apiBaseUrl}/cloud/api/console`;
const TITLES: Record<string, string> = { hrms: 'HR', payroll: 'Payroll', projects: 'Projects', crm: 'CRM', property: 'Property', maintenance: 'Maintenance', assets: 'Asset Management', hse: 'HSE',
  accounting: 'Accounting', sales: 'Sales', purchase: 'Purchase', inventory: 'Inventory', manufacturing: 'Manufacturing', pos: 'POS', jobcosting: 'Job Costing', garage: 'Garage', documents: 'Documents' };
// v1.105.6: every paid app; the Industry apps (Property, Garage, HSE) together at the end, before Payroll
const PAID = ['accounting', 'sales', 'purchase', 'inventory', 'manufacturing', 'pos', 'jobcosting', 'projects', 'crm', 'maintenance', 'assets', 'property', 'garage', 'hse', 'payroll'];
const INDUSTRY = ['property', 'garage', 'hse'];
const GROUP = (k: string) => INDUSTRY.includes(k) ? 'Industry apps' : (k === 'payroll' || k === 'hrms' ? 'HR and payroll' : 'Business apps');
function err(e: any, fb: string): string { const b = e?.error; return b?.detail || (typeof b === 'string' && b.length < 300 ? b : fb); }

/**
 * v1.23.0 – the Adept control console (v1.24.0: own databases, moves, plan changes) (/control): customers, plans and prices, app licences, invoices, plan and status changes.
 * Only Adept platform administrators (manage.py cloud_admin --add) can open it; the API refuses everyone else.
 */
@Component({
  selector: 'app-cloud-console',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ZCloudDatabasesComponent, ZConsoleEnterpriseComponent, ZJobProgressComponent, ZConsoleOpsComponent, ...I18N_UI],
  styleUrls: ['../leave-policy/leave-policy.css', './cloud.css', './console.css'],
  template: `
<div class="cc-page" data-no-help>
  <header class="cc-top"><span class="cc-logo">zeo</span><span class="cc-tag">{{ 'Adept control console' | t }}</span><span class="zk-sp"></span>
    <a class="cc-back" routerLink="/schema-selection">{{ 'Company list' | t }}</a></header>
  <div class="cc-wrap">
    <nav class="cc-side" [attr.aria-label]="'Console' | t">
      <a routerLink="/control" [class.on]="view === 'customers' || view === 'customer' || view === 'new'">{{ 'Customers' | t }}</a>
      <a routerLink="/control/plans" [class.on]="view === 'plans'">{{ 'Plans and prices' | t }}</a>
      <a routerLink="/control/unlinked" [class.on]="view === 'unlinked'">{{ 'Companies without an account' | t }}</a>
      <a routerLink="/control/databases" [class.on]="view === 'databases'">{{ 'Databases' | t }}</a>
      <a routerLink="/control/enterprise" [class.on]="view === 'enterprise'">{{ 'Enterprise' | t }}</a>   <!-- v1.28.0 -->
      <a routerLink="/control/deleted" [class.on]="view === 'deleted'" data-console-deleted>{{ 'Deleted companies' | t }}</a>   <!-- v1.67.1 (companies) -->
      <a routerLink="/control/approvals" [class.on]="view === 'approvals'" data-console-approvals>{{ 'Approvals' | t }}<b class="cc-badge" *ngIf="pendingN">{{ pendingN }}</b></a>   <!-- v1.105.6 -->
      <a routerLink="/control/trials" [class.on]="view === 'trials'" data-console-trials>{{ 'Trials' | t }}</a>   <!-- v1.107.0 -->
      <a routerLink="/control/programs" [class.on]="view === 'programs'" data-console-programs>{{ 'Referrals and partners' | t }}</a>
      <a routerLink="/control/jobs" [class.on]="view === 'jobs'" data-console-jobs>{{ 'Failed jobs' | t }}<b class="cc-badge" *ngIf="failedN">{{ failedN }}</b></a>
      <a routerLink="/control/health" [class.on]="view === 'health'" data-console-health>{{ 'Server health' | t }}</a>
      <a routerLink="/control/retired" [class.on]="view === 'retired'" data-console-retired>{{ 'Removed databases' | t }}</a>
      <a routerLink="/control/countries" [class.on]="view === 'countries'" data-console-countries>{{ 'Country list' | t }}</a>
      <a routerLink="/control/log" [class.on]="view === 'log'" data-console-log>{{ 'Console log' | t }}</a>
      <a routerLink="/control/support" [class.on]="view === 'support'" data-console-support>{{ 'Support tickets' | t }}</a>   <!-- v1.106.17 -->
      <a routerLink="/control/settings" [class.on]="view === 'settings'" data-console-settings>{{ 'Settings' | t }}</a>
    </nav>
    <main class="cc-main">
      <div class="lp-msg" *ngIf="msg" [class.err]="bad" role="status">{{ msg }}</div>
      <div class="lp-msg err" *ngIf="denied" role="alert">{{ 'The control console is for Adept staff only.' | t }}</div>
      <z-console-ops *ngIf="!denied && OPS.includes(view)" [view]="view"></z-console-ops>   <!-- v1.107.0 -->

      <!-- ===== customers ===== -->
      <ng-container *ngIf="view === 'customers' && !denied">
        <div class="zk-row"><div><h1 class="cc-h1">{{ 'Customers' | t }}</h1>
          <p class="zk-note">{{ summary() }}</p></div><span class="zk-sp"></span>
          <button type="button" class="lp-btn" (click)="exportCustomers()" [disabled]="busy" data-export>{{ 'Export to Excel' | t }}</button>   <!-- v1.107.0 -->
          <a class="lp-btn primary" routerLink="/control/new">{{ 'New customer' | t }}</a></div>
        <div class="zk-row cc-filters">
          <input class="zk-in cc-q" type="search" [(ngModel)]="q" (keyup.enter)="loadList()" [placeholder]="'Search customer, owner e-mail, company, contact' | t" [attr.aria-label]="'Search customers' | t">
          <select class="zk-in" [(ngModel)]="fPlan" (change)="loadList()" [attr.aria-label]="'Plan' | t"><option value="">{{ 'Plan: all' | t }}</option><option *ngFor="let p of plans" [value]="p.code" data-no-translate>{{ p.name }}</option></select>
          <select class="zk-in" [(ngModel)]="fStatus" (change)="loadList()" [attr.aria-label]="'Status' | t"><option value="">{{ 'Status: all' | t }}</option>
            <option value="trial">{{ 'Trial' | t }}</option><option value="active">{{ 'Active' | t }}</option><option value="grace">{{ 'Grace period' | t }}</option><option value="suspended">{{ 'Suspended' | t }}</option><option value="cancelled">{{ 'Cancelled' | t }}</option></select>
          <label class="cc-chk"><input type="checkbox" [(ngModel)]="fSoon" (change)="loadList()"> {{ 'Renewal in the next 30 days' | t }}</label>
        </div>
        <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table">
          <tr><th>{{ 'Customer' | t }}</th><th>{{ 'Plan' | t }}</th><th>{{ 'Companies' | t }}</th><th>{{ 'Employees' | t }}</th><th>{{ 'Users' | t }}</th><th>{{ 'Storage' | t }}</th><th>{{ 'Renewal' | t }}</th><th>{{ 'Status' | t }}</th></tr>
          <tr class="click" *ngFor="let c of list" (click)="go(c.id)" (keydown.enter)="go(c.id)" tabindex="0">
            <td><b>{{ c.name }}</b><small>{{ c.owner_email }}</small>
              <small *ngIf="c.contact_name || c.contact_phone" class="cc-contact">{{ 'Contact' | t }}: {{ c.contact_name }} <span dir="ltr">{{ c.contact_phone }}</span><ng-container *ngIf="c.country"> · {{ c.country | t }}</ng-container></small></td><!-- v1.67.2 (signup) --><td data-no-translate>{{ c.plan.name }}</td>
            <td>{{ c.usage.companies }}<small *ngIf="c.usage.extra_companies">{{ '{0} extra' | t:c.usage.extra_companies }}</small></td>
            <td>{{ c.usage.employees }}<ng-container *ngIf="c.limits.employees"> / {{ c.limits.employees }}</ng-container></td>
            <td>{{ c.usage.users }}<ng-container *ngIf="c.limits.users"> / {{ c.limits.users }}</ng-container></td>
            <td>{{ c.usage.storage_gb }}<ng-container *ngIf="c.limits.storage_gb"> / {{ c.limits.storage_gb }}</ng-container> GB</td>
            <td>{{ dmy((c.status === 'trial' ? c.trial_ends : c.renews_on) || '–') }}</td>
            <td><span class="zk-st" [ngClass]="c.status">{{ statusText(c) }}</span></td></tr>
          <tr *ngIf="!list.length && loaded"><td colspan="8" class="zk-note">{{ 'No customers match.' | t }}</td></tr>
        </table></div></div>
      </ng-container>

      <!-- ===== new customer ===== -->
      <ng-container *ngIf="view === 'new' && !denied">
        <p class="zk-note"><a routerLink="/control">{{ 'Customers' | t }}</a> › {{ 'New customer' | t }}</p>
        <h1 class="cc-h1">{{ 'New customer account' | t }}</h1>
        <div class="cc-two">
          <div class="zk-card"><h2>{{ 'Account' | t }}</h2><div class="lp-form">
            <label class="wide">{{ 'Legal name' | t }}<input [(ngModel)]="nw.name" maxlength="150"></label>
            <label>{{ 'Owner name' | t }}<input [(ngModel)]="nw.owner_name"></label>
            <label>{{ 'Owner e-mail' | t }}<input type="email" [(ngModel)]="nw.owner_email"></label>
            <label>{{ 'TRN' | t }}<input [(ngModel)]="nw.trn" maxlength="20"></label>
            <label>{{ 'Country' | t }}<input [(ngModel)]="nw.country"></label></div></div>
          <div class="zk-card"><h2>{{ 'Subscription' | t }}</h2><div class="lp-form">
            <label>{{ 'Plan' | t }}<select [(ngModel)]="nw.plan" (change)="planDefaults()"><option *ngFor="let p of cloudPlans()" [value]="p.code" data-no-translate>{{ p.name }}</option></select></label>
            <label>{{ 'Start' | t }}<select [(ngModel)]="nw.start_mode"><option value="trial">{{ 'Trial – 14 days' | t }}</option><option value="paid">{{ 'Paid – renews on' | t }}</option></select></label>
            <label *ngIf="nw.start_mode === 'paid'">{{ 'Renews on' | t }}<input type="date" [(ngModel)]="nw.start"></label>
            <label>{{ 'Employees' | t }}<input type="number" min="0" [(ngModel)]="nw.max_employees"></label>
            <label>{{ 'Users' | t }}<input type="number" min="0" [(ngModel)]="nw.max_users"></label>
            <label>{{ 'Storage (GB)' | t }}<input type="number" min="0" [(ngModel)]="nw.storage_gb"></label>
            <div class="wide"><span class="cc-lbl">{{ 'Apps (HR is included in every plan; Settings and the company core always)' | t }}</span>
              <div class="lp-catpick"><label *ngFor="let k of coApps" [class.on]="nw.apps.includes(k)"><input type="checkbox" [checked]="nw.apps.includes(k)" (change)="toggle(nw.apps, k, $event)"> {{ title(k) | t }}<small class="cc-needs" *ngIf="needs(k)" data-app-needs>{{ 'needs {0}' | t:[needs(k)] }}</small></label></div>
              <p class="zk-note" *ngIf="appNote" data-app-note>{{ appNote }}</p></div>
          </div></div>
        </div>
        <div class="zk-card"><h2>{{ 'First company' | t }}</h2><div class="lp-form">
          <label class="wide">{{ 'Company name (optional – the owner can create it later)' | t }}<input [(ngModel)]="nw.company" maxlength="100"></label>
          <label>{{ 'Industry' | t }}<select [(ngModel)]="nw.industry"><option *ngFor="let i of industries" [value]="i.code">{{ i.label | t }}</option></select></label></div>
          <p class="zk-note">{{ 'Where: shared cloud for Standard and Advance; Premium companies go to the account\\'s own database.' | t }}</p></div>
        <div class="zk-row"><span class="zk-note">{{ 'A new owner gets an e-mail to set the password ("Forgot password" on the sign-in page).' | t }}</span><span class="zk-sp"></span>
          <button type="button" class="lp-btn primary" (click)="create()" [disabled]="busy || !nw.name.trim() || !nw.owner_email.trim()">{{ busy ? ('Creating…' | t) : ('Create account' | t) }}</button></div>
      </ng-container>

      <!-- ===== one customer ===== -->
      <ng-container *ngIf="view === 'customer' && c && !denied">
        <p class="zk-note"><a routerLink="/control">{{ 'Customers' | t }}</a> › {{ c.name }}</p>
        <div class="zk-row"><h1 class="cc-h1" data-no-translate>{{ c.name }}</h1><span class="zk-st" [ngClass]="c.status">{{ statusText(c) }}</span><span class="lp-badge" data-no-translate>{{ c.plan.name }}</span>
          <span class="zk-sp"></span>
          <button type="button" class="lp-btn" (click)="cp.open = !cp.open; cp.plan = c.plan.code; tab = 'Overview'" [disabled]="busy">{{ 'Change plan' | t }}</button>
          <button type="button" class="lp-btn" (click)="act('extend')" [disabled]="busy">{{ (c.status === 'trial' ? 'Extend trial 14 days' : 'Extend renewal 30 days') | t }}</button>
          <button type="button" class="lp-btn" *ngIf="c.status === 'trial'" (click)="act('activate')" [disabled]="busy">{{ 'Activate (1 year)' | t }}</button>
          <button type="button" class="lp-btn" *ngIf="c.state === 'suspended' || c.status === 'suspended' || c.state === 'cancelled'" (click)="act('reactivate')" [disabled]="busy">{{ 'Reactivate' | t }}</button>
          <button type="button" class="lp-btn danger" *ngIf="c.state !== 'suspended' && c.state !== 'cancelled'" (click)="act('suspend')" [disabled]="busy">{{ 'Suspend' | t }}</button>
          <button type="button" class="lp-btn danger" *ngIf="c.state !== 'cancelled'" (click)="act('cancel')" [disabled]="busy">{{ 'Cancel account' | t }}</button></div>
        <div class="lp-tabs cc-tabs"><button type="button" *ngFor="let t of tabs" [class.on]="tab === t" (click)="tab = t">{{ t | t }}</button></div>

        <ng-container *ngIf="tab === 'Overview'">
          <z-console-ops view="customer" [customerId]="c.id"></z-console-ops>   <!-- v1.107.0 diagnosis, trial rules, source, owner view -->
          <div class="zk-card cc-cp" *ngIf="cp.open"><h2>{{ 'Change plan' | t }}</h2>
            <div class="zk-row"><select class="zk-in" [(ngModel)]="cp.plan" [attr.aria-label]="'Plan' | t"><option *ngFor="let p of plans" [value]="p.code" [disabled]="p.hosting === 'enterprise'" data-no-translate>{{ p.name }}</option></select>
              <span class="zk-note">{{ cpNote() }}</span><span class="zk-sp"></span>
              <button type="button" class="lp-btn" (click)="cp.open = false">{{ 'Cancel' | t }}</button>
              <button type="button" class="lp-btn primary" (click)="changePlan()" [disabled]="busy || cp.plan === c.plan.code">{{ 'Change plan' | t }}</button></div></div>
          <div class="zk-card cc-db" *ngIf="c.database"><b>{{ 'Own database' | t }}</b> <span data-no-translate>{{ c.database.name }}</span>
            <span class="zk-st" [ngClass]="c.database.state === 'ready' ? 'active' : (c.database.state === 'failed' ? 'suspended' : 'trial')">{{ dbState(c.database.state) }}</span>
            <small *ngIf="c.database.note">{{ c.database.note }}</small></div>
          <div class="zk-grid4">
            <div class="zk-card zk-num"><div class="k">{{ 'Companies' | t }}</div><div class="v">{{ c.usage.companies }}<ng-container *ngIf="c.limits.companies_cap"> / {{ c.limits.companies_cap }}</ng-container></div><small *ngIf="c.limits.extra_allowed">{{ '{0} included + {1} extra' | t:c.limits.companies_included:c.usage.extra_companies }}</small></div>
            <div class="zk-card zk-num"><div class="k">{{ 'Employees' | t }}</div><div class="v">{{ c.usage.employees }}<ng-container *ngIf="c.limits.employees"> / {{ c.limits.employees }}</ng-container></div></div>
            <div class="zk-card zk-num"><div class="k">{{ 'Users' | t }}</div><div class="v">{{ c.usage.users }}<ng-container *ngIf="c.limits.users"> / {{ c.limits.users }}</ng-container></div></div>
            <div class="zk-card zk-num"><div class="k">{{ 'Storage' | t }}</div><div class="v">{{ c.usage.storage_gb }}<ng-container *ngIf="c.limits.storage_gb"> / {{ c.limits.storage_gb }}</ng-container> GB</div></div>
          </div>
          <div class="zk-card"><h2>{{ 'Subscription' | t }}</h2><div class="lp-form">
            <label>{{ 'Plan' | t }}<select [(ngModel)]="ed.plan"><option *ngFor="let p of cloudPlans()" [value]="p.code" data-no-translate>{{ p.name }}</option></select></label>
            <label *ngIf="c.status === 'trial'">{{ 'Trial ends' | t }}<input type="date" [(ngModel)]="ed.trial_ends"></label>
            <label>{{ 'Renews on' | t }}<input type="date" [(ngModel)]="ed.renews_on"></label>
            <label>{{ 'Grace period (days)' | t }}<input type="number" min="0" [(ngModel)]="ed.grace_days"></label>
            <!-- v1.105.7 per account: several companies / databases during the free trial -->
            <label data-trial-companies>{{ 'Companies during the trial' | t }}<select [(ngModel)]="ed.trial_companies">
              <option value="">{{ (cs.trial_one_company ? 'Console default (one company)' : 'Console default (several allowed)') | t }}</option>
              <option value="many">{{ 'Several companies and databases allowed' | t }}</option>
              <option value="one">{{ 'One company (database) only' | t }}</option></select></label>
            <!-- v1.106.17 ZEO Books support tickets for this customer -->
            <label data-customer-support>{{ 'Support tickets' | t }}<select [(ngModel)]="ed.support">
              <option value="">{{ 'Follow the plan' | t }}</option><option value="allow">{{ 'Always allow' | t }}</option><option value="block">{{ 'Block' | t }}</option></select>
              <small *ngIf="c.support_state" [style.color]="c.support_state.allowed ? '#15803D' : '#B91C1C'">{{ c.support_state.allowed ? ('Can raise tickets now' | t) : c.support_state.reason }}</small></label>
            <label *ngIf="c.limits.extra_allowed">{{ 'Extra companies paid' | t }}<input type="number" min="0" [(ngModel)]="ed.extra_companies"></label>
            <label>{{ 'Employees (empty = plan)' | t }}<input type="number" min="0" [(ngModel)]="ed.max_employees"></label>
            <label>{{ 'Users (empty = plan)' | t }}<input type="number" min="0" [(ngModel)]="ed.max_users"></label>
            <label>{{ 'Storage GB (empty = plan)' | t }}<input type="number" min="0" [(ngModel)]="ed.storage_gb"></label>
            <label>{{ 'Only company e-mails' | t }}<input [(ngModel)]="ed.allowed_email_domain" placeholder="company.ae"></label>
            <!-- v1.67.2 (signup) contact person and number from the sign-up form (Adept can correct them) -->
            <label>{{ 'Contact person name' | t }}<input [(ngModel)]="ed.contact_name" maxlength="150"></label>
            <label>{{ 'Contact number' | t }}<input type="tel" dir="ltr" [(ngModel)]="ed.contact_phone" maxlength="30" placeholder="+971 50 123 4567"></label>
            <label class="wide">{{ 'Notes (Adept only)' | t }}<textarea [(ngModel)]="ed.notes"></textarea></label></div>
            <div class="zk-row"><span class="zk-note">{{ 'Owner' | t }}: {{ c.owner_name || '' }} {{ c.owner_email }} · TRN {{ c.trn || '–' }} · {{ c.country | t }}
              <ng-container *ngIf="c.contact_name || c.contact_phone"><br>{{ 'Contact' | t }}: {{ c.contact_name }} <span dir="ltr">{{ c.contact_phone }}</span></ng-container></span><span class="zk-sp"></span>
              <button type="button" class="lp-btn primary" (click)="save()" [disabled]="busy">{{ 'Save' | t }}</button></div></div>
        </ng-container>

        <ng-container *ngIf="tab === 'Companies'">
          <div class="zk-card"><div class="zk-scroll"><table class="zk-table">
            <tr><th>{{ 'Company' | t }}</th><th>{{ 'Apps' | t }}</th><th>{{ 'Where' | t }}</th><th></th><th></th></tr>
            <tr *ngFor="let x of c.companies"><td>{{ x.name }}<small>{{ x.schema_name }}</small></td><td>{{ appsOf(x.apps) }}</td>
              <td>{{ x.where | t }}<small *ngIf="x.db_alias" data-no-translate>{{ x.db_label || x.db_alias }}</small>
                <button type="button" class="cc-link" *ngIf="!x.db_alias && c.plan.hosting === 'own' && !moving(x)" (click)="move(x, 'own')" [disabled]="busy">{{ 'Move to own database' | t }}</button>
                <button type="button" class="cc-link" *ngIf="x.db_alias && !moving(x)" (click)="move(x, 'shared')" [disabled]="busy">{{ 'Move to shared cloud' | t }}</button>
                <small class="cc-moving" *ngIf="moving(x) as m">{{ 'Moving' | t }}: {{ m.percent || 0 }}%</small></td>
              <td><span class="zk-st trial" *ngIf="x.extra">{{ 'extra' | t }}</span><span class="zk-st none" *ngIf="x.archived">{{ 'archived' | t }}</span></td>
              <td><button type="button" class="lp-btn" (click)="archive(x)" [disabled]="busy">{{ (x.archived ? 'Restore' : 'Archive') | t }}</button></td></tr>
          </table></div></div>
          <!-- v1.62.1 one progress card per moving company: %, steps with seconds, time taken / left -->
          <div class="zk-card cc-moveprog" *ngIf="moveCards().length"><h2>{{ 'Moving now' | t }}</h2>
            <z-job-progress *ngFor="let m of moveCards(); trackBy: byId" [compact]="true" [job]="m" [title]="moveTitle(m)"
              [doneText]="'The company is open in the new place.'" [note]="'The company is closed while it moves.'">
              <button type="button" class="lp-btn" (click)="watched.delete(m.id)">{{ 'Close' | t }}</button>
            </z-job-progress></div>
          <div class="zk-card" *ngIf="moves.length"><h2>{{ 'Moves' | t }}</h2><div class="zk-scroll"><table class="zk-table">
            <tr><th>{{ 'When' | t }}</th><th>{{ 'Company' | t }}</th><th>{{ 'From' | t }}</th><th>{{ 'To' | t }}</th><th>{{ 'Checked' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
            <ng-container *ngFor="let m of moves">
            <tr><td>{{ m.started_at || '' | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ m.company }}</td><td>{{ m.from | t }}<small *ngIf="m.source" data-no-translate>{{ m.source }}</small></td><td>{{ m.to | t }}<small *ngIf="m.target" data-no-translate>{{ m.target }}</small></td>
              <td><ng-container *ngIf="m.tables">{{ '{0} tables, {1} rows' | t:m.tables:(m.rows | number) }}</ng-container></td>
              <td><span class="zk-st" [ngClass]="moveClass(m.state)">{{ moveState(m) }}</span><small *ngIf="m.state === 'running'">{{ m.step | t }}</small>
                <small *ngIf="m.state === 'done' && m.old_copy">{{ 'Old copy kept until {0}' | t:dmy(m.keep_until) }}</small><small class="cc-err" *ngIf="m.error">{{ m.error }}</small></td>
              <td><button type="button" class="cc-link" (click)="m.open = !m.open">{{ (m.open ? 'Hide log' : 'Log') | t }}</button>
                <button type="button" class="cc-link" *ngIf="m.can_back" (click)="back(m)" [disabled]="busy">{{ 'Move back' | t }}</button></td></tr>
            <tr *ngIf="m.open"><td colspan="7"><pre class="cc-log" data-no-translate>{{ m.log }}</pre></td></tr>
            </ng-container>
          </table></div>
          <p class="zk-note">{{ 'While a company moves it is closed for a minute or two (users see "being moved – try again shortly"). The data is copied, every table, row count and numbering is compared, then the company opens in the new place. The old copy is kept 7 days; Move back returns the company with its current data.' | t }}</p></div>
          <div class="zk-card"><h2>{{ 'Create a company for this customer' | t }}</h2><div class="lp-form">
            <label class="wide">{{ 'Company name' | t }}<input [(ngModel)]="nc.name" maxlength="100"></label>
            <label>{{ 'Industry' | t }}<select [(ngModel)]="nc.industry"><option *ngFor="let i of industries" [value]="i.code">{{ i.label | t }}</option></select></label>
            <label *ngIf="(c.databases?.length || 0) > 1">{{ 'Database' | t }}<select [(ngModel)]="nc.db"><option value="">{{ 'Default' | t }}</option><option *ngFor="let d of c.databases" [value]="d.key">{{ d.title }}</option></select></label>
            <div class="wide"><span class="cc-lbl">{{ 'Apps' | t }}</span><div class="lp-catpick"><label *ngFor="let k of coApps" [class.on]="nc.apps.includes(k)"><input type="checkbox" [checked]="nc.apps.includes(k)" (change)="toggle(nc.apps, k, $event)"> {{ title(k) | t }}<small class="cc-needs" *ngIf="needs(k)" data-app-needs>{{ 'needs {0}' | t:[needs(k)] }}</small></label></div>
              <p class="zk-note" *ngIf="appNote" data-app-note>{{ appNote }}</p></div></div>
            <div class="zk-row"><span class="zk-note" *ngIf="job">{{ jobText }}</span><span class="zk-sp"></span>
              <button type="button" class="lp-btn primary" (click)="makeCompany()" [disabled]="busy || !!job || !nc.name.trim() || !nc.apps.length">{{ 'Create company' | t }}</button></div></div>
          <!-- v1.106.18 a company from an on-premise ZEO server (zeo_export_company) into this account -->
          <div class="zk-card" data-onprem-import><h2>{{ 'Import an on-premise company' | t }}</h2>
            <p class="zk-note">{{ 'On the on-premise server: python manage.py zeo_export_company --schema NAME --out FILE.zeoc. Logins are matched by e-mail (new ones are made); roles and lists by name; nobody becomes a system administrator here. All or nothing.' | t }}</p>
            <div class="lp-form">
              <label class="wide">{{ 'Export file (.zeoc)' | t }}<input type="file" accept=".zeoc,.zip" (change)="imPick($event)" data-im-file></label>
              <label>{{ 'Where' | t }}<select [(ngModel)]="im.to" data-im-to><option value="shared">{{ 'Shared cloud' | t }}</option>
                <option value="own" *ngIf="c.plan.hosting === 'own'">{{ 'Own database (default)' | t }}</option>
                <option *ngFor="let d of (c.databases || [])" [value]="d.key">{{ d.title }}</option></select></label>
              <label>{{ 'Schema (optional)' | t }}<input [(ngModel)]="im.schema" maxlength="63" placeholder="a-z 0-9 _" data-no-translate></label>
              <label class="wide">{{ 'Company name (optional)' | t }}<input [(ngModel)]="im.name" maxlength="100"></label></div>
            <div class="cc-imcheck" *ngIf="im.check as k" data-im-check>
              <b>{{ k.company }}</b> · <span data-no-translate>{{ k.schema_here }}</span> · {{ 'ZEO {0}' | t:k.zeo_version }} · {{ '{0} tables, {1} rows' | t:k.tables:(k.rows | number) }}<br>
              {{ '{0} logins ({1} already here by e-mail), {2} members, {3} files' | t:k.logins:k.logins_matched.length:k.members:k.files }}
              <ng-container *ngIf="k.older"> · {{ '{0} updates will run after the import' | t:k.older }}</ng-container>
              <span class="cc-err" *ngIf="k.newer?.length"><br>{{ 'From a newer ZEO version – update ZEO Cloud first.' | t }}</span>
              <span class="cc-err" *ngIf="k.account_ok === false"><br>{{ k.account_message }}</span></div>
            <div class="cc-imjob" *ngIf="im.st as st" data-im-job>
              <div class="cc-imbar"><span [style.width.%]="st.percent || 0"></span></div>
              <b>{{ st.state === 'done' ? ('Imported' | t) : st.state === 'failed' ? ('Not imported – nothing changed' | t) : (st.step | t) }}</b> {{ st.percent || 0 }}%
              <span class="cc-err" *ngIf="st.error"><br>{{ st.error }}</span>
              <ng-container *ngIf="st.result as r"><br>{{ r.company }} (<span data-no-translate>{{ r.schema }}</span>) · {{ (r.database || 'Shared cloud') | t }} · {{ '{0} new logins, {1} matched' | t:r.logins_new.length:r.logins_matched.length }} · {{ '{0} s' | t:r.seconds }}</ng-container>
              <pre class="cc-log" data-no-translate *ngIf="st.log?.length">{{ st.log.join('\n') }}</pre></div>
            <div class="zk-row"><span class="zk-sp"></span>
              <button type="button" class="lp-btn" (click)="imRun(true)" [disabled]="busy || !im.file || imRunning()" data-im-check-btn>{{ 'Check' | t }}</button>
              <button type="button" class="lp-btn primary" (click)="imRun(false)" [disabled]="busy || !im.file || imRunning() || !im.check?.ok" data-im-go>{{ 'Import' | t }}</button></div></div>
          <div class="zk-card" *ngIf="unlinked.length"><h2>{{ 'Link an existing company' | t }}</h2>
            <div class="zk-row"><select class="zk-in" [(ngModel)]="linkId"><option [ngValue]="0">{{ 'Choose a company' | t }}</option><option *ngFor="let u of unlinked" [ngValue]="u.id" data-no-title-case data-no-translate>{{ u.name }} ({{ u.schema_name }})</option></select>
              <button type="button" class="lp-btn" (click)="link()" [disabled]="busy || !linkId">{{ 'Link' | t }}</button></div></div>
        </ng-container>

        <!-- v1.26.0: several own databases for a Premium account, duplicate a database -->
        <ng-container *ngIf="tab === 'Databases'">
          <z-cloud-databases [accountId]="c.id"></z-cloud-databases>
        </ng-container>

        <ng-container *ngIf="tab === 'Apps'">
          <div class="zk-card"><div class="zk-scroll"><table class="zk-table cc-apps">
            <tr><th>{{ 'App' | t }}</th><th>{{ 'Licensed' | t }}</th><th>{{ 'Trial' | t }}</th><th>{{ 'Companies (empty = all)' | t }}</th><th>{{ 'Users' | t }}</th><th>{{ 'Valid until' | t }}</th><th>{{ 'Price' | t }}</th><th></th></tr>
            <tr><td>{{ 'Settings + employee master' | t }}</td><td colspan="7"><span class="zk-st included">{{ 'Always' | t }}</span></td></tr>
            <tr><td>HR</td><td colspan="7"><span class="zk-st included">{{ 'Included in every plan – free; a company can be made without it' | t }}</span></td></tr>
            <ng-container *ngFor="let a of appRows; let i = index">
            <tr *ngIf="i === 0 || group(appRows[i - 1].app) !== group(a.app)" class="cc-grp"><td colspan="8">{{ group(a.app) | t }}</td></tr>
            <tr>
              <td>{{ title(a.app) | t }}<small>{{ usedText(a) }}</small></td>
              <td><input type="checkbox" [(ngModel)]="a.licensed" [attr.aria-label]="('Licensed' | t) + ' ' + title(a.app)"></td>
              <td><input type="checkbox" [(ngModel)]="a.trial" [disabled]="!a.licensed" [attr.aria-label]="'Trial' | t"></td>
              <td><input type="number" min="1" [(ngModel)]="a.companies" [disabled]="!a.licensed"></td>
              <td><input type="number" min="1" [(ngModel)]="a.users" [disabled]="!a.licensed"></td>
              <td><input type="date" [(ngModel)]="a.valid_until" [disabled]="!a.licensed"></td>
              <td><input type="number" min="0" [(ngModel)]="a.price" [disabled]="!a.licensed"></td>
              <td><button type="button" class="lp-btn" (click)="saveApp(a)" [disabled]="busy">{{ 'Save' | t }}</button></td></tr>
            </ng-container>
          </table></div></div>
        </ng-container>

        <ng-container *ngIf="tab === 'Invoices'">
          <div class="zk-card"><h2>{{ 'Add an invoice (from Odoo)' | t }}</h2><div class="lp-form">
            <label>{{ 'Invoice number' | t }}<input [(ngModel)]="inv.number"></label>
            <label>{{ 'Amount' | t }}<input type="number" min="0" [(ngModel)]="inv.amount"></label>
            <label>{{ 'Currency' | t }}<input [(ngModel)]="inv.currency" maxlength="3"></label>
            <label>{{ 'Period from' | t }}<input type="date" [(ngModel)]="inv.period_from"></label>
            <label>{{ 'Period to (new renewal date when paid)' | t }}<input type="date" [(ngModel)]="inv.period_to"></label>
            <label>{{ 'Odoo reference' | t }}<input [(ngModel)]="inv.odoo_ref"></label>
            <label class="wide cc-inline"><input type="checkbox" [(ngModel)]="inv.paid"> {{ 'Already paid' | t }}</label>
            <!-- v1.28.0 Odoo link -->
            <label class="wide cc-inline" *ngIf="c.odoo"><input type="checkbox" [(ngModel)]="inv.to_odoo"> {{ 'Make it in Odoo – posted, with the online payment link for the owner (empty invoice number = next ZEO Books number; Odoo adds its own)' | t }}</label></div>
            <p class="zk-note" *ngIf="!c.odoo">{{ 'Odoo is not linked: set ZEO_ODOO_URL, ZEO_ODOO_DB, ZEO_ODOO_LOGIN and ZEO_ODOO_API_KEY in .env to send invoices to Odoo and offer online payment.' | t }}</p>
            <div class="zk-row"><span class="zk-sp"></span><button type="button" class="lp-btn primary" (click)="addInvoice()" [disabled]="busy || (!inv.number.trim() && !inv.to_odoo)">{{ 'Add invoice' | t }}</button></div></div>
          <div class="zk-card"><div class="zk-scroll"><table class="zk-table">
            <tr><th>{{ 'Invoice' | t }}</th><th>{{ 'Date' | t }}</th><th>{{ 'Period' | t }}</th><th>{{ 'Amount' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
            <tr *ngFor="let i of c.invoices"><td>{{ i.number }}<small *ngIf="i.odoo_ref">{{ i.odoo_ref }}</small></td><td>{{ dmy(i.issued_on) }}</td><td>{{ dmy(i.period_from) }} – {{ dmy(i.period_to) }}</td>
              <td>{{ i.amount | number:'1.2-2' }} {{ i.currency }}</td><td><span class="zk-st" [ngClass]="i.state === 'void' ? 'none' : i.state">{{ (i.state === 'paid' ? 'Paid' : i.state === 'void' ? 'Void' : 'Unpaid') | t }}</span><small *ngIf="i.paid_on">{{ dmy(i.paid_on) }}</small></td>
              <td class="cc-inv-act"><span class="zk-note" *ngIf="i.odoo_state">{{ 'Odoo' | t }}: {{ i.odoo_state }}</span>
                <a class="lp-btn" *ngIf="i.pay_url" [href]="i.pay_url" target="_blank" rel="noopener">{{ 'Payment page' | t }}</a>
                <button type="button" class="lp-btn" *ngIf="c.odoo && i.state === 'unpaid' && !i.in_odoo && !i.odoo_ref" (click)="odoo(i, 'push')" [disabled]="busy">{{ 'Send to Odoo' | t }}</button>
                <button type="button" class="lp-btn" *ngIf="c.odoo && i.state === 'unpaid' && (i.in_odoo || i.odoo_ref)" (click)="odoo(i, 'sync')" [disabled]="busy">{{ 'Check payment in Odoo' | t }}</button>
                <button type="button" class="lp-btn" *ngIf="i.state === 'unpaid'" (click)="paid(i)" [disabled]="busy">{{ 'Mark as paid' | t }}</button>
                <button type="button" class="lp-btn danger" *ngIf="i.state !== 'void'" (click)="voidInv(i)" [disabled]="busy" data-void>{{ 'Void / refund' | t }}</button></td></tr>
            <tr *ngIf="!c.invoices.length"><td colspan="6" class="zk-note">{{ 'No invoices yet.' | t }}</td></tr>
          </table></div></div>
        </ng-container>

        <ng-container *ngIf="tab === 'History'">
          <div class="zk-card"><div class="zk-scroll"><table class="zk-table">
            <tr><th>{{ 'When' | t }}</th><th>{{ 'What' | t }}</th><th>{{ 'Who' | t }}</th></tr>
            <tr *ngFor="let h of c.history"><td>{{ h.at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ dmy(h.text) }}</td><td>{{ h.by || '–' }}</td></tr>
          </table></div></div>
        </ng-container>
      </ng-container>

      <!-- ===== Enterprise requests and licences (v1.28.0) ===== -->
      <z-console-enterprise *ngIf="view === 'enterprise' && !denied"></z-console-enterprise>

      <!-- ===== databases (v1.24.0) ===== -->
      <ng-container *ngIf="view === 'databases' && !denied">
        <h1 class="cc-h1">{{ 'Databases' | t }}</h1>
        <p class="zk-note">{{ 'The main database holds the shared cloud (Standard and Advance companies) and the accounts, users and plans. Every Premium account gets its own database, and can add more or duplicate one (customer → Databases).' | t }}</p>
        <div class="zk-card"><div class="zk-scroll"><table class="zk-table">
          <tr><th>{{ 'Database' | t }}</th><th>{{ 'Customer' | t }}</th><th>{{ 'Server' | t }}</th><th>{{ 'Companies' | t }}</th><th>{{ 'Size' | t }}</th><th>{{ 'Status' | t }}</th></tr>
          <tr *ngIf="dbs.main"><td><b data-no-translate>{{ dbs.main.name }}</b><small>{{ 'Main database – shared cloud' | t }}</small></td><td>–</td><td>{{ '(main server)' | t }}</td><td>{{ dbs.main.companies }}</td><td>{{ dbs.main.size_mb | number:'1.0-0' }} MB</td><td><span class="zk-st active">{{ 'Ready' | t }}</span></td></tr>
          <tr *ngFor="let d of dbs.databases" class="click" (click)="d.account_id && go(d.account_id)"><td><b data-no-translate>{{ d.name }}</b><small data-no-translate>{{ d.key }}</small></td><td>{{ d.account }}</td>
            <td>{{ d.host === '(main server)' ? ('(main server)' | t) : d.host }}</td><td>{{ d.companies }}</td><td>{{ d.size_mb != null ? (d.size_mb | number:'1.0-0') + ' MB' : '–' }}</td>
            <td><span class="zk-st" [ngClass]="d.state === 'ready' ? 'active' : (d.state === 'failed' ? 'suspended' : 'trial')">{{ dbState(d.state) }}</span><small class="cc-err" *ngIf="d.note">{{ d.note }}</small></td></tr>
          <tr *ngIf="loaded && !dbs.databases?.length"><td colspan="6" class="zk-note">{{ 'No own databases yet – they are made when an account changes to Premium.' | t }}</td></tr>
        </table></div></div>
        <div class="zk-card zk-note">{{ 'Updates: run python manage.py cloud_migrate after copying a new version – it updates the main database, every own database and every company.' | t }}</div>
      </ng-container>

      <!-- ===== plans ===== -->
      <ng-container *ngIf="view === 'plans' && !denied">
        <h1 class="cc-h1">{{ 'Plans and prices' | t }}</h1>
        <p class="zk-note">{{ 'Defaults for new accounts; each account can be changed on its customer page. Empty = unlimited.' | t }}</p>
        <div class="zk-card"><div class="zk-scroll"><table class="zk-table cc-apps cc-plans">
          <tr><th>{{ 'Plan' | t }}</th><th>{{ 'Included companies' | t }}</th><th>{{ 'Company cap' | t }}</th><th>{{ 'Extra companies' | t }}</th><th>{{ 'Employees' | t }}</th><th>{{ 'Users' | t }}</th><th>{{ 'Storage GB' | t }}</th><th>{{ 'Extra database / year' | t }}</th><th>{{ 'Price / year' | t }}</th><th>{{ 'Extra company' | t }}</th><th>{{ 'App / company' | t }}</th><th>{{ 'On sign-up' | t }}</th><th></th></tr>
          <tr *ngFor="let p of plans"><td><b data-no-translate>{{ p.name }}</b><small>{{ p.hosting_label | t }}{{ p.group_features ? ' · ' + ('group features' | t) : '' }}</small></td>
            <td><input type="number" min="1" [(ngModel)]="p.included_companies"></td><td><input type="number" min="1" [(ngModel)]="p.max_companies"></td>
            <td><input type="checkbox" [(ngModel)]="p.extra_companies"></td>
            <td><input type="number" min="0" [(ngModel)]="p.max_employees"></td><td><input type="number" min="0" [(ngModel)]="p.max_users"></td><td><input type="number" min="0" [(ngModel)]="p.storage_gb"></td>
            <td><input type="number" min="0" [(ngModel)]="p.database_price" [disabled]="p.hosting !== 'own'"></td>
            <td><input type="number" min="0" [(ngModel)]="p.price_year"></td><td><input type="number" min="0" [(ngModel)]="p.extra_company_price"></td><td><input type="number" min="0" [(ngModel)]="p.app_price"></td>
            <td><input type="checkbox" [(ngModel)]="p.active"></td>
            <td><input type="checkbox" [(ngModel)]="p.support_included" [attr.aria-label]="'Support tickets' | t" data-plan-support></td>   <!-- v1.106.17 -->
            <td><input [(ngModel)]="p.support_sla" maxlength="100" [placeholder]="'Default' | t" [attr.aria-label]="'Support SLA' | t" style="width:110px"></td>
            <td><button type="button" class="lp-btn" (click)="savePlan(p)" [disabled]="busy">{{ 'Save' | t }}</button></td></tr>
        </table></div></div>
        <div class="zk-card zk-note">{{ 'Policies: trial 14 days · grace period 15 days, then read-only · data kept 90 days after cancellation · employees counted = active employees · employees using self service only are not users · HR is included free in every plan (an app of its own – a company can be made without it).' | t }}</div>
      </ng-container>

      <!-- ===== v1.67.1 (companies) deleted companies and databases: restore within 30 days (Adept only) ===== -->
      <ng-container *ngIf="view === 'deleted' && !denied">
        <h1 class="cc-h1">{{ 'Deleted companies' | t }}</h1>
        <p class="zk-note">{{ 'A deleted company or database is hidden from everyone and its users are unlinked. It can be restored here until its date; after that the daily job removes it for good. The backup made before the deletion stays on the server.' | t }}</p>
        <div class="zk-card"><div class="zk-scroll"><table class="zk-table" data-deleted-companies>
          <tr><th>{{ 'Company' | t }}</th><th>{{ 'Schema' | t }}</th><th>{{ 'Deleted' | t }}</th><th>{{ 'By' | t }}</th><th>{{ 'Users' | t }}</th><th>{{ 'Restore until' | t }}</th><th></th></tr>
          <tr *ngFor="let x of deleted.companies || []"><td><b>{{ x.name }}</b><small *ngIf="x.db_key">{{ 'with the database {0}' | t:x.db_key }}</small></td>
            <td data-no-translate>{{ x.schema_name }}</td><td>{{ x.deleted_at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ x.by }}</td><td>{{ x.users }}</td><td>{{ x.restore_until | date:'dd/MM/yyyy' }}</td>
            <td><button type="button" class="lp-btn primary" *ngIf="!x.db_key" (click)="restore({ company: x.schema_name }, x.name)" [disabled]="busy" data-restore-company>{{ 'Restore' | t }}</button></td></tr>
          <tr *ngIf="loaded && !deleted.companies?.length"><td colspan="7" class="zk-note">{{ 'No deleted company.' | t }}</td></tr>
        </table></div></div>
        <div class="zk-card" *ngIf="deleted.databases?.length"><div class="zk-scroll"><table class="zk-table">
          <tr><th>{{ 'Database' | t }}</th><th>{{ 'Customer' | t }}</th><th>{{ 'Removed' | t }}</th><th>{{ 'Dropped on' | t }}</th><th>{{ 'Companies' | t }}</th><th></th></tr>
          <tr *ngFor="let d of deleted.databases"><td><b>{{ d.label }}</b><small data-no-translate>{{ d.key }}</small></td><td>{{ d.account }}</td><td>{{ d.retired_on | date:'dd/MM/yyyy' }}</td>
            <td>{{ d.delete_on | date:'dd/MM/yyyy' }}</td><td>{{ d.companies.join(', ') || '–' }}</td>
            <td><button type="button" class="lp-btn primary" (click)="restore({ database: d.key }, d.label)" [disabled]="busy" data-restore-db>{{ 'Restore' | t }}</button></td></tr>
        </table></div></div>
        <div class="zk-card zk-note">{{ 'On the server: python manage.py restore_company --list, then restore_company SCHEMA or restore_database KEY.' | t }}</div>
      </ng-container>

      <!-- ===== v1.105.6 approvals: sign-ups, new companies, databases and copies waiting for Adept ===== -->
      <ng-container *ngIf="view === 'approvals' && !denied">
        <h1 class="cc-h1">{{ 'Approvals' | t }}</h1>
        <p class="zk-note" *ngIf="!reqs.approval_required">{{ 'Approval is off – sign-ups create their company at once. Switch it on in Settings.' | t }}</p>
        <p class="zk-note" *ngIf="reqs.approval_required">{{ 'Approval is on – a sign-up, a new company, a new database or a copy is made only after you approve it here. The details were sent to the enquiry e-mail.' | t }}</p>
        <div class="lp-tabs cc-tabs"><button type="button" *ngFor="let s of reqStates" [class.on]="reqSt === s.k" (click)="reqSt = s.k; loadReqs()">{{ s.t | t }}</button></div>
        <div class="zk-card"><div class="zk-scroll"><table class="zk-table" data-approvals>
          <tr><th>{{ 'Asked' | t }}</th><th>{{ 'What' | t }}</th><th>{{ 'Customer' | t }}</th><th>{{ 'Contact' | t }}</th><th>{{ 'Details' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
          <tr *ngFor="let r of reqs.requests || []" [attr.data-request]="r.id">
            <td>{{ r.created_at | date:'dd/MM/yyyy HH:mm' }}</td>
            <td><b>{{ r.kind_label | t }}</b></td>
            <td><a [routerLink]="['/control/c', r.account.id]">{{ r.account.name }}</a><small>{{ r.account.owner_email }} · {{ r.account.plan }}</small></td>
            <td>{{ r.contact?.name || r.account.owner_name }}<small dir="ltr">{{ r.contact?.phone }}</small><small>{{ r.contact?.country }}<span *ngIf="r.contact?.ip"> · IP {{ r.contact.ip }}</span></small></td>
            <td><span *ngIf="r.payload?.name">{{ r.payload.name }}</span><span *ngIf="r.payload?.label">{{ r.payload.label }}</span>
              <small *ngIf="r.payload?.source_name">{{ 'Copy of {0}' | t:[r.payload.source_name] }}</small><small *ngIf="r.payload?.apps?.length">{{ r.apps }}</small></td>
            <td><span class="zk-st" [class.included]="r.status === 'approved' || r.status === 'done'" [class.overdue]="r.status === 'rejected' || r.status === 'failed'">{{ r.status_label | t }}</span>
              <small *ngIf="r.decided_by">{{ r.decided_by }} · {{ r.decided_at | date:'dd/MM/yyyy' }}</small><small *ngIf="r.note">{{ r.note }}</small></td>
            <td class="cc-req-act"><ng-container *ngIf="r.status === 'pending'">
              <button type="button" class="lp-btn primary" (click)="decide(r, 'approve')" [disabled]="busy" data-approve>{{ 'Approve' | t }}</button>
              <button type="button" class="lp-btn" (click)="decide(r, 'reject')" [disabled]="busy" data-reject>{{ 'Refuse' | t }}</button></ng-container></td></tr>
          <tr *ngIf="loaded && !reqs.requests?.length"><td colspan="7" class="zk-note">{{ 'Nothing here.' | t }}</td></tr>
        </table></div></div>
      </ng-container>

      <!-- ===== v1.106.17 ZEO Books support tickets: who may raise tickets and where they go ===== -->
      <ng-container *ngIf="view === 'support' && !denied">
        <h1 class="cc-h1">{{ 'Support tickets' | t }}</h1>
        <p class="zk-note">{{ 'Customers raise tickets from Help & support inside ZEO Books. Each ticket is made in the Projects app of the support company as a ticket of the customer – assign, reply and log work there.' | t }}</p>
        <div class="zk-card cc-set" *ngIf="sp.settings" data-support-settings>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="sp.settings.support_enabled" data-support-on>
            <span><b>{{ 'Customers can raise support tickets' | t }}</b><small>{{ 'Off: Help & support shows the support e-mail and phone only.' | t }}</small></span></label>
          <label class="cc-f"><span>{{ 'Support company' | t }}</span>
            <select [(ngModel)]="sp.settings.support_schema" data-support-company><option value="">{{ '– choose –' | t }}</option>
              <option *ngFor="let x of sp.companies" [value]="x.schema" data-no-translate>{{ x.name }} ({{ x.schema }})</option></select>
            <small>{{ 'Adept\\'s own company: the tickets arrive in its Projects app.' | t }}</small></label>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="sp.settings.support_trial">
            <span><b>{{ 'Trial accounts may raise tickets' | t }}</b><small>{{ 'Recommended: help during the trial turns more trials into customers.' | t }}</small></span></label>
          <label class="cc-f"><span>{{ 'Grace days after the renewal date' | t }}</span><input type="number" min="0" max="365" [(ngModel)]="sp.settings.support_grace_days">
            <small>{{ 'Tickets are still allowed this many days after an unpaid renewal date.' | t }}</small></label>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="sp.settings.support_admins_only">
            <span><b>{{ 'Only company administrators and the users they choose' | t }}</b><small>{{ 'Off: every user of a subscribed company can raise tickets.' | t }}</small></span></label>
          <label class="cc-f"><span>{{ 'Support e-mail shown to customers' | t }}</span><input type="email" dir="ltr" [(ngModel)]="sp.settings.support_email"></label>
          <label class="cc-f"><span>{{ 'Support phone shown to customers' | t }}</span><input type="tel" dir="ltr" [(ngModel)]="sp.settings.support_phone"></label>
          <div class="lp-act"><button type="button" class="lp-btn primary" (click)="saveSupport()" [disabled]="busy" data-support-save>{{ 'Save' | t }}</button></div>
        </div>
        <div class="zk-card zk-note">{{ 'Who may raise tickets: active accounts on a plan with Support tickets ticked (Plans and prices), trials when allowed above, until the renewal date plus the grace days; Enterprise licences while valid. Always allow or Block a customer below or on its page.' | t }}</div>
        <div class="zk-card" *ngIf="sp.rows"><div class="zk-scroll"><table class="zk-table" data-support-rows>
          <tr><th>{{ 'Customer' | t }}</th><th>{{ 'Plan' | t }}</th><th>{{ 'State' | t }}</th><th>{{ 'Support tickets' | t }}</th><th>{{ 'Now' | t }}</th><th>{{ 'Open / all tickets' | t }}</th></tr>
          <tr *ngFor="let r of sp.rows"><td><b data-no-translate>{{ r.name }}</b><small *ngIf="r.kind === 'licence'">{{ 'Enterprise licence' | t }}</small></td>
            <td>{{ r.plan | t }}</td><td>{{ r.state | t }}</td>
            <td><select [ngModel]="r.support" (ngModelChange)="setSupport(r, $event)" [attr.aria-label]="'Support tickets' | t">
              <option value="">{{ 'Follow the plan' | t }}</option><option value="allow">{{ 'Always allow' | t }}</option><option value="block">{{ 'Block' | t }}</option></select></td>
            <td><span class="zk-st" [ngClass]="r.allowed ? 'active' : 'suspended'">{{ (r.allowed ? 'Allowed' : 'Not allowed') | t }}</span><small *ngIf="!r.allowed">{{ r.reason | t }}</small></td>
            <td>{{ r.open }} / {{ r.total }}</td></tr>
        </table></div></div>
      </ng-container>

      <!-- ===== v1.105.6 console settings: approval of new databases (lead check) ===== -->
      <ng-container *ngIf="view === 'settings' && !denied">
        <h1 class="cc-h1">{{ 'Settings' | t }}</h1>
        <div class="zk-card cc-set" data-console-settings-card>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="cs.approval_required" data-approval-switch>
            <span><b>{{ 'New databases need the console\\'s approval' | t }}</b>
            <small>{{ 'When on, a sign-up makes the login only: its details go to the enquiry e-mail and the company is created after you approve it in Approvals. New companies, databases and copies asked by owners wait for approval too. Use it to check leads and keep competitors out.' | t }}</small></span></label>
          <label class="cc-f"><span>{{ 'Enquiry notification e-mail' | t }}</span>
            <input type="text" [(ngModel)]="cs.enquiry_email" placeholder="info@adept-sol.com" dir="ltr" data-enquiry-email>
            <small>{{ 'One or more addresses, separated by commas. Every request is sent here with the customer\\'s details.' | t }}<span *ngIf="cs.fallback_email"> {{ 'Now: {0} (the server setting).' | t:[cs.fallback_email] }}</span></small></label>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="cs.trial_one_company" data-trial-one>   <!-- v1.105.7 -->
            <span><b>{{ 'A trial account has one company (database) only' | t }}</b>
            <small>{{ 'Off (default): a trial owner can create several companies and databases. On: one company per trial – no second company and no extra database. Each customer can be set differently on its page (Companies during the trial); Adept can always add one.' | t }}</small></span></label>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="cs.tell_customer"><span><b>{{ 'E-mail the customer' | t }}</b><small data-no-title-case>{{ 'when the request is received, approved or refused' | t }}</small></span></label>
          <label class="cc-f"><span>{{ 'Test copies work (days)' | t }}</span><input type="number" min="1" max="90" [(ngModel)]="cs.copy_trial_days">
            <small>{{ 'A copy of a licensed company or database is a neutralized test copy (no e-mails, WhatsApp, SMS, outside AI, connections or online stores) and is read-only after these days. Trial accounts cannot make copies.' | t }}</small></label>
          <!-- v1.107.0 trial rules (each customer can differ on its page) and the alerts to Adept -->
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="cs.trial_all_apps" data-trial-all-apps>
            <span><b>{{ 'Trial: every app' | t }}</b><small>{{ 'On (default): during the free trial any app can be used in any company of the account. Off: only the apps chosen at the sign-up.' | t }}</small></span></label>
          <label class="cc-switch"><input type="checkbox" [(ngModel)]="cs.trial_databases" data-trial-databases>
            <span><b>{{ 'Trial: own databases' | t }}</b><small>{{ 'On (default): during the free trial every plan may add own databases (Create database). After the trial they are part of Premium.' | t }}</small></span></label>
          <label class="cc-f"><span>{{ 'Alerts to Adept' | t }}</span>
            <input type="text" [(ngModel)]="cs.alert_email" [placeholder]="cs.alert_to || 'info@adept-sol.com'" dir="ltr" data-alert-email>
            <small>{{ 'Empty: the enquiry e-mail. Now sent to: {0}' | t:[cs.alert_to || '–'] }}</small></label>
          <div class="cc-alerts" *ngIf="cs.alerts"><label class="cc-inline" *ngFor="let k of alertKeys()"><input type="checkbox" [(ngModel)]="cs.alerts[k]"> {{ cs.alert_kinds[k] | t }}</label></div>
          <div class="lp-act"><button type="button" class="lp-btn primary" (click)="saveSettings()" [disabled]="busy" data-save-settings>{{ 'Save' | t }}</button>
            <small *ngIf="cs.updated_by">{{ 'Last changed by {0} on {1}' | t:[cs.updated_by, (cs.updated_at | date:'dd/MM/yyyy HH:mm')] }}</small></div>
        </div>
        <div class="zk-card zk-note">{{ 'Trial accounts never make copies. Every app and own databases during the trial follow the switches above (or the customer page). One company per trial only when switched on above or on the customer page. Adept can still add a company or an app to a trial from the customer page.' | t }}</div>
      </ng-container>

      <!-- ===== unlinked ===== -->
      <ng-container *ngIf="view === 'unlinked' && !denied">
        <h1 class="cc-h1">{{ 'Companies without an account' | t }}</h1>
        <p class="zk-note">{{ 'Companies made before ZEO Cloud or by an administrator. They have no limits until they are linked to a customer (customer page → Companies).' | t }}</p>
        <div class="zk-card"><table class="zk-table"><tr><th>{{ 'Company' | t }}</th><th>{{ 'Schema' | t }}</th></tr>
          <tr *ngFor="let u of unlinked"><td>{{ u.name }}</td><td>{{ u.schema_name }}</td></tr></table></div>
      </ng-container>
      <p class="cc-ver">ZEO Books · {{ 'Version' | t }} {{ version }}</p>
    </main>
  </div>
</div>`,
})
export class CloudConsoleComponent implements OnInit, OnDestroy {
  view = 'customers'; denied = false; msg = ''; bad = false; busy = false; loaded = false; version = APP_VERSION;
  list: any[] = []; counts: any = {}; plans: any[] = []; industries: any[] = []; unlinked: any[] = [];
  q = ''; fPlan = ''; fStatus = ''; fSoon = false;
  c: any = null; ed: any = {}; tab = 'Overview'; tabs = ['Overview', 'Companies', 'Databases', 'Apps', 'Invoices', 'History'];
  appRows: any[] = []; paidApps = PAID;
  // v1.67.3 (apps): the apps of a new company – HR is an app of its own (free); an app brings what it needs
  coApps = ['hrms', ...PAID]; appNote = '';
  static NEEDS: Record<string, string[]> = { payroll: ['hrms'], people: ['hrms'] };
  needs(k: string): string { return (CloudConsoleComponent.NEEDS[k] || []).map(d => T(this.title(d))).join(', '); }
  nw: any = this.blank(); nc: any = { name: '', industry: 'OTH', apps: ['hrms'], db: '' }; inv: any = this.blankInv(); linkId = 0;
  job = ''; jobText = ''; private poll: any = null; private sub: any;
  moves: any[] = []; dbs: any = {}; cp: any = { open: false, plan: '' }; private mpoll: any = null;   // v1.24.0
  // v1.106.18 import of an on-premise company
  im: any = { file: null, to: 'shared', schema: '', name: '', check: null, job: '', st: null }; private ipoll: any = null;
  imPick(e: any): void { this.im.file = e?.target?.files?.[0] || null; this.im.check = null; this.im.st = null; }
  imRunning(): boolean { return this.im.st?.state === 'running'; }
  async imRun(check: boolean): Promise<void> {
    if (!this.im.file || !this.c) { return; }
    if (!check && !(await zConfirm(T('Import {0} into {1}? Nothing changes if it fails.', this.im.check?.company || '', this.c.name)))) { return; }
    const f = new FormData();
    f.append('file', this.im.file); f.append('to', this.im.to || 'shared'); f.append('schema', (this.im.schema || '').trim()); f.append('name', (this.im.name || '').trim());
    if (check) { f.append('check', '1'); }
    this.busy = true; this.msg = '';
    try {
      const r: any = await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/import/`, f));
      if (check) { this.im.check = r; } else { this.im.job = r.job; this.im.st = { state: 'running', percent: 0, step: 'Waiting' }; this.imPoll(); }
    } catch (e: any) { this.say(err(e, T('Could not read the file.')), true); }
    this.busy = false;
  }
  private imPoll(): void {
    clearInterval(this.ipoll);
    this.ipoll = setInterval(async () => {
      try {
        const st: any = await firstValueFrom(this.http.get(`${API()}/imports/${this.im.job}/`));
        this.im.st = st;
        if (st.state !== 'running') { clearInterval(this.ipoll); this.ipoll = null; if (st.state === 'done') { try { this.show(await firstValueFrom(this.http.get(`${API()}/customers/${this.c.id}/`))); } catch { /* the list refreshes later */ } } }
      } catch { /* keep polling */ }
    }, 1500);
  }

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.sub = this.route.paramMap.subscribe(p => {
      const v = this.route.snapshot.data['view'] || 'customers';
      this.view = v; this.msg = '';
      const carried = (history.state || {}).consoleMsg;   // v1.106.16 a message from the page before (Create account)
      if (carried) { this.msg = carried; this.bad = false; try { history.replaceState({ ...history.state, consoleMsg: null }, ''); } catch { /* shown once */ } }
      this.common();
      if (v === 'customers') { this.loadList(); }
      if (v === 'customer') { this.loadOne(+(p.get('id') || 0)); this.loadSettings(); }   // v1.105.7 the console default for the trial choice
      if (v === 'unlinked') { this.loadUnlinked(); }
      if (v === 'databases') { this.loadDbs(); }
      if (v === 'deleted') { this.loadDeleted(); }   // v1.67.1 (companies)
      if (v === 'approvals') { this.loadReqs(); }   // v1.105.6
      if (v === 'settings') { this.loadSettings(); }
      if (v === 'support') { this.loadSupport(); }   // v1.106.17
      this.countPending();
      this.countFailed();   // v1.107.0
    });
  }
  OPS = ['trials', 'programs', 'jobs', 'health', 'retired', 'countries', 'log'];   // v1.107.0 shown by z-console-ops
  failedN = 0;
  async countFailed(): Promise<void> {
    try { const r: any = await firstValueFrom(this.http.get(`${API()}/jobs/?state=open`)); this.failedN = r.open || 0; } catch { /* */ }
  }
  alertKeys(): string[] { return Object.keys(this.cs?.alert_kinds || {}); }
  async exportCustomers(): Promise<void> {   // v1.107.0
    this.busy = true;
    try {
      const b = await firstValueFrom(this.http.get(`${API()}/customers/export/`, { responseType: 'blob' }));
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `zeo-cloud-customers-${new Date().toISOString().slice(0, 10)}.xlsx`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.say(err(e, T('Not loaded.')), true); }
    this.busy = false;
  }
  async voidInv(i: any): Promise<void> {   // v1.107.0 refund: rewards and margins of this invoice cancelled or clawed back
    if (!(await zConfirm(T('Void invoice {0}? Use it for a refund or a cancelled invoice: referral rewards and partner margins of this invoice are cancelled or clawed back.', i.number)))) { return; }
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.post(`${API()}/invoices/${i.id}/void/`, { reason: 'refund' }))); this.say(T('Invoice {0} is void.', i.number), false); }
    catch (e) { this.say(err(e, T('Not done.')), true); }
    this.busy = false;
  }
  ngOnDestroy(): void { this.sub?.unsubscribe(); if (this.poll) { clearInterval(this.poll); } if (this.mpoll) { clearInterval(this.mpoll); } if (this.ipoll) { clearInterval(this.ipoll); } }

  private blank(): any { return { name: '', owner_name: '', owner_email: '', trn: '', country: 'United Arab Emirates', plan: 'advance', start_mode: 'trial', start: '', max_employees: null, max_users: null, storage_gb: null, apps: ['hrms'] as string[], company: '', industry: 'OTH' }; }
  private blankInv(): any { return { number: '', amount: null, currency: 'AED', period_from: '', period_to: '', odoo_ref: '', paid: false, to_odoo: false }; }

  async common(): Promise<void> {
    try {
      if (!this.plans.length) { const r: any = await firstValueFrom(this.http.get(`${API()}/plans/`)); this.plans = r.plans; this.planDefaults(); }
      if (!this.industries.length) { const r: any = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/cloud/api/signup/plans/`)); this.industries = r.industries || []; }
    } catch (e: any) { if (e?.status === 403) { this.denied = true; } }
  }
  async loadList(): Promise<void> {
    const ps = new URLSearchParams();
    if (this.q.trim()) { ps.set('q', this.q.trim()); } if (this.fPlan) { ps.set('plan', this.fPlan); } if (this.fStatus) { ps.set('status', this.fStatus); } if (this.fSoon) { ps.set('renewal', '30'); }
    try { const r: any = await firstValueFrom(this.http.get(`${API()}/customers/?${ps}`)); this.list = r.customers; this.counts = r.counts; this.loaded = true; }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('The customers could not be loaded.')), true); } }
  }
  async loadOne(id: number): Promise<void> {
    try { this.show(await firstValueFrom(this.http.get(`${API()}/customers/${id}/`))); }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('The customer could not be loaded.')), true); } }
    this.loadUnlinked();
    this.loadMoves();
  }
  // ---- v1.24.0 own databases and moves
  async loadDbs(): Promise<void> {
    try { this.dbs = await firstValueFrom(this.http.get(`${API()}/databases/`)); this.loaded = true; }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('Not loaded.')), true); } }
  }
  async loadMoves(): Promise<void> {
    if (!this.c) { return; }
    try {
      const open = new Set(this.moves.filter(m => m.open).map(m => m.id));
      const r: any[] = await firstValueFrom(this.http.get<any[]>(`${API()}/customers/${this.c.id}/moves/`));
      r.forEach(m => m.open = open.has(m.id));
      const was = this.moves.some(m => m.state === 'running' || m.state === 'waiting');
      this.moves = r;
      r.forEach(m => { if (m.state === 'running' || m.state === 'waiting') { this.watched.add(m.id); } });
      const now = r.some(m => m.state === 'running' || m.state === 'waiting');
      if (now && !this.mpoll) { this.mpoll = setInterval(() => this.loadMoves(), 2000); }
      if (!now && this.mpoll) { clearInterval(this.mpoll); this.mpoll = null; }
      if (was && !now) { this.show(await firstValueFrom(this.http.get(`${API()}/customers/${this.c.id}/`))); }
    } catch { /* keep the list */ }
  }
  watched = new Set<number>();   // v1.62.1 moves with a progress card (running, or finished after being seen running – until Close)
  moveCards(): any[] { return this.moves.filter(m => this.watched.has(m.id)); }
  moveTitle(m: any): string { return T('Moving {0} to {1}', m.company, m.target ? (m.to_label || m.target) : T('Shared cloud')); }
  byId(_i: number, m: any): any { return m.id; }
  moving(x: any): any { return this.moves.find(m => m.company_id === x.id && (m.state === 'running' || m.state === 'waiting')) || null; }
  moveClass(s: string): string { return ({ done: 'active', running: 'trial', waiting: 'trial', failed: 'suspended', rolled_back: 'none' } as any)[s] || ''; }
  moveState(m: any): string { return T(({ done: 'Done', running: 'Running', waiting: 'Waiting', failed: 'Failed – nothing changed', rolled_back: 'Moved back' } as any)[m.state] || m.state); }
  dbState(s: string): string { return T(({ ready: 'Ready', creating: 'Creating', failed: 'Failed', retired: 'Retired' } as any)[s] || s); }
  async move(x: any, to: string): Promise<void> {
    const q = to === 'own' ? T('Move {0} to the own database? The company is closed for a minute or two while it moves.', x.name)
                           : T('Move {0} to the shared cloud? The company is closed for a minute or two while it moves.', x.name);
    if (!(await zConfirm(q))) { return; }
    this.busy = true;
    try { const r: any = await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/moves/`, { company: x.id, to })); if (r?.id) { this.watched.add(r.id); } this.msg = ''; await this.loadMoves(); }
    catch (e) { this.say(err(e, T('The move could not start.')), true); }
    this.busy = false;
  }
  async back(m: any): Promise<void> {
    if (!(await zConfirm(T('Move {0} back to {1}, with its current data?', m.company, T(m.from) + (m.source ? ' ' + m.source : ''))))) { return; }
    this.busy = true;
    try { const r: any = await firstValueFrom(this.http.post(`${API()}/moves/${m.id}/`, { back: true })); if (r?.id) { this.watched.add(r.id); } this.msg = ''; await this.loadMoves(); }
    catch (e) { this.say(err(e, T('Not moved back.')), true); }
    this.busy = false;
  }
  cpNote(): string {
    const p = this.plans.find(x => x.code === this.cp.plan); if (!p || !this.c) { return ''; }
    const n = (this.c.companies || []).filter((x: any) => !x.archived).length;
    const own = (this.c.companies || []).filter((x: any) => x.db_alias).length;
    // v1.106.16 (console QA) "1 company", not "1 companies"
    if (p.hosting === 'own' && own < n) { return n - own === 1 ? T('Premium: an own database is made for {0} and its company moves there.', this.c.name)
      : T('Premium: an own database is made for {0} and its {1} companies move there, one after the other.', this.c.name, n - own); }
    if (p.hosting !== 'own' && own) { return own === 1 ? T('1 company moves from the own database to the shared cloud.') : T('{0} companies move from the own database to the shared cloud, one after the other.', own); }
    return T('No company moves.');
  }
  async changePlan(): Promise<void> {
    const p = this.plans.find(x => x.code === this.cp.plan);
    if (!(await zConfirm(T('Change {0} to {1}? {2}', this.c.name, p?.name || '', this.cpNote())))) { return; }
    this.busy = true;
    try {
      let r: any;
      try {
        r = await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/change-plan/`, { plan: this.cp.plan }));
      } catch (e: any) {   // v1.106.17 (QA 11/16): the new plan allows less than the account uses – the server lists it, the owner confirms
        if (!e?.error?.confirm_over) { throw e; }
        if (!(await zConfirm(e.error.detail))) { this.busy = false; return; }
        r = await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/change-plan/`, { plan: this.cp.plan, confirm_over: true }));
      }
      this.show(r); this.cp.open = false;
      this.say(r.moving?.length === 1 ? T('Plan changed. 1 company is moving – see Companies.') : r.moving?.length ? T('Plan changed. {0} companies are moving – see Companies.', r.moving.length) : T('Plan changed.'), false);
      setTimeout(() => this.loadMoves(), 1500);
    } catch (e) { this.say(err(e, T('The plan was not changed.')), true); }
    this.busy = false;
  }
  async loadUnlinked(): Promise<void> {
    try { this.unlinked = await firstValueFrom(this.http.get<any[]>(`${API()}/unlinked/`)); } catch { this.unlinked = []; }
  }
  private show(c: any): void {
    this.c = c;
    this.ed = { plan: c.plan.code, trial_ends: c.trial_ends, renews_on: c.renews_on, grace_days: c.grace_days, extra_companies: c.extra_companies,
      max_employees: c.max_employees, max_users: c.max_users, storage_gb: c.storage_gb, allowed_email_domain: c.allowed_email_domain, notes: c.notes,
      contact_name: c.contact_name || '', contact_phone: c.contact_phone || '',   // v1.67.2 (signup)
      trial_companies: c.trial_companies || '',   // v1.105.7
      support: c.support || '',   // v1.106.17
    };
    this.appRows = PAID.map(k => {
      const l = c.apps[k] || {}; const st = l.state || 'none';
      return { app: k, licensed: st !== 'none', trial: st === 'trial', companies: l.companies ?? null, users: l.users ?? null, valid_until: l.valid_until || '',
               price: c.app_prices?.[k] ?? null, used: l.used, state: st };   // v1.106.16 (console QA) the saved price is shown (Save no longer wipes it)
    });
  }
  summary(): string {
    const n = this.list.length; const c = this.counts || {};
    const parts = [T('{0} accounts', n)];
    for (const [k, l] of [['active', 'active'], ['trial', 'in trial'], ['grace', 'in grace period'], ['suspended', 'suspended']]) { if (c[k]) { parts.push(`${c[k]} ${T(l)}`); } }
    return parts.join(' · ');
  }
  statusText(c: any): string {
    if (c.status === 'trial') { return T('Trial · {0} days left', c.days_left ?? 0); }
    if (c.status === 'grace') { return T('Grace · {0} days left', c.days_left ?? 0); }
    return T(({ active: 'Active', suspended: 'Suspended · read-only', cancelled: 'Cancelled' } as any)[c.status] || c.status);
  }
  go(id: number): void { this.router.navigate(['/control/c', id]); }
  title(k: string): string { return TITLES[k] || k; }
  appsOf(keys: string[]): string { return (keys || []).map(k => T(TITLES[k] || k)).join(', '); }
  usedText(a: any): string { return a.licensed && a.companies ? T('{0} of {1} companies used', a.used ?? 0, a.companies) : ''; }
  toggle(arr: string[], k: string, ev?: any): void {   // v1.67.3 (apps) Payroll / People bring HR; HR stays while they are ticked
    this.appNote = '';
    const i = arr.indexOf(k);
    if (i >= 0) {
      const users = arr.filter(a => (CloudConsoleComponent.NEEDS[a] || []).includes(k));
      if (users.length) { this.appNote = T('{0} needs {1} – untick {0} first.', users.map(u => T(this.title(u))).join(', '), T(this.title(k))); if (ev?.target) { ev.target.checked = true; } return; }
      arr.splice(i, 1); return;
    }
    const add = (CloudConsoleComponent.NEEDS[k] || []).filter(d => !arr.includes(d));
    arr.push(...add, k);
    if (add.length) { this.appNote = T('{0} needs {1}: {1} is ticked too.', T(this.title(k)), add.map(d => T(this.title(d))).join(', ')); }
  }
  /** v1.106.16 (console QA) Enterprise is not a ZEO Cloud plan (client's own servers, Console › Enterprise) – not offered for an account */
  /** v1.106.16 (console QA) dates inside the history texts as dd/MM/yyyy, like every other date of the console */
  dmy(s: any): string { return String(s ?? '').replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g, '$3/$2/$1'); }
  cloudPlans(): any[] { return this.plans.filter(p => p.hosting !== 'enterprise'); }
  planDefaults(): void {
    const p = this.plans.find(x => x.code === this.nw.plan); if (!p) { return; }
    this.nw.max_employees = p.max_employees; this.nw.max_users = p.max_users; this.nw.storage_gb = p.storage_gb;
  }

  async create(): Promise<void> {
    this.busy = true;
    const p = this.plans.find(x => x.code === this.nw.plan) || {};
    const body: any = { ...this.nw };
    for (const k of ['max_employees', 'max_users', 'storage_gb']) { if (body[k] === p[k]) { body[k] = null; } }
    if (this.nw.company.trim()) { body.company = { name: this.nw.company.trim(), industry: this.nw.industry }; } else { delete body.company; }
    try {
      const r: any = await firstValueFrom(this.http.post(`${API()}/customers/`, body));
      this.nw = this.blank(); this.planDefaults();
      // v1.106.16 (console QA) the customer page is a new page: the message goes with the navigation (it was set on the page being closed)
      const text = r.job ? T('Account created. The first company is being created – it shows under Companies in about a minute.') : T('Account created.');
      await this.router.navigate(['/control/c', r.account.id], { state: { consoleMsg: text } });
    } catch (e) { this.say(err(e, T('The account could not be created.')), true); }
    this.busy = false;
  }
  async save(): Promise<void> {
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.patch(`${API()}/customers/${this.c.id}/`, this.ed))); this.say(T('Saved.'), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async act(action: string): Promise<void> {
    const sure: Record<string, string> = { suspend: 'Suspend this account? Its companies become read-only.', cancel: 'Cancel this account? Sign-in to its companies is closed; the data is kept 90 days.' };
    if (sure[action] && !(await zConfirm(T(sure[action])))) { return; }
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/action/`, { action }))); this.say(T('Done.'), false); }
    catch (e) { this.say(err(e, T('Not done.')), true); }
    this.busy = false;
  }
  async saveApp(a: any): Promise<void> {
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.put(`${API()}/customers/${this.c.id}/apps/`, a))); this.say(T('{0} saved.', T(this.title(a.app))), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async addInvoice(): Promise<void> {
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/invoices/`, this.inv))); this.inv = this.blankInv(); this.say(T('Invoice added.'), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async paid(i: any): Promise<void> {
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.post(`${API()}/invoices/${i.id}/paid/`, {}))); this.say(T('Invoice {0} marked as paid.', i.number), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  /** v1.28.0 – send the invoice to Odoo, or read its payment state there. */
  async odoo(i: any, action: 'push' | 'sync'): Promise<void> {
    this.busy = true;
    try {
      const r: any = await firstValueFrom(this.http.post(`${API()}/invoices/${i.id}/odoo/`, { action }));
      this.show(r);
      const now = (r.invoices || []).find((x: any) => x.id === i.id) || {};
      this.say(action === 'push' ? T('Invoice {0} is in Odoo as {1}.', i.number, now.odoo_ref || '') :
        (now.state === 'paid' ? T('Paid in Odoo – invoice {0} is paid.', i.number) : T('Not paid yet in Odoo ({0}).', now.odoo_state || '–')), false);
    } catch (e) { this.say(err(e, T('Odoo could not be reached.')), true); }
    this.busy = false;
  }
  async archive(x: any): Promise<void> {
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/companies/`, { company: x.id, archive: !x.archived }))); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async link(): Promise<void> {
    this.busy = true;
    try { this.show(await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/companies/`, { link: this.linkId }))); this.linkId = 0; this.loadUnlinked(); this.say(T('Company linked.'), false); }
    catch (e) { this.say(err(e, T('Not linked.')), true); }
    this.busy = false;
  }
  async makeCompany(): Promise<void> {
    this.busy = true;
    try {
      const r: any = await firstValueFrom(this.http.post(`${API()}/customers/${this.c.id}/companies/`, this.nc));
      this.job = r.job; this.jobText = T('Creating {0}…', this.nc.name);
      this.poll = setInterval(async () => {
        try {
          const s: any = await firstValueFrom(this.http.get(`${environment.apiBaseUrl}/cloud/api/jobs/${this.job}/`));
          this.jobText = T('Creating {0}: {1}', this.nc.name, T(s.step || ''));
          if (s.state !== 'running') {
            clearInterval(this.poll); this.poll = null; this.job = '';
            if (s.state === 'done') { this.say(T('{0} is ready.', this.nc.name), false); this.nc = { name: '', industry: 'OTH', apps: ['hrms'], db: '' }; this.loadOne(this.c.id); }
            else { this.say(s.error || T('The company could not be created.'), true); }
          }
        } catch { /* keep trying */ }
      }, 2500);
    } catch (e) { this.say(err(e, T('The company could not be created.')), true); }
    this.busy = false;
  }
  async savePlan(p: any): Promise<void> {
    this.busy = true;
    try { const r: any = await firstValueFrom(this.http.put(`${API()}/plans/`, p)); this.plans = r.plans; this.say(T('{0} saved.', p.name), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  private say(m: string, b: boolean): void { this.msg = m; this.bad = b; }

  // v1.105.6 approvals and console settings
  reqs: any = {}; reqSt = 'pending'; pendingN = 0; cs: any = {};
  reqStates = [{ k: 'pending', t: 'Waiting' }, { k: 'approved', t: 'Approved' }, { k: 'rejected', t: 'Refused' }, { k: 'all', t: 'All' }];
  group(k: string): string { return GROUP(k); }
  async countPending(): Promise<void> {
    try { const r: any = await firstValueFrom(this.http.get(`${API()}/requests/?status=pending`)); this.pendingN = r.pending || 0; } catch { /* not staff */ }
  }
  async loadReqs(): Promise<void> {
    try { this.reqs = await firstValueFrom(this.http.get(`${API()}/requests/?status=${this.reqSt}`)); this.pendingN = this.reqs.pending || 0; this.loaded = true; }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('Not loaded.')), true); } }
  }
  async decide(r: any, action: 'approve' | 'reject'): Promise<void> {
    let note = '';
    if (action === 'reject') {
      // v1.106.16 (console QA) the console's own window instead of the browser's prompt box
      const n = await zPrompt(T('Why is it refused? (sent to the customer – optional)'), { title: T('Refuse {0}?', r.account.name), ok: 'Refuse', danger: true,
        input: { label: T('Reason'), multiline: true } });
      if (n === null) { return; }
      note = n;
    } else if (!(await zConfirm(T('Approve {0} for {1}? It is made now and the customer gets an e-mail.', T(r.kind_label), r.account.name), { title: T('Approve?'), ok: 'Approve' }))) { return; }
    this.busy = true;
    try { await firstValueFrom(this.http.post(`${API()}/requests/${r.id}/`, { action, note })); this.say(action === 'approve' ? T('Approved – it is being made now.') : T('Refused.'), false); await this.loadReqs(); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  // v1.106.17 ZEO Books support tickets
  sp: any = {};
  async loadSupport(): Promise<void> {
    try { this.sp = await firstValueFrom(this.http.get(`${API()}/support/`)); this.loaded = true; }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('Not loaded.')), true); } }
  }
  async saveSupport(): Promise<void> {
    this.busy = true;
    try { this.sp = await firstValueFrom(this.http.patch(`${API()}/support/`, this.sp.settings)); this.say(T('Saved.'), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async setSupport(r: any, v: string): Promise<void> {
    this.busy = true;
    try { this.sp = await firstValueFrom(this.http.post(`${API()}/support/`, { kind: r.kind, id: r.id, support: v })); this.say(T('{0} saved.', r.name), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async loadSettings(): Promise<void> {
    try { this.cs = await firstValueFrom(this.http.get(`${API()}/settings/`)); this.loaded = true; }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('Not loaded.')), true); } }
  }
  async saveSettings(): Promise<void> {
    this.busy = true;
    try { this.cs = await firstValueFrom(this.http.patch(`${API()}/settings/`, this.cs)); this.say(T('Saved.'), false); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }

  // v1.67.1 (companies) deleted companies / databases – restore within 30 days
  deleted: any = {};
  async loadDeleted(): Promise<void> {
    try { this.deleted = await firstValueFrom(this.http.get(`${API()}/deleted/`)); this.loaded = true; }
    catch (e: any) { if (e?.status === 403) { this.denied = true; } else { this.say(err(e, T('Not loaded.')), true); } }
  }
  async restore(body: any, name: string): Promise<void> {
    if (!(await zConfirm(T('Restore {0}? It becomes active again and its users are linked again.', name), { title: T('Restore {0}?', name), ok: 'Restore' }))) { return; }
    this.busy = true;
    try { const r: any = await firstValueFrom(this.http.post(`${API()}/deleted/`, body)); this.deleted = r; this.say(r.detail || T('Restored.'), false); }
    catch (e) { this.say(err(e, T('Not restored.')), true); }
    this.busy = false;
  }
}

export const CONTROL_ROUTES: Routes = [
  { path: '', component: CloudConsoleComponent, data: { view: 'customers', title: 'Control console' } },
  { path: 'new', component: CloudConsoleComponent, data: { view: 'new', title: 'New customer' } },
  { path: 'c/:id', component: CloudConsoleComponent, data: { view: 'customer', title: 'Customer' } },
  { path: 'plans', component: CloudConsoleComponent, data: { view: 'plans', title: 'Plans and prices' } },
  { path: 'support', component: CloudConsoleComponent, data: { view: 'support', title: 'Support tickets' } },   // v1.106.17
  { path: 'unlinked', component: CloudConsoleComponent, data: { view: 'unlinked', title: 'Companies without an account' } },
  { path: 'databases', component: CloudConsoleComponent, data: { view: 'databases', title: 'Databases' } },   // v1.24.0
  { path: 'enterprise', component: CloudConsoleComponent, data: { view: 'enterprise', title: 'Enterprise' } },   // v1.28.0
  { path: 'deleted', component: CloudConsoleComponent, data: { view: 'deleted', title: 'Deleted companies' } },   // v1.67.1 (companies)
  { path: 'approvals', component: CloudConsoleComponent, data: { view: 'approvals', title: 'Approvals' } },   // v1.105.6
  { path: 'settings', component: CloudConsoleComponent, data: { view: 'settings', title: 'Console settings' } },
  // v1.107.0
  { path: 'trials', component: CloudConsoleComponent, data: { view: 'trials', title: 'Trials' } },
  { path: 'programs', component: CloudConsoleComponent, data: { view: 'programs', title: 'Referrals and partners' } },
  { path: 'jobs', component: CloudConsoleComponent, data: { view: 'jobs', title: 'Failed jobs' } },
  { path: 'health', component: CloudConsoleComponent, data: { view: 'health', title: 'Server health' } },
  { path: 'retired', component: CloudConsoleComponent, data: { view: 'retired', title: 'Removed databases' } },
  { path: 'countries', component: CloudConsoleComponent, data: { view: 'countries', title: 'Country list' } },
  { path: 'log', component: CloudConsoleComponent, data: { view: 'log', title: 'Console log' } },
];
