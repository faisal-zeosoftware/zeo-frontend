// v1.73.7 – one filter bar for the screens with their own lists of employees: Branch, Category, Department, Location and Employee.
/**
 * Each filter shows only when it means something in the company: Branch when there is more than one branch, Category when
 * employee categories are on and Location when locations are on (Organisation settings). The values come from the employee
 * directory (tools/api/directory/ – the user's branches). A screen asks ok(employee id or code) for each of its rows.
 * <z-org-filters [show]="['branch', 'location']" (changed)="applyFilters()" #orgf></z-org-filters>   …   rows.filter(r => orgf.ok(r.employee_id))
 */
import { ChangeDetectorRef, Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { DirEmp, ZListService } from './z-list.service';
import { ORG_KEYS$ } from './z-org-keys';
import { singleBranch } from './z-single-branch';
import { TPipe } from './i18n.service';

type Key = 'branch' | 'category' | 'department' | 'location' | 'employee';

@Component({
  selector: 'z-org-filters',
  standalone: true,
  imports: [CommonModule, FormsModule, TPipe],
  styles: [`
:host{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
select{height:34px;border:1px solid #dfe1ea;border-radius:8px;padding:0 8px;font:inherit;font-size:13px;background:#fff;max-width:220px}
`],
  template: `
<select *ngIf="on('branch')" [(ngModel)]="v.branch" (ngModelChange)="emit()" data-zof="branch" [attr.aria-label]="'Branch' | t">
  <option value="">{{ 'All branches' | t }}</option><option *ngFor="let o of opts['branch']" [value]="o.id">{{ o.name }}</option></select>
<select *ngIf="on('department')" [(ngModel)]="v.department" (ngModelChange)="emit()" data-zof="department" [attr.aria-label]="'Department' | t">
  <option value="">{{ 'All departments' | t }}</option><option *ngFor="let o of opts['department']" [value]="o.id">{{ o.name }}</option></select>
<select *ngIf="on('category')" [(ngModel)]="v.category" (ngModelChange)="emit()" data-zof="category" [attr.aria-label]="catLabel | t">
  <option value="">{{ 'All categories' | t }}</option><option *ngFor="let o of opts['category']" [value]="o.id">{{ o.name }}</option></select>
<select *ngIf="on('location')" [(ngModel)]="v.location" (ngModelChange)="emit()" data-zof="location" [attr.aria-label]="locLabel | t">
  <option value="">{{ 'All locations' | t }}</option><option *ngFor="let o of opts['location']" [value]="o.id">{{ o.name }}</option></select>
<select *ngIf="on('employee')" [(ngModel)]="v.employee" (ngModelChange)="emit()" data-zof="employee" [attr.aria-label]="'Employee' | t">
  <option value="">{{ 'All employees' | t }}</option><option *ngFor="let e of emps" [value]="e.id">{{ e.name }}{{ e.code ? ' (' + e.code + ')' : '' }}</option></select>
`,
})
export class ZOrgFiltersComponent implements OnInit, OnDestroy {
  @Input() show: Key[] = ['branch', 'category', 'department', 'location', 'employee'];
  @Output() changed = new EventEmitter<void>();
  v: Record<Key, string> = { branch: '', category: '', department: '', location: '', employee: '' };
  opts: Record<string, { id: string; name: string }[]> = { branch: [], category: [], department: [], location: [] };
  emps: DirEmp[] = [];
  catLabel = 'Category'; locLabel = 'Location';
  private catOn = true; private locOn = false;
  private byId = new Map<string, any>(); private byCode = new Map<string, any>();
  private subs: Subscription[] = [];

  constructor(private dir: ZListService, private cd: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.subs.push(ORG_KEYS$.subscribe(keys => {
      const c = keys.find(k => k.key === 'category'); const l = keys.find(k => k.key === 'location');
      this.catOn = !!c; this.locOn = !!l; this.catLabel = c?.label || 'Category'; this.locLabel = l?.label || 'Location';
      this.cd.markForCheck();
    }));
    this.subs.push(this.dir.directory().subscribe(rows => {
      this.emps = [...rows].sort((a, b) => String(a.name).localeCompare(String(b.name)));
      this.byId.clear(); this.byCode.clear();
      const seen: Record<string, Map<string, string>> = { branch: new Map(), category: new Map(), department: new Map(), location: new Map() };
      for (const e of rows as any[]) {
        this.byId.set(String(e.id), e); if (e.code) { this.byCode.set(String(e.code).toLowerCase(), e); }
        for (const k of ['branch', 'category', 'department', 'location']) {
          const id = e[k + '_id']; if (id !== null && id !== undefined && e[k]) { seen[k].set(String(id), e[k]); }
        }
      }
      for (const k of Object.keys(seen)) {
        this.opts[k] = Array.from(seen[k].entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
      }
      this.cd.markForCheck();
    }));
  }
  ngOnDestroy(): void { this.subs.forEach(s => s.unsubscribe()); }

  /** the filter is offered: asked for by the screen, switched on in the settings, and more than one value to choose */
  on(k: Key): boolean {
    if (!this.show.includes(k)) { return false; }
    if (k === 'branch') { return !singleBranch() && this.opts['branch'].length > 1; }
    if (k === 'category') { return this.catOn && this.opts['category'].length > 0; }
    if (k === 'location') { return this.locOn && this.opts['location'].length > 0; }
    return k === 'employee' ? this.emps.length > 0 : this.opts[k].length > 0;
  }
  active(): boolean { return Object.values(this.v).some(Boolean); }
  emit(): void { this.changed.emit(); }
  reset(): void { this.v = { branch: '', category: '', department: '', location: '', employee: '' }; this.changed.emit(); }

  /** does the employee (id or code) pass the chosen filters? Unknown employees pass only when nothing is chosen. */
  ok(idOrCode: any): boolean {
    if (!this.active()) { return true; }
    const key = String(idOrCode ?? '');
    const e = this.byId.get(key) || this.byCode.get(key.toLowerCase());
    if (!e) { return false; }
    if (this.v.employee && String(e.id) !== this.v.employee) { return false; }
    for (const k of ['branch', 'category', 'department', 'location'] as Key[]) {
      if (this.v[k] && String(e[k + '_id'] ?? '') !== this.v[k]) { return false; }
    }
    return true;
  }
}
