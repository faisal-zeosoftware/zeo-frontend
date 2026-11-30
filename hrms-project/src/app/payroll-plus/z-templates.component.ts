// v1.79.9 (#208, #207): Payroll › Setup › Salary templates in the new look (replaces the old salary-structure screen on this address).
/**
 * A salary template is the package a group of employees gets: its salary components and, for each, a default – a fixed amount,
 * a % of Basic (or of another payroll category), a % of the total salary, or the balance of the total. An employee has ONE
 * template: giving another one is refused unless "Change template" is ticked (the employee is then moved). Employees on two
 * templates from before are listed with "Keep one". "Try a total" shows how a total salary is split.
 * API: payroll-plus/extras/api/templates/ · …/templates/<id>/employees|copy/ · …/templates/<id>/defaults/ ·
 *      …/template-doubles/ · …/employee-salary/?template=&total= · …/employees/ · payroll/api/salarycomponent/
 */
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { ZPayStarterComponent } from './z-pay-starter.component';   // v1.80.1 (#205)
import { ZChangePreviewComponent, previewOf } from '../shared-ui/z-change-preview.component';   // v1.80.4 (#210)
import { TPipe, i18nT } from '../shared-ui/i18n.service';
import { LV_STYLES } from '../leavers/leavers.styles';
import { zConfirm } from '../shared-ui/z-confirm';

const KINDS = [
  { v: '', l: 'No default (typed for each employee)' }, { v: 'amount', l: 'Fixed amount' }, { v: 'percent', l: '% of Basic' },
  { v: 'percent_total', l: '% of the total salary' }, { v: 'balance', l: 'Balance of the total' }];

