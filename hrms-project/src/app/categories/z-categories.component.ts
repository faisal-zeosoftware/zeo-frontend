// v1.73.7: Payroll › Setup › Payroll categories and Leave › Setup › Leave categories – one screen for both.
/**
 * System categories keep their key (the calculations read it): their names, report header, order and – for payroll – the ticks
 * (gratuity, pension, leave salary, encashment, WPS variable pay) can change. The company adds its own, each behaving like a
 * system category. A category used by salary items / leave types is not deleted.
 * API: payroll-plus/extras/api/categories/ · leave-policy/api/categories/
 */
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from '../shared-ui/z-record.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { TPipe, i18nT } from '../shared-ui/i18n.service';
import { LV_STYLES } from '../leavers/leavers.styles';
import { zConfirm } from '../shared-ui/z-confirm';

const FLAG_LABEL: Record<string, string> = { gratuity: 'Gratuity', pension: 'Pension', leave_salary: 'Leave salary', encashment: 'Encashment', wps_variable: 'WPS variable pay' };

@Component({
  selector: 'app-z-categories',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TPipe],
  styles: [LV_STYLES + `
.lv .zc-tbl{width:100%;border-collapse:collapse;font-size:13px}
.lv .zc-tbl th{text-align:start;font-weight:600;color:var(--mut);font-size:12px;padding:8px 10px;border-bottom:1px solid var(--line);white-space:nowrap}
.lv .zc-tbl td{padding:8px 10px;border-bottom:1px solid #f0f1f5;vertical-align:middle}
.lv .zc-tbl td.c{text-align:center}
.lv .zc-tbl input[type=text],.lv .zc-tbl input[type=number]{width:100%;min-width:90px;height:32px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font:inherit}
.lv .zc-tbl input[type=number]{width:70px;min-width:0}
.lv .zc-key{font-family:ui-monospace,monospace;font-size:11.5px;color:var(--mut)}
.lv .zc-pill{display:inline-block;font-size:11px;padding:2px 8px;border-radius:10px;background:#eef0f7;color:var(--mut)}
.lv .zc-new{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-top:14px}
.lv .zc-new label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut)}
.lv .zc-new input,.lv .zc-new select{height:34px;border:1px solid var(--line);border-radius:8px;padding:0 8px;font:inherit;min-width:180px}
.lv .zc-scroll{overflow-x:auto}
.lv .zc-err{color:#b42318;font-size:11.5px}
`],
  template: `
<div class="lv" data-zc [attr.data-zc-kind]="kind">
  <div class="card lv-head">
    <div>
      <h1>{{ (kind === 'leave' ? 'Leave categories' : 'Payroll categories') | t }}</h1>
      <p *ngIf="kind === 'payroll'">{{ 'Every salary component belongs to a payroll category. Reports can show one column per category – all Basic components in one Basic column – and the ticks say what each category counts towards. The system categories keep their key; add your own for components like a site or fuel allowance.' | t }}</p>
      <p *ngIf="kind === 'leave'">{{ 'Every leave type belongs to a leave category. Leave reports can show one line per category – all annual leave types together. The system categories keep their key; add your own (Hajj, study leave …), each behaving like a system category.' | t }}</p>
    </div>
    <a class="lv-btn" [routerLink]="kind === 'leave' ? '/main-sidebar/leave-options/leave-setup' : '/main-sidebar/salary-options/salary'"><span class="material-icons">{{ kind === 'leave' ? 'category' : 'extension' }}</span>{{ (kind === 'leave' ? 'Leave types' : 'Salary components') | t }}</a>
  </div>
  <p class="msg" *ngIf="msg" [class.err]="bad" role="status" data-zc-msg>{{ msg }}</p>

  <div class="card" style="padding:12px 16px">
    <div class="zc-scroll">
    <table class="zc-tbl" zPlain data-zc-table>
      <tr><th>{{ 'Name' | t }}</th><th>{{ 'Arabic name' | t }}</th><th>{{ 'Report header' | t }}</th><th>{{ 'Order' | t }}</th>
        <th *ngIf="kind === 'payroll'">{{ 'Type' | t }}</th>
        <th *ngFor="let f of flags" class="c">{{ flagLabel(f) | t }}</th>
        <th>{{ (kind === 'leave' ? 'Leave types' : 'Salary components') | t }}</th><th>{{ 'Active' | t }}</th><th></th></tr>
      <tr *ngFor="let c of rows" [attr.data-zc-row]="c.key">
        <td><input type="text" [(ngModel)]="c.name" (change)="save(c, 'name')" [disabled]="!canEdit" [attr.data-zc-name]="c.key">
          <div class="zc-key">{{ c.key }}<span *ngIf="c.system"> · {{ 'system' | t }}</span><span *ngIf="!c.system && c.like"> · {{ 'like' | t }} {{ nameOf(c.like) }}</span></div>
          <div class="zc-err" *ngIf="errs[c.key]">{{ errs[c.key] }}</div></td>
        <td><input type="text" dir="rtl" [(ngModel)]="c.name_ar" (change)="save(c, 'name_ar')" [disabled]="!canEdit"></td>
        <td><input type="text" [(ngModel)]="c.header" [placeholder]="c.name" (change)="save(c, 'header')" [disabled]="!canEdit" [attr.data-zc-header]="c.key"></td>
        <td><input type="number" min="0" [(ngModel)]="c.order" (change)="save(c, 'order')" [disabled]="!canEdit"></td>
        <td *ngIf="kind === 'payroll'"><span class="zc-pill">{{ kindLabel(c.kind) | t }}</span></td>
        <td *ngFor="let f of flags" class="c"><input type="checkbox" [(ngModel)]="c[f]" (change)="save(c, f)" [disabled]="!canEdit || c.kind === 'deduction'" [attr.data-zc-flag]="c.key + ':' + f"></td>
        <td class="c">{{ c.items ?? c.types ?? 0 }}</td>
        <td class="c"><input type="checkbox" [(ngModel)]="c.active" (change)="save(c, 'active')" [disabled]="!canEdit" [attr.data-zc-active]="c.key"></td>
        <td><button type="button" class="lv-btn" *ngIf="!c.system && canEdit" (click)="del(c)" [attr.data-zc-del]="c.key">{{ 'Delete' | t }}</button></td>
      </tr>
    </table>
    </div>
    <div class="zc-new" *ngIf="canEdit" data-zc-new>
      <label>{{ 'New category' | t }}<input [(ngModel)]="nw.name" [placeholder]="(kind === 'leave' ? 'e.g. Hajj leave' : 'e.g. Site allowance') | t" data-zc-newname>
        <span class="zc-err" *ngIf="nerr['name']">{{ nerr['name'] }}</span></label>
      <label>{{ 'Arabic name' | t }}<input dir="rtl" [(ngModel)]="nw.name_ar"></label>
      <label>{{ 'Behaves like' | t }}<select [(ngModel)]="nw.like" data-zc-newlike><option value="">{{ 'Choose' | t }}</option>
        <option *ngFor="let c of systemRows()" [value]="c.key">{{ c.name }}</option></select>
        <span class="zc-err" *ngIf="nerr['like']">{{ nerr['like'] }}</span></label>
      <button type="button" class="lv-btn primary" (click)="add()" [disabled]="busy" data-zc-add>{{ 'Add category' | t }}</button>
    </div>
    <p *ngIf="kind === 'payroll'" style="font-size:12px;color:var(--mut);margin:12px 0 0">{{ 'The ticks start as ZEO Books calculated before: gratuity, leave salary and encashment on Basic; pension on Basic, housing and transport; bonus, commission, overtime and other one-off pay as WPS variable pay.' | t }}</p>
  </div>
</div>`,
})
export class ZCategoriesComponent implements OnInit {
  kind: 'payroll' | 'leave' = 'payroll';
  rows: any[] = []; flags: string[] = []; msg = ''; bad = false; busy = false; canEdit = true;
  errs: Record<string, string> = {}; nerr: Record<string, string> = {};
  nw: any = { name: '', name_ar: '', like: '' };

