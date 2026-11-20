import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { TPipe } from '../shared-ui/i18n.service';
import { FLOW_CSS } from '../zeo-flow/flow.service';
import { zConfirm } from '../shared-ui/z-confirm';   // v1.62.10 (item 180) new-design confirm window

/**
 * v1.59.0 – Payroll → Setup → Legal rates: the legal figures ZEO uses in its own calculations (UAE GPSSA rates and the
 * contribution salary limits) with a value from a date. Without a row the built-in value applies. "Rules on" shows what
 * is in force on any day; the payroll uses the 1st of the pay month. Statutory schemes have their own "Rates by date";
 * country policies (gratuity, annual leave, overtime) their "Law changes by date".
 * API: payroll-plus/api/legal-rates/ (GET ?date=, POST, DELETE ?id=)
 */
const API = `${environment.apiBaseUrl}/payroll-plus/api/legal-rates/`;
const schema = () => localStorage.getItem('selectedSchema') || '';
const CSS = FLOW_CSS + `
.lr-wrap{padding:18px 22px 40px}
.lr-top{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;justify-content:space-between;margin-bottom:14px}
.lr-top h1{margin:0;font-size:22px;font-weight:700;color:#1b1640}.lr-top p{margin:4px 0 0;color:#6b7185;font-size:13px;max-width:760px}
.lr-on{display:flex;align-items:center;gap:8px;font-size:13px;color:#6b7185}
.lr-on input,.lr-form input,.lr-form select,.lr-form textarea{height:34px;border:1px solid #dcdfea;border-radius:8px;padding:0 10px;font-size:13px;min-width:0}
.lr-form{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(min(200px,100%),1fr));align-items:end;margin-top:10px}
.lr-form label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7185;min-width:0}.lr-form label.wide{grid-column:1/-1}
.lr-form textarea{height:auto;min-height:50px;padding:6px 10px}
.lr-msg{border-radius:8px;padding:8px 12px;font-size:13px;margin:0 0 12px;background:#ecfdf3;color:#1f7a4d}.lr-msg.err{background:#fff5f5;color:#b42318}
.lr-val{font-size:15px;font-weight:700;color:#1b1640}
.lr-hist{margin:6px 0 0;padding:0;list-style:none;font-size:12px;color:#6b7185}.lr-hist li{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.lr-wide{overflow:auto}
.lp-btn{display:inline-flex;align-items:center;gap:6px;height:34px;border:1px solid #dfe1ea;background:#fff;border-radius:8px;padding:0 12px;font-size:13px;color:#2b2f42;cursor:pointer;white-space:nowrap}
.lp-btn.primary{background:#5b4ff5;border-color:#5b4ff5;color:#fff}.lp-btn:disabled{opacity:.5}
.lp-muted{color:#6b7185;font-size:12.5px}
`;
function err(e: any): string {
  const d = e?.error;
  if (!d) { return e?.message || 'Request failed'; }
  if (typeof d === 'string') { return d.slice(0, 200); }
  if (d.detail) { return d.detail; }
  return Object.entries(d).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : v}`).join(' · ');
}

@Component({
  selector: 'app-legal-rates',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TPipe],
  styles: [CSS],
  template: `
