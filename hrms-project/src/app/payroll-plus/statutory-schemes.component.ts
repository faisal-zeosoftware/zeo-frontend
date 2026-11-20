import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { TPipe } from '../shared-ui/i18n.service';
import { FLOW_CSS } from '../zeo-flow/flow.service';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window

/**
 * v1.31.0 – Payroll → Setup → Statutory schemes: the statutory contributions / deductions of the company country
 * (GPSSA + ILOE, GOSI + SANED, GRSIA, PASI, SIO, PIFSS, EPF + ESI + professional tax + TDS …). Loaded by
 * Settings → Country settings → Apply country defaults (or "Load the country's schemes" here), editable, and turned into
 * salary components with formulas stat_<code>_emp / stat_<code>_er. "Check an employee" shows the figures per scheme.
 * API: payroll-plus/api/statutory/ (+ seed/, apply/, preview/?employee=&date=, <id>/versions/, in-force/?date=)
 * v1.59.0 – "Rates by date": new rates from a date (law changes); the payroll uses the rates of the 1st of the pay month.
 */
const API = `${environment.apiBaseUrl}/payroll-plus/api/statutory/`;
const schema = () => localStorage.getItem('selectedSchema') || '';
const CSS = FLOW_CSS + `
.ss-wrap{padding:18px 22px 40px}
.ss-top{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start;justify-content:space-between;margin-bottom:14px}
.ss-top h1{margin:0;font-size:22px;font-weight:700;color:#1b1640}.ss-top p{margin:4px 0 0;color:#6b7185;font-size:13px;max-width:760px}
.ss-act{display:flex;flex-wrap:wrap;gap:8px}
.ss-form{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));align-items:end}
.ss-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7185;min-width:0}
.ss-form input,.ss-form select,.ss-form textarea{height:34px;border:1px solid #dcdfea;border-radius:8px;padding:0 10px;font-size:13px;min-width:0}
.ss-form textarea{height:auto;min-height:50px;padding:6px 10px}.ss-form label.wide{grid-column:1/-1}
.ss-form label.chk{flex-direction:row;align-items:center;gap:8px}.ss-form label.chk input{height:auto}
.ss-msg{border-radius:8px;padding:8px 12px;font-size:13px;margin:0 0 12px;background:#ecfdf3;color:#1f7a4d}.ss-msg.err{background:#fff5f5;color:#b42318}
.ss-verify{font-size:12.5px;color:#9a5b00;background:#fff7e6;border-radius:8px;padding:6px 10px;margin:0 0 12px}
.ss-slab{display:grid;gap:6px 8px;grid-template-columns:1fr 1fr 1fr auto;align-items:center;margin-bottom:4px}
.ss-slab input{height:30px;border:1px solid #dcdfea;border-radius:6px;padding:0 8px;font-size:12.5px;min-width:0}
.ss-slab .hd{font-size:11px;color:#6b7185}
.ss-slab.st{grid-template-columns:56px 86px 1fr 1fr 1fr 80px 92px 120px auto}
.ss-slab select{height:30px;border:1px solid #dcdfea;border-radius:6px;font-size:12.5px;min-width:0}
.ss-lm{display:grid;grid-template-columns:1fr 44px;gap:4px}
.ss-bystate{display:flex;gap:6px;align-items:center;font-size:12.5px;margin:0 0 6px}
.ss-wide{overflow:auto}
.lp-btn{display:inline-flex;align-items:center;gap:6px;height:34px;border:1px solid #dfe1ea;background:#fff;border-radius:8px;padding:0 12px;font-size:13px;color:#2b2f42;cursor:pointer;white-space:nowrap}
.lp-btn.primary{background:#5b4ff5;border-color:#5b4ff5;color:#fff}.lp-btn:disabled{opacity:.5}
.lp-muted{color:#6b7185;font-size:12.5px}
`;
function err(e: any): string {
  const d = e?.error;
  if (!d) { return e?.message || 'Request failed'; }
  if (typeof d === 'string') { return d.slice(0, 200); }
  if (d.detail) { return d.detail; }
  return Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : v}`).join(' · ');
}

@Component({
  selector: 'app-statutory-schemes',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, TPipe],
  styles: [CSS],
  template: `
