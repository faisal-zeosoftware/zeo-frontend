// v1.73.8: New employee › Salary – choose the salary template, the amounts of its items (defaults filled in), the gross.
// Saved after the employee is made (payroll-plus/extras/api/employee-salary/); leaving the template empty saves nothing.
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { TPipe } from '../shared-ui/i18n.service';

@Component({
  selector: 'z-emp-salary-fields',
  standalone: true,
  imports: [CommonModule, FormsModule, TPipe],
  styles: [`
.zs{border:1px solid #e6e8f0;border-radius:12px;padding:12px 14px;margin:12px 0;background:#fff}
.zs h4{margin:0 0 6px;font-size:14px}.zs p{margin:0 0 8px;color:#6b7185;font-size:12px}
.zs select,.zs input{height:34px;border:1px solid #dfe1ea;border-radius:8px;padding:0 8px;font:inherit}
.zs .row{display:flex;gap:10px;align-items:center;margin:4px 0}.zs .row span{min-width:200px;font-size:13px}
.zs .row small{color:#6b7185}.zs .gross{margin-top:8px;font-weight:600}
.zs-none{color:#6b7185;font-size:12.5px;margin:10px 0}
`],
  template: `
<div class="zs" *ngIf="templates.length" data-zs>
  <h4>{{ 'Salary' | t }}</h4>
  <p>{{ 'Optional: the salary template gives the items; their default amounts are filled in – change any of them. Saved with the employee.' | t }}</p>
  <select [(ngModel)]="template" (ngModelChange)="pick()" data-zs-tpl [attr.aria-label]="'Salary template' | t">
    <option [ngValue]="null">{{ 'No salary now' | t }}</option><option *ngFor="let t of templates" [ngValue]="t.id">{{ t.name }}</option></select>
  <ng-container *ngIf="template">
    <!-- v1.79.9 (#207): a total salary split by the template's rules (fixed amounts, % of the total, % of Basic, the balance) -->
    <div class="row" data-zs-total><span><b>{{ 'Total salary' | t }}</b> <small>{{ 'optional – split by the template' | t }}</small></span>
      <input type="number" min="0" step="0.01" [(ngModel)]="total" (ngModelChange)="splitTotal()" style="width:140px" data-zs-total-input></div>
    <p class="zs-err" *ngFor="let p of problems" style="color:#b42318;font-size:12px;margin:2px 0">{{ p }}</p>
    <div class="row" *ngFor="let i of items" [attr.data-zs-item]="i.name">
      <span>{{ i.name }} <small *ngIf="i.type === 'deduction'">({{ 'deduction' | t }})</small></span>
      <input type="number" min="0" step="0.01" [(ngModel)]="amounts[i.id]" [placeholder]="hint(i)" [disabled]="i.formula" style="width:140px">
      <small *ngIf="i.percent !== null && i.kind !== 'percent_total'">{{ i.percent }}% {{ 'of Basic' | t }}</small><small *ngIf="i.kind === 'percent_total'">{{ i.percent }}% {{ 'of the total' | t }}</small><small *ngIf="i.kind === 'balance'">{{ 'balance of the total' | t }}</small><small *ngIf="i.formula">{{ 'worked out by its formula' | t }}</small>
    </div>
    <div class="gross" data-zs-gross>{{ 'Gross' | t }}: {{ gross() | number:'1.2-2' }}</div>
  </ng-container>
</div>
<p class="zs-none" *ngIf="loaded && !templates.length" data-zs-none>{{ 'Salary: no salary template yet – make one in Payroll › Salary templates to give new employees their salary here.' | t }}</p>`,
})
export class ZEmpSalaryFieldsComponent implements OnInit {
  loaded = false; templates: any[] = []; items: any[] = []; template: number | null = null; amounts: Record<number, any> = {};
  total: number | null = null; problems: string[] = [];   // v1.79.9 (#207)
  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}
  private url(q = ''): string { return `${environment.apiBaseUrl}/payroll-plus/extras/api/employee-salary/?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}${q}`; }
  async ngOnInit(): Promise<void> {
    try { this.templates = (await firstValueFrom(this.http.get<any>(this.url()))).templates || []; this.loaded = true; } catch { this.templates = []; }   // no payroll rights: no section
    this.cd.markForCheck();
  }
  async pick(): Promise<void> {
    this.items = []; this.amounts = {}; this.problems = [];
    if (!this.template) { return; }
    if (this.total) { await this.splitTotal(); return; }
    try { this.items = (await firstValueFrom(this.http.get<any>(this.url(`&template=${this.template}`)))).items || []; } catch { this.items = []; }
    for (const i of this.items) { if (i.amount !== null) { this.amounts[i.id] = i.amount; } }
    this.cd.markForCheck();
  }
  /** v1.79.9 (#207): the template's split of the total salary – the amounts are filled in and can still be changed */
  async splitTotal(): Promise<void> {
    if (!this.template) { return; }
    if (!this.total) { this.problems = []; return; }
    try {
      const d: any = await firstValueFrom(this.http.get<any>(this.url(`&template=${this.template}&total=${this.total}`)));
      this.items = d.items || []; this.problems = d.problems || []; this.amounts = {};
      for (const i of this.items) { if (i.split !== undefined) { this.amounts[i.id] = i.split; } else if (i.amount !== null) { this.amounts[i.id] = i.amount; } }
    } catch { this.problems = []; }
    this.cd.markForCheck();
  }
  private basic(): number { return this.items.filter(i => i.category === 'basic' && i.type !== 'deduction').reduce((a, i) => a + (Number(this.amounts[i.id]) || 0), 0); }
  hint(i: any): string { return i.percent !== null ? (this.basic() * i.percent / 100).toFixed(2) : '0.00'; }
  gross(): number {
    return this.items.filter(i => i.type === 'addition').reduce((a, i) => a + (this.amounts[i.id] !== undefined && this.amounts[i.id] !== null && this.amounts[i.id] !== ''
      ? Number(this.amounts[i.id]) || 0 : (i.percent !== null ? this.basic() * i.percent / 100 : 0)), 0);
  }
  reset(): void { this.template = null; this.items = []; this.amounts = {}; this.total = null; this.problems = []; this.cd.markForCheck(); }
  /** after the employee is made: null when saved (or nothing to save), else the problem */
  async save(employeeId: number): Promise<string | null> {
    if (!this.template) { return null; }
    try { await firstValueFrom(this.http.post(this.url(), { employee: employeeId, template: this.template, amounts: this.amounts })); return null; }
    catch (e: any) { return e?.error?.detail || 'the salary could not be saved'; }
  }
}
