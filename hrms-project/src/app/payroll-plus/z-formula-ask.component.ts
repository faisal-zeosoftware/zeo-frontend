/**
 * v1.80.1 (#211) Ask ZEO in the formula writer – works offline (no AI connection).
 *
 *   GET  payroll-plus/api/formula-ask/?code=     {names:[{name,label,group}], ready:[{title,formula,words,detail}], units}
 *   POST payroll-plus/api/formula-ask/           {parts:[{sign,value,unit,of,times}], round, code} → {formula, words, problems}
 *                                                {text, code, name, choices} → {formula, words, fixed, unsure, unknown, problems, ok}
 *   POST payroll/api/salarycomponent/check-formula/  {formula, code, name, employee} → the value for the test employee
 *
 * Three tabs: Build a sentence ("HRA amount is [25] [% of] [Basic]"), Type in words (spelling corrected, unsure words asked),
 * Ready formulas. "Use this formula" emits the formula; the writer puts it in its formula box.
 */
import { ChangeDetectorRef, Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from '../shared-ui/z-record.service';

interface Part { sign: '+' | '-'; value: string; unit: string; of: string; times: string; }

@Component({
  selector: 'z-formula-ask',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
<div class="za" data-fa>
  <div class="za-h"><b>✦ Ask ZEO</b><span class="za-badge">Works offline</span></div>
  <div class="za-tabs" role="tablist">
    <button type="button" role="tab" [class.on]="tab === 'build'" (click)="tab = 'build'" data-fa-tab="build">Build a sentence</button>
    <button type="button" role="tab" [class.on]="tab === 'words'" (click)="tab = 'words'" data-fa-tab="words">Type in words</button>
    <button type="button" role="tab" [class.on]="tab === 'ready'" (click)="tab = 'ready'" data-fa-tab="ready">Ready formulas</button>
  </div>

  <!-- build a sentence -->
  <ng-container *ngIf="tab === 'build'">
    <div class="za-part" *ngFor="let p of parts; let i = index" [attr.data-fa-part]="i">
      <div class="za-pl">Part {{ i + 1 }}<button type="button" class="za-x" *ngIf="i > 0" (click)="parts.splice(i, 1); rebuild()" aria-label="Remove part">×</button></div>
      <div class="za-sent">
        <ng-container *ngIf="i === 0"><span class="za-chip">{{ name || code || 'This component' }}</span> amount is</ng-container>
        <select *ngIf="i > 0" class="za-sel sm" [(ngModel)]="p.sign" (ngModelChange)="rebuild()" aria-label="Plus or minus"><option value="+">plus</option><option value="-">minus</option></select>
        <input *ngIf="p.unit !== 'name'" class="za-num" [(ngModel)]="p.value" (ngModelChange)="rebuild()" inputmode="decimal" aria-label="Number" data-fa-num>
        <select class="za-sel" [(ngModel)]="p.unit" (ngModelChange)="rebuild()" aria-label="How" data-fa-unit>
          <option value="pct">% of</option><option value="div">÷ (divided by) – of</option><option value="mul">× (times) – of</option>
          <option value="fixed">fixed amount</option><option value="name">the value of</option></select>
        <ng-container *ngIf="p.unit !== 'fixed'">
          <select class="za-sel" [(ngModel)]="p.of" (ngModelChange)="rebuild()" aria-label="Of what" data-fa-of>
            <option value="">choose…</option>
            <optgroup *ngFor="let g of groups" [label]="g.group"><option *ngFor="let n of g.items" [value]="n.name">{{ n.label }}</option></optgroup>
          </select>
        </ng-container>
        <span>×</span>
        <select class="za-sel" [(ngModel)]="p.times" (ngModelChange)="rebuild()" aria-label="Times" data-fa-times>
          <option value="">(nothing more)</option>
          <optgroup *ngFor="let g of groups" [label]="g.group"><option *ngFor="let n of g.items" [value]="n.name">{{ n.label }}</option></optgroup>
        </select>
      </div>
    </div>
    <div class="za-add">
      <button type="button" class="za-link" (click)="addPart('+')" data-fa-add>+ Add a part (plus)</button>
      <button type="button" class="za-link" (click)="addPart('-')">− Add a part (minus)</button>
      <label class="za-round"><input type="checkbox" [(ngModel)]="doRound" (ngModelChange)="rebuild()"> Round to
        <input class="za-num sm" [(ngModel)]="roundTo" (ngModelChange)="rebuild()" [disabled]="!doRound" aria-label="Decimals"> decimals</label>
    </div>
  </ng-container>

  <!-- type in words -->
  <ng-container *ngIf="tab === 'words'">
    <label class="za-lbl" for="za-text">Write what the component should do – English or Arabic</label>
    <textarea id="za-text" class="za-in" rows="2" [(ngModel)]="text" placeholder="e.g. deduct unpaid leave at basic divided by 30" data-fa-text></textarea>
    <div class="za-row"><button type="button" class="za-btn p" [disabled]="busy || !text.trim()" (click)="understand()" data-fa-go>{{ busy ? 'Reading…' : 'Understand' }}</button></div>
    <div class="za-fix" *ngIf="res?.fixed?.length"><span class="za-fixc" *ngFor="let f of res.fixed">{{ f.from }} → {{ f.to }} ✓</span></div>
    <div class="za-ask" *ngFor="let u of res?.unsure || []" data-fa-unsure>Not sure about “<b>{{ u.word }}</b>”. Did you mean
      <button type="button" class="za-b" *ngFor="let o of u.options" (click)="choose(u.word, o)">{{ o }}</button></div>
  </ng-container>

  <!-- ready formulas -->
  <ng-container *ngIf="tab === 'ready'">
    <div class="za-ready" *ngFor="let r of ready" data-fa-ready>
      <div><b>{{ r.title }}</b><small>{{ r.detail }}</small><code>{{ r.formula }}</code></div>
      <button type="button" class="za-btn" (click)="pick(r)">Choose</button>
    </div>
  </ng-container>

  <!-- the result -->
  <ng-container *ngIf="tab !== 'ready' || res">
    <label class="za-lbl">Formula it makes</label>
    <div class="za-fx" data-fa-formula>{{ res?.formula || '–' }}</div>
    <div class="za-words" *ngIf="res?.words" data-fa-words>In words: <b>{{ res.words }}</b></div>
    <div class="za-prob" *ngFor="let p of res?.problems || []">{{ p }}</div>
    <div class="za-test" *ngIf="employees?.length">
      <span>Test on</span>
      <select class="za-sel" [(ngModel)]="emp" (ngModelChange)="test()" aria-label="Test employee" data-fa-emp>
        <option [ngValue]="null">choose an employee…</option>
        <option *ngFor="let e of employees" [ngValue]="e.id">{{ e.emp_first_name }} {{ e.emp_last_name || '' }} ({{ e.emp_code }})</option></select>
      <b class="za-val" data-fa-val>{{ value }}</b>
    </div>
    <div class="za-foot">
      <button type="button" class="za-btn p" [disabled]="!res?.formula || (res?.problems?.length || 0) > 0" (click)="use.emit(res.formula)" data-fa-use>Use this formula</button>
    </div>
  </ng-container>
</div>`,
  styles: [`
.za { border: 1px solid #e4e7ec; border-radius: 12px; background: #fbfbfe; padding: 14px 16px; margin-top: 12px; font-size: 13.5px; color: #1f2433; }
.za-h { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; } .za-h b { font-size: 15px; }
.za-badge { font-size: 11.5px; background: #e8f6ef; color: #12805c; border-radius: 20px; padding: 3px 9px; font-weight: 600; }
.za-tabs { display: flex; gap: 4px; border-bottom: 1px solid #e4e7ec; margin-bottom: 12px; flex-wrap: wrap; }
.za-tabs button { background: none; border: 0; border-bottom: 2px solid transparent; padding: 8px 12px; color: #667085; font-size: 13px; }
.za-tabs button.on { color: #5b4ce0; border-color: #5b4ce0; font-weight: 600; }
.za-part { margin-bottom: 8px; } .za-pl { font-size: 12px; color: #667085; display: flex; gap: 8px; align-items: center; }
.za-sent { background: #fff; border: 1px solid #e4e7ec; border-radius: 10px; padding: 10px 12px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; line-height: 2; }
.za-chip { background: #eef0ff; border: 1px solid #d6d9ff; border-radius: 8px; padding: 2px 10px; font-weight: 600; color: #3730a3; }
.za-sel { border: 1px solid #d6d9ff; background: #eef0ff; color: #3730a3; font-weight: 600; border-radius: 8px; padding: 3px 6px; max-width: 220px; }
.za-sel.sm { max-width: 90px; }
.za-num { width: 64px; text-align: center; border: 1px solid #cfd4dc; border-radius: 8px; padding: 3px 6px; font-weight: 600; } .za-num.sm { width: 44px; }
.za-add { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; margin: 6px 0 12px; }
.za-link { background: none; border: 0; color: #5b4ce0; font-weight: 600; padding: 0; font-size: 13px; }
.za-round { display: flex; align-items: center; gap: 6px; margin: 0; font-size: 13px; }
.za-x { background: none; border: 0; color: #b42318; font-size: 15px; padding: 0 4px; }
.za-lbl { font-size: 12.5px; color: #667085; display: block; margin: 8px 0 4px; }
.za-in { width: 100%; border: 1px solid #cfd4dc; border-radius: 10px; padding: 10px; font-size: 14px; }
.za-row { margin: 8px 0; } .za-fix { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0; }
.za-fixc { background: #e8f6ef; color: #12805c; border-radius: 20px; padding: 3px 10px; font-size: 12.5px; font-weight: 600; }
.za-ask { background: #fff6e5; color: #b54708; border-radius: 10px; padding: 8px 12px; margin: 8px 0; }
.za-b { border: 1px solid #f5c26b; background: #fff; border-radius: 7px; padding: 2px 10px; margin-left: 6px; color: #92400e; font-weight: 600; }
.za-ready { display: flex; justify-content: space-between; gap: 12px; align-items: center; background: #fff; border: 1px solid #e4e7ec; border-radius: 10px; padding: 8px 12px; margin-bottom: 6px; }
.za-ready small { display: block; color: #667085; } .za-ready code { display: block; color: #3730a3; font-size: 12px; }
.za-fx { background: #14162a; color: #e6e8ff; border-radius: 10px; padding: 10px 12px; font: 13.5px ui-monospace, Menlo, monospace; word-break: break-word; }
.za-words { margin: 8px 0 4px; } .za-words b { color: #5c1e81; }
.za-prob { color: #b42318; font-size: 12.5px; margin-top: 4px; }
.za-test { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; background: #fff; border: 1px solid #e4e7ec; border-radius: 10px; padding: 8px 12px; margin-top: 10px; }
.za-val { margin-left: auto; color: #12805c; font-size: 15px; }
.za-foot { display: flex; justify-content: flex-end; margin-top: 12px; }
.za-btn { border-radius: 8px; padding: 7px 12px; font-size: 13px; font-weight: 600; border: 1px solid #e4e7ec; background: #fff; }
.za-btn.p { background: #5b4ce0; border-color: #5b4ce0; color: #fff; } .za-btn:disabled { opacity: .5; }
`],
})
export class ZFormulaAskComponent implements OnInit {
  @Input() code = '';
  @Input() name = '';
  @Input() employees: any[] = [];
  @Output() use = new EventEmitter<string>();
  tab: 'build' | 'words' | 'ready' = 'build';
  parts: Part[] = [{ sign: '+', value: '25', unit: 'pct', of: 'basic_salary', times: '' }];
  doRound = false; roundTo = '2';
  text = ''; choices: Record<string, string> = {};
  groups: { group: string; items: any[] }[] = []; ready: any[] = [];
  res: any = null; emp: number | null = null; value = ''; busy = false;
  private http = inject(HttpClient); private rec = inject(ZRecordService); private cd = inject(ChangeDetectorRef);
  private timer: any = null;
  private url(p: string, q = ''): string { return `${this.rec.api}/${p}?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}${q}`; }

  async ngOnInit(): Promise<void> {
    try {
      const d: any = await firstValueFrom(this.http.get(this.url('payroll-plus/api/formula-ask/', `&code=${encodeURIComponent(this.code || '')}`)));
      const m = new Map<string, any[]>();
      for (const n of d?.names || []) { if (!m.has(n.group)) { m.set(n.group, []); } m.get(n.group)!.push(n); }
      this.groups = [...m.entries()].map(([group, items]) => ({ group, items }));
      this.ready = d?.ready || [];
    } catch { this.groups = []; }
    this.rebuild(); this.cd.detectChanges();
  }

  addPart(sign: '+' | '-'): void { this.parts.push({ sign, value: '', unit: 'fixed', of: '', times: '' }); this.rebuild(); }

  rebuild(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(async () => {
      try {
        this.res = await firstValueFrom(this.http.post<any>(this.url('payroll-plus/api/formula-ask/'),
          { parts: this.parts, round: this.doRound ? this.roundTo : null, code: this.code }));
      } catch (e: any) { this.res = { formula: '', problems: [e?.error?.detail || 'ZEO could not build the formula.'] }; }
      this.test(); this.cd.detectChanges();
    }, 250);
  }

  async understand(): Promise<void> {
    this.busy = true; this.cd.detectChanges();
    try {
      this.res = await firstValueFrom(this.http.post<any>(this.url('payroll-plus/api/formula-ask/'),
        { text: this.text, code: this.code, name: this.name, choices: this.choices }));
    } catch (e: any) { this.res = { formula: '', problems: [e?.error?.detail || 'ZEO could not read the sentence.'] }; }
    this.busy = false; this.test(); this.cd.detectChanges();
  }
  choose(word: string, option: string): void { this.choices[word] = option; this.understand(); }
  pick(r: any): void { this.res = { formula: r.formula, words: r.words, problems: [] }; this.test(); }

  async test(): Promise<void> {
    this.value = '';
    if (!this.emp || !this.res?.formula || this.res?.problems?.length) { this.cd.detectChanges(); return; }
    try {
      const d: any = await firstValueFrom(this.http.post(this.url('payroll/api/salarycomponent/check-formula/'),
        { formula: this.res.formula, code: this.code, name: this.name, employee: this.emp }));
      this.value = d?.error ? d.error : (d?.value ?? '');
    } catch { this.value = ''; }
    this.cd.detectChanges();
  }
}
