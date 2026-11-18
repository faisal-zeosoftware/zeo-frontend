// v1.73.7: Payroll › Payroll health check – what would make a wrong or missing payslip, and the payroll rules with whom they apply to.
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from '../shared-ui/z-record.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { TPipe } from '../shared-ui/i18n.service';
import { LV_STYLES } from '../leavers/leavers.styles';

const CODE_LABEL: Record<string, string> = {
  no_salary: 'No salary', no_basic: 'No Basic', zero_amount: 'Amount 0', basic_deduction: 'Deduction marked Basic',
  no_rule: 'No payroll rule', two_rules: 'Two payroll rules', paid_already: 'Left out of a run', inactive_category: 'Inactive category in use' };

@Component({
  selector: 'app-payroll-health',
  standalone: true,
  imports: [CommonModule, RouterModule, TPipe],
  styles: [LV_STYLES + `
.lv .ph-sum{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}
.lv .ph-chip{border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:#fff;font-size:13px;cursor:pointer}
.lv .ph-chip.on{border-color:var(--acc);box-shadow:0 0 0 2px rgba(91,77,224,.15)}
.lv .ph-chip b{font-size:16px;margin-inline-end:6px}
.lv table.ph{width:100%;border-collapse:collapse;font-size:13px}
.lv table.ph th{text-align:start;color:var(--mut);font-size:12px;font-weight:600;padding:8px 10px;border-bottom:1px solid var(--line)}
.lv table.ph td{padding:8px 10px;border-bottom:1px solid #f0f1f5;vertical-align:top}
.lv .ph-ok{padding:18px;color:#067647;font-weight:600}
.lv details summary{cursor:pointer;color:var(--acc)}
`],
  template: `
<div class="lv" data-ph>
  <div class="card lv-head"><div>
    <h1>{{ 'Payroll health check' | t }}</h1>
    <p>{{ 'Before a payroll run: employees without a salary, a Basic or a payroll rule, amounts of 0, two equal rules, and employees a run left out because their days were paid already. Select a line to fix it.' | t }}</p></div>
    <button type="button" class="lv-btn" (click)="load()" [disabled]="busy">{{ 'Check again' | t }}</button></div>
  <p class="msg err" *ngIf="msg">{{ msg }}</p>
  <div class="card" style="padding:12px 16px" *ngIf="d">
    <div class="ph-sum" data-ph-sum>
      <span class="ph-chip" [class.on]="!only" (click)="only = ''"><b>{{ d.issues.length }}</b>{{ 'All' | t }}</span>
      <span class="ph-chip" *ngFor="let k of keys()" [class.on]="only === k" (click)="only = k" [attr.data-ph-code]="k"><b>{{ d.counts[k] }}</b>{{ label(k) | t }}</span>
    </div>
    <div class="ph-ok" *ngIf="!d.issues.length" data-ph-ok>{{ 'Nothing to fix – every employee has a salary with a Basic and one payroll rule.' | t }}</div>
    <table class="ph" zPlain *ngIf="d.issues.length" data-ph-table>
      <tr><th>{{ 'Check' | t }}</th><th>{{ 'Employee' | t }}</th><th>{{ 'What to fix' | t }}</th><th></th></tr>
      <tr *ngFor="let i of shown()" [attr.data-ph-row]="i.code"><td>{{ label(i.code) | t }}</td><td>{{ i.employee || '–' }}</td><td>{{ i.text }}</td>
        <td><a class="lv-btn" [routerLink]="path(i.link)" [queryParams]="query(i.link)">{{ 'Fix' | t }}</a></td></tr>
    </table>
  </div>
  <div class="card" style="padding:12px 16px;margin-top:16px" *ngIf="rules" data-ph-rules>
    <h2 style="font-size:15px;margin:0 0 8px">{{ 'Payroll rules and who they apply to' | t }}</h2>
    <table class="ph" zPlain>
      <tr><th>{{ 'Rule' | t }}</th><th>{{ 'For' | t }}</th><th>{{ 'Salary days' | t }}</th><th>{{ 'Cycle' | t }}</th><th>{{ 'Payday' | t }}</th><th>{{ 'Employees' | t }}</th></tr>
      <tr *ngFor="let r of rules.rules" [attr.data-ph-rule]="r.id"><td>#{{ r.id }}</td><td>{{ r.for }}</td><td>{{ r.days }}</td><td>{{ r.cycle }}</td><td>{{ r.payday || '–' }}</td>
        <td><details><summary>{{ r.employees }}</summary><div style="font-size:12px;max-height:180px;overflow:auto">{{ r.names.join(', ') }}</div></details></td></tr>
      <tr *ngIf="rules.no_rule_count"><td>–</td><td>{{ 'No rule matches' | t }}</td><td colspan="3">{{ 'The calendar month and its days are used.' | t }}</td>
        <td><details><summary>{{ rules.no_rule_count }}</summary><div style="font-size:12px">{{ rules.no_rule.join(', ') }}</div></details></td></tr>
    </table>
    <a class="lv-btn" routerLink="/main-sidebar/salary-options/pay-structure" style="margin-top:10px">{{ 'Payroll rules' | t }}</a>
  </div>
</div>`,
})
export class PayrollHealthComponent implements OnInit {
  d: any = null; rules: any = null; msg = ''; busy = false; only = '';
  constructor(private http: HttpClient, private rec: ZRecordService, private cd: ChangeDetectorRef) {}
  private url(p: string): string { return `${this.rec.api}/payroll-plus/extras/api/${p}?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; }
  label(k: string): string { return CODE_LABEL[k] || k; }
  keys(): string[] { return Object.keys(this.d?.counts || {}); }
  shown(): any[] { return (this.d?.issues || []).filter((i: any) => !this.only || i.code === this.only); }
  path(l: string): string { return (l || '').split('?')[0]; }
  query(l: string): any { const q = (l || '').split('?')[1]; return q ? Object.fromEntries(new URLSearchParams(q)) : {}; }
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    this.busy = true; this.msg = '';
    try { [this.d, this.rules] = await Promise.all([firstValueFrom(this.http.get<any>(this.url('health/'))), firstValueFrom(this.http.get<any>(this.url('rules/')))]); }
    catch (e) { this.msg = httpErrorText(e); }
    this.busy = false; this.cd.markForCheck();
  }
}
