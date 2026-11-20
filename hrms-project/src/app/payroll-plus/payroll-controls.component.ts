// v1.67.9 (screens) item 19: dates in texts dd/mm/yyyy
/**
 * v1.18.0 – Payroll controls (spec sections 8 and 10): segregation of duties on payroll runs and payslips, the leave encashment
 * approval chain, the Wage Protection System deadline and the final settlement deadline. Company administrator only.
 * API: /payroll-plus/api/settings/ (GET, PUT)
 */
import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from '../shared-ui/z-record.service';
import { ZSuiteService } from '../shared-ui/z-suite.service';
import { i18nT } from '../shared-ui/i18n.service';   // v1.62.11 (item 230)

@Component({
  selector: 'app-payroll-controls',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../leave-policy/leave-policy.css'],
  styles: [`
.pc-row{display:flex;gap:14px;align-items:flex-start;padding:14px 0;border-bottom:1px solid #eef0f2;max-width:900px}
.pc-row input[type=checkbox]{margin-top:4px;width:18px;height:18px}.pc-row b{display:block}.pc-row p{margin:2px 0 0;font-size:13px;color:#5d6670}
.pc-freq{margin-top:16px;max-width:900px}.pc-freq>p{font-size:13px;color:#5d6670;margin:2px 0 4px}.pc-wps{margin-top:16px}.pc-wps p{font-size:13px;color:#5d6670;margin:2px 0 8px}.pc-tbl{width:100%;max-width:720px;border-collapse:collapse}.pc-tbl th,.pc-tbl td{padding:6px 8px;border-bottom:1px solid #eef0f5;text-align:start;font-size:13px}.pc-tbl input{height:32px;border:1px solid #dcdfea;border-radius:8px;padding:0 8px;width:100%}
.pc-sel{height:34px;border:1px solid #dcdfea;border-radius:8px;padding:0 6px;flex:0 0 300px;width:300px}
.pc-row input[type=number]{width:80px;height:34px;border:1px solid #dcdfea;border-radius:8px;padding:0 8px}
`],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section"><div class="lp-head"><div>
      <h1 class="page-title">Payroll controls</h1>
      <p class="lp-desc">The person who prepares payroll is not the only one who approves and releases it. Only the company administrator can change these controls.</p>
    </div></div></div>
    <div class="com_list mt-4">
      <p class="lp-msg" *ngIf="msg" [class.err]="msgErr" role="status">{{ msg }}</p>
      <ng-container *ngIf="s">
        <label class="pc-row"><input type="checkbox" [(ngModel)]="s.segregation" [disabled]="!s.can_edit">
          <span><b>Segregation of duties</b><p>Whoever prepared a payroll run cannot approve its payslips or the run; whoever approved the run cannot mark it paid.</p></span></label>
        <label class="pc-row"><input type="checkbox" [(ngModel)]="s.encashment_chain" [disabled]="!s.can_edit">
          <span><b>Leave encashment: HR → Finance → management</b><p>HR confirms the balance, Finance verifies the amount, management gives the final approval – three different people.</p></span></label>
        <div class="pc-row"><input type="number" min="0" max="60" [(ngModel)]="s.wps_late_days" [disabled]="!s.can_edit" aria-label="WPS days">
          <span><b>Days after the salary month to pay (WPS)</b><p>A payroll run with a payment date later than this is flagged as late under the Wage Protection System.</p></span></div>
        <div class="pc-row"><input type="number" min="0" max="60" [(ngModel)]="s.settlement_due_days" [disabled]="!s.can_edit" aria-label="Settlement days">
          <span><b>Days to pay a final settlement</b><p>Counted from the last working day; open settlements after this are shown as overdue.</p></span></div>
        <div class="pc-row"><select [(ngModel)]="s.part_month" [disabled]="!s.can_edit" aria-label="Part months" class="pc-sel">
            <option value="share">Share of the calendar month</option>
            <option value="days">Days employed (full month = fixed days)</option></select>
          <span><b>Part months (joiners and leavers)</b><p><i>Share of the calendar month:</i> the days not employed are taken off as a share of the month (16 of 31 days employed pays 15.48 of 30 days). <i>Days employed:</i> the days employed are paid, at most the fixed days (16 days employed pays 16 of 30; a full month always pays 30).</p></span></div>
        <div class="pc-row"><select [(ngModel)]="s.wps_by" [disabled]="!s.can_edit" aria-label="WPS establishment of an employee" class="pc-sel" data-pc-wpsby>
            <option value="branch">The working branch</option>
            <option value="visa">The visa branch</option></select>
          <span><b>WPS establishment of an employee</b><p><i>The working branch:</i> an employee is paid in the WPS file of the establishment of the branch he works in (as before). <i>The visa branch:</i> in the file of the establishment that holds his visa (Employee › Visa location) – the working branch when no visa branch is entered. Each branch's employer ID and bank are below.</p></span></div>   <!-- v1.73.24 -->
        <div class="pc-row"><select [(ngModel)]="s.wps_period" [disabled]="!s.can_edit" aria-label="WPS pay period" class="pc-sel">
            <option value="month">The salary month (1st – last day)</option>
            <option value="attendance">The attendance cycle of the run</option></select>
          <span><b>Pay period in the WPS file</b><p>The pay start and end dates of each employee in the salary file: the calendar month, or the run's attendance cycle for a branch with a cut-off (e.g. 26 Aug – 25 Sep). Joiners start on their joining day, leavers end on their last working day.</p></span></div>
        <div class="pc-row"><select [(ngModel)]="s.payslip_language" [disabled]="!s.can_edit" aria-label="Payslip language" class="pc-sel" data-payslip-lang>
            <option value="reader">The reader's language</option>
            <option value="en">English</option>
            <option value="en_ar">English and Arabic on the same payslip</option></select>
          <span><b>Payslip language</b><p><i>The reader's language:</i> English, or the language the user chose in ZEO (Arabic right to left). <i>English and Arabic:</i> every payslip PDF has each label in both languages on the same page – the usual request of the labour office. Employees can also download the English + Arabic payslip from My payslips.</p></span></div>   <!-- v1.50.0 -->
        <label class="pc-row" data-payslip-email-approval><input type="checkbox" [(ngModel)]="s.payslip_email_on_approval" [disabled]="!s.can_edit" data-pp-mail-approval>   <!-- v1.67.5 (bugs) P1 -->
          <span><b>E-mail the payslip to the employee when it is approved</b><p>Sent with the company's e-mail settings once the last approval step is done, to the personal e-mail (else the company e-mail). The approver sees how many were sent, skipped (no e-mail address) or failed, and each result is kept in the payslip's log.</p></span></label>
        <div class="pc-freq" data-payslip-password>   <!-- v1.62.11 (item 230) -->
          <b>Payslip password</b>
          <p>Off by default. When it is on, the payslip PDF e-mailed to the employee and the one the employee downloads in self service open only with a password. HR's payroll screens are not protected. A rule never uses a full ID number – only the last 4 characters, together with the employee code.</p>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.payslip_password" [disabled]="!s.can_edit" data-pp-on>
            <span><b>Protect payslips with a password</b><p>When an employee has no date of birth / passport / Emirates ID for the rule, the payslip is not sent or given unprotected – HR completes the record first.</p></span></label>
          <div class="pc-row"><select [(ngModel)]="s.payslip_password_rule" [disabled]="!s.can_edit || !s.payslip_password" aria-label="Password rule" class="pc-sel" data-pp-rule>
              <option *ngFor="let r of s.payslip_password_rules" [value]="r.key">{{ r.label }}</option></select>
            <span><b>Password rule</b><p>{{ hint() }}</p></span></div>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.payslip_password_email" [disabled]="!s.can_edit || !s.payslip_password" data-pp-email>
            <span><b>Payslips sent by e-mail</b><p>The e-mail says how the password is made.</p></span></label>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.payslip_password_download" [disabled]="!s.can_edit || !s.payslip_password" data-pp-download>
            <span><b>Payslips the employee downloads (self service)</b><p>Also the employee's own payslip downloaded from the payslip list.</p></span></label>
        </div>
        <div class="pc-freq" data-net-pay>   <!-- v1.62.2 (item 51) -->
          <b>Net pay and deductions</b>
          <p>Off by default. Confirm the deduction limit that applies to your company before you switch it on.</p>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.keep_net_positive" [disabled]="!s.can_edit" data-keep-net>
            <span><b>Keep net pay at or above 0 – carry the rest of the deductions to next month</b><p>Deductions are taken in this order: statutory, loans, advances, others. What does not fit is not lost: it is deducted on the next payslip as "Deductions carried over". When this is off, a negative net pay is only shown as a warning on the payslip and in the payroll register.</p></span></label>
          <div class="pc-row"><input type="number" min="1" max="100" step="0.01" [(ngModel)]="s.max_deduction_pct" [disabled]="!s.can_edit || !s.keep_net_positive" aria-label="Maximum deductions percent" data-max-ded placeholder="–">
            <span><b>Maximum deductions as % of gross</b><p>Optional. Leave empty for no limit (net pay is kept at or above 0). Used only when the setting above is on.</p></span></div>
        </div>
        <div class="pc-freq" data-pay-freq>   <!-- v1.55.0 -->
          <b>Pay frequencies</b>
          <p>Every employee is paid monthly. Switch on another frequency to pay some employees on a pay calendar – Pay calendars appears in the Payroll menu only once one is on.</p>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.pay_weekly" [disabled]="!s.can_edit" data-pay-weekly>
            <span><b>Weekly</b><p>Paid every week; the monthly salary is paid as 12 ÷ 52 of it each week.</p></span></label>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.pay_biweekly" [disabled]="!s.can_edit" data-pay-biweekly>
            <span><b>Bi-weekly</b><p>Paid every two weeks; 12 ÷ 26 of the monthly salary each time.</p></span></label>
          <label class="pc-row"><input type="checkbox" [(ngModel)]="s.pay_semimonthly" [disabled]="!s.can_edit" data-pay-semimonthly>
            <span><b>Semi-monthly</b><p>Paid twice a month (1st – 15th and 16th – end of the month); half the monthly salary each time.</p></span></label>
          <p>A frequency used by an active pay calendar cannot be switched off – deactivate the calendar first.</p>
        </div>
        <div class="pc-wps" *ngIf="s.branch_wps?.length">
          <b>WPS establishment per branch</b>
          <p>A branch with its own MoHRE establishment card has its own WPS file: enter its employer ID and the routing code of its salary bank. Leave empty to use the company's (Settings → Company).</p>
          <table zPlain class="pc-tbl"><thead><tr><th>Branch</th><th>Employer ID (13 digits)</th><th>Bank routing code (9 digits)</th></tr></thead>
            <tbody><tr *ngFor="let b of s.branch_wps"><td>{{ b.branch_name }}</td>
              <td><input type="text" maxlength="13" inputmode="numeric" [(ngModel)]="b.employer_unique_id" [disabled]="!s.can_edit" [attr.aria-label]="'Employer ID ' + b.branch_name"></td>
              <td><input type="text" maxlength="9" inputmode="numeric" [(ngModel)]="b.bank_routing_code" [disabled]="!s.can_edit" [attr.aria-label]="'Routing code ' + b.branch_name"></td></tr></tbody></table>
        </div>
        <button type="button" class="lp-btn primary" *ngIf="s.can_edit" [disabled]="busy" (click)="save()" style="margin-top:14px">Save controls</button>
        <p class="lp-muted" *ngIf="!s.can_edit">You can see these controls; the company administrator changes them.</p>
      </ng-container>
    </div>
  </div>
</div>`,
})
export class PayrollControlsComponent implements OnInit {
  s: any = null; busy = false; msg = ''; msgErr = false;
  constructor(private http: HttpClient, private rec: ZRecordService, private cd: ChangeDetectorRef, private suite: ZSuiteService) {}
  private url(): string { return `${this.rec.api}/payroll-plus/api/settings/?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; }
  async ngOnInit(): Promise<void> {
    try { this.s = await firstValueFrom(this.http.get<any>(this.url())); } catch (e: any) { this.msg = e?.error?.detail || 'Could not load the controls.'; this.msgErr = true; }
    this.cd.detectChanges();
  }
  hint(): string {   // v1.62.11 (item 230)
    const h: Record<string, string> = {
      dob: 'The password is your date of birth as DDMMYYYY (for example 05031990 for 05/03/1990).',
      code_passport4: 'The password is your employee code followed by the last 4 characters of your passport number (for example GD-00057K21).',
      code_eid4: 'The password is your employee code followed by the last 4 digits of your Emirates ID (for example GD-00054321).' };
    return i18nT(h[this.s?.payslip_password_rule] || h['dob']);
  }
  async save(): Promise<void> {
    this.busy = true;
    try { const body = { ...this.s, max_deduction_pct: (this.s.max_deduction_pct === null || this.s.max_deduction_pct === undefined) ? '' : String(this.s.max_deduction_pct) };   // v1.62.2 (item 51): empty = no limit
      this.s = await firstValueFrom(this.http.put<any>(this.url(), body)); this.msg = 'Controls saved.'; this.msgErr = false; this.suite.loadActive(true); }   // v1.55.0: menu follows the pay frequencies
    catch (e: any) { this.msg = e?.error?.detail || 'Could not save.'; this.msgErr = true; }
    this.busy = false; this.cd.detectChanges();
  }
}
