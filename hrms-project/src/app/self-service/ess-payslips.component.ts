import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { OtBreakdownComponent } from '../attendance-plus/ap-v149.component';   // v1.49.0
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { EssApiService, money } from './ess-api.service';
import { TPipe } from '../shared-ui/i18n.service';   // v1.62.11 (item 230)

/** v1.13.0 – my approved / paid payslips, PDF download through the authenticated API, year-to-date totals. */
@Component({
  selector: 'app-ess-payslips',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, OtBreakdownComponent, TPipe],   // v1.62.11 (item 230) TPipe
  styleUrls: ['./ess.css'],
  template: `
<div class="container">
  <div class="comapny_section">
    <div class="header_section">
      <div class="es-head">
        <div>
          <h1 class="page-title">My payslips</h1>
          <p class="es-desc">Payslips appear here once payroll approves them. Download the PDF for your records or a bank.</p>
        </div>
      </div>
    </div>
    <div class="com_list mt-4">
      <p class="es-msg err" *ngIf="msg">{{ msg }}</p>
      <p class="es-desc" *ngIf="d?.password_hint" data-pp-hint><span class="material-icons" style="font-size:16px;vertical-align:-3px">lock</span> {{ 'Your payslip PDFs are password-protected.' | t }} {{ d.password_hint }}</p>   <!-- v1.62.11 (item 230) -->
      <div class="es-tiles" *ngIf="d">
        <div class="es-tile"><div class="lbl">Gross {{ d.ytd?.year }} so far</div><div class="num" style="font-size:19px">{{ m(d.ytd?.gross) }}</div><div class="sub">{{ d.ytd?.payslips }}&nbsp;<span>payslip(s)</span></div></div>
        <div class="es-tile t2"><div class="lbl">Deductions {{ d.ytd?.year }}</div><div class="num" style="font-size:19px">{{ m(d.ytd?.deductions) }}</div></div>
        <div class="es-tile t3"><div class="lbl">Net paid {{ d.ytd?.year }}</div><div class="num" style="font-size:19px">{{ m(d.ytd?.net) }}</div></div>
        <div class="es-tile t5"><div class="lbl">Next payslip</div><div class="num" style="font-size:17px">{{ d.next?.period }}</div><div class="sub">{{ d.next?.state === 'being prepared' ? 'Payroll is being prepared' : 'Not started yet' }}</div></div>
      </div>
      <div class="es-actions" style="margin-bottom:10px">
        <label class="es-label" style="margin:0;align-self:center">Year</label>
        <select class="es-input" style="max-width:120px" [(ngModel)]="year" (ngModelChange)="load()">
          <option *ngFor="let y of years" [ngValue]="y">{{ y }}</option>
        </select>
      </div>
      <div class="es-cols">
        <div class="es-rows">
          <div class="es-row click" *ngFor="let p of d?.payslips" [class.on]="sel?.id === p.id" (click)="open(p)">
            <div class="main"><div class="t">{{ p.period }}</div><div class="s">Gross {{ m(p.gross) }} · deductions {{ m(p.deductions) }} · {{ p.days_worked }}/{{ p.working_days }} days</div></div>
            <div class="r"><span class="es-money">{{ m(p.net) }}</span><button type="button" class="es-btn sm" (click)="pdf(p); $event.stopPropagation()">PDF</button></div>
          </div>
          <p class="es-muted" *ngIf="d && !d.payslips.length">No approved payslips yet.</p>
        </div>
        <div class="es-panel" *ngIf="sel">
          <div class="es-h">{{ sel.period }} <button type="button" class="es-btn sm" (click)="pdf(sel)">Download PDF</button>
            <button type="button" class="es-btn sm" (click)="pdf(sel, 'en_ar')" data-pdf-bi title="Every label in English and Arabic">English + العربية</button></div>
          <table class="es-table" zPlain>
            <tr *ngFor="let l of sel.lines"><td>{{ l.name }}</td><td class="es-muted">{{ l.type }}</td><td style="text-align:right">{{ m(l.amount) }}</td></tr>
            <tr><td><b>Gross</b></td><td></td><td style="text-align:right"><b>{{ m(sel.gross) }}</b></td></tr>
            <tr><td><b>Deductions</b></td><td></td><td style="text-align:right"><b>{{ m(sel.deductions) }}</b></td></tr>
            <tr><td><b>Net pay</b></td><td></td><td style="text-align:right"><b>{{ m(sel.net) }}</b></td></tr>
          </table>
          <app-ot-breakdown [year]="sel.year" [month]="sel.month"></app-ot-breakdown>   <!-- v1.49.0 how the overtime was calculated -->
        </div>
      </div>
    </div>
  </div>
</div>`,
})
export class EssPayslipsComponent implements OnInit {
  d: any = null; sel: any = null; msg = ''; m = money;
  year = new Date().getFullYear(); years = [0, 1, 2, 3].map(i => new Date().getFullYear() - i);

  constructor(private api: EssApiService, private cd: ChangeDetectorRef) {}

  ngOnInit(): void { this.load(); }

  async load(): Promise<void> {
    try { this.d = await this.api.get('payslips/', { year: this.year }); this.msg = ''; }
    catch (e: any) { this.msg = EssApiService.error(e, 'Could not load your payslips.'); }
    this.cd.detectChanges();
  }

  async open(p: any): Promise<void> {
    try { this.sel = await this.api.get(`payslips/${p.id}/`); } catch (e: any) { this.msg = EssApiService.error(e); }
    this.cd.detectChanges();
  }

  async pdf(p: any, lang = ''): Promise<void> {   // v1.50.0 lang 'en_ar': English and Arabic on the same payslip
    try { await this.api.download(`payslips/${p.id}/pdf/` + (lang ? `?lang=${lang}` : ''), `payslip-${p.year}-${String(p.month).padStart(2, '0')}${lang ? '-' + lang : ''}.pdf`); }
    catch (e: any) {
      let t = '';   // v1.62.11 (item 230): a protected payslip whose password cannot be made answers with the reason (as a blob)
      try { if (e?.error instanceof Blob) { t = JSON.parse(await e.error.text())?.detail || ''; } } catch { t = ''; }
      this.msg = t || EssApiService.error(e, 'The payslip PDF could not be downloaded.'); this.cd.detectChanges(); }
  }
}
