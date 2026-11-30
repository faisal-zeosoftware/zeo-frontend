/** v1.98.0 ZEO POS – the pickup screen for customers (no sign-in): /pos-board/<company>/<store link key>. Order numbers being prepared and
 *  ready to collect; refreshes every 5 seconds; a chime when a number is ready. */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pos-board',
  standalone: true,
  imports: [CommonModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-night board" data-board>
  <header class="pos-top"><b>{{ data?.store }}</b><span class="pos-where" dir="rtl">{{ data?.store_ar }}</span></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <main class="board-cols">
    <section><h2>Preparing · قيد التحضير</h2><div class="board-nos"><span *ngFor="let n of data?.preparing" [attr.data-board-prep]="n">{{ n }}</span></div></section>
    <section class="ready"><h2>Ready · جاهز</h2><div class="board-nos"><span *ngFor="let n of data?.ready" [attr.data-board-ready]="n">{{ n }}</span></div></section>
  </main>
</div>`,
  styles: [`.board-cols{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:16px;padding:16px}.board-cols h2{font-size:2em;text-align:center}
    .board-nos{display:flex;flex-wrap:wrap;gap:14px;justify-content:center}.board-nos span{font-size:3.2em;font-weight:800;padding:8px 18px;border-radius:12px;background:var(--panel)}
    .ready .board-nos span{background:#2e7d32;color:#fff}`],
})
export class PosBoardComponent implements OnInit, OnDestroy {
  data: any = null; err = ''; private timer: any; private seen = new Set<string>();
  private company = ''; private token = '';
  constructor(private http: HttpClient, private route: ActivatedRoute) {}
  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    await this.load(); this.timer = setInterval(() => this.load(), 5000);
  }
  ngOnDestroy(): void { clearInterval(this.timer); }
  async load(): Promise<void> {
    try {
      this.data = await firstValueFrom(this.http.get<any>(`${environment.apiBaseUrl}/zeo-pos/api/public/board/${encodeURIComponent(this.token)}/?schema=${encodeURIComponent(this.company)}`));
      this.err = '';
      const fresh = (this.data.ready || []).filter((n: string) => !this.seen.has(n));
      if (fresh.length && this.seen.size) this.chime();
      for (const n of this.data.ready || []) this.seen.add(n);
    } catch { this.err = 'This screen link is not valid.'; }
  }
  private chime(): void { try { const a = new AudioContext(); const o = a.createOscillator(); o.frequency.value = 880; o.connect(a.destination); o.start(); o.stop(a.currentTime + 0.25); } catch { /* no sound */ } }
}
