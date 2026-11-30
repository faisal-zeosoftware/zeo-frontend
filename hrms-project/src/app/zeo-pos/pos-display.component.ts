/** v1.99.0 ZEO POS – the customer display. /pos-display: a window on the till PC's second monitor (the till talks to it in the browser);
 *  /pos-display/<company>/<key>: a separate tablet or TV facing the customer, reading the till's bill from the store hub on the shop network
 *  (keeps working without the internet) or from ZEO. While no bill is open: the welcome and the pictures of the offers (POS › Customer display
 *  pictures); during the sale: the items, discounts and the total; at payment: paid and the change in big; after it: thank you, the coupon for
 *  the next visit and the QR code for a full tax invoice. A drive-through lane shows the order in large letters. English and Arabic. */
import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import * as QRCode from 'qrcode';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pos-display',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="cd" [class.drive]="s?.drive" [attr.data-cd]="mode" (click)="full()">
  <header><img *ngIf="cfg?.logo" [src]="cfg.logo" alt=""><div><b>{{ cfg?.store || cfg?.company }}</b><span dir="rtl" *ngIf="ar && cfg?.store_ar">{{ cfg.store_ar }}</span></div>
    <span class="cd-clock">{{ clock }}</span></header>

  <section class="cd-idle" *ngIf="mode === 'idle'" data-cd-idle>
    <div class="cd-slide" *ngIf="slide" [style.background-image]="slide.img ? 'url(' + slide.img + ')' : null">
      <div class="cd-cap" *ngIf="slide.title"><span *ngIf="en">{{ slide.title }}</span><span dir="rtl" *ngIf="ar && slide.title_ar">{{ slide.title_ar }}</span></div></div>
    <div class="cd-welcome" *ngIf="!slide"><span *ngIf="en">{{ cfg?.welcome || 'Welcome' }}</span><span dir="rtl" *ngIf="ar">{{ cfg?.welcome_ar || 'أهلاً وسهلاً' }}</span></div>
  </section>

  <section class="cd-bill" *ngIf="mode === 'bill' || mode === 'pay'" data-cd-bill>
    <div class="cd-lines">
      <div class="cd-l" *ngFor="let l of s.lines" [attr.data-cd-line]="l.name">
        <span class="q">{{ l.qty }} ×</span><span class="n">{{ l.name }}<small dir="rtl" *ngIf="ar && l.name_ar">{{ l.name_ar }}</small>
          <small *ngIf="l.mods">+ {{ l.mods }}</small><small *ngIf="l.discount" class="disc">− {{ m(l.discount) }}</small></span><span class="a">{{ m(l.total) }}</span></div>
      <p class="cd-empty" *ngIf="!s.lines?.length">…</p>
    </div>
    <aside>
      <div class="cd-row" *ngIf="s.customer"><span>{{ L('Customer', 'العميل') }}</span><b>{{ s.customer }}</b></div>
      <div class="cd-row" *ngIf="s.disc"><span>{{ L('You save', 'وفرت') }}</span><b>{{ m(s.disc) }}</b></div>
      <div class="cd-row"><span>{{ L('VAT', 'الضريبة') }}</span><b>{{ m(s.vat) }}</b></div>
      <div class="cd-row" *ngIf="s.rounding"><span>{{ L('Rounding', 'تقريب') }}</span><b>{{ m(s.rounding) }}</b></div>
      <div class="cd-total" data-cd-total><span>{{ L('Total', 'الإجمالي') }}</span><b>{{ s.cur }} {{ m(s.total) }}</b></div>
      <ng-container *ngIf="mode === 'pay'"><div class="cd-row"><span>{{ L('Paid', 'المدفوع') }}</span><b data-cd-paid>{{ m(s.paid) }}</b></div>
        <div class="cd-change" *ngIf="s.change" data-cd-change><span>{{ L('Your change', 'الباقي') }}</span><b>{{ m(s.change) }}</b></div>
        <div class="cd-row" *ngIf="s.due > 0"><span>{{ L('To pay', 'المتبقي') }}</span><b>{{ m(s.due) }}</b></div></ng-container>
      <div class="cd-car" *ngIf="s.car">🚗 {{ s.car }}</div>
    </aside>
  </section>

  <section class="cd-done" *ngIf="mode === 'done'" data-cd-done>
    <div class="cd-thanks"><span *ngIf="en">{{ cfg?.thanks || 'Thank you' }}</span><span dir="rtl" *ngIf="ar">{{ cfg?.thanks_ar || 'شكراً لكم' }}</span></div>
    <div class="cd-change big" *ngIf="s.change"><span>{{ L('Your change', 'الباقي') }}</span><b>{{ s.cur }} {{ m(s.change) }}</b></div>
    <div class="cd-row" *ngIf="s.call_no"><span>{{ L('Your order number', 'رقم طلبك') }}</span><b class="huge">{{ s.call_no }}</b></div>
    <div class="cd-coupon" *ngFor="let c of s.coupons || []" data-cd-coupon>🎁 {{ L('Next visit', 'زيارتك القادمة') }}: {{ c.amount ? m(c.amount) + ' ' + s.cur : c.percent + '%' }} · {{ c.code }}</div>
    <div class="cd-qr" *ngIf="qr"><img [src]="qr" alt=""><small>{{ L('Scan for a full tax invoice', 'امسح للحصول على فاتورة ضريبية') }}</small></div>
  </section>
  <footer *ngIf="err" class="cd-err">{{ err }}</footer>