@Component({
  selector: 'app-z-templates',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TPipe, ZPayStarterComponent, ZChangePreviewComponent],
  styles: [LV_STYLES + `
.lv .tp-list{display:flex;flex-direction:column;gap:12px;margin-top:14px}
.lv .tp-row{padding:16px 18px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 16px;align-items:start}
.lv .tp-name{font-size:15px;font-weight:700;color:var(--ink)}
.lv .tp-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.lv .tp-form{padding:18px 20px;margin-top:14px;border-top:3px solid var(--acc)}
.lv .tp-f{display:flex;flex-direction:column;gap:5px;font-size:12.5px;color:var(--mut);margin-top:12px}
.lv .tp-f > span:first-child{font-weight:600;color:var(--ink2)}
.lv .tp-f input,.lv .tp-f select{height:36px;border:1px solid var(--line);border-radius:8px;padding:0 10px;font:inherit;color:var(--ink);background:#fff}
.lv .tp-tbl{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
.lv .tp-tbl th{text-align:start;font-weight:600;color:var(--mut);font-size:12px;padding:8px;border-bottom:1px solid var(--line)}
.lv .tp-tbl td{padding:7px 8px;border-bottom:1px solid #f0f1f5;vertical-align:middle}
.lv .tp-tbl select,.lv .tp-tbl input[type=number]{height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font:inherit}
.lv .tp-tbl input[type=number]{width:110px}
.lv .tp-add{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.lv .tp-add select{height:34px;border:1px solid var(--line);border-radius:8px;padding:0 8px;min-width:240px}
.lv .tp-emps{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.lv .tp-emp{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:16px;padding:3px 6px 3px 10px;font-size:12.5px;background:#fff}
.lv .tp-emp button{border:0;background:none;cursor:pointer;color:var(--mut);padding:0 2px}
.lv .tp-emp.other{border-color:#f5c26b;background:var(--warnbg)}
.lv .tp-try{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:14px;background:var(--infobg);color:var(--info);border-radius:10px;padding:10px 12px}
.lv .tp-try input{width:120px;height:32px;border:1px solid #c9d8ef;border-radius:8px;padding:0 8px}
.lv .tp-try b{color:#123a6b}
.lv .tp-warn{background:var(--warnbg);color:var(--warn);border-radius:12px;padding:12px 14px;margin-top:14px}
.lv .tp-warn table{margin-top:6px;border-collapse:collapse}
.lv .tp-warn td{padding:4px 8px}
.lv .tp-actions{display:flex;gap:8px;justify-content:flex-end;margin-top:16px;flex-wrap:wrap}
.lv .tp-err{color:var(--bad);font-size:11.5px}
.lv .tp-chk{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink2);margin-top:8px}
`],
  template: `
<div class="lv" data-templates>
  <div class="card lv-head">
    <div>
      <h1>{{ 'Salary templates' | t }}</h1>
      <p>{{ 'A salary template is the package a group gets – its salary components with a default for each: a fixed amount, a % of Basic, a % of the total salary or the balance of the total. An employee has one salary template.' | t }}</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="lv-btn" (click)="starter = true" data-load-defaults><span class="material-icons">playlist_add_check</span>{{ 'Load defaults' | t }}</button>
      <button type="button" class="lv-btn primary" (click)="openNew()" *ngIf="!form" data-tp-new><span class="material-icons">add</span>{{ 'New salary template' | t }}</button>
    </div>
  </div>
  <p class="msg" *ngIf="msg" [class.err]="bad" role="status" data-tp-msg>{{ msg }}</p>

  <div class="tp-warn" *ngIf="doubles.length" data-tp-doubles>
    <b>{{ doubles.length }} {{ 'employees are on two salary templates – the payroll leaves them out until one is kept.' | t }}</b>
    <table><tr *ngFor="let d of doubles"><td>{{ d.name }} ({{ d.code }})</td>
      <td *ngFor="let t of d.templates"><button type="button" class="lv-btn sm" (click)="keepOne(d, t)" [attr.data-tp-keep]="d.employee + '-' + t.id">{{ 'Keep' | t }} {{ t.name }}</button></td></tr></table>
  </div>

  <div class="card tp-form" *ngIf="form" data-tp-form>
    <h2>{{ (form.id ? 'Change the salary template' : 'New salary template') | t }}</h2>
    <label class="tp-f"><span>{{ 'Name' | t }}</span><input [(ngModel)]="form.name" name="n" data-tp-name><span class="tp-err" *ngIf="errs['name']">{{ errs['name'] }}</span></label>
    <div class="tp-f"><span>{{ 'Salary components and their defaults' | t }}</span>
      <table class="tp-tbl" zPlain data-tp-items>
        <tr><th>{{ 'Salary component' | t }}</th><th>{{ 'Default' | t }}</th><th>{{ 'Value' | t }}</th><th></th></tr>
        <tr *ngFor="let it of form.items" [attr.data-tp-item]="it.code">
          <td>{{ it.name }} <span class="mut">· {{ (it.type === 'deduction' ? 'Deduction' : 'Addition') | t }}</span></td>
          <td><select [(ngModel)]="it.kind" [name]="'k' + it.id" [attr.data-tp-kind]="it.code"><option *ngFor="let k of KINDS" [value]="k.v">{{ k.l | t }}</option></select></td>
          <td><ng-container *ngIf="it.kind === 'amount'"><input type="number" min="0" [(ngModel)]="it.amount" [name]="'a' + it.id" [attr.data-tp-val]="it.code"></ng-container>
              <ng-container *ngIf="it.kind === 'percent' || it.kind === 'percent_total'"><input type="number" min="0" max="100" [(ngModel)]="it.percent" [name]="'p' + it.id" [attr.data-tp-val]="it.code"> %</ng-container>
              <span class="mut" *ngIf="it.kind === 'balance'">{{ 'what is left of the total' | t }}</span>
              <span class="tp-err" *ngIf="errs[it.id]">{{ errs[it.id] }}</span></td>
          <td><button type="button" class="lv-link" (click)="removeItem(it)">{{ 'Remove' | t }}</button></td>
        </tr>
      </table>
      <div class="tp-add"><select [(ngModel)]="pick" name="pick" data-tp-pick><option [ngValue]="null">{{ '+ Add a salary component' | t }}</option>
        <option *ngFor="let c of addable()" [ngValue]="c.id">{{ c.name }}</option></select>
        <button type="button" class="lv-btn sm" (click)="addItem()" [disabled]="!pick" data-tp-additem>{{ 'Add' | t }}</button></div>
    </div>
    <div class="tp-try" data-tp-try>
      <span>{{ 'Try a total salary' | t }}</span><input type="number" min="0" [(ngModel)]="tryTotal" name="tt" data-tp-total (ngModelChange)="tryIt()">
      <ng-container *ngFor="let s of trySplit"><span>{{ s.name }} <b class="num">{{ s.amount | number:'1.2-2' }}</b></span></ng-container>
      <span class="tp-err" *ngFor="let p of tryProblems">{{ p }}</span>
      <span class="mut" *ngIf="form.id === null">{{ 'Save the template first to try a total.' | t }}</span>
    </div>
    <div class="tp-f"><span>{{ 'Employees' | t }}</span>
      <div class="tp-emps"><span class="tp-emp" *ngFor="let e of form.employees" [class.other]="otherOf(e.id)">{{ e.name }}<ng-container *ngIf="e.code && !e.name.includes(e.code)"> ({{ e.code }})</ng-container><span *ngIf="otherOf(e.id)" class="mut"> · {{ 'now on' | t }} {{ otherOf(e.id) }}</span>
        <button type="button" (click)="dropEmp(e)" aria-label="Remove">✕</button></span></div>
      <div class="tp-add"><select [(ngModel)]="pickEmp" name="pe" data-tp-pickemp><option [ngValue]="null">{{ '+ Add an employee' | t }}</option>
        <option *ngFor="let e of addableEmps()" [ngValue]="e.id">{{ e.name }}{{ otherOf(e.id) ? ' – ' + ('now on' | t) + ' ' + otherOf(e.id) : '' }}</option></select>
        <button type="button" class="lv-btn sm" (click)="addEmp()" [disabled]="!pickEmp" data-tp-addemp>{{ 'Add' | t }}</button></div>
      <label class="tp-chk" *ngIf="movesAny()"><input type="checkbox" [(ngModel)]="form.change" name="ch" data-tp-change>{{ 'Change template – move the marked employees from their current template to this one (their amounts are kept)' | t }}</label>
      <span class="tp-err" *ngIf="errs['employees']">{{ errs['employees'] }}</span>
    </div>
    <div class="tp-actions">
      <button type="button" class="lv-btn" (click)="form = null; errs = {}">{{ 'Cancel' | t }}</button>
      <button type="button" class="lv-btn primary" (click)="save()" [disabled]="busy" data-tp-save>{{ 'Save' | t }}</button>
    </div>
  </div>

  <z-change-preview *ngIf="cp" [p]="cp.preview" [detail]="cp.detail" (answer)="cp = null; save($event)" (close)="cancelCp()"></z-change-preview>
  <div class="tp-list" data-tp-list>
    <div class="card" style="padding:26px;text-align:center" *ngIf="loaded && !rows.length">{{ 'No salary template yet – add one per group (office staff, labour …).' | t }}</div>
    <div class="card tp-row" *ngFor="let r of rows" [attr.data-tp-row]="r.id">
      <div>
        <div class="tp-name">{{ r.name }}</div>
        <div class="tp-chips">
          <span class="chip" *ngFor="let c of r.components">{{ c.name }}<ng-container *ngIf="c.kind"> · {{ kindText(c) }}</ng-container></span>
        </div>
        <div class="tp-chips"><span class="chip info">{{ r.employees.length }} {{ 'employees' | t }}</span></div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="lv-btn sm" (click)="edit(r)" [attr.data-tp-edit]="r.id"><span class="material-icons">edit</span>{{ 'Change' | t }}</button>
        <button type="button" class="lv-btn sm" (click)="copy(r)" [attr.data-tp-copy]="r.id"><span class="material-icons">content_copy</span>{{ 'Copy' | t }}</button>
        <button type="button" class="lv-btn sm danger" (click)="remove(r)" [attr.data-tp-del]="r.id"><span class="material-icons">delete</span></button>
      </div>
    </div>
  </div>
</div>
<z-pay-starter *ngIf="starter" (close)="starter = false; $event && load()"></z-pay-starter>`,
})
export class ZTemplatesComponent implements OnInit {
  starter = false;   // v1.80.1 (#205) Load defaults
  KINDS = KINDS;
  rows: any[] = [];
  comps: any[] = [];
  emps: any[] = [];
  doubles: any[] = [];
  holder: Record<number, string> = {};   // employee id → the template they are on now
  form: any = null;
  errs: Record<string, string> = {};
  pick: number | null = null; pickEmp: number | null = null;
  tryTotal: number | null = null; trySplit: any[] = []; tryProblems: string[] = [];
  msg = ''; bad = false; busy = false; loaded = false;

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}

  private u(p: string): string {
    const s = encodeURIComponent(localStorage.getItem('selectedSchema') || '');
    return `${environment.apiBaseUrl}${p}${p.includes('?') ? '&' : '?'}schema=${s}`;
  }
  private get<T = any>(p: string): Promise<T> { return firstValueFrom(this.http.get<T>(this.u(p))); }

  async ngOnInit(): Promise<void> {
    await this.load();
    try { const c: any = await this.get('/payroll/api/salarycomponent/'); this.comps = (Array.isArray(c) ? c : c?.results || []); } catch { this.comps = []; }
    try { this.emps = (await this.get<any>('/payroll-plus/extras/api/employees/')).rows || []; } catch { this.emps = []; }
    this.cd.markForCheck();
  }

  async load(): Promise<void> {
    try { this.rows = (await this.get<any[]>('/payroll-plus/extras/api/templates/')) || []; } catch (e) { this.say(httpErrorText(e), true); }
    try { this.doubles = (await this.get<any>('/payroll-plus/extras/api/template-doubles/')).employees || []; } catch { this.doubles = []; }
    this.holder = {};
    for (const r of this.rows) { for (const e of r.employees) { this.holder[e.id] = r.name; } }
    this.loaded = true; this.cd.markForCheck();
  }

  say(m: string, bad = false): void { this.msg = m; this.bad = bad; this.cd.markForCheck(); }
  kindText(c: any): string {
    return c.kind === 'amount' ? `${c.amount}` : c.kind === 'percent' ? `${c.percent} % ${i18nT('of Basic')}` : c.kind === 'percent_total' ? `${c.percent} % ${i18nT('of the total')}` : i18nT('balance');
  }
  otherOf(id: number): string { const h = this.holder[id]; return h && (!this.form || h !== this.form.name0) ? h : ''; }
  movesAny(): boolean { return !!this.form?.employees.some((e: any) => this.otherOf(e.id)); }
  addable(): any[] { const have = new Set((this.form?.items || []).map((i: any) => i.id)); return this.comps.filter(c => !have.has(c.id)); }
  addableEmps(): any[] { const have = new Set((this.form?.employees || []).map((e: any) => e.id)); return this.emps.filter(e => !have.has(e.id)); }

  openNew(): void { this.errs = {}; this.msg = ''; this.trySplit = []; this.tryProblems = []; this.tryTotal = null;
    this.form = { id: null, name: '', name0: null, items: [], employees: [], change: false }; }
  edit(r: any): void {
    this.errs = {}; this.msg = ''; this.trySplit = []; this.tryProblems = []; this.tryTotal = null;
    this.form = { id: r.id, name: r.name, name0: r.name, change: false,
                  items: r.components.map((c: any) => ({ id: c.id, name: c.name, code: c.code, type: c.type, kind: c.kind || '', amount: c.amount, percent: c.percent, of_category: c.of_category })),
                  employees: r.employees.map((e: any) => ({ ...e })) };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  addItem(): void { const c = this.comps.find(x => x.id === this.pick); if (c) { this.form.items.push({ id: c.id, name: c.name, code: c.code, type: c.component_type, kind: '', amount: null, percent: null }); } this.pick = null; }
  removeItem(it: any): void { this.form.items = this.form.items.filter((x: any) => x !== it); }
  addEmp(): void { const e = this.emps.find(x => x.id === this.pickEmp); if (e) { this.form.employees.push({ id: e.id, name: e.name, code: '' }); } this.pickEmp = null; }
  dropEmp(e: any): void { this.form.employees = this.form.employees.filter((x: any) => x !== e); }

  async tryIt(): Promise<void> {
    if (!this.form?.id || !this.tryTotal) { this.trySplit = []; this.tryProblems = []; return; }
    try {
      const d: any = await this.get(`/payroll-plus/extras/api/employee-salary/?template=${this.form.id}&total=${this.tryTotal}`);
      this.trySplit = (d.items || []).filter((i: any) => i.split !== undefined).map((i: any) => ({ name: i.name, amount: i.split }));
      this.tryProblems = d.problems || [];
    } catch (e) { this.tryProblems = [httpErrorText(e)]; }
    this.cd.markForCheck();
  }

  cp: { preview: any; detail: string } | null = null;   // v1.80.4 (#210) the change preview
  cancelCp(): void { this.cp = null; this.say(i18nT('Not saved – nothing was changed.'), true); this.cd.markForCheck(); }
  async save(change: any = null): Promise<void> {
    const f = this.form; this.errs = {};
    if (!String(f.name || '').trim()) { this.errs['name'] = i18nT('Required.'); this.cd.markForCheck(); return; }
    this.busy = true; this.cd.markForCheck();
    try {
      const body: any = { name: f.name, components: f.items.map((i: any) => i.id) };
      if (change) { body.change = change; }
      const r: any = f.id ? await firstValueFrom(this.http.put(this.u(`/payroll-plus/extras/api/templates/${f.id}/`), body))
                          : await firstValueFrom(this.http.post(this.u('/payroll-plus/extras/api/templates/'), body));
      f.id = r.id;
      const defaults = f.items.filter((i: any) => i.kind).map((i: any) => ({ component: i.id, kind: i.kind, amount: i.kind === 'amount' ? i.amount : null,
        percent: (i.kind === 'percent' || i.kind === 'percent_total') ? i.percent : null, of_category: i.kind === 'percent' ? (i.of_category && i.of_category !== 'total' ? i.of_category : 'basic') : undefined }));
      await firstValueFrom(this.http.put(this.u(`/payroll-plus/extras/api/templates/${f.id}/defaults/`), { defaults }));
      await firstValueFrom(this.http.post(this.u(`/payroll-plus/extras/api/templates/${f.id}/employees/`), { employees: f.employees.map((e: any) => e.id), change: !!f.change }));
      this.form = null; this.say(i18nT('Saved.'));
      await this.load();
    } catch (e: any) {
      const pv = previewOf(e);   // v1.80.4 (#210): the items of a template with employees changed – the day and the new salary first
      if (pv) {
        if (change?.apply_from && !change.preview_token && pv.preview.apply_from === change.apply_from) { this.busy = false; return this.save({ apply_from: change.apply_from, preview_token: pv.preview.token }); }
        this.cp = pv; return;
      }
      const er = e?.error || {};
      const pr = er.errors || er;
      for (const k of Object.keys(pr || {})) { if (k !== 'detail') { const v = pr[k]; this.errs[k] = Array.isArray(v) ? v.join(' ') : String(v); } }
      this.say(httpErrorText(e), true);
    } finally { this.busy = false; this.cd.markForCheck(); }
  }

  async copy(r: any): Promise<void> {
    let name = `${r.name} – ${i18nT('copy')}`, n = 2;
    while (this.rows.some(x => x.name.toLowerCase() === name.toLowerCase())) { name = `${r.name} – ${i18nT('copy')} ${n++}`; }
    try { const c: any = await firstValueFrom(this.http.post(this.u(`/payroll-plus/extras/api/templates/${r.id}/copy/`), { name })); await this.load(); this.edit(c); this.say(i18nT('Copied – rename it, change what is different and save.')); }
    catch (e) { this.say(httpErrorText(e), true); }
  }

  async remove(r: any): Promise<void> {
    if (!(await zConfirm(i18nT('Delete this salary template?')))) { return; }
    try { await firstValueFrom(this.http.delete(this.u(`/payroll-plus/extras/api/templates/${r.id}/`))); this.say(i18nT('Deleted.')); await this.load(); }
    catch (e) { this.say(httpErrorText(e), true); }
  }

  async keepOne(d: any, t: any): Promise<void> {
    if (!(await zConfirm(i18nT('Keep {0} on {1} only? The other template\'s components stop for this employee (the payslip history keeps them).').replace('{0}', d.name).replace('{1}', t.name)))) { return; }
    try { const r: any = await firstValueFrom(this.http.post(this.u('/payroll-plus/extras/api/template-doubles/'), { employee: d.employee, keep: t.id })); this.say(r?.detail || i18nT('Saved.')); await this.load(); }
    catch (e) { this.say(httpErrorText(e), true); }
  }
}
