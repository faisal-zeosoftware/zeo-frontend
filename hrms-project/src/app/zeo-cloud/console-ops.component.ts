/* v1.107.0 control console: server health, failed jobs, trials, Refer & Earn and the Partner Program (referrers, partners, deal
   registrations, payouts), country list clean-up, removed databases, console log – and, on the customer page, the diagnosis ("why can't
   this customer …"), the trial rules for this customer, the owner's view, an e-mail to the owner and the referrer / partner of record.
   Shown by CloudConsoleComponent for its views; Adept staff only (the API refuses everyone else). */
import { Component, Input, OnChanges, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { I18N_UI, i18nT } from '../shared-ui/i18n.service';
import { zConfirm } from '../shared-ui/z-confirm';

const T = (t: string, ...a: any[]) => i18nT(t, a.length ? a : null);
const API = () => `${environment.apiBaseUrl}/cloud/api/console`;
function err(e: any, fb: string): string { const b = e?.error; return b?.detail || (typeof b === 'string' && b.length < 300 ? b : fb); }

@Component({
  selector: 'z-console-ops',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ...I18N_UI],
  styleUrls: ['../leave-policy/leave-policy.css', './cloud.css', './console.css'],
  template: `
<div class="lp-msg" *ngIf="msg" [class.err]="bad" role="status">{{ msg }}</div>

<!-- ===== server health ===== -->
<ng-container *ngIf="view === 'health'">
  <div class="zk-row"><h1 class="cc-h1">{{ 'Server health' | t }}</h1><span class="zk-sp"></span>
    <span class="zk-st" [ngClass]="cls(h?.state)" *ngIf="h" data-health-overall>{{ stateText(h.state) | t }}</span>
    <button type="button" class="lp-btn" (click)="load()" [disabled]="busy">{{ 'Check again' | t }}</button></div>
  <p class="zk-note" *ngIf="h">{{ 'Version {0} · checked {1}' | t:[h.version, (h.at | date:'dd/MM/yyyy HH:mm')] }}</p>
  <div class="zk-card cc-tablecard" *ngIf="h"><table class="zk-table" data-health>
    <tr><th>{{ 'Check' | t }}</th><th>{{ 'State' | t }}</th><th>{{ 'Details' | t }}</th></tr>
    <tr *ngFor="let x of h.checks" [attr.data-check]="x.name"><td><b>{{ x.name | t }}</b></td>
      <td><span class="zk-st" [ngClass]="cls(x.state)">{{ stateText(x.state) | t }}</span></td><td>{{ x.text }}</td></tr></table></div>
</ng-container>

<!-- ===== failed jobs ===== -->
<ng-container *ngIf="view === 'jobs'">
  <div class="zk-row"><h1 class="cc-h1">{{ 'Failed jobs' | t }}</h1><span class="zk-sp"></span>
    <select class="zk-in" [(ngModel)]="jobState" (change)="load()" [attr.aria-label]="'Status' | t">
      <option value="open">{{ 'Open' | t }}</option><option value="retried">{{ 'Retried' | t }}</option><option value="dismissed">{{ 'Dismissed' | t }}</option><option value="all">{{ 'All' | t }}</option></select></div>
  <p class="zk-note">{{ 'Sign-ups and company creations that failed. Try again makes the company with what was asked; the customer does not need to sign up again.' | t }}</p>
  <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table" data-jobs>
    <tr><th>{{ 'When' | t }}</th><th>{{ 'Customer' | t }}</th><th>{{ 'Company' | t }}</th><th>{{ 'What' | t }}</th><th>{{ 'Step' | t }}</th><th>{{ 'Error' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
    <tr *ngFor="let j of jobs" [attr.data-job]="j.id"><td>{{ j.at | date:'dd/MM/yyyy HH:mm' }}</td>
      <td><a *ngIf="j.account" [routerLink]="['/control/c', j.account]">{{ j.customer }}</a></td><td>{{ j.name }}</td><td>{{ kindText(j.kind) | t }}</td>
      <td>{{ j.step }}</td><td class="cc-err"><small>{{ j.error }}</small></td>
      <td><span class="zk-st" [ngClass]="j.state === 'open' ? 'suspended' : 'none'">{{ jobStateText(j.state) | t }}</span><small *ngIf="j.handled_by">{{ j.handled_by }}</small></td>
      <td class="cc-inv-act"><button type="button" class="lp-btn primary" *ngIf="j.can_retry" (click)="jobAct(j, 'retry')" [disabled]="busy" data-retry>{{ 'Try again' | t }}</button>
        <button type="button" class="lp-btn" *ngIf="j.state === 'open'" (click)="jobAct(j, 'dismiss')" [disabled]="busy">{{ 'Dismiss' | t }}</button></td></tr>
    <tr *ngIf="!jobs.length"><td colspan="8" class="zk-note">{{ 'No failed jobs.' | t }}</td></tr></table></div></div>
</ng-container>

<!-- ===== trial follow-up ===== -->
<ng-container *ngIf="view === 'trials'">
  <div class="zk-row"><h1 class="cc-h1">{{ 'Trials' | t }}</h1><span class="zk-sp"></span>
    <label class="cc-chk">{{ 'Sign-ups of the last' | t }} <select class="zk-in" [(ngModel)]="trDays" (change)="load()"><option [ngValue]="7">7</option><option [ngValue]="14">14</option><option [ngValue]="30">30</option></select> {{ 'days' | t }}</label></div>
  <ng-container *ngFor="let sec of [['ending', 'Trials ending in 3 days'], ['new', 'New sign-ups'], ['ended', 'Trials ended in the last 14 days (not paid)']]">
    <h2 class="cc-h2">{{ sec[1] | t }} <span class="zk-note">({{ tr[sec[0]]?.length || 0 }})</span></h2>
    <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table" [attr.data-trials]="sec[0]">
      <tr><th>{{ 'Customer' | t }}</th><th>{{ 'Contact' | t }}</th><th>{{ 'Plan' | t }}</th><th>{{ 'Trial ends' | t }}</th><th>{{ 'Last sign-in' | t }}</th><th>{{ 'Companies' | t }}</th><th>{{ 'Apps used' | t }}</th><th>{{ 'Source' | t }}</th><th></th></tr>
      <tr *ngFor="let a of tr[sec[0]] || []"><td><a [routerLink]="['/control/c', a.id]"><b>{{ a.name }}</b></a><small>{{ a.owner_email }}</small></td>
        <td>{{ a.contact }}<small dir="ltr">{{ a.phone }}</small></td><td>{{ a.plan }}</td><td>{{ a.trial_ends | date:'dd/MM/yyyy' }}</td>
        <td>{{ a.last_signin ? (a.last_signin | date:'dd/MM/yyyy HH:mm') : ('Never' | t) }}</td><td>{{ a.companies }}</td>
        <td><small>{{ appList(a.apps_used) }}</small></td><td><small *ngIf="a.source.kind">{{ a.source.name }} ({{ a.source.code }})</small></td>
        <td class="cc-inv-act"><button type="button" class="lp-btn" (click)="extend(a)" [disabled]="busy" *ngIf="a.state === 'trial'">{{ 'Extend 14 days' | t }}</button>
          <button type="button" class="lp-btn" (click)="mailOpen(a)" [disabled]="busy">{{ 'E-mail the owner' | t }}</button></td></tr>
      <tr *ngIf="!(tr[sec[0]] || []).length"><td colspan="9" class="zk-note">{{ 'None.' | t }}</td></tr></table></div></div>
  </ng-container>
</ng-container>

<!-- ===== Refer & Earn / Partner Program ===== -->
<ng-container *ngIf="view === 'programs'">
  <div class="zk-row"><h1 class="cc-h1">{{ 'Referrals and partners' | t }}</h1></div>
  <div class="zk-grid4" *ngIf="ps">
    <div class="zk-card zk-num"><div class="k">{{ 'Referred customers' | t }}</div><div class="v">{{ ps.referred }}</div><small>{{ '{0} paying' | t:[ps.referred_paying] }}</small></div>
    <div class="zk-card zk-num"><div class="k">{{ 'Partners' | t }}</div><div class="v">{{ ps.partners }}</div><small>{{ '{0} applications waiting' | t:[ps.applications] }}</small></div>
    <div class="zk-card zk-num"><div class="k">{{ 'Ready to pay' | t }}</div><div class="v" data-ready-total>{{ ps.ready | number:'1.2-2' }}</div><small>{{ '{0} waiting 30 days' | t:[(ps.waiting | number:'1.2-2')] }}</small></div>
    <div class="zk-card zk-num"><div class="k">{{ 'Paid out' | t }}</div><div class="v">{{ ps.paid | number:'1.2-2' }}</div><small>{{ ps.rates?.currency }}</small></div></div>
  <div class="lp-tabs cc-tabs"><button type="button" *ngFor="let p of progTabs" [class.on]="ptab === p" (click)="ptab = p; load()">{{ p | t }}</button></div>

  <ng-container *ngIf="ptab === 'Payouts'">
    <p class="zk-note">{{ 'Rewards and margins are earned on paid invoices and wait 30 days (refunds). Ready lines are paid by the 25th; under {0} the amount waits for the next month.' | t:[ea?.payout_min] }}</p>
    <div class="zk-card" *ngFor="let s of ea?.statements || []" [attr.data-statement]="s.key">
      <div class="zk-row"><h2><span data-no-translate>{{ s.name }}</span> <small class="zk-note">{{ (s.kind === 'partner' ? 'Partner' : 'Referrer') | t }} · {{ s.email }}</small></h2><span class="zk-sp"></span>
        <b>{{ s.total | number:'1.2-2' }} {{ s.currency }}</b><span class="zk-st trial" *ngIf="s.below_min">{{ 'Below the minimum' | t }}</span></div>
      <small class="zk-note" *ngIf="s.payout_details">{{ 'Payout' | t }}: {{ s.payout_details }}<span *ngIf="s.vat_trn"> · TRN {{ s.vat_trn }}</span></small>
      <table class="zk-table"><tr><th>{{ 'Customer' | t }}</th><th>{{ 'Invoice' | t }}</th><th>{{ 'Paid on' | t }}</th><th>{{ 'Paid amount' | t }}</th><th>%</th><th>{{ 'Earned' | t }}</th><th>{{ 'Kind' | t }}</th></tr>
        <tr *ngFor="let l of s.lines"><td>{{ l.customer }}</td><td>{{ l.invoice }}</td><td>{{ l.paid_on | date:'dd/MM/yyyy' }}</td><td>{{ l.base | number:'1.2-2' }}</td>
          <td>{{ l.rate }}</td><td><b>{{ l.amount | number:'1.2-2' }}</b></td><td>{{ l.kind_label | t }}<small *ngIf="l.note">{{ l.note }}</small></td></tr></table>
      <div class="zk-row"><a class="lp-btn" [href]="stmtUrl(s.key)" (click)="download($event, s.key)">{{ 'Statement (Excel)' | t }}</a>
        <button type="button" class="lp-btn" (click)="mailStatement(s)" [disabled]="busy">{{ 'E-mail the statement' | t }}</button><span class="zk-sp"></span>
        <input class="zk-in" type="date" [(ngModel)]="payOn" [attr.aria-label]="'Paid on' | t"><input class="zk-in" [(ngModel)]="payRef" [placeholder]="'Bank reference' | t">
        <button type="button" class="lp-btn primary" (click)="markPaid(s)" [disabled]="busy" data-mark-paid>{{ 'Mark paid' | t }}</button></div></div>
    <div class="zk-card zk-note" *ngIf="!(ea?.statements || []).length">{{ 'Nothing is ready to pay.' | t }}</div>
    <h2 class="cc-h2">{{ 'All lines' | t }}</h2>
    <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table">
      <tr><th>{{ 'Payee' | t }}</th><th>{{ 'Customer' | t }}</th><th>{{ 'Invoice' | t }}</th><th>{{ 'Earned' | t }}</th><th>{{ 'Kind' | t }}</th><th>{{ 'Status' | t }}</th><th>{{ 'Ready on' | t }}</th></tr>
      <tr *ngFor="let l of ea?.lines || []"><td>{{ l.payee }}</td><td>{{ l.customer }}</td><td>{{ l.invoice }}</td><td>{{ l.amount | number:'1.2-2' }} {{ l.currency }}</td>
        <td>{{ l.kind_label | t }}</td><td><span class="zk-st" [ngClass]="l.state === 'paid' ? 'active' : l.state === 'cancelled' ? 'none' : 'trial'">{{ l.state_label | t }}</span></td>
        <td>{{ l.ready_on | date:'dd/MM/yyyy' }}<small *ngIf="l.pay_ref">{{ l.pay_ref }}</small></td></tr></table></div></div>
  </ng-container>

  <ng-container *ngIf="ptab === 'Referrers'">
    <div class="zk-card"><h2>{{ 'Add a referrer' | t }}</h2><div class="lp-form">
      <label>{{ 'Name' | t }}<input [(ngModel)]="nr.name"></label><label>{{ 'E-mail' | t }}<input [(ngModel)]="nr.email" dir="ltr"></label>
      <label>{{ 'Mobile' | t }}<input [(ngModel)]="nr.mobile" dir="ltr"></label><label>{{ 'Company' | t }}<input [(ngModel)]="nr.company"></label>
      <label class="wide">{{ 'Payout details (bank, account holder, IBAN – or credit on the ZEO invoice)' | t }}<input [(ngModel)]="nr.payout_details"></label>
      <label class="wide cc-inline"><input type="checkbox" [(ngModel)]="nr.send_code"> {{ 'E-mail the referral link' | t }}</label></div>
      <div class="zk-row"><span class="zk-sp"></span><button type="button" class="lp-btn primary" (click)="addReferrer()" [disabled]="busy || !nr.name || !nr.email">{{ 'Add referrer' | t }}</button></div></div>
    <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table" data-referrers>
      <tr><th>{{ 'Referrer' | t }}</th><th>{{ 'Code' | t }}</th><th>{{ 'Customers' | t }}</th><th>{{ 'Earned' | t }}</th><th>{{ 'Paid' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
      <tr *ngFor="let r of refs"><td><b>{{ r.name }}</b><small>{{ r.email }} · {{ r.company }}</small></td><td><code>{{ r.code }}</code><small>{{ r.link }}</small></td>
        <td>{{ r.customers }}<small>{{ '{0} paying' | t:[r.paying] }}</small></td><td>{{ r.earned | number:'1.2-2' }}</td><td>{{ r.paid | number:'1.2-2' }}</td>
        <td><span class="zk-st" [ngClass]="r.active ? 'active' : 'none'">{{ (r.active ? 'Active' : 'Inactive') | t }}</span></td>
        <td class="cc-inv-act"><button type="button" class="lp-btn" (click)="refAct(r, {send_code: true})" [disabled]="busy">{{ 'Send the link' | t }}</button>
          <button type="button" class="lp-btn" (click)="refAct(r, {active: !r.active})" [disabled]="busy">{{ (r.active ? 'Make inactive' : 'Make active') | t }}</button></td></tr>
      <tr *ngIf="!refs.length"><td colspan="7" class="zk-note">{{ 'No referrers yet.' | t }}</td></tr></table></div></div>
  </ng-container>

  <ng-container *ngIf="ptab === 'Partners'">
    <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table" data-partners>
      <tr><th>{{ 'Partner' | t }}</th><th>{{ 'Code' | t }}</th><th>{{ 'Tier' | t }}</th><th>{{ 'Customers' | t }}</th><th>{{ 'Last 12 months' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
      <tr *ngFor="let p of parts" [attr.data-partner]="p.id"><td><b>{{ p.name }}</b><small>{{ p.contact_name }} · {{ p.email }} · {{ p.mobile }}</small><small>{{ p.areas }} · {{ p.segments }}</small></td>
        <td><code>{{ p.code }}</code></td>
        <td>{{ p.tier_label | t }}<small *ngIf="p.suggested_tier !== p.tier">{{ 'Suggested: {0}' | t:[tierText(p.suggested_tier)] }}</small><small *ngIf="p.certified">{{ 'Certified' | t }}</small></td>
        <td>{{ p.stats.customers }}<small>{{ '{0} paying' | t:[p.stats.active_paid] }}</small></td><td>{{ p.stats.revenue_12m | number:'1.2-2' }}</td>
        <td><span class="zk-st" [ngClass]="p.state === 'approved' ? 'active' : p.state === 'applied' ? 'trial' : 'none'">{{ p.state_label | t }}</span></td>
        <td class="cc-inv-act">
          <button type="button" class="lp-btn primary" *ngIf="p.state === 'applied'" (click)="partAct(p, 'approve')" [disabled]="busy" data-approve>{{ 'Approve' | t }}</button>
          <button type="button" class="lp-btn" *ngIf="p.state === 'applied'" (click)="partAct(p, 'decline')" [disabled]="busy">{{ 'Decline' | t }}</button>
          <button type="button" class="lp-btn" *ngIf="p.state === 'approved' && !p.certified" (click)="partAct(p, 'certify')" [disabled]="busy">{{ 'Mark certified' | t }}</button>
          <select class="zk-in" *ngIf="p.state === 'approved'" [ngModel]="p.tier" (ngModelChange)="partAct(p, 'tier', {tier: $event})" [attr.aria-label]="'Tier' | t">
            <option value="registered">{{ 'Registered' | t }}</option><option value="silver">{{ 'Silver' | t }}</option><option value="gold">{{ 'Gold' | t }}</option></select>
          <button type="button" class="lp-btn" *ngIf="p.state === 'approved'" (click)="addPartnerUser(p)" [disabled]="busy">{{ 'Add a portal login' | t }}</button>
          <button type="button" class="lp-btn danger" *ngIf="p.state === 'approved'" (click)="partAct(p, 'end')" [disabled]="busy">{{ 'End' | t }}</button></td></tr>
      <tr *ngIf="!parts.length"><td colspan="7" class="zk-note">{{ 'No partners yet. Partners apply on the partner page of the sign-up site.' | t }}</td></tr></table></div></div>
  </ng-container>

  <ng-container *ngIf="ptab === 'Deal registrations'">
    <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table" data-deals>
      <tr><th>{{ 'Prospect' | t }}</th><th>{{ 'Partner' | t }}</th><th>{{ 'Registered' | t }}</th><th>{{ 'Check' | t }}</th><th>{{ 'Status' | t }}</th><th></th></tr>
      <tr *ngFor="let d of deals"><td><b>{{ d.company_name }}</b><small>{{ d.contact_name }} · {{ d.email }} · {{ d.domain }}</small><small>{{ appList(d.apps) }} {{ d.plan }}</small></td>
        <td>{{ d.partner }}</td><td>{{ d.created_at | date:'dd/MM/yyyy' }}</td><td><small class="cc-err" *ngFor="let c of d.clash">{{ c }}</small><small *ngIf="!d.clash.length">{{ 'No clash' | t }}</small></td>
        <td><span class="zk-st" [ngClass]="d.state === 'confirmed' || d.state === 'won' ? 'active' : d.state === 'waiting' ? 'trial' : 'none'">{{ d.state_label | t }}</span><small *ngIf="d.expires">{{ 'until {0}' | t:[(d.expires | date:'dd/MM/yyyy')] }}</small></td>
        <td class="cc-inv-act"><button type="button" class="lp-btn primary" *ngIf="d.state === 'waiting'" (click)="dealAct(d, 'confirm')" [disabled]="busy">{{ 'Confirm' | t }}</button>
          <button type="button" class="lp-btn" *ngIf="d.state === 'waiting'" (click)="dealAct(d, 'decline')" [disabled]="busy">{{ 'Decline' | t }}</button></td></tr>
      <tr *ngIf="!deals.length"><td colspan="6" class="zk-note">{{ 'No deal registrations.' | t }}</td></tr></table></div></div>
  </ng-container>

  <ng-container *ngIf="ptab === 'Rates'">
    <div class="zk-card" *ngIf="rt"><h2>{{ 'Refer & Earn' | t }}</h2><div class="lp-form">
      <label>{{ 'Reward, % of the first year paid' | t }}<input type="number" min="0" [(ngModel)]="rt.referral_rate"></label>
      <label>{{ 'Reward cap per customer' | t }}<input type="number" min="0" [(ngModel)]="rt.referral_cap"></label>
      <label>{{ 'Discount for the new customer, %' | t }}<input type="number" min="0" [(ngModel)]="rt.customer_discount"></label>
      <label>{{ 'Days a code counts' | t }}<input type="number" min="0" [(ngModel)]="rt.attribution_days"></label>
      <label>{{ 'Days to wait (refunds)' | t }}<input type="number" min="0" [(ngModel)]="rt.wait_days"></label>
      <label>{{ 'Minimum payout' | t }}<input type="number" min="0" [(ngModel)]="rt.payout_min"></label>
      <label>{{ 'Days a deal registration protects' | t }}<input type="number" min="0" [(ngModel)]="rt.deal_days"></label></div>
      <h2>{{ 'Partner tiers' | t }}</h2>
      <table class="zk-table"><tr><th>{{ 'Tier' | t }}</th><th>{{ 'First year %' | t }}</th><th>{{ 'Renewals %' | t }}</th><th>{{ 'From customers' | t }}</th><th>{{ 'Or revenue a year' | t }}</th></tr>
        <tr *ngFor="let k of ['registered', 'silver', 'gold']"><td>{{ tierText(k) | t }}</td>
          <td><input class="zk-in" type="number" min="0" [(ngModel)]="rt.tiers[k].first"></td><td><input class="zk-in" type="number" min="0" [(ngModel)]="rt.tiers[k].renewal"></td>
          <td><input class="zk-in" type="number" min="0" [(ngModel)]="rt.tiers[k].customers"></td><td><input class="zk-in" type="number" min="0" [(ngModel)]="rt.tiers[k].revenue"></td></tr></table>
      <div class="zk-row"><span class="zk-sp"></span><button type="button" class="lp-btn primary" (click)="saveRates()" [disabled]="busy" data-save-rates>{{ 'Save' | t }}</button></div></div>
  </ng-container>
</ng-container>

<!-- ===== country list clean-up ===== -->
<ng-container *ngIf="view === 'countries'">
  <h1 class="cc-h1">{{ 'Country list' | t }}</h1>
  <p class="zk-note">{{ 'Duplicate and garbled countries of the sign-up and company forms. Merge moves every company, branch, employee, state and currency of the others to the kept one and makes the others inactive – nothing is deleted.' | t }}</p>
  <div class="zk-card" *ngFor="let g of cg" data-country-group>
    <table class="zk-table"><tr><th>{{ 'Keep' | t }}</th><th>{{ 'Country' | t }}</th><th>{{ 'Code' | t }}</th><th>{{ 'Used by' | t }}</th><th>{{ 'Active' | t }}</th></tr>
      <tr *ngFor="let r of g.rows"><td><input type="radio" [name]="'keep' + g.rows[0].id" [value]="r.id" [(ngModel)]="g.keep"></td>
        <td>{{ r.country_name }}<small *ngIf="r.fixed !== r.country_name">{{ 'reads as {0}' | t:[r.fixed] }}</small></td><td>{{ r.country_code }}</td><td>{{ r.refs }}</td><td>{{ (r.is_active ? 'Yes' : 'No') | t }}</td></tr></table>
    <div class="zk-row"><span class="zk-sp"></span>
      <button type="button" class="lp-btn" *ngIf="g.rows.length === 1" (click)="renameCountry(g.rows[0])" [disabled]="busy">{{ 'Fix the name' | t }}</button>
      <button type="button" class="lp-btn primary" *ngIf="g.rows.length > 1" (click)="merge(g)" [disabled]="busy" data-merge>{{ 'Merge into the kept one' | t }}</button></div></div>
  <div class="zk-card zk-note" *ngIf="loaded && !cg.length">{{ 'No duplicates found.' | t }}</div>
</ng-container>

<!-- ===== removed databases ===== -->
<ng-container *ngIf="view === 'retired'">
  <h1 class="cc-h1">{{ 'Removed databases' | t }}</h1>
  <p class="zk-note">{{ 'Own databases removed by their owners stay on the disk for 30 days (a backup is made when removed), then the daily job drops them. Keep one longer, or drop it now.' | t }}</p>
  <div class="zk-card cc-tablecard"><table class="zk-table" data-retired>
    <tr><th>{{ 'Database' | t }}</th><th>{{ 'Customer' | t }}</th><th>{{ 'Removed on' | t }}</th><th>{{ 'Dropped on' | t }}</th><th>{{ 'Size' | t }}</th><th>{{ 'Backup' | t }}</th><th></th></tr>
    <tr *ngFor="let d of rdb"><td><b>{{ d.label || d.name }}</b><small>{{ d.name }}</small></td><td>{{ d.customer }}</td><td>{{ d.retired_on | date:'dd/MM/yyyy' }}</td>
      <td>{{ d.keep ? ('Kept' | t) : (d.drop_on | date:'dd/MM/yyyy') }}</td><td>{{ d.size_gb }} GB</td><td><small>{{ d.backup }}</small></td>
      <td class="cc-inv-act"><button type="button" class="lp-btn" *ngIf="!d.keep" (click)="dbAct(d, 'keep')" [disabled]="busy">{{ 'Keep' | t }}</button>
        <button type="button" class="lp-btn" *ngIf="d.keep" (click)="dbAct(d, 'release')" [disabled]="busy">{{ 'Drop on its day' | t }}</button>
        <button type="button" class="lp-btn danger" (click)="dbAct(d, 'drop')" [disabled]="busy">{{ 'Drop now' | t }}</button></td></tr>
    <tr *ngIf="!rdb.length"><td colspan="7" class="zk-note">{{ 'No removed databases on the disk.' | t }}</td></tr></table></div>
</ng-container>

<!-- ===== console log ===== -->
<ng-container *ngIf="view === 'log'">
  <div class="zk-row"><h1 class="cc-h1">{{ 'Console log' | t }}</h1><span class="zk-sp"></span>
    <input class="zk-in cc-q" type="search" [(ngModel)]="logQ" (keyup.enter)="load()" [placeholder]="'Search: e-mail, screen, value' | t"></div>
  <div class="zk-card cc-tablecard"><div class="zk-scroll"><table class="zk-table" data-log>
    <tr><th>{{ 'When' | t }}</th><th>{{ 'Who' | t }}</th><th>{{ 'What' | t }}</th><th>{{ 'Result' | t }}</th><th>{{ 'Details' | t }}</th></tr>
    <tr *ngFor="let l of lg"><td>{{ l.at | date:'dd/MM/yyyy HH:mm:ss' }}</td><td>{{ l.email }}</td><td><code>{{ l.method }} {{ l.path }}</code></td>
      <td><span class="zk-st" [ngClass]="l.status < 400 ? 'active' : 'suspended'">{{ l.status }}</span></td><td><small>{{ l.summary }}</small></td></tr>
    <tr *ngIf="!lg.length"><td colspan="5" class="zk-note">{{ 'Nothing yet.' | t }}</td></tr></table></div></div>
</ng-container>

<!-- ===== customer page: diagnosis, trial rules, owner view, e-mail, source ===== -->
<ng-container *ngIf="view === 'customer' && dg">
  <div class="zk-card" data-diagnosis><h2>{{ 'Can this customer …' | t }}</h2>
    <table class="zk-table"><tr *ngFor="let r of dg.rows"><td><b>{{ r.what | t }}</b></td>
      <td><span class="zk-st" [ngClass]="r.ok ? 'active' : 'suspended'">{{ (r.ok ? 'Yes' : 'No') | t }}</span></td><td>{{ r.why }}</td></tr></table>
    <small class="zk-note">{{ 'Owner last signed in: {0}' | t:[dg.owner_last_signin ? (dg.owner_last_signin | date:'dd/MM/yyyy HH:mm') : ('never' | t)] }}</small>
    <details><summary>{{ 'Apps and their licences' | t }}</summary>
      <table class="zk-table"><tr><th>{{ 'App' | t }}</th><th>{{ 'Licence' | t }}</th><th>{{ 'Until' | t }}</th></tr>
        <tr *ngFor="let a of dg.apps"><td>{{ a.title | t }}</td><td><span class="zk-st" [ngClass]="a.state === 'active' || a.state === 'trial' ? 'active' : a.state === 'none' ? 'none' : 'suspended'">{{ a.state | t }}</span></td><td>{{ a.until }}</td></tr></table></details></div>
  <div class="zk-card"><h2>{{ 'Trial rules for this customer' | t }}</h2>
    <div class="zk-row" *ngFor="let f of [['trial_all_apps', 'Every app during the trial'], ['trial_databases', 'Own databases during the trial']]">
      <span>{{ f[1] | t }}</span><span class="zk-sp"></span>
      <select class="zk-in" [ngModel]="flagVal(f[0])" (ngModelChange)="setFlag(f[0], $event)" [attr.data-flag]="f[0]">
        <option value="">{{ 'Console default' | t }}</option><option value="on">{{ 'On' | t }}</option><option value="off">{{ 'Off' | t }}</option></select></div></div>
  <div class="zk-card"><h2>{{ 'Referrer or partner' | t }}</h2>
    <p *ngIf="dg.source.kind">{{ (dg.source.kind === 'partner' ? 'Partner of record' : 'Referred by') | t }}: <b>{{ dg.source.name }}</b> ({{ dg.source.code }})</p>
    <p class="cc-err" *ngFor="let f of dg.fraud">{{ f | t }}</p>
    <div class="zk-row"><input class="zk-in" [(ngModel)]="srcCode" [placeholder]="'Referral or partner code' | t" dir="ltr">
      <button type="button" class="lp-btn" (click)="setSource(srcCode)" [disabled]="busy || !srcCode">{{ 'Link' | t }}</button>
      <button type="button" class="lp-btn" *ngIf="dg.source.kind" (click)="setSource('')" [disabled]="busy">{{ 'Remove' | t }}</button></div></div>
  <div class="zk-card"><div class="zk-row"><h2>{{ 'As the owner sees it' | t }}</h2><span class="zk-sp"></span>
      <button type="button" class="lp-btn" (click)="loadOwner()" [disabled]="busy" data-owner-view>{{ ov ? ('Refresh' | t) : ('Show' | t) }}</button>
      <button type="button" class="lp-btn" (click)="mailOpen({id: customerId, owner_email: ov?.owner || ''})" [disabled]="busy">{{ 'E-mail the owner' | t }}</button></div>
    <ng-container *ngIf="ov"><p class="zk-note">{{ ov.account.banner?.text }}</p>
      <p>{{ 'Create company' | t }}: <b>{{ (ov.account.can_create ? 'Yes' : 'No') | t }}</b> <small>{{ ov.account.create_note }}</small></p>
      <table class="zk-table"><tr><th>{{ 'Company' | t }}</th><th>{{ 'Apps' | t }}</th><th>{{ 'Where' | t }}</th></tr>
        <tr *ngFor="let c of ov.companies"><td>{{ c.name }}<small *ngIf="c.archived">{{ 'Archived' | t }}</small></td><td><small>{{ appList(c.apps) }}</small></td><td>{{ c.where | t }}</td></tr>
        <tr *ngIf="!ov.companies.length"><td colspan="3" class="zk-note">{{ 'No company yet.' | t }}</td></tr></table></ng-container></div>
</ng-container>

<!-- ===== e-mail to an owner ===== -->
<div class="zc-veil" *ngIf="mail.open" (click)="mail.open = false"></div>
<div class="zk-card cc-mail" *ngIf="mail.open" role="dialog" aria-modal="true" data-mail-owner>
  <h2>{{ 'E-mail the owner' | t }} <small class="zk-note">{{ mail.to }}</small></h2>
  <label class="cc-f"><span>{{ 'Subject' | t }}</span><input [(ngModel)]="mail.subject"></label>
  <label class="cc-f"><span>{{ 'Message' | t }}</span><textarea rows="7" [(ngModel)]="mail.body"></textarea></label>
  <div class="zk-row"><span class="zk-sp"></span><button type="button" class="lp-btn" (click)="mail.open = false">{{ 'Cancel' | t }}</button>
    <button type="button" class="lp-btn primary" (click)="sendMail()" [disabled]="busy || !mail.subject || !mail.body">{{ 'Send' | t }}</button></div></div>
`,
  styles: [`.cc-h2 { margin: 6px 0 0; font-size: 17px; font-weight: 600; } .cc-err { color: #a3262e; display: block; }
    .cc-mail { position: fixed; z-index: 1001; top: 12vh; left: 50%; transform: translateX(-50%); width: min(560px, 92vw); box-shadow: 0 12px 40px rgba(35, 27, 46, .25); }
    .cc-mail textarea, .cc-mail input { width: 100%; box-sizing: border-box; } .zc-veil { position: fixed; inset: 0; background: rgba(35, 27, 46, .35); z-index: 1000; }
    details summary { cursor: pointer; margin: 8px 0; } .zk-table td small { display: block; }`],
})
export class ZConsoleOpsComponent implements OnChanges, OnDestroy {
  @Input() view = '';
  @Input() customerId = 0;
  msg = ''; bad = false; busy = false; loaded = false;
  h: any = null; jobs: any[] = []; jobState = 'open'; tr: any = {}; trDays = 7;
  ps: any = null; ea: any = null; refs: any[] = []; parts: any[] = []; deals: any[] = []; rt: any = null;
  progTabs = ['Payouts', 'Referrers', 'Partners', 'Deal registrations', 'Rates']; ptab = 'Payouts';
  nr: any = { name: '', email: '', mobile: '', company: '', payout_details: '', send_code: true };
  payOn = new Date().toISOString().slice(0, 10); payRef = '';
  cg: any[] = []; rdb: any[] = []; lg: any[] = []; logQ = '';
  dg: any = null; ov: any = null; srcCode = '';
  mail: any = { open: false, id: 0, to: '', subject: '', body: '' };
  private timer: any = null;

