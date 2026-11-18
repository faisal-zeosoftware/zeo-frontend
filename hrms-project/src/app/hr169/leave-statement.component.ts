import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';

/** v1.69.0 – an employee's leave statement for a year: per leave type brought forward, earned, taken, returned, encashed, lapsed,
 *  adjusted and the closing balance, then every line with the balance after it; Print / PDF on the letterhead.
 *  HR: Reports › Leave & attendance › Employee leave statement (any employee of their branches). Self service: My leave statement. */
@Component({
  selector: 'z169-leave-statement',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css'],
  styles: [`.num { text-align: right; } .ls-sum b { font-weight: 700; } .ls-type { margin-top: 14px; } .neg { color: #b42318; }
    .ls-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }`],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">{{ mine ? 'My leave statement' : 'Employee leave statement' }}</h1>
    <p class="ex-desc">Every change to the leave balances of a year – brought forward, earned, taken, encashed, lapsed – with the balance after each line.</p></div></div></div>
  <div class="com_list mt-4">
    <div class="z26-form ls-bar">
      <label *ngIf="!mine">Employee<select [(ngModel)]="emp" (change)="load()" data-ls-emp><option [ngValue]="null">–</option>
        <option *ngFor="let e of emps" [ngValue]="e.id">{{ e.name }}{{ e.active ? '' : ' – left' }}</option></select></label>
      <label>Year<select [(ngModel)]="year" (change)="load()" data-ls-year><option *ngFor="let y of years" [ngValue]="y">{{ y }}</option></select></label>
      <button type="button" class="ex-btn primary" (click)="pdf()" [disabled]="busy || !st" data-ls-pdf>Print / PDF</button>
    </div>
    <p class="hs-note err" *ngIf="err" data-ls-err>{{ err }}</p>
    <ng-container *ngIf="st">
      <div class="hs-card" data-ls-summary>
        <h3>{{ st.employee.name }} ({{ st.employee.code }}) – {{ st.year }}</h3>
        <p class="hs-muted">{{ st.employee.designation }} · {{ st.employee.department }} · {{ st.employee.branch }}</p>
        <table class="hs-table z26-tbl ls-sum" zPlain *ngIf="st.types.length; else none">
          <tr><th>Leave type</th><th class="num">Brought forward</th><th>Movements</th><th class="num">Balance on 31/12</th></tr>
          <tr *ngFor="let t of st.types" [attr.data-ls-type]="t.name"><td>{{ t.name }}</td><td class="num">{{ t.brought | number:'1.2-2' }}</td>
            <td><span *ngFor="let k of t.kinds; let last = last">{{ k.label }} <b [class.neg]="k.days < 0">{{ k.days | number:'1.2-2' }}</b>{{ last ? '' : ' · ' }}</span></td>
            <td class="num"><b [attr.data-ls-closing]="t.name">{{ t.closing | number:'1.2-2' }}</b></td></tr></table>
        <ng-template #none><p class="hs-muted" data-ls-none>No leave balance or movement in this year.</p></ng-template>
      </div>
      <div class="hs-card ls-type" *ngFor="let t of st.types">
        <h3>{{ t.name }}</h3>
        <table class="hs-table z26-tbl" zPlain *ngIf="t.lines.length; else nomove">
          <tr><th>Date</th><th>Entry</th><th class="num">Days</th><th class="num">Balance after</th><th>Note</th></tr>
          <tr><td>01/01/{{ st.year }}</td><td>Balance brought forward</td><td></td><td class="num">{{ t.brought | number:'1.2-2' }}</td><td></td></tr>
          <tr *ngFor="let x of t.lines"><td>{{ dmy(x.date) }}</td><td>{{ x.entry }}</td><td class="num" [class.neg]="x.days < 0">{{ x.days | number:'1.2-2' }}</td>
            <td class="num">{{ x.balance | number:'1.2-2' }}</td><td>{{ x.note }}</td></tr></table>
        <ng-template #nomove><p class="hs-muted">No movement in {{ st.year }} – balance {{ t.closing | number:'1.2-2' }} days.</p></ng-template>
      </div>
    </ng-container>
  </div>
</div></div>`,
})
export class LeaveStatementComponent implements OnInit {
  api: ZApi; mine = false; emps: any[] = []; emp: number | null = null; year = new Date().getFullYear(); years: number[] = [];
  st: any = null; err = ''; busy = false;
  constructor(http: HttpClient, private cd: ChangeDetectorRef, private route: ActivatedRoute) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> {
    this.mine = !!this.route.snapshot.data['mine'];
    const y = new Date().getFullYear(); this.years = [y + 1, y, y - 1, y - 2, y - 3, y - 4];
    const e = this.route.snapshot.queryParamMap.get('employee'); if (e) { this.emp = +e; }
    if (!this.mine) {
      try { this.emps = (await this.api.get('dashboard/api/leave-statement/employees/')).rows; } catch (x) { this.err = ZApi.err(x); }
    }
    await this.load();
  }
  private who(): string | null { return this.mine ? 'me' : (this.emp ? String(this.emp) : null); }
  dmy(d: string): string { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''; }
  async load(): Promise<void> {
    const w = this.who(); this.err = '';
    if (!w) { this.st = null; this.cd.markForCheck(); return; }
    this.busy = true;
    try { this.st = await this.api.get(`dashboard/api/leave-statement/${w}/`, { year: this.year }); } catch (x) { this.st = null; this.err = ZApi.err(x); }
    this.busy = false; this.cd.markForCheck();
  }
  async pdf(): Promise<void> {
    const w = this.who(); if (!w) { return; }
    this.busy = true; this.err = '';
    try { await this.api.download(`dashboard/api/leave-statement/${w}/`, { year: this.year, pdf: 1, download: 1 }, 'leave-statement.pdf'); }
    catch (x) { this.err = ZApi.err(x); }
    this.busy = false; this.cd.markForCheck();
  }
}
