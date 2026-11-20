import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zLocalIso, zLocalMonth } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm } from '../shared-ui/z-confirm';
import { TPipe, ZNamePipe } from '../shared-ui/i18n.service';   // v1.73.23
import { ZMoneyPipe, cpPack } from '../shared-ui/country-pack.service';

/** v1.68.0 (pending items 29 – 40) – Payroll › Payroll extras: commission plans, retention bonus with clawback, service charge pool,
 *  Ramadan / Eid advance for many employees, hourly / daily pay, ILOE, Emiratisation and Nafis, GCC nationals' pension, cost to company.
 *  The amounts reach the payslip through Payroll › Monthly inputs. */
@Component({
  selector: 'z168-payroll-extras',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, TPipe, ZNamePipe, ZMoneyPipe],
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css'],
  styles: [`.pe-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 14px; }
    .pe-tabs button { font: inherit; font-size: 13px; border: 1px solid #d5d8e2; background: #fff; border-radius: 999px; padding: 5px 12px; cursor: pointer; }
    .pe-tabs button.on { background: #3b33a8; color: #fff; border-color: #3b33a8; }
    .pe-kpis { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; } .pe-kpis div { background: #f3f4f8; border-radius: 10px; padding: 8px 12px; min-width: 120px; }
    .pe-kpis b { display: block; font-size: 18px; } .pe-kpis small { color: #5b6178; }
    .pe-tiers td input { width: 110px; } .num { text-align: right; } .flag-missing, .flag-expired { color: #b42318; font-weight: 600; } .flag-expiring { color: #b54708; }`],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Payroll extras</h1>
    <p class="ex-desc">Commission, retention bonus, service charge, Ramadan / Eid advance, hourly pay, ILOE, Emiratisation, GCC nationals' pension and cost to company. Amounts reach the payslip through Payroll › Monthly inputs.</p></div></div></div>
  <div class="com_list mt-4">
    <div class="pe-tabs" role="tablist"><button type="button" *ngFor="let t of tabs" [class.on]="tab === t[0]" (click)="go(t[0])" [attr.data-pe-tab]="t[0]">{{ t[1] }}</button></div>
    <p class="hs-note err" *ngIf="err" data-pe-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-pe-ok>{{ ok }}</p>

    <!-- commission -->
    <ng-container *ngIf="tab === 'commission' && com">
      <div class="hs-card">
        <h3>Commission plans</h3>
        <table class="hs-table z26-tbl" zPlain *ngIf="com.plans.length"><tr><th>Plan</th><th>On</th><th>How</th><th>Tiers</th><th>Cap</th><th></th></tr>
          <tr *ngFor="let p of com.plans" [attr.data-pe-plan]="p.name"><td>{{ p.name }}</td><td>{{ label(com.bases, p.basis) }}</td><td>{{ label(com.modes, p.mode) }}</td>
            <td>{{ tierText(p) }}</td><td>{{ p.cap ?? '–' }}</td><td><button type="button" class="ex-btn" (click)="editPlan(p)">Change</button></td></tr></table>
        <div class="z26-form">
          <label>Name<input [(ngModel)]="pf.name" data-pe-plan-name></label>
          <label>Pays on<select [(ngModel)]="pf.basis" data-pe-plan-basis><option *ngFor="let b of com.bases" [value]="b[0]">{{ b[1] }}</option></select></label>
          <label>Worked out<select [(ngModel)]="pf.mode" data-pe-plan-mode><option *ngFor="let m of com.modes" [value]="m[0]">{{ m[1] }}</option></select></label>
          <label>At most a month (optional)<input type="number" [(ngModel)]="pf.cap" data-pe-plan-cap></label>
        </div>
        <table class="hs-table pe-tiers" zPlain><tr><th><span>{{ pf.basis === 'target' ? 'Up to % of target' : 'Up to (AED)' }}</span> <span>(empty: no limit)</span></th><th>{{ pf.mode === 'fixed' ? 'Amount (AED)' : 'Rate %' }}</th><th></th></tr>
          <tr *ngFor="let t of pf.tiers; let i = index"><td><input type="number" [(ngModel)]="t.upto" [attr.data-pe-tier-upto]="i"></td>
            <td><input type="number" [(ngModel)]="t[pf.mode === 'fixed' ? 'amount' : 'rate']" [attr.data-pe-tier-rate]="i"></td>
            <td><button type="button" class="ex-btn danger" (click)="pf.tiers.splice(i, 1)">Remove</button></td></tr></table>
        <div class="z26-row"><button type="button" class="ex-btn" (click)="pf.tiers.push({ upto: null, rate: 0 })" data-pe-tier-add>Add a tier</button>
          <button type="button" class="ex-btn primary" (click)="savePlan()" [disabled]="busy || !pf.name" data-pe-plan-save>Save the plan</button>
          <button type="button" class="ex-btn" *ngIf="pf.id" (click)="newPlan()">New plan</button></div>
      </div>
      <div class="hs-card">
        <h3>Sales of the month</h3>
        <div class="z26-form"><label>Month<input type="month" [(ngModel)]="month" (change)="load()" data-pe-month></label>
          <label>Plan<select [(ngModel)]="cPlan" data-pe-c-plan><option [ngValue]="null">–</option><option *ngFor="let p of com.plans" [ngValue]="p.id">{{ p.name }}</option></select></label>
          <label>Employee<select [(ngModel)]="cEmp" data-pe-c-emp><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}</option></select></label>
          <label>Sales (AED)<input type="number" [(ngModel)]="cSales" data-pe-c-sales></label>
          <label>Target (AED)<input type="number" [(ngModel)]="cTarget" data-pe-c-target></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="addEntry()" [disabled]="busy || !cPlan || !cEmp" data-pe-c-add>Work it out</button></div>
        <table class="hs-table z26-tbl" zPlain *ngIf="com.entries.length"><tr><th>Employee</th><th>Plan</th><th class="num">Sales</th><th class="num">Target</th><th class="num">Commission</th><th>Status</th></tr>
          <tr *ngFor="let x of com.entries" [attr.data-pe-entry]="x.employee_id"><td>{{ x.employee }}</td><td>{{ x.plan_name }}</td><td class="num">{{ x.sales | number:'1.2-2' }}</td>
            <td class="num">{{ x.target === null ? '–' : (x.target | number:'1.2-2') }}</td><td class="num"><b>{{ x.commission | number:'1.2-2' }}</b></td><td>{{ x.status }}</td></tr>
          <tr><td colspan="4"><b>Total</b></td><td class="num"><b>{{ com.total | number:'1.2-2' }}</b></td><td></td></tr></table>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="sendCommission()" [disabled]="busy || !com.entries.length" data-pe-c-send>Approve and send to payroll</button></div>
      </div>
    </ng-container>

    <!-- retention bonus -->
    <ng-container *ngIf="tab === 'retention' && ret">
      <div class="hs-card">
        <h3>Award a retention bonus</h3>
        <div class="z26-form">
          <label>Employee<select [(ngModel)]="rf.employee" data-pe-r-emp><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}</option></select></label>
          <label>Amount (AED)<input type="number" [(ngModel)]="rf.amount" data-pe-r-amount></label>
          <label>Awarded on<input type="date" [(ngModel)]="rf.award_date" data-pe-r-award></label>
          <label>Paid with the payroll of<input type="month" [(ngModel)]="rf.pay_month" data-pe-r-pay></label>
          <label>Repaid if the employee leaves within (months)<input type="number" [(ngModel)]="rf.clawback_months" data-pe-r-months></label>
          <label>Repaid<select [(ngModel)]="rf.clawback_basis" data-pe-r-basis><option value="pro_rata">Pro rata to the months not served</option><option value="full">The whole bonus</option></select></label>
          <label class="wide">Reason<input [(ngModel)]="rf.reason"></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="award()" [disabled]="busy || !rf.employee" data-pe-r-save>Award</button></div>
      </div>
      <div class="hs-card"><table class="hs-table z26-tbl" zPlain><tr><th>Employee</th><th class="num">Bonus</th><th>Paid in</th><th>Clawback until</th><th>Status</th><th class="num">Clawed back</th><th></th></tr>
        <tr *ngFor="let r of ret.rows" [attr.data-pe-ret]="r.id"><td>{{ r.employee }}</td><td class="num">{{ r.amount | number:'1.2-2' }}</td><td>{{ r.pay_month | slice:0:7 }}</td>
          <td>{{ r.clawback_until }}</td><td>{{ r.status }}</td><td class="num">{{ r.clawed_amount | number:'1.2-2' }}</td>
          <td style="white-space:nowrap"><button type="button" class="ex-btn primary" *ngIf="r.status === 'awarded'" (click)="retAct(r, 'send')" [attr.data-pe-ret-send]="r.id">Send to payroll</button>
            <button type="button" class="ex-btn danger" *ngIf="r.status === 'awarded'" (click)="retAct(r, 'cancel')">Cancel</button></td></tr>
        <tr *ngIf="!ret.rows.length"><td colspan="7" class="hs-muted">No retention bonus yet.</td></tr></table>
        <p class="hs-muted">When the employee leaves within the clawback period, the amount to repay is added to the draft final settlement as a deduction.</p></div>
    </ng-container>

    <!-- service charge -->
    <ng-container *ngIf="tab === 'service' && svc">
      <div class="hs-card">
        <div class="z26-form"><label>Month<input type="month" [(ngModel)]="month" data-pe-s-month></label>
          <label>Branch<select [(ngModel)]="sf.branch" data-pe-s-branch><option [ngValue]="null">–</option><option *ngFor="let b of svc.branches" [ngValue]="b.id">{{ b.name }}</option></select></label>
          <label>Service charge collected (AED)<input type="number" [(ngModel)]="sf.amount" data-pe-s-amount></label>
          <label>Shared<select [(ngModel)]="sf.method" data-pe-s-method><option *ngFor="let m of svc.methods" [value]="m[0]">{{ m[1] }}</option></select></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="previewPool()" [disabled]="busy || !sf.branch" data-pe-s-preview>Work out the shares</button></div>
      </div>
      <div class="hs-card" *ngFor="let p of svc.rows" [attr.data-pe-pool]="p.id">
        <h3>{{ p.branch_name }} – {{ p.month | slice:0:7 }}: AED {{ p.amount | number:'1.2-2' }} ({{ p.status }})</h3>
        <table class="hs-table z26-tbl" zPlain><tr><th>Employee</th><th class="num">Points / days</th><th class="num">Share (AED)</th></tr>
          <tr *ngFor="let s of p.shares" [attr.data-pe-share]="s.employee_id"><td>{{ s.name }}</td><td class="num">{{ s.weight }}</td><td class="num">{{ s.amount | number:'1.2-2' }}</td></tr></table>
        <div class="z26-row" *ngIf="p.status === 'draft'"><button type="button" class="ex-btn primary" (click)="sendPool(p)" [disabled]="busy" [attr.data-pe-s-send]="p.id">Send to payroll</button></div>
      </div>
    </ng-container>

    <!-- bulk advance -->
    <ng-container *ngIf="tab === 'advance' && adv">
      <div class="hs-card">
        <h3>Ramadan / Eid advance for many employees</h3>
        <div class="z26-form"><label>Name<input [(ngModel)]="af.name" placeholder="Ramadan advance 2027" data-pe-a-name></label>
          <label>Amount<select [(ngModel)]="af.mode" data-pe-a-mode><option *ngFor="let m of adv.modes" [value]="m[0]">{{ m[1] }}</option></select></label>
          <label>{{ af.mode === 'fixed' ? 'Amount (AED)' : '%' }}<input type="number" [(ngModel)]="af.value" data-pe-a-value></label>
          <label>At most (AED, optional)<input type="number" [(ngModel)]="af.max_amount"></label>
          <label>Recovered in (instalments)<input type="number" [(ngModel)]="af.instalments" data-pe-a-inst></label>
          <label class="ck"><input type="checkbox" [(ngModel)]="af.all" data-pe-a-all> Every active employee I can see</label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="previewAdv()" [disabled]="busy || !af.name" data-pe-a-preview>Preview</button></div>
      </div>
      <div class="hs-card" *ngFor="let b of adv.rows.slice(0, 5)" [attr.data-pe-batch]="b.id">
        <h3>{{ b.name }} – {{ b.status }} – AED {{ b.total | number:'1.2-2' }}</h3>
        <table class="hs-table z26-tbl" zPlain><tr><th>Employee</th><th class="num">Advance</th><th class="num">Instalment</th><th>Advance no. / not given</th></tr>
          <tr *ngFor="let l of b.lines" [attr.data-pe-adv-line]="l.employee_id"><td>{{ l.name }}</td><td class="num">{{ l.amount | number:'1.2-2' }}</td><td class="num">{{ l.instalment | number:'1.2-2' }}</td>
            <td [class.flag-missing]="l.skipped">{{ l.skipped || l.number || '–' }}</td></tr></table>
        <div class="z26-row" *ngIf="b.status === 'draft'"><button type="button" class="ex-btn primary" (click)="makeAdv(b)" [disabled]="busy" [attr.data-pe-a-make]="b.id">Make the advances</button>
          <button type="button" class="ex-btn" (click)="cancelAdv(b)">Cancel</button></div>
      </div>
    </ng-container>

    <!-- hourly / daily -->
    <ng-container *ngIf="tab === 'hourly' && pb">
      <div class="hs-card">
        <p class="hs-muted">{{ pb.formula_help }}</p>
        <div class="z26-form"><label>Employee<select [(ngModel)]="hf.employee" data-pe-h-emp><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}</option></select></label>
          <label>Paid<select [(ngModel)]="hf.basis" data-pe-h-basis><option *ngFor="let b of pb.bases" [value]="b[0]">{{ b[1] }}</option></select></label>
          <label>Hourly rate (AED)<input type="number" [(ngModel)]="hf.hourly_rate" data-pe-h-rate></label>
          <label>Daily rate (AED)<input type="number" [(ngModel)]="hf.daily_rate" data-pe-h-daily></label>
          <label>Contracted hours a week (part time)<input type="number" [(ngModel)]="hf.contract_hours_week"></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="saveBasis()" [disabled]="busy || !hf.employee" data-pe-h-save>Save</button></div>
        <table class="hs-table z26-tbl" zPlain *ngIf="pb.rows.length"><tr><th>Employee</th><th>Paid</th><th class="num">Hourly</th><th class="num">Daily</th></tr>
          <tr *ngFor="let r of pb.rows" [attr.data-pe-basis]="r.employee_id"><td>{{ r.employee }}</td><td>{{ label(pb.bases, r.basis) }}</td><td class="num">{{ r.hourly_rate }}</td><td class="num">{{ r.daily_rate }}</td></tr></table>
      </div>
    </ng-container>

    <!-- ILOE -->
    <ng-container *ngIf="tab === 'iloe' && iloe">
      <div class="pe-kpis"><div><b data-pe-i-missing>{{ iloe.summary.missing }}</b><small>Not subscribed</small></div><div><b>{{ iloe.summary.expired }}</b><small>Expired</small></div>
        <div><b>{{ iloe.summary.expiring }}</b><small>Expire within 30 days</small></div><div><b>{{ iloe.summary.subscribed }}</b><small>Subscribed</small></div><div><b>{{ iloe.summary.exempt }}</b><small>Exempt</small></div></div>
      <p class="hs-muted">{{ iloe.note }}</p>
      <div class="hs-card"><div class="z26-form">
        <label>Employee<select [(ngModel)]="il.employee" data-pe-i-emp><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}</option></select></label>
        <label>Status<select [(ngModel)]="il.status" data-pe-i-status><option *ngFor="let s of iloe.statuses" [value]="s[0]">{{ s[1] }}</option></select></label>
        <label *ngIf="il.status === 'exempt'">Why exempt<select [(ngModel)]="il.exempt_reason" data-pe-i-reason><option *ngFor="let s of iloe.exempt_reasons" [value]="s[0]">{{ s[1] }}</option></select></label>
        <label>Policy / certificate no.<input [(ngModel)]="il.policy_no" data-pe-i-policy></label>
        <label>Start<input type="date" [(ngModel)]="il.start_date" data-pe-i-start></label><label>Expiry<input type="date" [(ngModel)]="il.expiry_date" data-pe-i-expiry></label>
        <label>Paid by<select [(ngModel)]="il.paid_by"><option value="employee">The employee</option><option value="employer">The company</option></select></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="saveIloe()" [disabled]="busy || !il.employee" data-pe-i-save>Save</button></div></div>
      <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>Employee</th><th class="num">Basic</th><th>Category</th><th>Status</th><th>Policy</th><th>Expires</th><th>Attention</th></tr>
        <tr *ngFor="let r of iloe.rows" [attr.data-pe-iloe]="r.employee_id"><td>{{ r.employee }}</td><td class="num">{{ r.basic | number:'1.0-0' }}</td><td>{{ r.category }} (AED {{ r.premium }})</td>
          <td>{{ label(iloe.statuses, r.status) }}</td><td>{{ r.policy_no || '–' }}</td><td>{{ r.expiry_date || '–' }}</td>
          <td [class]="'flag-' + r.flag">{{ flagText(r.flag) }}</td></tr></table></div>
    </ng-container>

    <!-- Emiratisation / nationalisation (v1.73.23 item 157: every country pack) -->
    <ng-container *ngIf="tab === 'emiratisation' && emi">
      <h3 class="pe-prog" data-pe-e-prog>{{ emi.programme.programme | zname }}</h3>
      <div class="pe-kpis"><div><b data-pe-e-base>{{ emi.quota.skilled }}</b><small>{{ emi.programme.basis === 'skilled' ? 'Skilled workforce' : 'Workforce counted' }}</small></div>
        <div><b data-pe-e-nat>{{ emi.quota.nationals_skilled }}</b><small>{{ emi.programme.basis === 'skilled' ? ('{0} in skilled jobs' | t:(emi.programme.nationals | zname)) : (emi.programme.nationals | zname) }} ({{ emi.quota.share_pct }} %)</small></div>
        <div><b>{{ emi.quota.required }}</b><small>Required ({{ emi.quota.target_pct }} %)</small></div><div><b data-pe-e-gap>{{ emi.quota.gap }}</b><small>Still to hire</small></div>
        <div *ngIf="emi.programme.country === 'AE' || emi.quota.fine_per_head_month"><b>{{ emi.quota.exposure_month | zmoney:'1.0-0' }}</b><small>Contribution a month</small></div>
        <div *ngIf="emi.programme.basis === 'skilled'"><b>{{ emi.quota.skill_not_set }}</b><small>Skill level not set</small></div></div>
      <p class="hs-muted" data-pe-e-help>{{ emi.help }}</p>
      <div class="hs-card" *ngIf="emi.programme.air_ticket as at" data-pe-e-ticket><h3>Return ticket at the end of employment</h3>
        <p>{{ at.text }}</p><p class="hs-muted">{{ at.law }}</p></div>
      <div class="hs-card"><h3 data-pe-e-thead>{{ emi.programme.authority ? ('Target from the notice of {0}' | t:emi.programme.authority) : 'Company target' }}</h3><div class="z26-form">
        <label>{{ emi.programme.basis === 'skilled' ? 'Target (% of the skilled workforce)' : 'Target (% of the workforce)' }}<input type="number" [(ngModel)]="emi.settings.target_pct" data-pe-e-target></label>
        <label>Period<input [(ngModel)]="emi.settings.period_label" placeholder="Second half 2026"></label>
        <label>Deadline<input type="date" [(ngModel)]="emi.settings.deadline"></label>
        <label>{{ 'Contribution a month per {0} not hired' | t:(emi.programme.national | zname) }}<input type="number" [(ngModel)]="emi.settings.fine_per_head_month" data-pe-e-fine></label>
        <label *ngIf="emi.programme.basis === 'skilled'">Skill levels that count<input [(ngModel)]="emi.settings.skilled_levels"></label>
        <label *ngIf="emi.programme.country === 'AE'">20 – 49 employees: Emiratis required<input type="number" [(ngModel)]="emi.settings.min_nationals"></label></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="saveEmiSettings()" [disabled]="busy" data-pe-e-save>Save the target</button></div></div>
      <div class="hs-card"><h3>Employee</h3><div class="z26-form">
        <label>Employee<select [(ngModel)]="ef.employee" (ngModelChange)="pickEmi($event)" data-pe-e-emp><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}</option></select></label>
        <label *ngIf="emi.programme.basis === 'skilled'">Skill level<select [(ngModel)]="ef.skill_level" data-pe-e-level><option *ngFor="let l of [0,1,2,3,4,5]" [ngValue]="l">{{ l || 'Not set' }}</option></select></label>
        <label class="ck"><input type="checkbox" [(ngModel)]="ef.counts_for_quota" data-pe-e-counts> Counts for the quota</label>
        <ng-container *ngIf="emi.programme.country === 'AE'">
        <label class="ck"><input type="checkbox" [(ngModel)]="ef.nafis_registered" data-pe-e-nafis> Registered with Nafis</label>
        <label>Nafis no.<input [(ngModel)]="ef.nafis_no"></label>
        <label class="ck"><input type="checkbox" [(ngModel)]="ef.salary_support" data-pe-e-support> Gets Nafis salary support</label>
        <label>Support until<input type="date" [(ngModel)]="ef.support_until"></label></ng-container></div>
        <div class="z26-row"><button type="button" class="ex-btn primary" (click)="saveProfile()" [disabled]="busy || !ef.employee" data-pe-e-psave>Save</button></div></div>
      <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>Employee</th><th>{{ emi.programme.national | zname }}</th><th *ngIf="emi.programme.basis === 'skilled'">Skill level</th><th>Counts</th>
        <ng-container *ngIf="emi.programme.country === 'AE'"><th>Nafis</th><th>Salary support</th></ng-container></tr>
        <tr *ngFor="let r of emi.rows" [attr.data-pe-emi]="r.employee_id"><td>{{ r.employee }}</td><td>{{ r.national ? 'Yes' : 'No' }}</td><td *ngIf="emi.programme.basis === 'skilled'">{{ r.skill_level || '–' }}</td>
          <td>{{ r.counts_for_quota ? 'Yes' : 'No' }}</td>
          <ng-container *ngIf="emi.programme.country === 'AE'"><td>{{ r.nafis_registered ? (r.nafis_no || 'Yes') : '–' }}</td><td>{{ r.salary_support ? ('until ' + (r.support_until || '–')) : '–' }}</td></ng-container></tr></table></div>
    </ng-container>

    <!-- GCC pension -->
    <ng-container *ngIf="tab === 'gcc' && gcc">
      <p class="hs-muted">GCC nationals working in the UAE: GPSSA collects their home scheme's contributions. The rates below are filled in from published sources but switched off: check them with GPSSA, tick "checked" and switch the country on – the payroll formulas then get gcc_pension_emp and gcc_pension_er.</p>
      <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>Country</th><th class="num">Employee %</th><th class="num">Employer %</th><th>Wage base</th><th>Ceiling (AED)</th><th>Checked</th><th>On</th><th>Source</th><th></th></tr>
        <tr *ngFor="let r of gcc.rows" [attr.data-pe-gcc]="r.country"><td>{{ r.name }}</td><td class="num"><input type="number" [(ngModel)]="r.employee_rate" style="width:70px"></td>
          <td class="num"><input type="number" [(ngModel)]="r.employer_rate" style="width:70px"></td>
          <td><select [(ngModel)]="r.base"><option *ngFor="let b of gcc.bases" [value]="b[0]">{{ b[1] }}</option></select></td>
          <td><input type="number" [(ngModel)]="r.max_base_aed" style="width:90px"></td>
          <td><input type="checkbox" [(ngModel)]="r.confirmed" [attr.data-pe-gcc-ok]="r.country"></td><td><input type="checkbox" [(ngModel)]="r.active" [attr.data-pe-gcc-on]="r.country"></td>
          <td class="hs-muted" style="max-width:260px">{{ r.source }}</td><td><button type="button" class="ex-btn" (click)="saveGcc(r)" [attr.data-pe-gcc-save]="r.country">Save</button></td></tr></table></div>
      <table class="hs-table z26-tbl" zPlain *ngIf="gcc.employees.length"><tr><th>GCC national</th><th>Country</th><th class="num">Base</th><th class="num">Employee</th><th class="num">Employer</th></tr>
        <tr *ngFor="let e of gcc.employees"><td>{{ e.employee }}</td><td>{{ e.country }}</td><td class="num">{{ e.gcc_pension_base | number:'1.2-2' }}</td>
          <td class="num">{{ e.gcc_pension_emp | number:'1.2-2' }}</td><td class="num">{{ e.gcc_pension_er | number:'1.2-2' }}</td></tr></table>
    </ng-container>

    <!-- cost to company -->
    <ng-container *ngIf="tab === 'ctc'">
      <div class="z26-form"><label>Employee<select [(ngModel)]="ctcEmp" (change)="loadCtc()" data-pe-ctc-emp><option [ngValue]="null">–</option><option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}</option></select></label></div>
      <div class="hs-card" *ngIf="ctc" data-pe-ctc>
        <h3>{{ ctc.employee }}</h3>
        <table class="hs-table z26-tbl" zPlain><tr><th>Item</th><th class="num">A month (AED)</th><th class="num">A year (AED)</th></tr>
          <tr *ngFor="let x of ctc.salary"><td>{{ x.label }}</td><td class="num">{{ x.month | number:'1.2-2' }}</td><td class="num">{{ x.year | number:'1.2-2' }}</td></tr>
          <tr *ngFor="let x of ctc.employer"><td>{{ x.label }}</td><td class="num">{{ x.month | number:'1.2-2' }}</td><td class="num">{{ x.year | number:'1.2-2' }}</td></tr>
          <tr><td><b>Cost to company</b></td><td class="num"><b data-pe-ctc-month>{{ ctc.total_month | number:'1.2-2' }}</b></td><td class="num"><b>{{ ctc.total_year | number:'1.2-2' }}</b></td></tr></table>
        <p class="hs-muted">Paid in the last 12 months: {{ ctc.actual.payslips }} payslip(s), gross AED {{ ctc.actual.gross | number:'1.2-2' }}, net AED {{ ctc.actual.net | number:'1.2-2' }}.</p>
      </div>
    </ng-container>
  </div>
