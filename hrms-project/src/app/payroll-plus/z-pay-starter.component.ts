// v1.80.1 (#205) Load defaults – the payroll setup a company starts with, as a checklist the user edits before anything is made.
/**
 * Opened from Payroll › Setup › Payroll rules and Salary templates ("Load defaults").
 *   GET  /payroll-plus/extras/api/starter/   {categories, rules, components, templates, kinds} – ticked unless there already
 *   POST /payroll-plus/extras/api/starter/   the same lists, edited → {added:[…], kept:[…]}
 * Payroll rules: categories, cut-off day, pay day, pay in the next month. Components: tick, rename. Templates: tick, rename,
 * each line's default (amount / % of Basic / % of the total / balance) and value; "Add a copy" adds another template like it.
 */
import { ChangeDetectorRef, Component, EventEmitter, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { TPipe } from '../shared-ui/i18n.service';

@Component({
  selector: 'z-pay-starter',
  standalone: true,
  imports: [CommonModule, FormsModule, TPipe],
  template: `
<div class="ps-back" (click)="close.emit(false)">
  <div class="ps-box" role="dialog" aria-label="Load defaults" (click)="$event.stopPropagation()" data-ps>
    <header><h2>{{ 'Load defaults' | t }}</h2><button type="button" class="ps-x" (click)="close.emit(false)" aria-label="Close">×</button></header>
    <div class="ps-body">
      <p class="ps-lead">{{ 'Tick what you need and change the names, dates and amounts – nothing is made until you press Load. What is there already is kept as it is.' | t }}</p>
      <p *ngIf="loading">{{ 'Loading…' | t }}</p>
      <ng-container *ngIf="d">
        <h3>{{ 'Payroll rules' | t }}</h3>
        <div class="ps-item" *ngFor="let r of d.rules" [class.off]="r.exists" [attr.data-ps-rule]="r.key">
          <label class="ps-chk"><input type="checkbox" [(ngModel)]="r.checked" [disabled]="r.exists"> <b>{{ r.title }}</b></label>
          <small class="ps-note" *ngIf="r.note">{{ r.note }}</small>
          <div class="ps-grid" *ngIf="!r.exists">
            <label>{{ 'Leave and overtime up to day' | t }}<input type="number" min="1" max="31" [(ngModel)]="r.cut_off" data-ps-cut></label>
            <label>{{ 'Pay day' | t }}<input type="number" min="1" max="31" [(ngModel)]="r.payday" data-ps-pay></label>
            <label>{{ 'Paid in' | t }}<select [(ngModel)]="r.next_month"><option [ngValue]="false">{{ 'the same month' | t }}</option><option [ngValue]="true">{{ 'the next month' | t }}</option></select></label>
            <label class="wide">{{ 'For the employee categories' | t }}
              <span class="ps-cats"><label *ngFor="let c of d.categories" class="ps-cat"><input type="checkbox" [checked]="r.categories.includes(c.id)" (change)="toggleCat(r, c.id)"> {{ c.name }}</label></span></label>
          </div>
          <small class="ps-hint" *ngIf="!r.exists">{{ 'Salary and WPS cover the whole month; leave and overtime after the cut-off day go to the next month.' | t }}</small>
        </div>

        <h3>{{ 'Salary components' | t }}</h3>
        <div class="ps-comps">
          <label class="ps-comp" *ngFor="let c of d.components" [class.off]="c.exists" [attr.data-ps-comp]="c.key">
            <input type="checkbox" [(ngModel)]="c.checked" [disabled]="c.exists">
            <span><input class="ps-name" [(ngModel)]="c.name" [disabled]="c.exists" [attr.aria-label]="'Name' | t"> <small>{{ c.code }} · {{ (c.type === 'deduction' ? 'deduction' : 'addition') | t }}{{ c.formula ? ' · ' + c.formula : '' }}</small>
              <small class="ps-note" *ngIf="c.note">{{ c.note }}</small></span>
          </label>
        </div>

        <h3>{{ 'Salary templates' | t }}</h3>
        <div class="ps-item" *ngFor="let t of d.templates; let i = index" [class.off]="t.exists" [attr.data-ps-tpl]="i">
          <label class="ps-chk"><input type="checkbox" [(ngModel)]="t.checked" [disabled]="t.exists && !t.copy">
            <input class="ps-name big" [(ngModel)]="t.name" (ngModelChange)="t.exists = false" [attr.aria-label]="'Template name' | t" data-ps-tname></label>
          <small class="ps-note" *ngIf="t.exists">{{ t.note }} {{ 'Give it another name to add it anyway.' | t }}</small>
          <table class="ps-tbl" *ngIf="!t.exists">
            <tr *ngFor="let l of t.lines"><td>{{ compName(l.component) }}</td>
              <td><select [(ngModel)]="l.kind"><option *ngFor="let k of d.kinds" [value]="k.value">{{ k.label }}</option></select></td>
              <td><input type="number" min="0" [(ngModel)]="l.value" *ngIf="l.kind && l.kind !== 'balance'" [attr.aria-label]="'Value' | t"></td></tr>
          </table>
          <button type="button" class="ps-link" (click)="copy(t)" data-ps-copy>+ {{ 'Add a copy of this template' | t }}</button>
        </div>
      </ng-container>
      <p class="ps-err" *ngIf="err" role="alert">{{ err }}</p>
      <div class="ps-done" *ngIf="done" data-ps-done>
        <b>{{ 'Added' | t }}</b><ul><li *ngFor="let a of done.added">{{ a }}</li><li *ngIf="!done.added.length">{{ 'Nothing – everything was there already.' | t }}</li></ul>
        <ng-container *ngIf="done.kept.length"><b>{{ 'Kept' | t }}</b><ul><li *ngFor="let k of done.kept">{{ k }}</li></ul></ng-container>
      </div>
    </div>
    <footer>
      <button type="button" class="ps-btn" (click)="close.emit(!!done)">{{ (done ? 'Close' : 'Cancel') | t }}</button>
      <button type="button" class="ps-btn p" *ngIf="!done" [disabled]="busy || !d" (click)="load()" data-ps-load>{{ (busy ? 'Loading…' : 'Load') | t }}</button>
    </footer>
  </div>
</div>`,
  styles: [`
.ps-back{position:fixed;inset:0;background:rgba(20,22,35,.45);z-index:1050;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow:auto}
.ps-box{background:#fff;border-radius:14px;width:min(920px,100%);box-shadow:0 20px 60px rgba(0,0,0,.25);display:flex;flex-direction:column;max-height:calc(100vh - 80px)}
.ps-box header{display:flex;justify-content:space-between;align-items:center;padding:16px 20px;border-bottom:1px solid #e4e7ec}
.ps-box header h2{margin:0;font-size:18px}.ps-x{border:0;background:none;font-size:22px;color:#667085}
.ps-body{padding:14px 20px;overflow:auto}.ps-lead{color:#667085;font-size:13px;margin:0 0 6px}
.ps-body h3{font-size:14px;margin:16px 0 8px;color:#1b1640}
.ps-item{border:1px solid #e4e7ec;border-radius:10px;padding:10px 12px;margin-bottom:8px}.ps-item.off{background:#f7f8fb}
.ps-chk{display:flex;align-items:center;gap:8px;margin:0}
.ps-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px 12px;margin-top:8px}
.ps-grid label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:#667085;margin:0}.ps-grid label.wide{grid-column:1/-1}
.ps-grid input,.ps-grid select{height:32px;border:1px solid #dcdfea;border-radius:8px;padding:0 8px}
.ps-cats{display:flex;flex-wrap:wrap;gap:6px 14px}.ps-cat{display:inline-flex;gap:5px;align-items:center;color:#1f2433;font-size:12.5px;margin:0}
.ps-comps{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px}
.ps-comp{display:flex;gap:8px;align-items:flex-start;border:1px solid #e4e7ec;border-radius:10px;padding:8px 10px;margin:0}.ps-comp.off{background:#f7f8fb}
.ps-comp small{display:block;color:#667085;font-size:11.5px;word-break:break-word}
.ps-name{border:1px solid #dcdfea;border-radius:6px;padding:2px 6px;width:100%;font-size:13px}.ps-name.big{font-weight:600;max-width:320px}
.ps-note{color:#9a5b00;font-size:12px}.ps-hint{color:#667085;font-size:11.5px;display:block;margin-top:6px}
.ps-tbl{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}.ps-tbl td{padding:4px 6px;border-bottom:1px solid #f0f1f5}
.ps-tbl select,.ps-tbl input{height:30px;border:1px solid #dcdfea;border-radius:7px;padding:0 6px}.ps-tbl input{width:100px}
.ps-link{border:0;background:none;color:#5b4ce0;font-weight:600;font-size:12.5px;padding:6px 0 0}
.ps-err{color:#b42318;margin-top:10px}.ps-done{background:#e8f6ef;color:#12805c;border-radius:10px;padding:10px 14px;margin-top:10px}
.ps-done ul{margin:4px 0 8px;padding-left:18px;color:#1f2433}
.ps-box footer{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px;border-top:1px solid #e4e7ec}
.ps-btn{border-radius:8px;padding:8px 14px;font-weight:600;border:1px solid #e4e7ec;background:#fff}.ps-btn.p{background:#5b4ce0;border-color:#5b4ce0;color:#fff}
.ps-btn:disabled{opacity:.55}
`],
})
export class ZPayStarterComponent implements OnInit {
  @Output() close = new EventEmitter<boolean>();
  d: any = null; loading = true; busy = false; err = ''; done: any = null;
  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}
  private u(p: string): string {
    const s = encodeURIComponent(localStorage.getItem('selectedSchema') || '');
    return `${environment.apiBaseUrl}${p}${p.includes('?') ? '&' : '?'}schema=${s}`;
  }
  async ngOnInit(): Promise<void> {
    try { this.d = await firstValueFrom(this.http.get<any>(this.u('/payroll-plus/extras/api/starter/'))); }
    catch (e: any) { this.err = httpErrorText(e) || 'The defaults could not be loaded.'; }
    this.loading = false; this.cd.detectChanges();
  }
  compName(k: string): string { return (this.d?.components || []).find((c: any) => c.key === k)?.name || k; }
  toggleCat(r: any, id: number): void { r.categories = r.categories.includes(id) ? r.categories.filter((x: number) => x !== id) : [...r.categories, id]; }
  copy(t: any): void {
    const c = JSON.parse(JSON.stringify(t));
    c.name = `${t.name} (copy)`; c.exists = false; c.checked = true; c.copy = true; c.note = '';
    this.d.templates.splice(this.d.templates.indexOf(t) + 1, 0, c); this.cd.detectChanges();
  }
  async load(): Promise<void> {
    this.busy = true; this.err = ''; this.cd.detectChanges();
    try { this.done = await firstValueFrom(this.http.post<any>(this.u('/payroll-plus/extras/api/starter/'), this.d)); }
    catch (e: any) { this.err = e?.error?.detail || httpErrorText(e) || 'The defaults could not be loaded.'; }
    this.busy = false; this.cd.detectChanges();
  }
}