<div class="ss-wrap">
  <div class="ss-top">
    <div>
      <h1>{{ 'Statutory schemes' | t }}</h1>
      <p>{{ 'Social security, provident fund, insurance and tax deductions of the company country. Each active scheme works out the contribution base, the employee share and the employer share of every employee; "Make salary components" adds a deduction (employee share) and a hidden employer contribution that use them.' | t }}</p>
    </div>
    <div class="ss-act" *ngIf="d?.can_change">
      <button type="button" class="lp-btn" (click)="seed()" [disabled]="busy">{{ 'Load the country’s schemes' | t }} ({{ d.pack }})</button>
      <button type="button" class="lp-btn" (click)="apply()" [disabled]="busy || !d.rows.length">{{ 'Make salary components' | t }}</button>
      <button type="button" class="lp-btn primary" (click)="edit = blank()" [disabled]="busy">+ {{ 'Scheme' | t }}</button>
    </div>
  </div>
  <div class="ss-msg" *ngIf="msg" [class.err]="bad">{{ msg }}</div>
  <div class="ss-verify" *ngIf="d">{{ d.verify }} {{ 'Country pack:' | t }} {{ d.pack_name }} ({{ d.pack }}) · {{ d.currency }}</div>

  <div class="fw-card" *ngIf="edit">
    <h2>{{ (edit.id ? 'Change scheme' : 'New scheme') | t }}</h2>
    <div class="ss-form">
      <label>{{ 'Code (formula name)' | t }}<input [(ngModel)]="edit.code" maxlength="20" placeholder="e.g. gosi" [disabled]="!!edit.id"></label>
      <label class="wide" style="grid-column:span 2">{{ 'Name' | t }}<input [(ngModel)]="edit.name" maxlength="120"></label>
      <label>{{ 'Authority' | t }}<input [(ngModel)]="edit.authority" maxlength="80"></label>
      <label>{{ 'Kind' | t }}<select [(ngModel)]="edit.kind"><option *ngFor="let k of d.kinds" [value]="k[0]">{{ k[1] }}</option></select></label>
      <label>{{ 'Applies to' | t }}<select [(ngModel)]="edit.applies_to"><option *ngFor="let k of d.applies" [value]="k[0]">{{ k[1] }}</option></select></label>
      <label>{{ 'Wage base' | t }}<select [(ngModel)]="edit.base"><option *ngFor="let k of d.bases" [value]="k[0]">{{ k[1] }}</option></select></label>
      <label>{{ 'Minimum base' | t }}<input type="number" [(ngModel)]="edit.min_base"></label>
      <label>{{ 'Maximum base (ceiling)' | t }}<input type="number" [(ngModel)]="edit.max_base"></label>
      <label>{{ 'Only when gross ≤' | t }}<input type="number" [(ngModel)]="edit.eligible_gross_max" placeholder="ESI: 21000"></label>
      <ng-container *ngIf="edit.kind === 'percent'">
        <label>{{ 'Employee %' | t }}<input type="number" step="0.01" [(ngModel)]="edit.employee_rate"></label>
        <label>{{ 'Employer %' | t }}<input type="number" step="0.01" [(ngModel)]="edit.employer_rate"></label>
      </ng-container>
      <ng-container *ngIf="edit.kind === 'fixed'">
        <label>{{ 'Employee amount / month' | t }}<input type="number" step="0.01" [(ngModel)]="edit.employee_fixed"></label>
        <label>{{ 'Employer amount / month' | t }}<input type="number" step="0.01" [(ngModel)]="edit.employer_fixed"></label>
      </ng-container>
      <ng-container *ngIf="edit.kind === 'annual_slab'">
        <label>{{ 'Standard deduction (yearly)' | t }}<input type="number" [(ngModel)]="edit.standard_deduction"></label>
        <label>{{ 'No tax up to (yearly taxable)' | t }}<input type="number" [(ngModel)]="edit.rebate_income_limit"></label>
        <label>{{ 'Cess / surcharge %' | t }}<input type="number" step="0.01" [(ngModel)]="edit.cess_rate"></label>
      </ng-container>
      <label>{{ 'Effective from' | t }}<input type="date" [(ngModel)]="edit.effective_from"></label>
      <label class="chk"><input type="checkbox" [(ngModel)]="edit.active"> {{ 'Active' | t }}</label>
      <label class="wide">{{ 'Law reference' | t }}<input [(ngModel)]="edit.law_reference" maxlength="400"></label>
      <label class="wide">{{ 'Notes' | t }}<textarea [(ngModel)]="edit.notes"></textarea></label>
    </div>
    <div *ngIf="edit.kind === 'slab' || edit.kind === 'annual_slab'" style="margin-top:10px">
      <div class="lp-muted" style="margin-bottom:6px">{{ edit.kind === 'slab' ? ('Monthly slabs on the base: amounts per slab (the last row with an empty "up to" is "and above")' | t) : ('Yearly income slabs: percent rate per slab (empty "up to" = and above)' | t) }}</div>
      <label class="ss-bystate" *ngIf="edit.kind === 'slab'"><input type="checkbox" [checked]="sw(edit)" (change)="toggleState(edit, $any($event.target).checked)" data-ss-bystate> {{ 'By the state of the branch (India: professional tax, labour welfare fund)' | t }}</label>
      <div class="ss-slab" [class.st]="sw(edit)"><span class="hd" *ngIf="sw(edit)">{{ 'State' | t }}</span><span class="hd" *ngIf="sw(edit)">{{ 'For' | t }}</span><span class="hd">{{ 'Up to' | t }}</span><span class="hd">{{ edit.kind === 'slab' ? ('Employee amount' | t) : ('Rate %' | t) }}</span><span class="hd">{{ edit.kind === 'slab' ? ('Employer amount' | t) : '' }}</span>
        <span class="hd" *ngIf="sw(edit)">{{ 'Months' | t }}</span><span class="hd" *ngIf="sw(edit)">{{ 'Salary of' | t }}</span><span class="hd" *ngIf="sw(edit)">{{ 'Other amount in month' | t }}</span><span></span></div>
      <div class="ss-slab" [class.st]="sw(edit)" *ngFor="let s of edit.slabs; let i = index" data-ss-row>
        <input *ngIf="sw(edit)" [(ngModel)]="s.state" maxlength="3" placeholder="MH" (ngModelChange)="s.state = ($event || '').toUpperCase()" data-ss-state>
        <select *ngIf="sw(edit)" [(ngModel)]="s.gender" data-ss-gender><option [ngValue]="undefined">{{ 'Everyone' | t }}</option><option value="M">{{ 'Men' | t }}</option><option value="F">{{ 'Women' | t }}</option></select>
        <input type="number" [(ngModel)]="s.to" placeholder="∞">
        <input type="number" step="0.01" *ngIf="edit.kind === 'slab'" [(ngModel)]="s.employee"><input type="number" step="0.01" *ngIf="edit.kind !== 'slab'" [(ngModel)]="s.rate">
        <input type="number" step="0.01" *ngIf="edit.kind === 'slab'" [(ngModel)]="s.employer"><span *ngIf="edit.kind !== 'slab'"></span>
        <input *ngIf="sw(edit)" [ngModel]="(s.months || []).join(', ')" (ngModelChange)="s.months = months($event)" [placeholder]="'every' | t" data-ss-months>
        <select *ngIf="sw(edit)" [(ngModel)]="s.cycle" data-ss-cycle><option [ngValue]="undefined">{{ 'the month' | t }}</option><option value="half">{{ '6 months' | t }}</option><option value="year">{{ '12 months' | t }}</option></select>
        <span *ngIf="sw(edit)" class="ss-lm"><input type="number" step="0.01" [(ngModel)]="s.last_month" placeholder="–"><input type="number" min="1" max="12" [(ngModel)]="s.last_month_no" placeholder="2"></span>
        <button type="button" class="lp-btn" (click)="edit.slabs.splice(i, 1)">×</button>
      </div>
      <button type="button" class="lp-btn" (click)="edit.slabs.push({})">+ {{ 'Slab' | t }}</button>
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button type="button" class="lp-btn primary" (click)="save()" [disabled]="busy || !edit.code || !edit.name">{{ 'Save' | t }}</button>
      <button type="button" class="lp-btn" (click)="edit = null">{{ 'Cancel' | t }}</button>
    </div>
  </div>

  <div class="fw-card ss-wide" *ngIf="d">
    <table class="fw-table" zPlain>
      <thead><tr><th>{{ 'Scheme' | t }}</th><th>{{ 'Applies to' | t }}</th><th>{{ 'Base' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'Employer' | t }}</th><th>{{ 'Ceiling' | t }}</th><th>{{ 'Components' | t }}</th><th>{{ 'Active' | t }}</th><th></th></tr></thead>
      <tbody>
        <tr *ngFor="let r of d.rows">
          <td [title]="'Payroll formulas: stat_' + r.code + '_base, stat_' + r.code + '_emp, stat_' + r.code + '_er'"><b>{{ r.name }}</b><br><small class="lp-muted">{{ r.authority }}{{ r.authority && r.country ? ' · ' : '' }}{{ r.country }}</small></td>
          <td>{{ applies(r.applies_to) }}</td><td>{{ base(r.base) }}</td>
          <td>{{ share(r, 'employee') }}</td><td>{{ share(r, 'employer') }}</td>
          <td style="white-space:nowrap">{{ r.max_base ? ('AED ' + (r.max_base | number)) : '–' }}<small class="lp-muted" *ngIf="r.eligible_gross_max"><br>{{ 'only when gross ≤' | t }} AED {{ r.eligible_gross_max | number }}</small></td>
          <td style="font-size:12px"><span *ngIf="r.employee_component" style="white-space:nowrap">{{ 'Deduction' | t }}: {{ r.employee_component }}</span><br *ngIf="r.employee_component && r.employer_component"><span *ngIf="r.employer_component" style="white-space:nowrap">{{ 'Employer' | t }}: {{ r.employer_component }}</span><span *ngIf="!r.employee_component && !r.employer_component" class="lp-muted">{{ 'Not made yet' | t }}</span></td>
          <td><span class="fw-chip" [class.ok]="r.active" [class.inactive]="!r.active">{{ r.active ? ('Active' | t) : ('Inactive' | t) }}</span></td>
          <td style="white-space:nowrap"><a class="fw-link" (click)="openHist(r)" [attr.data-rates]="r.code">{{ 'Rates by date' | t }}</a><ng-container *ngIf="d.can_change"> · <a class="fw-link" (click)="pick(r)">{{ 'Change' | t }}</a> · <a class="fw-link" (click)="del(r)">{{ 'Delete' | t }}</a></ng-container></td>
        </tr>
        <tr *ngIf="!d.rows.length"><td colspan="9" class="lp-muted">{{ 'No schemes yet – load the country’s schemes, or add your own.' | t }}</td></tr>
      </tbody>
    </table>
  </div>

  <div class="fw-card" *ngIf="hist" data-rate-history>
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap">
      <div><h2 style="margin-bottom:2px">{{ 'Rates by date' | t }} – {{ hist.scheme.name }}</h2>
        <p class="lp-muted" style="margin:0;max-width:760px">{{ 'When the law changes, add the new rates from the date they start. The payroll of a month uses the rates in force on the 1st of the pay month, so a re-run of an earlier month keeps that month’s rates.' | t }}</p></div>
      <button type="button" class="lp-btn" (click)="hist = null; nv = null">{{ 'Close' | t }}</button>
    </div>
    <table class="fw-table" zPlain style="margin-top:10px">
      <thead><tr><th>{{ 'From' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'Employer' | t }}</th><th>{{ 'Minimum base' | t }}</th><th>{{ 'Ceiling' | t }}</th><th>{{ 'Law reference' | t }}</th><th></th><th></th></tr></thead>
      <tbody>
        <tr *ngFor="let v of hist.rows" [attr.data-version]="v.id || 'scheme'">
          <td><b>{{ v.effective_from ? dmy(v.effective_from) : ('from the start' | t) }}</b><br><small class="lp-muted">{{ v.source === 'scheme' ? ('rates on the scheme' | t) : ('new rates' | t) }}</small></td>
          <td>{{ vshare(v, 'employee') }}</td><td>{{ vshare(v, 'employer') }}</td>
          <td>{{ v.min_base ? (+v.min_base | number) : '–' }}</td><td>{{ v.max_base ? (+v.max_base | number) : '–' }}</td>
          <td><small>{{ v.law_reference }}</small><br *ngIf="v.notes"><small class="lp-muted" *ngIf="v.notes">{{ v.notes }}</small></td>
          <td><span class="fw-chip ok" *ngIf="v.in_force">{{ 'in force today' | t }}</span><span class="fw-chip" *ngIf="!v.in_force && v.effective_from && v.effective_from > todayIso">{{ 'coming' | t }}</span></td>
          <td><a class="fw-link" *ngIf="v.id && d.can_change" (click)="delVersion(v)">{{ 'Delete' | t }}</a></td>
        </tr>
      </tbody>
    </table>
    <div *ngIf="d.can_change" style="margin-top:12px">
      <button type="button" class="lp-btn primary" *ngIf="!nv" (click)="newVersion()">+ {{ 'New rates from a date' | t }}</button>
      <div *ngIf="nv" class="ss-form" style="margin-top:6px" data-new-rates>
        <label>{{ 'Rates start on' | t }}<input type="date" [(ngModel)]="nv.effective_from"></label>
        <ng-container *ngIf="hist.scheme.kind === 'percent'">
          <label>{{ 'Employee %' | t }}<input type="number" step="0.01" [(ngModel)]="nv.employee_rate"></label>
          <label>{{ 'Employer %' | t }}<input type="number" step="0.01" [(ngModel)]="nv.employer_rate"></label>
        </ng-container>
        <ng-container *ngIf="hist.scheme.kind === 'fixed'">
          <label>{{ 'Employee amount / month' | t }}<input type="number" step="0.01" [(ngModel)]="nv.employee_fixed"></label>
          <label>{{ 'Employer amount / month' | t }}<input type="number" step="0.01" [(ngModel)]="nv.employer_fixed"></label>
        </ng-container>
        <ng-container *ngIf="hist.scheme.kind === 'annual_slab'">
          <label>{{ 'Standard deduction (yearly)' | t }}<input type="number" [(ngModel)]="nv.standard_deduction"></label>
          <label>{{ 'No tax up to (yearly taxable)' | t }}<input type="number" [(ngModel)]="nv.rebate_income_limit"></label>
          <label>{{ 'Cess / surcharge %' | t }}<input type="number" step="0.01" [(ngModel)]="nv.cess_rate"></label>
        </ng-container>
        <label>{{ 'Minimum base' | t }}<input type="number" [(ngModel)]="nv.min_base"></label>
        <label>{{ 'Maximum base (ceiling)' | t }}<input type="number" [(ngModel)]="nv.max_base"></label>
        <label>{{ 'Only when gross ≤' | t }}<input type="number" [(ngModel)]="nv.eligible_gross_max"></label>
        <label class="wide">{{ 'Law reference' | t }}<input [(ngModel)]="nv.law_reference" maxlength="400" [placeholder]="'e.g. the decree or circular and its date' | t"></label>
        <label class="wide">{{ 'Notes' | t }}<textarea [(ngModel)]="nv.notes"></textarea></label>
        <div class="wide lp-muted" *ngIf="hist.scheme.kind === 'slab' || hist.scheme.kind === 'annual_slab'" style="grid-column:1/-1">{{ 'The slabs are copied from the rates in force today – change them below.' | t }}</div>
        <div *ngIf="hist.scheme.kind === 'slab' || hist.scheme.kind === 'annual_slab'" style="grid-column:1/-1">
          <div class="ss-slab" [class.st]="sw(nv)" *ngFor="let s of nv.slabs; let i = index">
            <input *ngIf="sw(nv)" [(ngModel)]="s.state" maxlength="3" placeholder="MH" (ngModelChange)="s.state = ($event || '').toUpperCase()">
            <select *ngIf="sw(nv)" [(ngModel)]="s.gender"><option [ngValue]="undefined">{{ 'Everyone' | t }}</option><option value="M">{{ 'Men' | t }}</option><option value="F">{{ 'Women' | t }}</option></select>
            <input type="number" [(ngModel)]="s.to" placeholder="∞">
            <input type="number" step="0.01" *ngIf="hist.scheme.kind === 'slab'" [(ngModel)]="s.employee"><input type="number" step="0.01" *ngIf="hist.scheme.kind !== 'slab'" [(ngModel)]="s.rate">
            <input type="number" step="0.01" *ngIf="hist.scheme.kind === 'slab'" [(ngModel)]="s.employer"><span *ngIf="hist.scheme.kind !== 'slab'"></span>
            <input *ngIf="sw(nv)" [ngModel]="(s.months || []).join(', ')" (ngModelChange)="s.months = months($event)" [placeholder]="'every' | t">
            <select *ngIf="sw(nv)" [(ngModel)]="s.cycle"><option [ngValue]="undefined">{{ 'the month' | t }}</option><option value="half">{{ '6 months' | t }}</option><option value="year">{{ '12 months' | t }}</option></select>
            <span *ngIf="sw(nv)" class="ss-lm"><input type="number" step="0.01" [(ngModel)]="s.last_month" placeholder="–"><input type="number" min="1" max="12" [(ngModel)]="s.last_month_no" placeholder="2"></span>
            <button type="button" class="lp-btn" (click)="nv.slabs.splice(i, 1)">×</button>
          </div>
          <button type="button" class="lp-btn" (click)="nv.slabs.push({})">+ {{ 'Slab' | t }}</button>
        </div>
        <div style="display:flex;gap:8px;grid-column:1/-1">
          <button type="button" class="lp-btn primary" (click)="saveVersion()" [disabled]="busy || !nv.effective_from">{{ 'Save the new rates' | t }}</button>
          <button type="button" class="lp-btn" (click)="nv = null">{{ 'Cancel' | t }}</button>
        </div>
      </div>
    </div>
  </div>

  <div class="fw-card" *ngIf="d">
    <h2>{{ 'Check an employee' | t }}</h2>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
      <!-- v1.62.0 talent-ops: pick the employee by name (was a free "Employee id" box) -->
      <select style="height:34px;border:1px solid #dcdfea;border-radius:8px;padding:0 10px;font-size:13px;max-width:280px" [(ngModel)]="empId" (focus)="loadEmps()" aria-label="Employee" data-ss-emp>
        <option value="">{{ 'Choose an employee' | t }}</option><option *ngFor="let e of emps" [value]="e.id">{{ e.label }}</option></select>
      <label class="lp-muted" style="display:flex;align-items:center;gap:6px">{{ 'Rates on' | t }}<input type="date" [(ngModel)]="pvDate" style="height:34px;border:1px solid #dcdfea;border-radius:8px;padding:0 8px"></label>
      <button type="button" class="lp-btn" (click)="preview()" [disabled]="!empId">{{ 'Calculate' | t }}</button>
      <span class="lp-muted" *ngIf="pv">{{ pv.employee }} · {{ 'gross' | t }} {{ pv.gross | number }} · {{ pv.national ? ('national' | t) : ('expatriate' | t) }}</span>
    </div>
    <table class="fw-table" zPlain *ngIf="pv" style="margin-top:10px">
      <thead><tr><th>{{ 'Scheme' | t }}</th><th>{{ 'Base' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'Employer' | t }}</th><th>{{ 'Rates from' | t }}</th></tr></thead>
      <tbody><tr *ngFor="let s of pv.schemes" [style.opacity]="s.applies ? 1 : .5" [attr.data-pv]="s.code"><td>{{ s.name }}</td><td>{{ s.base | number:'1.2-2' }}</td><td>{{ s.employee | number:'1.2-2' }}</td><td>{{ s.employer | number:'1.2-2' }}</td><td>{{ s.rates_from ? dmy(s.rates_from) : '–' }}</td></tr></tbody>
    </table>
  </div>