<div class="lr-wrap" data-legal-rates>
  <div class="lr-top">
    <div>
      <h1>{{ 'Legal rates' | t }}</h1>
      <p>{{ 'The legal figures ZEO Books uses in its own payroll calculations, each with a value from a date. When the law changes, add the new value from the day it starts; earlier months keep the old value. Without a value here the built-in figure applies.' | t }}</p>
    </div>
    <label class="lr-on">{{ 'Rules on' | t }}<input type="date" [(ngModel)]="on" (change)="load()" data-rules-on></label>
  </div>
  <div class="lr-msg" *ngIf="msg" [class.err]="bad">{{ msg }}</div>
  <p class="lp-muted" style="margin:-4px 0 12px">{{ 'Statutory scheme rates have their own Rates by date; gratuity, annual leave and overtime are in Country policies › Law changes by date.' | t }}
    <a class="fw-link" routerLink="/main-sidebar/salary-options/statutory-schemes">{{ 'Statutory schemes' | t }}</a></p>

  <!-- v1.67.12 (effective, item 249): old / new GPSSA law by the date first insured -->
  <div class="fw-card" *ngIf="pen" data-pension-settings>
    <h2>{{ 'GPSSA: old law or new law' | t }}</h2>
    <p class="lp-muted" *ngFor="let x of pen.law">{{ x.text }}</p>
    <p class="lp-muted">{{ "The employee's Employment tab holds the date first insured: an Emirati first insured before 31/10/2023 (at an earlier employer) keeps the old law. Without that date the joining date decides." | t }}</p>
    <label style="display:flex;gap:8px;align-items:center;font-size:13px">
      <input type="checkbox" [(ngModel)]="pen.gcc_counts" [disabled]="!pen.can_edit" (change)="savePen()" data-gcc-counts>
      {{ 'Insurance in another GCC scheme before 31/10/2023 keeps the old law' | t }}
      <span class="fw-chip warn" data-tbc>{{ 'Legal rule to confirm' | t }}</span></label>
  </div>

  <div class="fw-card lr-wide" *ngIf="d">
    <table class="fw-table" zPlain>
      <!-- v1.62.0 talent-ops: labels and percentages / AED instead of field keys and fractions; dates dd/mm/yyyy (the key stays in a tooltip) -->
      <thead><tr><th>{{ 'Figure' | t }}</th><th>{{ 'In force on' | t }} {{ dmy(d.date) }}</th><th>{{ 'Built-in' | t }}</th><th>{{ 'History' | t }}</th><th></th></tr></thead>
      <tbody>
        <tr *ngFor="let r of d.rows" [attr.data-rate]="r.key">
          <td [title]="r.key"><b>{{ name(r.label) }}</b><br><small class="lp-muted">{{ country(r.country) }} · {{ unit(r) | t }}</small>
            <span class="fw-chip warn" *ngIf="r.to_be_confirmed" data-tbc>{{ 'To be confirmed' | t }}</span></td>
          <td><span class="lr-val">{{ show(r, r.value) }}</span><br><small class="lp-muted">{{ r.source === 'rate' ? (('from' | t) + ' ' + dmy(r.from)) : ('built-in value' | t) }}</small>
            <br *ngIf="r.law_reference"><small class="lp-muted" *ngIf="r.law_reference">{{ r.law_reference }}</small></td>
          <td>{{ r.built_in === null || r.built_in === undefined ? '–' : show(r, r.built_in) }}</td>
          <td><ul class="lr-hist"><li *ngFor="let h of r.history">{{ dmy(h.effective_from) }}: <b>{{ show(r, h.value) }}</b> <span class="fw-chip ok" *ngIf="h.in_force">{{ 'in force' | t }}</span>
              <a class="fw-link" *ngIf="d.can_change" (click)="del(h)">{{ 'Delete' | t }}</a></li>
            <li *ngIf="!r.history.length">–</li></ul></td>
          <td><button type="button" class="lp-btn" *ngIf="d.can_change" (click)="start(r)">{{ 'New value from a date' | t }}</button></td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="fw-card" *ngIf="f" data-rate-form>
    <h2>{{ 'New value from a date' | t }} – {{ f.label }}</h2>
    <div class="lr-form">
      <label>{{ (f.pct ? 'Value (%)' : 'Value (AED)') | t }}<input type="number" step="0.01" [(ngModel)]="f.value"></label>
      <label>{{ 'Starts on' | t }}<input type="date" [(ngModel)]="f.effective_from"></label>
      <label class="wide">{{ 'Law reference' | t }}<input [(ngModel)]="f.law_reference" maxlength="400"></label>
      <label class="wide">{{ 'Notes' | t }}<textarea [(ngModel)]="f.notes"></textarea></label>
    </div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button type="button" class="lp-btn primary" (click)="save()" [disabled]="busy || f.value === null || f.value === '' || !f.effective_from">{{ 'Save' | t }}</button>
      <button type="button" class="lp-btn" (click)="f = null">{{ 'Cancel' | t }}</button>
    </div>
  </div>
