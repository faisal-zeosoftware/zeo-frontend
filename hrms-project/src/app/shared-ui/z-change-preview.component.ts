// v1.80.4 (#210) The change wizard's preview for a policy or salary template change that moves employees' leave or salary.
/**
 * Shown when a save answers 400 {code: 'preview_needed', preview}:
 *  - leave (Leave policies, Leave setup): per employee and leave type the days a year before → after, the balance on the date,
 *    the adjustment and the year-end balance now / new for the chosen answer (keep · prorate · recalc) → {leave_mode, preview_token};
 *  - salary (Salary templates): per employee the items added / ended and the gross before → after, the day it starts (not a
 *    paid day) → {apply_from, preview_token}.
 * (answer) gives the `change` to send with the same save again; (close) cancels – nothing was saved.
 */
import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TPipe } from './i18n.service';

@Component({
  selector: 'z-change-preview',
  standalone: true,
  imports: [CommonModule, FormsModule, TPipe],
  template: `
<div class="cp-back" (click)="close.emit()">
  <div class="cp-box" role="dialog" [attr.aria-label]="'Check the change' | t" (click)="$event.stopPropagation()" data-cp>
    <header><h2>{{ 'Check the change' | t }}</h2><button type="button" class="cp-x" (click)="close.emit()" aria-label="Close">×</button></header>
    <div class="cp-body">
      <p class="cp-lead" data-cp-detail>{{ detail }}</p>
      <ng-container *ngIf="leave">
        <fieldset class="cp-q" data-cp-modes><legend>{{ p.question?.title }}</legend>
          <label *ngFor="let c of p.question?.choices" class="cp-c" [attr.data-cp-mode]="c.value">
            <input type="radio" name="cpm" [value]="c.value" [(ngModel)]="mode"> <b>{{ c.label }}</b><small>{{ c.detail }}</small></label>
        </fieldset>
        <div class="cp-scroll"><table class="cp-t" data-cp-rows>
          <thead><tr><th>{{ 'Employee' | t }}</th><th>{{ 'Leave type' | t }}</th><th class="n">{{ 'Days a year' | t }}</th><th class="n">{{ 'Balance on' | t }} {{ dmy(p.date) }}</th>
            <th class="n">{{ 'Adjustment' | t }}</th><th class="n">{{ 'Year end now' | t }}</th><th class="n">{{ 'Year end with the change' | t }}</th></tr></thead>
          <tbody><tr *ngFor="let r of p.rows" [attr.data-cp-row]="r.code + '-' + r.leave_type_id">
            <td>{{ r.code }} {{ r.employee }}</td><td>{{ r.leave_type }}</td><td class="n">{{ num(r.days_before) }} → {{ num(r.days_after) }}</td>
            <td class="n">{{ num(r.balance) }}</td><td class="n" [class.chg]="r.adjust?.[mode]">{{ sign(r.adjust?.[mode]) }}</td>
            <td class="n">{{ num(r.year_end_now) }}</td><td class="n"><b>{{ num(r.year_end_new?.[mode]) }}</b></td></tr></tbody>
        </table></div>
      </ng-container>
      <ng-container *ngIf="!leave">
        <label class="cp-day">{{ 'The change starts on' | t }}
          <input type="date" [(ngModel)]="day" [min]="p.earliest || null" data-cp-day></label>
        <small class="cp-note" *ngIf="p.earliest">{{ 'Paid up to the day before' | t }} {{ dmy(p.earliest) }} – {{ 'the change can start from that day.' | t }}</small>
        <small class="cp-note">{{ 'Items added start on the day; items ended are paid up to the day before. A month with the day inside it is shared by days.' | t }}</small>
        <div class="cp-scroll"><table class="cp-t" data-cp-rows>
          <thead><tr><th>{{ 'Employee' | t }}</th><th>{{ 'Items added' | t }}</th><th>{{ 'Items ended' | t }}</th><th class="n">{{ 'Gross now' | t }}</th><th class="n">{{ 'Gross with the change' | t }}</th></tr></thead>
          <tbody><tr *ngFor="let r of p.rows" [attr.data-cp-row]="r.code">
            <td>{{ r.code }} {{ r.employee }}</td>
            <td><span *ngFor="let a of r.added" class="cp-chip add">{{ a.component }} {{ money(a.amount) }}</span></td>
            <td><span *ngFor="let a of r.ended" class="cp-chip end">{{ a.component }} {{ money(a.amount) }}</span></td>
            <td class="n">{{ money(r.gross_before) }}</td><td class="n"><b>{{ money(r.gross_after) }}</b></td></tr></tbody>
        </table></div>
      </ng-container>
    </div>
    <footer>
      <button type="button" class="cp-btn" (click)="close.emit()" data-cp-cancel>{{ 'Cancel' | t }}</button>
      <button type="button" class="cp-btn primary" (click)="go()" [disabled]="leave ? !mode : !day" data-cp-go>{{ 'Save with this answer' | t }}</button>
    </footer>
  </div>
</div>`,
  styles: [`
.cp-back{position:fixed;inset:0;background:rgba(20,22,35,.45);z-index:1060;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto}
.cp-box{background:#fff;border-radius:14px;width:min(1000px,100%);box-shadow:0 20px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;max-height:calc(100vh - 80px)}
.cp-box header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid #e4e7ec}
.cp-box header h2{margin:0;font-size:18px}.cp-x{border:0;background:none;font-size:22px;color:#667085;cursor:pointer}
.cp-body{padding:14px 20px;overflow:auto}.cp-lead{color:#344054;font-size:13px;margin:0 0 10px}
.cp-q{border:1px solid #e4e7ec;border-radius:10px;padding:8px 12px;margin:0 0 12px}.cp-q legend{font-weight:600;font-size:13px;padding:0 4px}
.cp-c{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;align-items:start;padding:5px 0;font-size:13px;cursor:pointer}
.cp-c small{grid-column:2;color:#667085;font-size:12px}
.cp-scroll{overflow:auto;max-height:46vh;border:1px solid #e4e7ec;border-radius:10px}
.cp-t{width:100%;border-collapse:collapse;font-size:12.5px}.cp-t th{background:#f9fafb;text-align:left;padding:7px 9px;position:sticky;top:0;font-weight:600}
.cp-t td{padding:6px 9px;border-top:1px solid #f0f1f4;vertical-align:top}.cp-t .n{text-align:right;white-space:nowrap}.cp-t td.chg{color:#1d4ed8;font-weight:600}
.cp-day{display:flex;gap:8px;align-items:center;font-size:13px;font-weight:600;margin:0 0 4px}.cp-day input{padding:5px 8px;border:1px solid #d0d5dd;border-radius:8px}
.cp-note{display:block;color:#667085;font-size:12px;margin:0 0 6px}
.cp-chip{display:inline-block;border-radius:999px;padding:1px 8px;margin:1px 3px 1px 0;font-size:11.5px}.cp-chip.add{background:#ecfdf3;color:#067647}.cp-chip.end{background:#fef3f2;color:#b42318}
.cp-box footer{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid #e4e7ec}
.cp-btn{border:1px solid #d0d5dd;background:#fff;border-radius:8px;padding:7px 14px;font-size:13px;cursor:pointer}.cp-btn.primary{background:#2f2a6b;border-color:#2f2a6b;color:#fff}
.cp-btn:disabled{opacity:.5;cursor:default}
`],
})
export class ZChangePreviewComponent implements OnChanges {
  @Input() p: any = null;          // the preview
  @Input() detail = '';            // the message of the refusal
  @Output() answer = new EventEmitter<any>();
  @Output() close = new EventEmitter<void>();
  mode = ''; day = '';
  get leave(): boolean { return !!this.p?.question; }
  ngOnChanges(): void { if (!this.mode) { this.mode = ''; } this.day = this.p?.apply_from || ''; }
  go(): void {
    if (this.leave) { this.answer.emit({ leave_mode: this.mode, preview_token: this.p.tokens?.[this.mode] }); }
    else { this.answer.emit({ apply_from: this.day, preview_token: this.day === this.p.apply_from ? this.p.token : '' }); }
  }
  num(x: any): string { return x === null || x === undefined ? '0' : String(Math.round(Number(x) * 100) / 100); }
  sign(x: any): string { const n = Number(x || 0); return n ? (n > 0 ? '+' : '') + this.num(n) : '–'; }
  money(x: any): string { const n = Number(x); return isFinite(n) ? n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '–'; }
  dmy(d: string): string { return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : ''; }
}

/** a save refused with the preview → {preview, detail}; else null */
export function previewOf(e: any): { preview: any; detail: string } | null {
  const er = e?.error;
  return er && er.code === 'preview_needed' && er.preview ? { preview: er.preview, detail: er.detail || '' } : null;
}