  constructor(private http: HttpClient) {}

  ngOnChanges(): void { this.msg = ''; this.load(); }
  ngOnDestroy(): void { if (this.timer) { clearInterval(this.timer); } }

  say(m: string, bad = false): void { this.msg = m; this.bad = bad; }
  cls(s: string): string { return ({ ok: 'active', warn: 'trial', bad: 'suspended' } as any)[s] || 'none'; }
  stateText(s: string): string { return ({ ok: 'OK', warn: 'Check', bad: 'Problem' } as any)[s] || s; }
  kindText(k: string): string { return ({ signup: 'Sign-up', company: 'Create company', company_full: 'Create company (full form)' } as any)[k] || k; }
  jobStateText(s: string): string { return ({ open: 'Open', retried: 'Retried', dismissed: 'Dismissed' } as any)[s] || s; }
  tierText(k: string): string { return ({ registered: 'Registered', silver: 'Silver', gold: 'Gold' } as any)[k] || k; }
  appList(a: string[]): string { return (a || []).join(', '); }

  async load(): Promise<void> {
    this.busy = true;
    try {
      const v = this.view;
      if (v === 'health') { this.h = await firstValueFrom(this.http.get(`${API()}/health/`)); }
      if (v === 'jobs') { const r: any = await firstValueFrom(this.http.get(`${API()}/jobs/?state=${this.jobState}`)); this.jobs = r.jobs; }
      if (v === 'trials') { this.tr = await firstValueFrom(this.http.get(`${API()}/trials/?days=${this.trDays}`)); }
      if (v === 'programs') {
        this.ps = await firstValueFrom(this.http.get(`${API()}/program/`));
        this.rt = JSON.parse(JSON.stringify(this.ps.rates));
        if (this.ptab === 'Payouts') { this.ea = await firstValueFrom(this.http.get(`${API()}/earnings/`)); }
        if (this.ptab === 'Referrers') { const r: any = await firstValueFrom(this.http.get(`${API()}/referrers/`)); this.refs = r.referrers; }
        if (this.ptab === 'Partners') { const r: any = await firstValueFrom(this.http.get(`${API()}/partners/`)); this.parts = r.partners; }
        if (this.ptab === 'Deal registrations') { const r: any = await firstValueFrom(this.http.get(`${API()}/deals/`)); this.deals = r.deals; }
      }
      if (v === 'countries') { const r: any = await firstValueFrom(this.http.get(`${API()}/countries/`)); this.cg = r.groups; }
      if (v === 'retired') { const r: any = await firstValueFrom(this.http.get(`${API()}/retired-databases/`)); this.rdb = r.databases; }
      if (v === 'log') { const r: any = await firstValueFrom(this.http.get(`${API()}/log/?q=${encodeURIComponent(this.logQ)}`)); this.lg = r.log; }
      if (v === 'customer' && this.customerId) { this.dg = await firstValueFrom(this.http.get(`${API()}/customers/${this.customerId}/diagnosis/`)); }
      this.loaded = true;
    } catch (e) { this.say(err(e, T('Not loaded.')), true); }
    this.busy = false;
  }

