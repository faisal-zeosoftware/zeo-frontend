/* v1.107.0 Refer & Earn and the Partner Program, the public side (SOP of 4 December 2026):
   /refer             anyone becomes a referrer – the referral link is e-mailed
   /partners/apply    a company applies to the Partner Program – Adept reviews it in the console
   /partner           the partner portal (a partner's own logins): customers, trials ending, renewals, earnings, deal registration */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { I18N_UI, i18nT } from '../shared-ui/i18n.service';
import { APP_VERSION } from '../shared-ui/version';

const T = (t: string, ...a: any[]) => i18nT(t, a.length ? a : null);
const APPS: [string, string][] = [['accounting', 'Accounting'], ['sales', 'Sales'], ['purchase', 'Purchase'], ['inventory', 'Inventory'], ['manufacturing', 'Manufacturing'],
  ['pos', 'POS'], ['hrms', 'HR'], ['payroll', 'Payroll'], ['projects', 'Projects'], ['crm', 'CRM'], ['property', 'Property'], ['garage', 'Garage']];

@Component({
  selector: 'app-cloud-programs',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ...I18N_UI],
  styleUrls: ['./signup.css'],
  template: `
<div class="su-page" data-no-help>
  <header class="su-top"><img class="su-logo-img" src="assets/zeo_books_logo_dark.svg" alt="ZEO Books"><span class="zk-sp"></span>
    <a routerLink="/signup">{{ 'Free trial' | t }}</a>&nbsp;&nbsp;<a routerLink="/login">{{ 'Sign in' | t }}</a></header>
  <main class="su-main">
    <div class="su-msg" *ngIf="error" role="alert">{{ error }}</div>

    <!-- become a referrer -->
    <ng-container *ngIf="mode === 'refer'">
      <h1>{{ 'Refer & Earn' | t }}</h1>
      <p class="su-sub">{{ 'Recommend ZEO Books. When a company you refer becomes a paying customer, you earn {0}% of its first year (up to {1} {2}), and the company gets {3}% off its first year.' | t:[r.referral_rate, r.referral_cap, r.currency, r.customer_discount] }}</p>
      <div class="pp-ok" *ngIf="done" role="status" data-refer-done>{{ done }}</div>
      <ng-container *ngIf="!done">
        <label class="su-f"><span>{{ 'Your name' | t }}</span><input [(ngModel)]="f.name" autocomplete="name"></label>
        <label class="su-f"><span>{{ 'E-mail' | t }}</span><input type="email" dir="ltr" [(ngModel)]="f.email" autocomplete="email"></label>
        <label class="su-f"><span>{{ 'Mobile' | t }}</span><input type="tel" dir="ltr" [(ngModel)]="f.mobile" autocomplete="tel"></label>
        <label class="su-f"><span>{{ 'Company (optional)' | t }}</span><input [(ngModel)]="f.company"></label>
        <label class="su-f"><span>{{ 'How we pay you (bank, account holder and IBAN – or credit on your own ZEO invoice)' | t }}</span><input [(ngModel)]="f.payout_details"></label>
        <ul class="su-muted pp-terms">
          <li>{{ 'Paid after the customer pays its first invoice and 30 days have passed without a refund.' | t }}</li>
          <li>{{ 'No self-referrals. The first valid code wins; a partner who registered the deal first wins.' | t }}</li>
          <li>{{ 'Adept may change or end the program with 30 days notice.' | t }}</li></ul>
        <label class="pp-chk"><input type="checkbox" [(ngModel)]="f.accepted_terms" data-accept> {{ 'I accept the referral terms' | t }}</label>
        <div class="su-act"><button type="button" class="su-btn" (click)="join()" [disabled]="busy || !f.name || !f.email || !f.accepted_terms" data-join>{{ 'Send me my referral link' | t }}</button></div>
      </ng-container>
    </ng-container>

    <!-- apply as a partner -->
    <ng-container *ngIf="mode === 'apply'">
      <h1>{{ 'Partner Program' | t }}</h1>
      <p class="su-sub">{{ 'Sell, set up and support ZEO Books for your customers and earn a margin on every subscription while they stay: {0}% in the first year and {1}% on renewals to start, more at Silver and Gold.' | t:[r.tiers?.registered?.first, r.tiers?.registered?.renewal] }}</p>
      <div class="pp-ok" *ngIf="done" role="status" data-apply-done>{{ done }}</div>
      <div class="pp-grid" *ngIf="!done">
        <label class="su-f"><span>{{ 'Company name' | t }} *</span><input [(ngModel)]="p.name"></label>
        <label class="su-f"><span>{{ 'Trade licence number' | t }}</span><input [(ngModel)]="p.trade_licence"></label>
        <label class="su-f"><span>{{ 'Licence expiry' | t }}</span><input type="date" [(ngModel)]="p.licence_expiry"></label>
        <label class="su-f"><span>{{ 'VAT TRN (if registered)' | t }}</span><input [(ngModel)]="p.vat_trn" dir="ltr"></label>
        <label class="su-f"><span>{{ 'Contact person' | t }} *</span><input [(ngModel)]="p.contact_name"></label>
        <label class="su-f"><span>{{ 'E-mail' | t }} *</span><input type="email" dir="ltr" [(ngModel)]="p.email"></label>
        <label class="su-f"><span>{{ 'Mobile' | t }}</span><input type="tel" dir="ltr" [(ngModel)]="p.mobile"></label>
        <label class="su-f"><span>{{ 'Emirates / countries you cover' | t }}</span><input [(ngModel)]="p.areas"></label>
        <label class="su-f"><span>{{ 'Segments (trading, retail, construction, services, HR …)' | t }}</span><input [(ngModel)]="p.segments"></label>
        <label class="su-f"><span>{{ 'Consultants in your team' | t }}</span><input type="number" min="0" [(ngModel)]="p.consultants"></label>
        <label class="su-f"><span>{{ 'Paying customers expected in 12 months' | t }}</span><input type="number" min="0" [(ngModel)]="p.expected_customers"></label>
        <label class="su-f"><span>{{ 'How you will sell' | t }}</span><select [(ngModel)]="p.way">
          <option value="referral">{{ 'Referral – Adept invoices the customer, pays your margin' | t }}</option>
          <option value="resell">{{ 'Resell – you invoice the customer, Adept invoices you less your margin' | t }}</option>
          <option value="both">{{ 'Both' | t }}</option></select></label>
        <label class="su-f pp-wide"><span>{{ 'References (two current customers or principals)' | t }}</span><input [(ngModel)]="p.references"></label>
      </div>
      <div class="su-act" *ngIf="!done"><button type="button" class="su-btn" (click)="apply()" [disabled]="busy || !p.name || !p.email || !p.contact_name" data-apply>{{ 'Send the application' | t }}</button></div>
    </ng-container>

    <!-- the partner portal -->
    <ng-container *ngIf="mode === 'portal'">
      <p class="su-muted" *ngIf="!pt && !error">{{ 'Loading…' | t }}</p>
      <ng-container *ngIf="pt">
        <h1><span data-no-translate>{{ pt.name }}</span> <small class="su-muted">{{ pt.rates.tier | t }} · {{ 'code' | t }} <b dir="ltr">{{ pt.code }}</b></small></h1>
        <p class="su-sub">{{ 'Your link' | t }}: <code dir="ltr">{{ origin }}{{ pt.link }}</code> · {{ 'first year {0}%, renewals {1}%' | t:[pt.rates.first, pt.rates.renewal] }}</p>
        <div class="pp-cards">
          <div class="pp-card"><b>{{ pt.stats.customers }}</b><span>{{ 'customers' | t }}</span></div>
          <div class="pp-card"><b>{{ pt.stats.active_paid }}</b><span>{{ 'paying' | t }}</span></div>
          <div class="pp-card"><b>{{ pt.earned | number:'1.2-2' }}</b><span>{{ 'earned' | t }}</span></div>
          <div class="pp-card"><b>{{ pt.trials_ending.length }}</b><span>{{ 'trials ending in 7 days' | t }}</span></div>
          <div class="pp-card"><b>{{ pt.renewals_due.length }}</b><span>{{ 'renewals in 60 days' | t }}</span></div></div>
        <h2>{{ 'Register a deal' | t }}</h2>
        <p class="su-muted">{{ 'Register a prospect before you quote. Adept confirms within 2 working days; a confirmed registration keeps the deal yours for 90 days.' | t }}</p>
        <div class="pp-grid">
          <label class="su-f"><span>{{ 'Company name' | t }} *</span><input [(ngModel)]="d.company_name" data-deal-name></label>
          <label class="su-f"><span>{{ 'Contact person' | t }}</span><input [(ngModel)]="d.contact_name"></label>
          <label class="su-f"><span>{{ 'E-mail' | t }}</span><input type="email" dir="ltr" [(ngModel)]="d.email"></label>
          <label class="su-f"><span>{{ 'Phone' | t }}</span><input type="tel" dir="ltr" [(ngModel)]="d.phone"></label>
          <label class="su-f"><span>{{ 'Trade licence number' | t }}</span><input [(ngModel)]="d.trade_licence"></label>
          <label class="su-f"><span>{{ 'Plan' | t }}</span><select [(ngModel)]="d.plan"><option value="standard">Standard</option><option value="advance">Advance</option><option value="premium">Premium</option></select></label></div>
        <div class="pp-apps"><label class="pp-chk" *ngFor="let a of apps"><input type="checkbox" [checked]="d.apps.includes(a[0])" (change)="toggle(a[0])"> {{ a[1] | t }}</label></div>
        <div class="pp-ok" *ngIf="dealMsg" role="status">{{ dealMsg }}</div>
        <div class="su-act"><button type="button" class="su-btn" (click)="register()" [disabled]="busy || !d.company_name" data-register>{{ 'Register' | t }}</button></div>
        <h2>{{ 'Customers' | t }}</h2>
        <table class="pp-t"><tr><th>{{ 'Customer' | t }}</th><th>{{ 'Plan' | t }}</th><th>{{ 'Status' | t }}</th><th>{{ 'Trial ends' | t }}</th><th>{{ 'Renews on' | t }}</th></tr>
          <tr *ngFor="let c of pt.customers"><td>{{ c.name }}</td><td>{{ c.plan }}</td><td>{{ c.state | t }}</td><td>{{ c.trial_ends | date:'dd/MM/yyyy' }}</td><td>{{ c.renews_on | date:'dd/MM/yyyy' }}</td></tr>
          <tr *ngIf="!pt.customers.length"><td colspan="5" class="su-muted">{{ 'No customers yet.' | t }}</td></tr></table>
        <h2>{{ 'Deal registrations' | t }}</h2>
        <table class="pp-t"><tr><th>{{ 'Prospect' | t }}</th><th>{{ 'Registered' | t }}</th><th>{{ 'Status' | t }}</th><th>{{ 'Until' | t }}</th></tr>
          <tr *ngFor="let x of pt.deals"><td>{{ x.company_name }}</td><td>{{ x.created_at | date:'dd/MM/yyyy' }}</td><td>{{ x.state_label | t }}</td><td>{{ x.expires | date:'dd/MM/yyyy' }}</td></tr>
          <tr *ngIf="!pt.deals.length"><td colspan="4" class="su-muted">{{ 'None yet.' | t }}</td></tr></table>
        <h2>{{ 'Earnings' | t }}</h2>
        <table class="pp-t"><tr><th>{{ 'Customer' | t }}</th><th>{{ 'Invoice' | t }}</th><th>{{ 'Paid amount' | t }}</th><th>%</th><th>{{ 'Earned' | t }}</th><th>{{ 'Status' | t }}</th></tr>
          <tr *ngFor="let e of pt.earnings"><td>{{ e.customer }}</td><td>{{ e.invoice }}</td><td>{{ e.base | number:'1.2-2' }}</td><td>{{ e.rate }}</td><td><b>{{ e.amount | number:'1.2-2' }}</b></td><td>{{ e.state_label | t }}</td></tr>
          <tr *ngIf="!pt.earnings.length"><td colspan="6" class="su-muted">{{ 'None yet.' | t }}</td></tr></table>
      </ng-container>
    </ng-container>
    <p class="su-muted pp-foot">Adept Business Solution · www.adept-sol.com · info&#64;adept-sol.com · +971 55 890 9733 · ZEO Books {{ version }}</p>
  </main>
</div>`,
  styles: [`.pp-ok { padding: 12px 14px; border-radius: 8px; background: #e7f5ec; color: #1d6b3a; margin-bottom: 14px; }
    .pp-terms { padding-left: 18px; } .pp-chk { display: flex; gap: 8px; align-items: center; font-size: 14px; margin: 6px 0; }
    .pp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 0 18px; } .pp-wide { grid-column: 1 / -1; max-width: none; }
    .pp-cards { display: flex; flex-wrap: wrap; gap: 10px; margin: 10px 0 18px; } .pp-card { background: #fff; border: 1px solid #e7e2ea; border-radius: 10px; padding: 12px 16px; min-width: 120px; display: flex; flex-direction: column; }
    .pp-card b { font-size: 22px; } .pp-card span { color: #6b6375; font-size: 13px; } .pp-apps { display: flex; flex-wrap: wrap; gap: 4px 16px; }
    .pp-t { width: 100%; border-collapse: collapse; background: #fff; margin-bottom: 18px; font-size: 13.5px; } .pp-t th, .pp-t td { text-align: start; padding: 8px 10px; border-bottom: 1px solid #eee; }
    .pp-foot { margin-top: 28px; } h2 { font-size: 18px; margin: 22px 0 8px; }`],
})
export class CloudProgramsComponent implements OnInit {
  mode = 'refer'; busy = false; error = ''; done = ''; version = APP_VERSION; origin = location.origin;
  r: any = { referral_rate: 10, referral_cap: 5000, currency: 'AED', customer_discount: 10, tiers: { registered: { first: 20, renewal: 10 } } };
  f: any = { name: '', email: '', mobile: '', company: '', payout_details: '', accepted_terms: false };
  p: any = { name: '', trade_licence: '', licence_expiry: '', vat_trn: '', contact_name: '', email: '', mobile: '', areas: '', segments: '', consultants: 0, expected_customers: 0, way: 'referral', references: '' };
  pt: any = null; d: any = { company_name: '', contact_name: '', email: '', phone: '', trade_licence: '', plan: 'advance', apps: ['accounting'] }; dealMsg = '';
  apps = APPS;

