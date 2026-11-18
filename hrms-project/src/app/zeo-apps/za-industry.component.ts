import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

/** v1.67.27 CRM industry reports: the reports of Setup › Industry reports (report centre keys crmx-<code>), grouped by industry.
 *  Each one opens in the report centre (period, branch, Excel / PDF, drill-down to the records). */
@Component({
  selector: 'app-za-industry-reports',
  standalone: true,
  imports: [CommonModule, RouterModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">Industry reports</h1>
    <p class="ex-desc">Analyses of each industry you sell to – from the industry packs and your own reports (Setup › Industry reports).</p></div>
    <div class="ex-actions"><a class="ex-btn" routerLink="/main-sidebar/zeo-crm/r/industry_report">Set up reports</a>
      <a class="ex-btn" routerLink="/main-sidebar/zeo-crm/r/industry_field">Industry fields</a></div></div>
    <input style="margin-top:10px;max-width:360px;width:100%;padding:8px 10px;border:1px solid #d5d9e3;border-radius:8px" placeholder="Search reports" [value]="q" (input)="q = $any($event.target).value"></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err">{{ err }}</p>
    <p class="hs-muted" *ngIf="loading">Loading…</p>
    <p class="hs-note info" *ngIf="!loading && !err && !sections.length">No industry reports yet. Install an industry pack (CRM setup › Industry pack) or add a report in Setup › Industry reports.</p>
    <div class="za-grid2">
      <div class="hs-card" *ngFor="let s of shown()" [attr.data-industry]="s.title">
        <h3>{{ s.title }} <small class="hs-muted">{{ s.items.length }}</small></h3>
        <ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">
          <li *ngFor="let r of s.items"><a [routerLink]="'/main-sidebar/report-options/r/' + r.key" [attr.data-report-link]="r.key" style="font-weight:600">{{ r.title }}</a>
            <div class="hs-muted" style="font-size:12px">{{ r.description }}</div></li>
        </ul>
      </div>
    </div>
  </div>
</div></div>`,
})
export class ZaIndustryReportsComponent implements OnInit {
  sections: { title: string; items: any[] }[] = [];
  loading = true;
  err = '';
  q = '';

  constructor(private http: HttpClient) {}

  async ngOnInit(): Promise<void> {
    try {
      const s = localStorage.getItem('selectedSchema') || '';
      const d = await firstValueFrom(this.http.get<any>(`${environment.apiBaseUrl}/dashboard/api/reports/?schema=${encodeURIComponent(s)}`));
      const map = new Map<string, any[]>();
      for (const r of (d?.reports || [])) {
        if (!String(r.key || '').startsWith('crmx-')) { continue; }
        const t = String(r.section || 'CRM – industry').replace(/^CRM – /, '');
        if (!map.has(t)) { map.set(t, []); }
        map.get(t)!.push(r);
      }
      this.sections = [...map.entries()].map(([title, items]) => ({ title, items }));
    } catch (e: any) { this.err = e?.error?.detail || 'Could not load the reports.'; }
    this.loading = false;
  }

  shown(): { title: string; items: any[] }[] {
    const t = this.q.trim().toLowerCase();
    if (!t) { return this.sections; }
    return this.sections.map(s => ({ title: s.title, items: s.items.filter(r => (s.title + ' ' + r.title + ' ' + (r.description || '')).toLowerCase().includes(t)) }))
      .filter(s => s.items.length);
  }
}
