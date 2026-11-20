/**
 * v1.75.1 – Live progress of a payroll calculation: "Calculating 500 of 5,000 employees".
 * The calculation of a large run runs in the background (server: PayrollPlus/run_background.py); this box reads
 * payroll-plus/api/run-progress/?token= every 1.5 s and tells its page when the calculation has ended.
 * Counts only (no percentage) – the bar shows how far it is.
 */
import { ChangeDetectorRef, Component, EventEmitter, Input, OnChanges, OnDestroy, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TPipe } from '../shared-ui/i18n.service';
import { apiUrl } from './pay162';

/** a token for X-Zeo-Progress */
export function progressToken(): string {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

@Component({
  selector: 'py-progress',
  standalone: true,
  imports: [CommonModule, TPipe],
  styles: [`
    :host { display: block; }
    .pp { border: 1px solid #dcd8ff; background: #f8f7ff; border-radius: 10px; padding: 14px 16px; margin: 0 0 14px; }
    .pp.failed { border-color: #f3c3c3; background: #fff8f7; }
    .pp.done { border-color: #b7ebc9; background: #f3fcf6; }
    .pp-top { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
    .pp-count { font-size: 16px; font-weight: 600; color: #1d2033; font-variant-numeric: tabular-nums; }
    .pp-count b { font-size: 20px; color: #3b30d9; }
    .pp.done .pp-count b { color: #1f7a4d; }
    .pp-side { font-size: 12.5px; color: #4b5064; font-variant-numeric: tabular-nums; }
    .pp-bar { height: 8px; border-radius: 4px; background: #e6e3ff; margin: 10px 0 8px; overflow: hidden; }
    .pp-bar i { display: block; height: 100%; border-radius: 4px; background: #5b4ff5; transition: width .6s ease; }
    .pp.done .pp-bar i { background: #1f9d5c; }
    .pp.failed .pp-bar i { background: #d14343; }
    .pp-bar.wait i { width: 30% !important; animation: ppwait 1.4s ease-in-out infinite alternate; }
    @keyframes ppwait { from { margin-left: 0; } to { margin-left: 70%; } }
    @media (prefers-reduced-motion: reduce) { .pp-bar i { transition: none; } .pp-bar.wait i { animation: none; } }
    .pp-now { font-size: 12.5px; color: #6b7185; min-height: 17px; }
    .pp-msg { font-size: 13px; color: #b42318; margin-top: 6px; }
    .pp-note { font-size: 12px; color: #6b7185; margin-top: 6px; }
  `],
  template: `
<div class="pp" *ngIf="p" [class.done]="p.status === 'done'" [class.failed]="p.status === 'failed' || p.status === 'stalled'"
     role="status" aria-live="polite" data-py-progress [attr.data-status]="p.status" [attr.data-done]="p.done" [attr.data-total]="p.total">
  <div class="pp-top">
    <div class="pp-count" data-py-progress-count>
      <ng-container [ngSwitch]="p.status">
        <span *ngSwitchCase="'queued'">{{ 'Waiting to start' | t }} – {{ p.total | number }} {{ 'employees' | t }}</span>
        <span *ngSwitchCase="'preparing'">{{ 'Getting ready' | t }} – {{ p.total | number }} {{ 'employees' | t }}</span>
        <span *ngSwitchCase="'finishing'">{{ 'Finishing' | t }} – <b>{{ p.done | number }}</b> {{ 'of' | t }} {{ p.total | number }} {{ 'employees' | t }}</span>
        <span *ngSwitchCase="'done'">{{ 'Calculated' | t }} <b>{{ p.total | number }}</b> {{ 'of' | t }} {{ p.total | number }} {{ 'employees' | t }}</span>
        <span *ngSwitchCase="'failed'">{{ 'Stopped at' | t }} <b>{{ p.done | number }}</b> {{ 'of' | t }} {{ p.total | number }} {{ 'employees' | t }}</span>
        <span *ngSwitchCase="'stalled'">{{ 'No progress at' | t }} <b>{{ p.done | number }}</b> {{ 'of' | t }} {{ p.total | number }} {{ 'employees' | t }}</span>
        <span *ngSwitchDefault>{{ 'Calculating' | t }} <b>{{ p.done | number }}</b> {{ 'of' | t }} {{ p.total | number }} {{ 'employees' | t }}</span>
      </ng-container>
    </div>
    <div class="pp-side">
      <span *ngIf="p.per_minute">{{ p.per_minute | number }} {{ 'a minute' | t }}</span>
      <span *ngIf="p.eta_s"> · {{ 'about' | t }} {{ dur(p.eta_s) }} {{ 'left' | t }}</span>
      <span *ngIf="p.status === 'done' && p.elapsed_s"> {{ 'in' | t }} {{ dur(p.elapsed_s) }}</span>
    </div>
  </div>
  <div class="pp-bar" [class.wait]="p.status === 'queued' || p.status === 'preparing'"><i [style.width.%]="bar()"></i></div>
  <div class="pp-now" *ngIf="p.current && p.status === 'running'">{{ 'Now' | t }}: {{ p.current }}</div>
  <div class="pp-msg" *ngIf="p.message">{{ p.message }}</div>
  <div class="pp-note" *ngIf="!isEnded()">{{ 'You can leave this page – the calculation goes on and you get a notice when it is finished.' | t }}</div>
</div>`,
})
export class PayProgressComponent implements OnChanges, OnDestroy {
  @Input() token = '';
  @Output() ended = new EventEmitter<any>();
  p: any = null;
  private timer: any = null;
  private stopped = false;

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}

  ngOnChanges(): void {
    this.clear();
    this.p = null; this.stopped = false; this.ended_flag = false;
    if (this.token) { this.poll(); }
  }
  ngOnDestroy(): void { this.stopped = true; this.clear(); }
  private clear(): void { if (this.timer) { clearTimeout(this.timer); this.timer = null; } }

  private ended_flag = false;
  isEnded(): boolean { return !!this.p && ['done', 'failed', 'stalled'].includes(this.p.status); }

  bar(): number {
    if (!this.p || !this.p.total) { return 0; }
    return this.p.status === 'done' ? 100 : Math.min(100, (this.p.done * 100) / this.p.total);
  }
  dur(s: number): string {
    s = Math.max(0, Math.round(s || 0));
    if (s < 60) { return `${s} s`; }
    const m = Math.floor(s / 60); const r = s % 60;
    if (m < 60) { return r ? `${m} min ${r} s` : `${m} min`; }
    return `${Math.floor(m / 60)} h ${m % 60} min`;
  }

  private async poll(): Promise<void> {
    if (this.stopped || !this.token) { return; }
    try {
      const d: any = await firstValueFrom(this.http.get(apiUrl('payroll-plus/api/run-progress/', `&token=${encodeURIComponent(this.token)}`)));
      if (d && d.status !== 'unknown') { this.p = d; }
    } catch { /* the next poll tries again */ }
    this.cd.markForCheck();
    if (this.isEnded()) {
      if (!this.ended_flag) { this.ended_flag = true; this.ended.emit(this.p); }
      return;
    }
    this.timer = setTimeout(() => this.poll(), 1500);
  }
}