</div>`,
})
export class StatutorySchemesComponent implements OnInit {
  d: any = null; edit: any = null; busy = false; msg = ''; bad = false; empId = ''; pv: any = null;
  hist: any = null; nv: any = null; pvDate = ''; todayIso = zLocalIso();   // v1.59.0 rates by date
  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}
  ngOnInit(): void { this.load(); this.loadEmps(); }
  /** v1.73.22 – a slab scheme by the branch's state (India PT / LWF): the rows carry state, gender, months, cycle, other month's amount */
  sw(x: any): boolean { return !!x && (!!x._byState || (x.slabs || []).some((r: any) => r && r.state)); }
  toggleState(x: any, on: boolean): void {
    x._byState = on;
    if (!on) { (x.slabs || []).forEach((r: any) => { delete r.state; delete r.gender; delete r.months; delete r.cycle; delete r.last_month; delete r.last_month_no; }); }
  }
  months(v: string): number[] | undefined {
    const m = String(v || '').split(/[^0-9]+/).map(x => +x).filter(x => x >= 1 && x <= 12);
    return m.length ? m : undefined;
  }
  // v1.62.0 talent-ops
  emps: { id: number; label: string }[] = [];
  async loadEmps(): Promise<void> {
    if (this.emps.length) { return; }
    try {
      const r: any = await firstValueFrom(this.http.get<any>(`${environment.apiBaseUrl}/employee/api/emplist/`, { params: { schema: schema() } }));
      this.emps = (Array.isArray(r) ? r : r?.results || []).map((e: any) => ({ id: e.id, label: `${e.emp_name || [e.emp_first_name, e.emp_last_name].filter(Boolean).join(' ')} (${e.emp_code})` }));
      this.cd.detectChanges();
    } catch { this.emps = []; }
  }
  dmy(v: any): string { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : (v || ''); }
  blank(): any { return { id: null, code: '', name: '', authority: '', kind: 'percent', applies_to: 'all', base: 'basic', min_base: null, max_base: null, eligible_gross_max: null,
                          employee_rate: 0, employer_rate: 0, employee_fixed: 0, employer_fixed: 0, slabs: [], standard_deduction: 0, rebate_income_limit: 0, cess_rate: 0,
                          active: true, effective_from: null, law_reference: '', notes: '' }; }
  async load(): Promise<void> {
    try { this.d = await firstValueFrom(this.http.get<any>(API, { params: { schema: schema() } })); }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.cd.detectChanges();
  }
  applies(k: string): string { return (this.d?.applies || []).find((x: any) => x[0] === k)?.[1] || k; }
  base(k: string): string { return (this.d?.bases || []).find((x: any) => x[0] === k)?.[1] || k; }
  share(r: any, who: 'employee' | 'employer'): string {
    if (r.kind === 'percent') { return (+r[who + '_rate']).toString() + ' %'; }
    if (r.kind === 'fixed') { return (+r[who + '_fixed']).toString(); }
    if (r.kind === 'slab') { return who === 'employee' ? 'slabs' : ((r.slabs || []).some((s: any) => +s.employer) ? 'slabs' : '–'); }
    return who === 'employee' ? 'yearly slabs' : '–';
  }
  pick(r: any): void { this.edit = { ...r, slabs: (r.slabs || []).map((s: any) => ({ ...s })) }; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  async save(): Promise<void> {
    this.busy = true; this.msg = ''; this.bad = false;
    const body: any = { ...this.edit };
    for (const k of ['min_base', 'max_base', 'eligible_gross_max', 'effective_from']) { if (body[k] === '' || body[k] === undefined) { body[k] = null; } }
    body.slabs = (body.slabs || []).map((s: any) => ({ ...s, to: s.to === '' || s.to === undefined ? null : s.to }));
    try {
      if (body.id) { await firstValueFrom(this.http.patch(API + `${body.id}/`, body, { params: { schema: schema() } })); }
      else { delete body.id; await firstValueFrom(this.http.post(API, body, { params: { schema: schema() } })); }
      this.msg = 'Saved.'; this.edit = null; await this.load();
    } catch (e) { this.msg = err(e); this.bad = true; }
    this.busy = false; this.cd.detectChanges();
  }
  async del(r: any): Promise<void> {
    if (!(await zConfirm(`Delete ${r.name}? Salary components that use stat_${r.code}_… will show "Unknown name" until removed.`))) { return; }
    try { await firstValueFrom(this.http.delete(API + `${r.id}/`, { params: { schema: schema() } })); await this.load(); }
    catch (e) { this.msg = err(e); this.bad = true; this.cd.detectChanges(); }
  }
  async seed(): Promise<void> {
    this.busy = true; this.msg = ''; this.bad = false;
    try { const r = await firstValueFrom(this.http.post<any>(API + 'seed/', {}, { params: { schema: schema() } })); this.msg = `${r.added.length} added, ${r.kept.length} already there.`; await this.load(); }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.busy = false; this.cd.detectChanges();
  }
  async apply(): Promise<void> {
    this.busy = true; this.msg = ''; this.bad = false;
    try { const r = await firstValueFrom(this.http.post<any>(API + 'apply/', {}, { params: { schema: schema() } })); this.msg = `Components: ${r.added.length} added, ${r.kept.length} already there.`; await this.load(); }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.busy = false; this.cd.detectChanges();
  }
  // ---------------------------------------------------------------- v1.59.0 rates by date
  vshare(v: any, who: 'employee' | 'employer'): string {
    const k = this.hist?.scheme?.kind;
    if (k === 'percent') { return (+v[who + '_rate']).toString() + ' %'; }
    if (k === 'fixed') { return (+v[who + '_fixed']).toString(); }
    return (v.slabs || []).length + ' ' + 'slabs';
  }
  async openHist(r: any): Promise<void> {
    this.nv = null; this.msg = ''; this.bad = false;
    try { this.hist = await firstValueFrom(this.http.get<any>(API + `${r.id}/versions/`, { params: { schema: schema() } })); }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.cd.detectChanges();
    setTimeout(() => document.querySelector('[data-rate-history]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  newVersion(): void {
    const cur = (this.hist.rows || []).find((v: any) => v.in_force) || this.hist.rows[this.hist.rows.length - 1] || {};
    const n: any = { effective_from: '', law_reference: '', notes: '' };
    for (const k of ['employee_rate', 'employer_rate', 'employee_fixed', 'employer_fixed', 'min_base', 'max_base', 'eligible_gross_max', 'standard_deduction', 'rebate_income_limit', 'cess_rate']) {
      n[k] = cur[k] === null || cur[k] === undefined ? null : +cur[k];
    }
    n.slabs = (cur.slabs || []).map((x: any) => ({ ...x }));
    this.nv = n;
  }
  async saveVersion(): Promise<void> {
    this.busy = true; this.msg = ''; this.bad = false;
    const body: any = { ...this.nv };
    for (const k of ['min_base', 'max_base', 'eligible_gross_max']) { if (body[k] === '' || body[k] === undefined) { body[k] = null; } }
    for (const k of ['employee_rate', 'employer_rate', 'employee_fixed', 'employer_fixed', 'standard_deduction', 'rebate_income_limit', 'cess_rate']) { if (body[k] === '' || body[k] === null || body[k] === undefined) { body[k] = 0; } }
    body.slabs = (body.slabs || []).map((x: any) => ({ ...x, to: x.to === '' || x.to === undefined ? null : x.to }));
    try {
      const r = await firstValueFrom(this.http.post<any>(API + `${this.hist.scheme.id}/versions/`, body, { params: { schema: schema() } }));
      this.hist = r; this.nv = null; this.msg = 'Saved.' + (r.note ? ' ' + r.note : '');
    } catch (e) { this.msg = err(e); this.bad = true; }
    this.busy = false; this.cd.detectChanges();
  }
  async delVersion(v: any): Promise<void> {
    if (!(await zConfirm(`Delete the rates from ${this.dmy(v.effective_from)}?`))) { return; }
    try { this.hist = await firstValueFrom(this.http.delete<any>(API + `${this.hist.scheme.id}/versions/`, { params: { schema: schema(), version: v.id } })); }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.cd.detectChanges();
  }
  async preview(): Promise<void> {
    const params: any = { schema: schema(), employee: this.empId };
    if (this.pvDate) { params.date = this.pvDate; }
    try { this.pv = await firstValueFrom(this.http.get<any>(API + 'preview/', { params })); }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.cd.detectChanges();
  }
}