  constructor(private http: HttpClient, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.mode = this.route.snapshot.data['mode'] || 'refer';
    if (this.mode === 'portal') { this.loadPortal(); }
  }
  private api(p: string): string { return `${environment.apiBaseUrl}/cloud/api/${p}`; }
  private e(x: any, fb: string): string { return x?.error?.detail || fb; }

  async join(): Promise<void> {
    this.busy = true; this.error = '';
    try { const r: any = await firstValueFrom(this.http.post(this.api('refer/'), this.f)); this.done = r.message; }
    catch (x) { this.error = this.e(x, T('Not sent – try again.')); }
    this.busy = false;
  }
  async apply(): Promise<void> {
    this.busy = true; this.error = '';
    try { const r: any = await firstValueFrom(this.http.post(this.api('partners/apply/'), this.p)); this.done = r.message; }
    catch (x) { this.error = this.e(x, T('Not sent – try again.')); }
    this.busy = false;
  }
  async loadPortal(): Promise<void> {
    try { this.pt = await firstValueFrom(this.http.get(this.api('partner/'))); }
    catch (x) { this.error = this.e(x, T('Not loaded.')); }
  }
  toggle(k: string): void { this.d.apps = this.d.apps.includes(k) ? this.d.apps.filter((a: string) => a !== k) : [...this.d.apps, k]; }
  async register(): Promise<void> {
    this.busy = true; this.error = ''; this.dealMsg = '';
    try {
      const r: any = await firstValueFrom(this.http.post(this.api('partner/'), this.d));
      this.dealMsg = r.clash?.length ? T('Registered – Adept will check: {0}', r.clash.join('; ')) : T('Registered – Adept confirms within 2 working days.');
      this.d = { company_name: '', contact_name: '', email: '', phone: '', trade_licence: '', plan: 'advance', apps: ['accounting'] };
      this.loadPortal();
    } catch (x) { this.error = this.e(x, T('Not registered.')); }
    this.busy = false;
  }
}