  private async post(url: string, body: any, ok: string): Promise<any> {
    this.busy = true;
    try { const r = await firstValueFrom(this.http.post(url, body)); if (ok) { this.say(ok); } this.busy = false; return r; }
    catch (e) { this.say(err(e, T('Not done.')), true); this.busy = false; return null; }
  }

  // failed jobs
  async jobAct(j: any, action: string): Promise<void> {
    if (action === 'retry' && !(await zConfirm(T('Make {0} again with what was asked?', j.name)))) { return; }
    const r = await this.post(`${API()}/jobs/${j.id}/`, { action }, action === 'retry' ? T('Started – the company is being made.') : T('Dismissed.'));
    if (r) { this.load(); }
  }
  // trials
  async extend(a: any): Promise<void> {
    const r = await this.post(`${API()}/customers/${a.id}/action/`, { action: 'extend' }, T('Trial of {0} extended by 14 days.', a.name));
    if (r) { this.load(); }
  }
  mailOpen(a: any): void { this.mail = { open: true, id: a.id, to: a.owner_email, subject: T('Your ZEO Books trial'), body: '' }; }
  async sendMail(): Promise<void> {
    const r = await this.post(`${API()}/customers/${this.mail.id}/email/`, { subject: this.mail.subject, body: this.mail.body }, T('E-mail sent.'));
    if (r) { this.mail.open = false; }
  }
  // programs
  stmtUrl(key: string): string { return `${API()}/statement/?payee=${key}`; }
  async download(ev: Event, key: string): Promise<void> {
    ev.preventDefault();
    try {
      const b = await firstValueFrom(this.http.get(this.stmtUrl(key), { responseType: 'blob' }));
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `zeo-statement-${key}.xlsx`; a.click(); URL.revokeObjectURL(a.href);
    } catch (e) { this.say(err(e, T('Not loaded.')), true); }
  }
  async mailStatement(s: any): Promise<void> { await this.post(`${API()}/statement/`, { payee: s.key }, T('Statement e-mailed to {0}.', s.email)); }
  async markPaid(s: any): Promise<void> {
    if (!(await zConfirm(T('Mark {0} lines of {1} as paid on {2}?', s.lines.length, s.name, this.payOn)))) { return; }
    const r = await this.post(`${API()}/earnings/`, { ids: s.lines.map((l: any) => l.id), paid_on: this.payOn, ref: this.payRef }, T('Marked as paid.'));
    if (r) { this.load(); }
  }
  async addReferrer(): Promise<void> {
    const r = await this.post(`${API()}/referrers/`, this.nr, T('Referrer added.'));
    if (r) { this.nr = { name: '', email: '', mobile: '', company: '', payout_details: '', send_code: true }; this.load(); }
  }
  async refAct(r: any, body: any): Promise<void> {
    this.busy = true;
    try { await firstValueFrom(this.http.patch(`${API()}/referrers/${r.id}/`, body)); this.say(body.send_code ? T('Link sent to {0}.', r.email) : T('Saved.')); this.load(); }
    catch (e) { this.say(err(e, T('Not done.')), true); this.busy = false; }
  }
  async partAct(p: any, action: string, extra: any = {}): Promise<void> {
    if ((action === 'decline' || action === 'end') && !(await zConfirm(T('{0}: {1}?', p.name, T(action === 'end' ? 'End the partnership' : 'Decline the application'))))) { return; }
    const r = await this.post(`${API()}/partners/${p.id}/`, { action, ...extra }, T('Saved.'));
    if (r) { this.load(); }
  }
  async addPartnerUser(p: any): Promise<void> {
    const email = window.prompt(T('E-mail of the login (it must exist – the person signs up first):'));
    if (email) { await this.partAct(p, 'user', { email }); }
  }
  async dealAct(d: any, action: string): Promise<void> {
    const r = await this.post(`${API()}/deals/${d.id}/`, { action }, T('Saved – the partner is told by e-mail.'));
    if (r) { this.load(); }
  }
  async saveRates(): Promise<void> {
    this.busy = true;
    try { await firstValueFrom(this.http.patch(`${API()}/program/`, this.rt)); this.say(T('Saved.')); this.load(); }
    catch (e) { this.say(err(e, T('Not saved.')), true); this.busy = false; }
  }
  // countries
  async merge(g: any): Promise<void> {
    const keep = g.rows.find((r: any) => r.id === +g.keep);
    const drop = g.rows.filter((r: any) => r.id !== +g.keep);
    if (!(await zConfirm(T('Keep {0} and merge {1} into it? Their records move to {0}; they become inactive.', keep.country_name, drop.map((d: any) => d.country_name).join(', '))))) { return; }
    const r: any = await this.post(`${API()}/countries/`, { keep: keep.id, drop: drop.map((d: any) => d.id) }, '');
    if (r) { this.cg = r.groups; this.say(T('{0} kept; {1} records moved.', r.kept, r.records_moved)); }
  }
  async renameCountry(c: any): Promise<void> {
    const r: any = await this.post(`${API()}/countries/`, { rename: c.id }, '');
    if (r) { this.cg = r.groups; this.say(T('Renamed to {0}.', r.renamed)); }
  }
  // removed databases
  async dbAct(d: any, action: string): Promise<void> {
    if (action === 'drop' && !(await zConfirm(T('Drop {0} now? A backup is kept; the database itself cannot be brought back without it.', d.label || d.name)))) { return; }
    const r: any = await this.post(`${API()}/retired-databases/`, { key: d.key, action }, T('Done.'));
    if (r) { this.rdb = r.databases; }
  }
  // customer page
  flagVal(k: string): string { const v = this.dg?.flags?.[k]; return v === true ? 'on' : v === false ? 'off' : ''; }
  async setFlag(k: string, v: string): Promise<void> {
    this.busy = true;
    try { this.dg = await firstValueFrom(this.http.patch(`${API()}/customers/${this.customerId}/flags/`, { [k]: v === '' ? null : v === 'on' })); this.say(T('Saved.')); }
    catch (e) { this.say(err(e, T('Not saved.')), true); }
    this.busy = false;
  }
  async setSource(code: string): Promise<void> {
    const r = await this.post(`${API()}/customers/${this.customerId}/source/`, { code }, T('Saved.'));
    if (r) { this.dg = r; this.srcCode = ''; }
  }
  async loadOwner(): Promise<void> {
    this.busy = true;
    try { this.ov = await firstValueFrom(this.http.get(`${API()}/customers/${this.customerId}/owner-view/`)); }
    catch (e) { this.say(err(e, T('Not loaded.')), true); }
    this.busy = false;
  }
}