</div></div>`,
})
export class PayrollExtrasComponent implements OnInit {
  api: ZApi; tab = 'commission'; err = ''; ok = ''; busy = false; emps: any[] = [];
  tabs: [string, string][] = [['commission', 'Commission'], ['retention', 'Retention bonus'], ['service', 'Service charge'], ['advance', 'Ramadan / Eid advance'],
    ['hourly', 'Hourly / daily pay'], ['iloe', 'ILOE'], ['emiratisation', 'Emiratisation and Nafis'], ['gcc', 'GCC nationals\' pension'], ['ctc', 'Cost to company']];
  month = zLocalMonth();
  com: any = null; pf: any = {}; cPlan: number | null = null; cEmp: number | null = null; cSales: any = null; cTarget: any = null;
  ret: any = null; rf: any = {}; svc: any = null; sf: any = { branch: null, amount: null, method: 'points' };
  adv: any = null; af: any = { name: '', mode: 'percent', value: 50, instalments: 2, all: true, max_amount: null };
  pb: any = null; hf: any = { employee: null, basis: 'hourly', hourly_rate: null, daily_rate: null };
  iloe: any = null; il: any = { employee: null, status: 'subscribed', paid_by: 'employee' }; emi: any = null; ef: any = { employee: null, skill_level: 0, counts_for_quota: true };
  gcc: any = null; ctc: any = null; ctcEmp: number | null = null;
  constructor(http: HttpClient, private cd: ChangeDetectorRef, private route: ActivatedRoute, private router: Router) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> {
    const t = this.route.snapshot.queryParamMap.get('tab'); if (t) { this.tab = t; }
    this.nameTab();
    this.newPlan(); this.resetRet();
    try { this.emps = (await this.api.get('payroll-plus/extras/api/employees/')).rows; } catch (e) { this.err = ZApi.err(e); }
    await this.load();
  }
  /** v1.73.23: the quota tab carries the country's programme (Saudisation, Omanisation …) – Nafis is UAE only */
  nameTab(prog?: string): void {
    const p = cpPack(); const i = this.tabs.findIndex(x => x[0] === 'emiratisation');
    if (i < 0) { return; }
    if (prog) { this.tabs[i] = ['emiratisation', prog === 'Emiratisation' ? 'Emiratisation and Nafis' : prog]; return; }
    this.tabs[i] = ['emiratisation', p && p.pack && p.pack !== 'AE' ? 'Nationalisation' : 'Emiratisation and Nafis'];
  }
  go(t: string): void { this.tab = t; this.err = this.ok = ''; this.router.navigate([], { relativeTo: this.route, queryParams: { tab: t }, replaceUrl: true }); this.load(); }
  flagText(f: string): string { return f === 'missing' ? 'Not subscribed' : f === 'expired' ? 'Expired' : f === 'expiring' ? 'Expires soon' : 'OK'; }
  label(list: any[], k: any): string { const x = (list || []).find((y: any) => y[0] === k); return x ? x[1] : k; }
  tierText(p: any): string { return (p.tiers || []).map((t: any) => `${t.upto === null ? 'above' : '≤ ' + t.upto}${p.basis === 'target' ? '%' : ''}: ${p.mode === 'fixed' ? t.amount : t.rate + '%'}`).join(' · '); }
  async run(f: () => Promise<any>, okMsg = 'Saved.'): Promise<boolean> {
    this.busy = true; this.err = ''; this.ok = '';
    try { await f(); this.ok = okMsg; await this.load(); return true; } catch (e) { this.err = ZApi.err(e); return false; } finally { this.busy = false; this.cd.markForCheck(); }
  }
  async load(): Promise<void> {
    try {
      if (this.tab === 'commission') {
        const [p, e] = await Promise.all([this.api.get('payroll-plus/extras/api/commission/plans/'), this.api.get('payroll-plus/extras/api/commission/entries/', { month: this.month + '-01' })]);
        this.com = { plans: p.rows, bases: p.bases, modes: p.modes, entries: e.rows, total: e.total };
      }
      if (this.tab === 'retention') { this.ret = await this.api.get('payroll-plus/extras/api/retention/'); }
      if (this.tab === 'service') { this.svc = await this.api.get('payroll-plus/extras/api/service-charge/', { month: this.month + '-01' }); }
      if (this.tab === 'advance') { this.adv = await this.api.get('payroll-plus/extras/api/advances/'); }
      if (this.tab === 'hourly') { this.pb = await this.api.get('payroll-plus/extras/api/pay-basis/'); }
      if (this.tab === 'iloe') { this.iloe = await this.api.get('payroll-plus/extras/api/iloe/'); }
      if (this.tab === 'emiratisation') { this.emi = await this.api.get('payroll-plus/extras/api/emiratisation/'); this.nameTab(this.emi?.programme?.country === 'AE' ? 'Emiratisation' : this.emi?.programme?.programme); }
      if (this.tab === 'gcc') { this.gcc = await this.api.get('payroll-plus/extras/api/gcc-pension/'); }
    } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  newPlan(): void { this.pf = { name: '', basis: 'sales', mode: 'slab', cap: null, tiers: [{ upto: 50000, rate: 2 }, { upto: null, rate: 3 }] }; }
  editPlan(p: any): void { this.pf = JSON.parse(JSON.stringify(p)); }
  savePlan(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/commission/plans/', this.pf)).then(r => { if (r) { this.newPlan(); } return r; }); }
  addEntry(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/commission/entries/', { plan: this.cPlan, month: this.month + '-01',
    rows: [{ employee: this.cEmp, sales: this.cSales, target: this.cTarget }] }), 'Worked out.'); }
  sendCommission(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/commission/send/', { month: this.month + '-01' }), 'Sent to Payroll › Monthly inputs.'); }
  resetRet(): void { this.rf = { employee: null, amount: null, award_date: zLocalIso(), pay_month: this.month, clawback_months: 12, clawback_basis: 'pro_rata', reason: '' }; }
  award(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/retention/', { ...this.rf, pay_month: this.rf.pay_month + '-01' }), 'Awarded.').then(r => { if (r) { this.resetRet(); } return r; }); }
  async retAct(r: any, a: string): Promise<void> {
    if (a === 'cancel' && !(await zConfirm('Cancel this retention bonus?'))) { return; }
    await this.run(() => this.api.post(`payroll-plus/extras/api/retention/${r.id}/${a}/`), a === 'send' ? 'Sent to Payroll › Monthly inputs.' : 'Cancelled.');
  }
  previewPool(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/service-charge/', { ...this.sf, month: this.month + '-01' }), 'Shares worked out.'); }
  sendPool(p: any): Promise<boolean> { return this.run(() => this.api.post(`payroll-plus/extras/api/service-charge/${p.id}/send/`), 'Sent to Payroll › Monthly inputs.'); }
  previewAdv(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/advances/', this.af), 'Preview ready – check the lines, then make the advances.'); }
  async makeAdv(b: any): Promise<void> {
    if (!(await zConfirm(`Make ${b.lines.filter((l: any) => !l.skipped).length} approved advance(s), recovered in ${b.instalments} instalment(s)?`))) { return; }
    await this.run(() => this.api.post(`payroll-plus/extras/api/advances/${b.id}/make/`), 'Advances made – they are recovered through the payroll.');
  }
  cancelAdv(b: any): Promise<boolean> { return this.run(() => this.api.post(`payroll-plus/extras/api/advances/${b.id}/cancel/`), 'Cancelled.'); }
  saveBasis(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/pay-basis/', this.hf)); }
  saveIloe(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/iloe/', this.il)); }
  saveEmiSettings(): Promise<boolean> { return this.run(() => this.api.put('payroll-plus/extras/api/emiratisation/', this.emi.settings)); }
  /** v1.73.23: the chosen employee's saved values (before, the form kept the previous employee's ticks) */
  pickEmi(id: any): void {
    const r = (this.emi?.rows || []).find((x: any) => x.employee_id === id);
    this.ef = { employee: id, skill_level: r ? r.skill_level : 0, counts_for_quota: r ? r.counts_for_quota !== false : true, nafis_registered: !!r?.nafis_registered,
      nafis_no: r?.nafis_no || '', salary_support: !!r?.salary_support, support_until: r?.support_until || '' };
  }
  saveProfile(): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/emiratisation/', this.ef)); }
  saveGcc(r: any): Promise<boolean> { return this.run(() => this.api.post('payroll-plus/extras/api/gcc-pension/', r)); }
  async loadCtc(): Promise<void> { this.ctc = null; if (!this.ctcEmp) { return; } try { this.ctc = await this.api.get(`payroll-plus/extras/api/ctc/${this.ctcEmp}/`); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
}