  constructor(private http: HttpClient, private rec: ZRecordService, private route: ActivatedRoute, private cd: ChangeDetectorRef) {}

  private base(): string { return this.kind === 'leave' ? 'leave-policy/api/categories/' : 'payroll-plus/extras/api/categories/'; }
  private url(path = ''): string { return `${this.rec.api}/${this.base()}${path}?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; }
  flagLabel(f: string): string { return FLAG_LABEL[f] || f; }
  kindLabel(k: string): string { return ({ addition: 'Addition', deduction: 'Deduction', employer: 'Employer contribution' } as any)[k] || k; }
  nameOf(k: string): string { return this.rows.find(r => r.key === k)?.name || k; }
  systemRows(): any[] { return this.rows.filter(r => r.system); }

  async ngOnInit(): Promise<void> {
    this.kind = this.route.snapshot.data['kind'] === 'leave' ? 'leave' : 'payroll';
    await this.load();
  }
  async load(): Promise<void> {
    try { const d = await firstValueFrom(this.http.get<any>(this.url())); this.rows = d.categories || []; this.flags = d.flags || []; }
    catch (e) { this.msg = httpErrorText(e); this.bad = true; }
    this.cd.markForCheck();
  }
  async save(c: any, field: string): Promise<void> {
    this.errs[c.key] = ''; this.msg = '';
    try { const r = await firstValueFrom(this.http.patch<any>(this.url(`${c.id}/`), { [field]: c[field] })); Object.assign(c, r); this.msg = i18nT('Saved.'); this.bad = false; }
    catch (e: any) { const er = e?.error?.errors || {}; this.errs[c.key] = Object.values(er).join(' ') || httpErrorText(e); await this.load(); }
    this.cd.markForCheck();
  }
  async add(): Promise<void> {
    this.nerr = {}; this.busy = true;
    try { await firstValueFrom(this.http.post<any>(this.url(), this.nw)); this.nw = { name: '', name_ar: '', like: '' }; this.msg = i18nT('Category added.'); this.bad = false; await this.load(); }
    catch (e: any) { this.nerr = e?.error?.errors || {}; if (!Object.keys(this.nerr).length) { this.msg = httpErrorText(e); this.bad = true; } }
    this.busy = false; this.cd.markForCheck();
  }
  async del(c: any): Promise<void> {
    if (!await zConfirm(i18nT('Delete the category {0}?', [c.name]))) { return; }
    try { await firstValueFrom(this.http.delete(this.url(`${c.id}/`))); this.msg = i18nT('Deleted.'); this.bad = false; await this.load(); }
    catch (e) { this.msg = httpErrorText(e); this.bad = true; this.cd.markForCheck(); }
  }
}
