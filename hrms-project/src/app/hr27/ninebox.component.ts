import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { ZApi } from '../shared-ui/z-api';

/** v1.67.27 (pending item 1.62.13, item 241) – Performance › Nine-box grid: performance (the latest final rating) × potential (set here
 *  by HR or the line manager). The grid counts the employees per box; the list sets the potential. */
@Component({
  selector: 'z27-nine-box',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css'],
  styles: [`.nb { display: grid; grid-template-columns: 34px repeat(3, minmax(0, 1fr)); gap: 6px; max-width: 760px; margin-bottom: 16px; }
    .nb .ax { writing-mode: vertical-rl; transform: rotate(180deg); text-align: center; font-size: 12px; color: #6b7185; font-weight: 600; }
    .nb .cell { border-radius: 10px; padding: 10px; min-height: 74px; border: 2px solid transparent; cursor: pointer; background: #f3f4f8; }
    .nb .cell.on { border-color: #3b33a8; } .nb .cell b { font-size: 22px; display: block; } .nb .cell small { color: #3d4260; font-weight: 600; }
    .nb .c9, .nb .c8, .nb .c7 { background: #e3f6ea; } .nb .c6, .nb .c5, .nb .c4 { background: #eef0ff; } .nb .c3, .nb .c2 { background: #fff3dd; } .nb .c1 { background: #fde2e1; }
    .nb .foot { grid-column: 2 / -1; display: grid; grid-template-columns: repeat(3, 1fr); text-align: center; font-size: 12px; color: #6b7185; font-weight: 600; }
    .pot { display: inline-flex; border: 1px solid #d5d8e2; border-radius: 8px; overflow: hidden; }
    .pot button { font: inherit; font-size: 12.5px; padding: 4px 10px; border: 0; background: #fff; cursor: pointer; }
    .pot button.on { background: #3b33a8; color: #fff; } .pot button:disabled { cursor: default; opacity: .6; }`],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Nine-box grid</h1>
    <p class="ex-desc">Performance – the final rating of the latest appraisal – against potential. HR or the line manager sets the potential: low, medium or high.</p></div>
    <div class="ex-actions"><a class="ex-btn" routerLink="/main-sidebar/report-options/r/nine-box">Report</a></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-nb-err>{{ err }}</p><p class="hs-note ok" *ngIf="ok" data-nb-ok>{{ ok }}</p>
    <div class="nb" *ngIf="d">
      <div class="ax" style="grid-row: 1 / 4">Potential</div>
      <div *ngFor="let b of order" class="cell c{{ b.n }}" [class.on]="box === b.n" (click)="box = box === b.n ? null : b.n" [attr.data-nb-box]="b.n">
        <b>{{ d.grid[b.n] || 0 }}</b><small>{{ b.n }} · {{ b.label }}</small></div>
      <div class="foot"><span>Low performance</span><span>Medium</span><span>High performance</span></div>
    </div>
    <div class="z26-row" style="margin-bottom:10px"><input type="search" [(ngModel)]="q" placeholder="Search employee" data-nb-q>
      <span class="hs-muted" *ngIf="box">Box {{ box }} only – <a class="za-a" (click)="box = null">show all</a></span></div>
    <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain>
      <tr><th>Employee</th><th>Department</th><th>Final rating</th><th>Performance</th><th>Potential</th><th>Box</th><th>Note</th></tr>
      <tr *ngFor="let r of rows()" [attr.data-nb-row]="r.code">
        <td>{{ r.employee }} <small class="hs-muted">{{ r.code }}</small></td><td>{{ r.department }}</td>
        <td>{{ r.rating ?? '–' }} <small class="hs-muted" *ngIf="r.cycle">{{ r.cycle }}</small></td><td>{{ r.performance_label || '–' }}</td>
        <td><span class="pot"><button type="button" *ngFor="let p of pots" [class.on]="r.potential === p[0]" [disabled]="!r.can_set || busy" (click)="set(r, p[0])"
          [attr.data-nb-pot]="r.code + ':' + p[0]">{{ p[1] }}</button></span></td>
        <td><span class="z26-pill" [ngClass]="r.box >= 7 ? 'ok' : r.box && r.box <= 3 ? 'warn' : ''">{{ r.box ? r.box + ' · ' : '' }}{{ r.box_label }}</span></td>
        <td><input [(ngModel)]="r.note" [disabled]="!r.can_set || !r.potential" (change)="set(r, r.potential)" placeholder="Why" [attr.data-nb-note]="r.code"></td></tr>
    </table></div>
    <p class="hs-empty" *ngIf="d && !d.rows.length">No employees to rate.</p>
  </div>
</div></div>`,
})
export class NineBoxComponent implements OnInit {
  api: ZApi; d: any = null; err = ''; ok = ''; busy = false; q = ''; box: number | null = null;
  pots: [number, string][] = [[1, 'Low'], [2, 'Medium'], [3, 'High']];
  order = [{ n: 7, label: 'Future star' }, { n: 8, label: 'High performer' }, { n: 9, label: 'Star' },
    { n: 4, label: 'Rough diamond' }, { n: 5, label: 'Core player' }, { n: 6, label: 'Solid professional' },
    { n: 1, label: 'Talent risk' }, { n: 2, label: 'Inconsistent' }, { n: 3, label: 'Effective' }];
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  async ngOnInit(): Promise<void> { try { this.d = await this.api.get('performance/api/nine-box/'); } catch (e) { this.err = ZApi.err(e); } this.cd.markForCheck(); }
  rows(): any[] {
    const q = this.q.trim().toLowerCase();
    return (this.d?.rows || []).filter((r: any) => (!this.box || r.box === this.box) && (!q || (r.employee + ' ' + r.code).toLowerCase().includes(q)));
  }
  async set(r: any, p: number): Promise<void> {
    if (!p) { return; }
    this.busy = true; this.err = ''; this.ok = '';
    try { this.d = await this.api.post('performance/api/nine-box/', { employee: r.employee_id, potential: p, note: r.note || '' }); this.ok = 'Saved.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
}