</div>`,
})
export class LegalRatesComponent implements OnInit {
  d: any = null; f: any = null; on = ''; busy = false; msg = ''; bad = false;
  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}
  pen: any = null;   // v1.67.12 (effective, item 249)
  ngOnInit(): void { this.load(); this.loadPen(); }
  async loadPen(): Promise<void> {   // v1.67.12 (effective)
    try { this.pen = await firstValueFrom(this.http.get<any>(`${environment.apiBaseUrl}/payroll-plus/api/pension-settings/`, { params: { schema: schema() } })); }
    catch { this.pen = null; }
    this.cd.detectChanges();
  }
  async savePen(): Promise<void> {   // v1.67.12 (effective)
    try {
      this.pen = await firstValueFrom(this.http.put<any>(`${environment.apiBaseUrl}/payroll-plus/api/pension-settings/`, { gcc_counts: !!this.pen.gcc_counts }, { params: { schema: schema() } }));
      this.msg = 'Saved.'; this.bad = false;
    } catch (e) { this.msg = err(e); this.bad = true; await this.loadPen(); }
    this.cd.detectChanges();
  }
  async load(): Promise<void> {
    const params: any = { schema: schema() };
    if (this.on) { params.date = this.on; }
    try { this.d = await firstValueFrom(this.http.get<any>(API, { params })); this.bad = false; }
    catch (e) { this.msg = err(e); this.bad = true; }
    this.cd.detectChanges();
  }
  // v1.62.0 talent-ops: words and units
  isPct(r: any): boolean { return !/salary_(min|max)|_amount$|_ceiling$|_years$|_days_|_divisor$|_to_employee$/.test(r.key || ''); }   // v1.62.11 (item 229): counts, not rates
  plainNo(r: any): boolean { return /_years$|_days_|_divisor$|_to_employee$/.test(r.key || ''); }   // v1.62.11 (item 229)
  unit(r: any): string {   // v1.62.11 (item 229)
    const k = r.key || '';
    if (/_years$/.test(k)) { return 'years'; }
    if (/_days_|_divisor$/.test(k)) { return 'days'; }
    if (/_to_employee$/.test(k)) { return '1 = yes, 0 = no'; }
    return this.isPct(r) ? 'percentage of the contribution salary' : 'AED a month';
  }
  show(r: any, v: any): string {
    if (v === null || v === undefined || v === '') { return '–'; }
    const n = +v;
    if (this.plainNo(r)) { return n.toLocaleString('en-US', { maximumFractionDigits: 4 }); }   // v1.62.11 (item 229)
    if (this.isPct(r)) { return `${+(n * 100).toFixed(3)} %`; }
    return 'AED ' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }
  name(l: string): string { return String(l || '').replace(/\s*\((fraction[^)]*|AED[^)]*)\)\s*$/i, ''); }
  country(c: string): string { return ({ AE: 'United Arab Emirates', SA: 'Saudi Arabia', QA: 'Qatar', OM: 'Oman', KW: 'Kuwait', BH: 'Bahrain' } as any)[c] || c || ''; }
  dmy(v: any): string { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : (v || ''); }
  start(r: any): void {
    const pct = this.isPct(r);
    this.f = { key: r.key, label: this.name(r.label), pct, value: r.value === null ? null : (pct ? +(+r.value * 100).toFixed(4) : +r.value), effective_from: '', law_reference: '', notes: '' };
    setTimeout(() => document.querySelector('[data-rate-form]')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  async save(): Promise<void> {
    this.busy = true; this.msg = ''; this.bad = false;
    try {
      const body = { ...this.f, value: this.f.pct ? +(+this.f.value / 100).toFixed(6) : this.f.value };   // v1.62.0 talent-ops: typed in %
      delete body.pct;
      const r = await firstValueFrom(this.http.post<any>(API, body, { params: { schema: schema() } }));
      this.f = null; this.msg = 'Saved.' + (r.note ? ' ' + r.note : ''); await this.load();
    } catch (e) { this.msg = err(e); this.bad = true; }
    this.busy = false; this.cd.detectChanges();
  }
  async del(h: any): Promise<void> {
    if (!(await zConfirm(`Delete the value from ${this.dmy(h.effective_from)}?`))) { return; }
    try { await firstValueFrom(this.http.delete<any>(API, { params: { schema: schema(), id: h.id } })); await this.load(); }
    catch (e) { this.msg = err(e); this.bad = true; this.cd.detectChanges(); }
  }
}
