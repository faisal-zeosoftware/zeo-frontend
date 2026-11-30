/** v1.99.0 ZEO POS – the drive-through lane screen for the staff: each car with its order, where it is (ordering → pay window → pickup window)
 *  and how long it has waited; the times turn amber after 3 minutes and red after 5. "Next" moves the car on; "Served" at the pickup window.
 *  Refreshes every 5 seconds. */
import { Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ZaApiService, ZaClient } from '../zeo-apps/za-api.service';

@Component({
  selector: 'app-pos-drive',
  standalone: true,
  imports: [CommonModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-night drv" data-drive>
  <header class="pos-top"><b>Drive-through · {{ store }}</b><span class="pos-where">{{ cars.length }} car(s)</span><span class="pos-where">{{ avg }}</span></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <main class="drv-cols">
    <section *ngFor="let st of stages"><h2>{{ st.label }}</h2>
      <div class="drv-car" *ngFor="let c of byStage(st.key)" [class.amber]="secs(c) >= 180" [class.red]="secs(c) >= 300" [attr.data-drive-car]="c.number">
        <div class="drv-h"><b>{{ c.call_no || c.number }}</b><span>{{ c.car || '—' }}</span><span class="drv-t">{{ mmss(secs(c)) }}</span></div>
        <small *ngFor="let i of c.items">{{ i }}</small>
        <div class="drv-f"><span>{{ c.total | number:'1.2-2' }} {{ c.paid ? '✓ paid' : '' }}</span>
          <button type="button" class="pri" (click)="next(c)" [disabled]="st.key === 'pickup' && !c.paid" [attr.data-drive-next]="c.number">{{ st.key === 'pickup' ? 'Served' : 'Next' }}</button></div>
      </div></section>
  </main>
</div>`,
  styles: [`.drv{min-height:100vh;display:flex;flex-direction:column}.drv-cols{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:12px}
  .drv-cols h2{text-align:center}.drv-car{background:var(--panel);border-radius:12px;padding:10px 12px;margin-bottom:10px;border-left:8px solid #2e7d32;display:flex;flex-direction:column;gap:2px}
  .drv-car.amber{border-color:#ffb300}.drv-car.red{border-color:#e53935}.drv-h{display:flex;gap:10px;align-items:center;font-size:1.2em}.drv-t{margin-left:auto;font-weight:800}
  .drv-f{display:flex;justify-content:space-between;align-items:center;margin-top:6px}`],
})
export class PosDriveComponent implements OnInit, OnDestroy {
  c!: ZaClient; cars: any[] = []; store = ''; err = ''; avg = ''; private timer: any; private tick: any; now = Date.now(); private reg = 0;
  stages = [{ key: 'order', label: 'Ordering' }, { key: 'pay', label: 'Pay window' }, { key: 'pickup', label: 'Pickup window' }];
  constructor(private api: ZaApiService, private host: ElementRef<HTMLElement>) {}
  async ngOnInit(): Promise<void> {
    this.c = this.api.for('zeo-pos');
    try { document.body.appendChild(this.host.nativeElement); } catch { /* keep it */ }
    try { this.reg = +(localStorage.getItem('zeo-pos-register') || 0); } catch { /* none */ }
    await this.load(); this.timer = setInterval(() => this.load(), 5000); this.tick = setInterval(() => this.now = Date.now(), 1000);
  }
  ngOnDestroy(): void { clearInterval(this.timer); clearInterval(this.tick); try { this.host.nativeElement.remove(); } catch { /* gone */ } }
  async load(): Promise<void> {
    try { const r: any = await this.c.get('pos/drive/', { register: this.reg }); this.cars = r.cars || []; this.store = r.store; this.err = '';
      const xs = this.cars.map(c => this.secs(c)); this.avg = xs.length ? 'average wait ' + this.mmss(xs.reduce((a, b) => a + b, 0) / xs.length) : ''; }
    catch (e: any) { this.err = ZaApiService.error(e); }
  }
  byStage(k: string): any[] { return this.cars.filter(c => c.stage === k); }
  secs(c: any): number { return Math.max(0, Math.round((this.now - new Date(c.since).getTime()) / 1000)); }
  mmss(s: number): string { s = Math.round(s); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  async next(c: any): Promise<void> { try { await this.c.post('pos/drive_step/', { register: this.reg, sale: c.id }); await this.load(); } catch (e: any) { this.err = ZaApiService.error(e); } }
}
