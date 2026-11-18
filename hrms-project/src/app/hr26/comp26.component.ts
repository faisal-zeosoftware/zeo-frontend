import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm } from '../shared-ui/z-confirm';

const STYLES = ['../expense/expense.css', '../zeo-apps/za.css', './z26.css'];

/** v1.67.26 (item 234) – Performance › Compensation cycles: proposals against a budget, approval by another person, applied to the
 *  salaries from the effective date, increment letters by mail merge. */
@Component({
  selector: 'z26-compensation',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title"><button type="button" class="ex-btn sm" *ngIf="c || form" (click)="back()" aria-label="Back">‹</button> {{ c ? c.name : 'Compensation cycles' }}</h1>
    <p class="ex-desc">Salary reviews: the increments of many employees proposed against a budget, approved by another person, applied from one date and announced with increment letters.</p></div>
    <div class="ex-actions" *ngIf="!c && !form"><button type="button" class="ex-btn primary" (click)="newCycle()" data-cc-new>New cycle</button></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-cc-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-cc-ok>{{ ok }}</p>
    <ng-container *ngIf="!c && !form">
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Cycle</th><th>Effective</th><th>Employees</th><th class="num">Cost a month</th><th>Budget</th><th>Status</th></tr>
        <tr *ngFor="let x of list" (click)="open(x.id)" style="cursor:pointer" [attr.data-cc-row]="x.name"><td>{{ x.name }}</td><td>{{ x.effective_date | date:'dd/MM/yyyy' }}</td><td>{{ x.totals.employees }}</td>
          <td class="num">{{ x.totals.cost_month | number:'1.2-2' }}</td><td>{{ x.totals.used_percent }} % of {{ x.budget_percent }} %</td><td><span class="z26-pill" [ngClass]="cls(x.status)">{{ x.status_label }}</span></td></tr></table></div>
      <p class="hs-empty" *ngIf="!list.length">No compensation cycle yet.</p>
    </ng-container>
    <div class="hs-card" *ngIf="form">
      <div class="z26-form">
        <label>Name<input [(ngModel)]="form.name" placeholder="Salary review 2027" data-cc-name></label>
        <label>Effective date<input type="date" [(ngModel)]="form.effective_date" data-cc-eff></label>
        <label>Budget (% of the basic salaries)<input type="number" step="0.1" [(ngModel)]="form.budget_percent" data-cc-budget></label>
        <label>Follow the ratings of<select [(ngModel)]="form.appraisal_cycle" data-cc-appr><option [ngValue]="null">– no appraisal cycle –</option><option *ngFor="let a of appr" [ngValue]="a.id">{{ a.name }}</option></select></label>
        <label>Joined before (optional)<input type="date" [(ngModel)]="form.joined_before"></label>
      </div>
      <button type="button" class="ex-btn primary" (click)="saveForm()" [disabled]="busy" data-cc-save>Save</button>
    </div>
    <ng-container *ngIf="c">
      <div class="hs-kv3" style="margin-bottom:12px">
        <div class="hs-card"><small>Status</small><b><span class="z26-pill" [ngClass]="cls(c.status)" data-cc-status>{{ c.status_label }}</span></b></div>
        <div class="hs-card"><small>Cost a month (a year)</small><b data-cc-cost>{{ c.totals.cost_month | number:'1.2-2' }}</b> <span class="hs-muted">({{ c.totals.cost_year | number:'1.2-2' }})</span></div>
        <div class="hs-card"><small>Budget used</small><b [style.color]="c.totals.over_budget ? '#b42318' : null" data-cc-used>{{ c.totals.used_percent }} % of {{ c.budget_percent }} %</b>
          <span class="hs-muted"> · budget {{ c.totals.budget_month | number:'1.2-2' }} a month</span></div>
      </div>
      <p class="hs-muted">Effective {{ c.effective_date | date:'dd/MM/yyyy' }}{{ c.appraisal_cycle_name ? ' · ratings of ' + c.appraisal_cycle_name : '' }} · {{ c.totals.raised }} of {{ c.totals.employees }} employees raised
        {{ c.prepared_by ? ' · prepared by ' + c.prepared_by : '' }}{{ c.approved_by ? ' · approved by ' + c.approved_by : '' }}</p>
      <p class="hs-note info" *ngIf="c.notes" style="white-space:pre-line">{{ c.notes }}</p>
      <div class="z26-row" style="margin-bottom:10px">
        <button type="button" class="ex-btn" *ngIf="c.status === 'draft'" (click)="act('fill')" [disabled]="busy" data-cc-fill>Fill with the employees</button>
        <button type="button" class="ex-btn primary" *ngIf="c.status === 'draft'" (click)="act('submit')" [disabled]="busy || !c.lines.length" data-cc-submit>Send for approval</button>
        <ng-container *ngIf="c.status === 'review' && c.can_approve"><button type="button" class="ex-btn primary" (click)="act('approve')" [disabled]="busy" data-cc-approve>Approve</button>
          <input [(ngModel)]="note" placeholder="Why it is returned" data-cc-note><button type="button" class="ex-btn" (click)="act('return')" [disabled]="busy" data-cc-return>Return</button></ng-container>
        <span class="hs-muted" *ngIf="c.status === 'review' && !c.can_approve">Waiting for another approver.</span>
        <button type="button" class="ex-btn primary" *ngIf="c.status === 'approved'" (click)="apply()" [disabled]="busy" data-cc-apply>Apply to salaries</button>
        <ng-container *ngIf="c.status === 'approved' || c.status === 'applied'">
          <select [(ngModel)]="lang"><option value="en">English</option><option value="ar">Arabic</option></select>
          <label class="ck"><input type="checkbox" [(ngModel)]="email"> e-mail each employee</label>
          <button type="button" class="ex-btn" (click)="letters()" [disabled]="busy" data-cc-letters>Increment letters</button></ng-container>
        <button type="button" class="ex-btn sm" *ngIf="c.status === 'draft'" (click)="edit()">Edit the cycle</button>
      </div>
      <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain>
        <tr><th>Employee</th><th>Rating</th><th class="num">Basic today</th><th class="num">Proposed %</th><th class="num">Final %</th><th class="num">New basic</th><th class="num">Bonus</th><th>Reason</th><th></th></tr>
        <tr *ngFor="let l of c.lines" [attr.data-cc-line]="l.code"><td>{{ l.name }} <small class="hs-muted">{{ l.code }}</small></td><td>{{ l.rating ?? '–' }}</td>
          <td class="num">{{ l.current_basic | number:'1.2-2' }}</td><td class="num">{{ l.proposed_percent }}</td>
          <td class="num"><input type="number" step="0.5" [(ngModel)]="l.final_percent" [disabled]="c.status !== 'draft'" style="width:80px" [attr.data-cc-pct]="l.code"></td>
          <td class="num">{{ l.new_basic | number:'1.2-2' }}</td><td class="num">{{ l.bonus_amount | number:'1.2-2' }}</td>
          <td><input [(ngModel)]="l.reason" [disabled]="c.status !== 'draft'" [attr.data-cc-reason]="l.code"></td>
          <td><button type="button" class="ex-btn sm" *ngIf="c.status === 'draft'" (click)="line(l)" [attr.data-cc-lsave]="l.code">Save</button>
            <span class="z26-pill ok" *ngIf="l.applied">applied</span> <a class="za-a" *ngIf="l.letter_id" (click)="letter(l)">letter</a></td></tr></table></div>
      <p class="hs-empty" *ngIf="!c.lines.length">Press "Fill with the employees".</p>
    </ng-container>
  </div>
</div></div>`,
})
export class CompensationComponent implements OnInit {
  api: ZApi; list: any[] = []; appr: any[] = []; c: any = null; form: any = null; err = ''; ok = ''; busy = false; note = ''; lang = 'en'; email = false; lastLetters: number[] = [];
  constructor(http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  ngOnInit(): void { this.route.paramMap.subscribe(p => { const id = p.get('id'); this.form = null; id ? this.open(+id, false) : (this.c = null, this.load()); }); }
  cls(s: string): string { return s === 'applied' ? 'ok' : s === 'approved' ? 'info' : s === 'review' ? 'warn' : s === 'cancelled' ? 'bad' : ''; }
  async load(): Promise<void> { try { const d: any = await this.api.get('performance/api/compensation-cycles/'); this.list = d.cycles; this.appr = d.appraisal_cycles; this.err = ''; } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  async open(id: number, nav = true): Promise<void> {
    if (nav) { this.router.navigate(['/main-sidebar/performance-options/compensation', id]); return; }
    try { this.c = await this.api.get(`performance/api/compensation-cycles/${id}/`); if (!this.appr.length) { this.appr = (await this.api.get<any>('performance/api/compensation-cycles/')).appraisal_cycles; } }
    catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  back(): void { this.form = null; this.ok = ''; this.router.navigate(['/main-sidebar/performance-options/compensation']); if (!this.c) { this.load(); } }
  newCycle(): void { this.form = { name: '', effective_date: '', budget_percent: 5, appraisal_cycle: null, joined_before: '' }; this.ok = ''; }
  edit(): void { this.form = { id: this.c.id, name: this.c.name, effective_date: this.c.effective_date, budget_percent: this.c.budget_percent, appraisal_cycle: this.c.appraisal_cycle, joined_before: this.c.joined_before || '' }; this.c = null; }
  async saveForm(): Promise<void> {
    this.busy = true; this.err = '';
    try { const r: any = this.form.id ? await this.api.put(`performance/api/compensation-cycles/${this.form.id}/`, this.form) : await this.api.post('performance/api/compensation-cycles/', this.form);
      this.form = null; this.c = r; this.router.navigate(['/main-sidebar/performance-options/compensation', r.id]); }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async act(action: string, extra: any = {}): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { const r: any = await this.api.post(`performance/api/compensation-cycles/${this.c.id}/`, { action, note: this.note, ...extra });
      this.c = { ...r, can_approve: false }; this.c = await this.api.get(`performance/api/compensation-cycles/${this.c.id}/`);
      this.ok = action === 'fill' ? `${r.filled} employees.` : action === 'apply' ? `${r.applied} salaries changed from ${r.effective_date}.` : action === 'letters' ? `${r.letters} letters${r.emailed ? ', ' + r.emailed + ' e-mailed' : ''}.` : 'Done.';
      if (action === 'letters') { this.lastLetters = r.letter_ids || []; if (this.lastLetters.length) { await this.api.download('self-service/api/letters/merge/', { ids: this.lastLetters.join(',') }, 'letters.zip'); } }
    } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async apply(): Promise<void> { if (!(await zConfirm('Apply the new basic salaries from the effective date? The salary history keeps the old amounts.'))) { return; } await this.act('apply'); }
  async letters(): Promise<void> { await this.act('letters', { language: this.lang, email: this.email }); }
  async line(l: any): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { await this.api.post(`performance/api/compensation-cycles/${this.c.id}/`, { action: 'line', line: l.id, final_percent: l.final_percent, reason: l.reason });
      this.c = await this.api.get(`performance/api/compensation-cycles/${this.c.id}/`); this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async letter(l: any): Promise<void> { try { await this.api.download(`self-service/api/letters/${l.letter_id}/pdf/`, {}, 'letter.pdf'); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); } }
}

/** v1.67.26 (item 234) – HR letters › Mail merge: one template, many employees. */
@Component({
  selector: 'z26-mail-merge',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: STYLES,
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Mail merge</h1>
    <p class="ex-desc">One letter template, many employees: each gets their own letter (reference number, verification code, PDF) – optionally by e-mail – and you get all of them in one ZIP.</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-mm-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-mm-ok>{{ ok }}</p>
    <div class="hs-card"><div class="z26-form">
      <label>Letter<select [(ngModel)]="t" data-mm-type><option *ngFor="let x of types" [value]="x[0]">{{ x[1] }}</option></select></label>
      <label>Language<select [(ngModel)]="lang" data-mm-lang><option value="en">English</option><option value="ar">Arabic</option></select></label>
      <label>Branch<select [(ngModel)]="branch" data-mm-branch><option value="">All</option><option *ngFor="let b of branches" [value]="b.id">{{ b.branch_name }}</option></select></label>
      <label>Department<select [(ngModel)]="dept" data-mm-dept><option value="">All</option><option *ngFor="let d of depts" [value]="d.id">{{ d.dept_name }}</option></select></label>
      <label class="wide">{{ t === 'general' ? 'Text of the letter (placeholders such as {employee_name}, {designation} work)' : 'Purpose (where the template says {purpose})' }}
        <textarea [(ngModel)]="purpose" data-mm-purpose></textarea></label>
      <label class="ck"><input type="checkbox" [(ngModel)]="email" data-mm-email> E-mail each employee their letter</label></div>
      <div class="z26-row"><button type="button" class="ex-btn" (click)="preview()" [disabled]="busy" data-mm-preview>Preview</button>
        <button type="button" class="ex-btn primary" (click)="run()" [disabled]="busy" data-mm-run>Issue the letters</button></div>
      <div *ngIf="pv" class="hs-card" style="margin-top:12px" data-mm-pv><small class="hs-muted">{{ pv.count }} employees · first: {{ pv.first }}</small><h3>{{ pv.title }}</h3><div class="z26-art">{{ pv.text }}</div></div>
    </div>
  </div>
</div></div>`,
})
export class MailMergeComponent implements OnInit {
  api: ZApi; t = 'general'; lang = 'en'; branch = ''; dept = ''; purpose = ''; email = false; err = ''; ok = ''; busy = false; pv: any = null;
  branches: any[] = []; depts: any[] = [];
  types = [['general', 'General letter'], ['increment', 'Increment letter'], ['salary_certificate', 'Salary certificate'], ['employment', 'Employment certificate'],
    ['experience', 'Experience certificate'], ['noc_other', 'NOC – other']];
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> {
    try { const b: any = await this.api.get('organisation/api/Branch/'); this.branches = b.results || b; const d: any = await this.api.get('organisation/api/Department/'); this.depts = d.results || d; } catch { /* lists optional */ }
    this.cd.markForCheck();
  }
  body(extra: any = {}): any { return { letter_type: this.t, language: this.lang, branch: this.branch ? [+this.branch] : null, department: this.dept ? [+this.dept] : null, purpose: this.purpose, email: this.email, ...extra }; }
  async preview(): Promise<void> { this.busy = true; this.err = ''; try { this.pv = await this.api.post('self-service/api/letters/merge/', this.body({ preview: true })); } catch (e) { this.err = ZApi.err(e); } this.busy = false; this.cd.markForCheck(); }
  async run(): Promise<void> {
    if (!(await zConfirm('Issue one letter to every employee chosen? Each is kept with the employee\'s letters.'))) { return; }
    this.busy = true; this.err = ''; this.ok = '';
    try { const r: any = await this.api.post('self-service/api/letters/merge/', this.body());
      this.ok = `${r.issued} letters issued${r.emailed ? ', ' + r.emailed + ' e-mailed' : ''}${r.failed?.length ? ' – not issued: ' + r.failed.map((x: any) => x.employee + ' (' + x.error + ')').join(', ') : ''}.`;
      if (r.ids?.length) { await this.api.download('self-service/api/letters/merge/', { ids: r.ids.join(',') }, 'letters.zip'); } }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
}