</div>`,
  styles: [`:host{display:block;height:100vh}.cd{height:100vh;display:flex;flex-direction:column;background:#0f1724;color:#fff;font:22px/1.35 system-ui,'Noto Sans Arabic',sans-serif;overflow:hidden;cursor:none}
  header{display:flex;align-items:center;gap:16px;padding:12px 24px;background:#16233a}header img{height:48px}header div{display:flex;flex-direction:column}header b{font-size:1.1em}
  .cd-clock{margin-left:auto;font-size:1.2em;opacity:.8}
  .cd-idle{flex:1;display:flex}.cd-slide{flex:1;background:#000 center/cover no-repeat;display:flex;align-items:flex-end}.cd-cap{width:100%;padding:24px 32px;background:linear-gradient(transparent,rgba(0,0,0,.75));font-size:1.8em;font-weight:700;display:flex;justify-content:space-between}
  .cd-welcome{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:3.2em;font-weight:800;gap:12px}
  .cd-bill{flex:1;display:grid;grid-template-columns:1.6fr 1fr;min-height:0}.cd-lines{overflow:auto;padding:16px 24px}
  .cd-l{display:grid;grid-template-columns:70px 1fr auto;gap:10px;padding:10px 0;border-bottom:1px solid #26354f}.cd-l .q{opacity:.75}.cd-l .a{font-weight:700}.cd-l small{display:block;opacity:.75;font-size:.75em}.cd-l .disc{color:#7ee2a8}
  aside{background:#16233a;padding:24px;display:flex;flex-direction:column;gap:12px}.cd-row{display:flex;justify-content:space-between;font-size:1.05em}
  .cd-total{margin-top:auto;display:flex;flex-direction:column;background:#1f5fd6;border-radius:16px;padding:18px 22px}.cd-total b{font-size:2.6em}
  .cd-change{display:flex;flex-direction:column;background:#2e7d32;border-radius:16px;padding:14px 22px}.cd-change b{font-size:2.2em}.cd-change.big b{font-size:4em}
  .cd-car{font-size:1.3em;text-align:center}.cd-empty{opacity:.5}
  .cd-done{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;text-align:center}.cd-thanks{font-size:3em;font-weight:800;display:flex;flex-direction:column}
  .cd-coupon{background:#ffb300;color:#111;padding:10px 22px;border-radius:12px;font-weight:700}.cd-qr{display:flex;flex-direction:column;align-items:center;gap:6px}.cd-qr img{width:180px;background:#fff;padding:8px;border-radius:8px}
  .huge{font-size:3em}.cd-err{padding:8px 24px;background:#7a2020;font-size:.8em}
  .drive{font-size:32px}.drive .cd-bill{grid-template-columns:1.3fr 1fr}`],
})
export class PosDisplayComponent implements OnInit, OnDestroy {
  s: any = null; cfg: any = null; mode: 'idle' | 'bill' | 'pay' | 'done' = 'idle'; err = ''; qr = ''; clock = '';
  slide: any = null; private slideIdx = 0; private slideTimer: any; private poll: any; private tick: any; private doneTimer: any;
  private ch: BroadcastChannel | null = null; private v = 0; private company = ''; private token = '';
  constructor(private http: HttpClient, private route: ActivatedRoute) {}

  get en(): boolean { return (this.cfg?.lang || 'both') !== 'ar'; }
  get ar(): boolean { return (this.cfg?.lang || 'both') !== 'en'; }
  L(e: string, a: string): string { return this.en && this.ar ? `${e} · ${a}` : this.ar ? a : e; }
  m(x: any): string { return (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    this.tick = setInterval(() => this.clock = new Date().toTimeString().slice(0, 5), 1000);
    this.clock = new Date().toTimeString().slice(0, 5);
    if (this.token) { await this.load(); this.poll = setInterval(() => this.load(), 1000); }
    else {
      try { this.ch = new BroadcastChannel('zeo-pos-display'); } catch { this.ch = null; }
      if (this.ch) { this.ch.onmessage = e => this.take(e.data); this.ch.postMessage({ hello: true }); }
    }
    this.nextSlide();
  }
  ngOnDestroy(): void { clearInterval(this.poll); clearInterval(this.tick); clearTimeout(this.slideTimer); clearTimeout(this.doneTimer); this.ch?.close(); }

  @HostListener('document:keydown.f', []) full(): void { try { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); } catch { /* not allowed */ } }

  /** a separate screen: the store hub first (shop network), else ZEO */
  private async load(): Promise<void> {
    const hub = this.cfg?.hub ? this.cfg.hub.replace(/\/$/, '') : '';
    let x: any = null;
    if (hub && this.v) {
      try { const r = await fetch(`${hub}/pos-hub/display?key=${encodeURIComponent(this.token)}&v=${this.v}`); if (r.ok) x = await r.json(); } catch { /* the hub is away: ZEO */ }
    }
    if (!x) {
      try { x = await firstValueFrom(this.http.get<any>(`${environment.apiBaseUrl}/zeo-pos/api/public/display/${encodeURIComponent(this.token)}/?schema=${encodeURIComponent(this.company)}&v=${this.v}`)); this.err = ''; }
      catch { this.err = this.v ? '' : 'This screen link is not valid – POS › Registers › "Customer screen link".'; return; }
    }
    if (x.config) { this.cfg = x.config; this.nextSlide(); }
    if (x.state && x.v !== this.v) { this.v = x.v; this.take(x.state); }
    else if (!this.v && x.v) this.v = x.v;
  }

  private take(d: any): void {
    if (!d || d.hello) return;
    if (d.config) { this.cfg = { ...this.cfg, ...d.config }; this.nextSlide(); }
    if (!d.mode) return;
    this.s = d; clearTimeout(this.doneTimer);
    this.mode = d.mode === 'idle' || (d.mode === 'bill' && !(d.lines || []).length) ? 'idle' : d.mode;
    this.qr = '';
    if (d.mode === 'done') {
      if (d.invoice_link) QRCode.toDataURL(d.invoice_link, { margin: 1, width: 220 }).then(u => this.qr = u).catch(() => undefined);
      this.doneTimer = setTimeout(() => { this.mode = 'idle'; this.nextSlide(); }, 20000);
    }
    if (this.mode === 'idle') this.nextSlide();
  }

  private nextSlide(): void {
    clearTimeout(this.slideTimer);
    const xs = this.cfg?.slides || [];
    if (this.mode !== 'idle' || !xs.length) { this.slide = null; return; }
    this.slide = xs[this.slideIdx % xs.length]; this.slideIdx++;
    this.slideTimer = setTimeout(() => this.nextSlide(), (this.slide.seconds || 8) * 1000);
  }
}
