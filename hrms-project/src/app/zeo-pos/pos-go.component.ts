/** v1.99.0 ZEO POS – Scan & Go on the customer's own phone (no app, no sign-in): /pos-go/<company>/<store link key>, from the QR code at the
 *  entrance. The customer scans the items with the phone's camera (or types the barcode), sees the price and the total; "Pay" gives a basket
 *  code and its QR – the cashier or the kiosk scans it, the bill is ready, the customer pays. Prices are always the store's own (ZEO prices the
 *  basket again); the basket is kept on the phone until it is paid. */
import { Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import * as QRCode from 'qrcode';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pos-go',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-daylight go" data-go [attr.dir]="ar ? 'rtl' : 'ltr'">
  <header class="pos-top"><b>{{ info?.store || 'Scan & Go' }}</b><span class="pos-where">Scan &amp; Go</span>
    <button type="button" class="pos-link" (click)="ar = !ar">{{ ar ? 'English' : 'عربي' }}</button></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <main class="go-main" *ngIf="!code">
    <div class="go-cam" *ngIf="camOn"><video #cam playsinline muted></video><button type="button" (click)="stopCam()">✕</button></div>
    <div class="go-scan">
      <button type="button" class="pri" (click)="startCam()" *ngIf="camOk && !camOn" data-go-cam>📷 {{ T('Scan an item', 'امسح منتجاً') }}</button>
      <form (submit)="$event.preventDefault(); lookup(typed)"><input [(ngModel)]="typed" name="typed" inputmode="numeric" [placeholder]="T('or type the barcode', 'أو اكتب الباركود')" data-go-code>
        <button type="submit">{{ T('Add', 'أضف') }}</button></form>
    </div>
    <div class="go-lines">
      <div class="go-l" *ngFor="let l of lines; let i = index" [attr.data-go-line]="l.name">
        <div><b>{{ ar && l.name_ar ? l.name_ar : l.name }}</b><small>{{ m(l.price) }} {{ cur }}</small></div>
        <div class="go-q"><button type="button" (click)="qty(i, -1)">−</button><span>{{ l.qty }}</span><button type="button" (click)="qty(i, 1)">+</button></div>
        <b class="go-a">{{ m(l.price * l.qty) }}</b></div>
      <p class="pos-muted" *ngIf="!lines.length">{{ T('Scan the barcode of each item you take.', 'امسح باركود كل منتج تأخذه.') }}</p>
    </div>
    <footer class="go-foot"><div><small>{{ T('Total', 'الإجمالي') }}</small><b data-go-total>{{ cur }} {{ m(total) }}</b></div>
      <button type="button" class="pri" [disabled]="!lines.length || busy" (click)="pay()" data-go-pay>{{ T('Pay', 'ادفع') }}</button></footer>
  </main>
  <main class="go-paid" *ngIf="code" data-go-done>
    <h2>{{ T('Show this at the till or the kiosk', 'اعرض هذا عند الصندوق أو الكشك') }}</h2>
    <img *ngIf="qr" [src]="qr" alt=""><div class="go-code" data-go-basket>GO-{{ code }}</div>
    <p><b>{{ cur }} {{ m(paidTotal) }}</b></p>
    <button type="button" (click)="newBasket()">{{ T('New basket', 'سلة جديدة') }}</button>
  </main>
</div>`,
  styles: [`.go{min-height:100vh;display:flex;flex-direction:column}.go-main{flex:1;display:flex;flex-direction:column;gap:10px;padding:10px}
  .go-cam{position:relative}.go-cam video{width:100%;max-height:40vh;object-fit:cover;border-radius:12px;background:#000}.go-cam button{position:absolute;top:8px;right:8px}
  .go-scan{display:flex;flex-direction:column;gap:8px}.go-scan form{display:flex;gap:6px}.go-scan input{flex:1;font-size:1.1em;padding:10px}
  .go-lines{flex:1;overflow:auto}.go-l{display:grid;grid-template-columns:1fr auto auto;gap:10px;align-items:center;padding:10px 4px;border-bottom:1px solid var(--line,#ddd)}
  .go-l small{display:block;opacity:.7}.go-q{display:flex;align-items:center;gap:8px}.go-q button{width:36px;height:36px}.go-a{min-width:70px;text-align:end}
  .go-foot{position:sticky;bottom:0;display:flex;justify-content:space-between;align-items:center;padding:12px;background:var(--panel,#fff);box-shadow:0 -2px 8px rgba(0,0,0,.1)}
  .go-foot b{font-size:1.5em;display:block}.go-foot button{font-size:1.2em;padding:12px 28px}
  .go-paid{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:20px;text-align:center}.go-paid img{width:240px}
  .go-code{font-size:2.4em;font-weight:800;letter-spacing:.1em}`],
})
export class PosGoComponent implements OnInit, OnDestroy {
  @ViewChild('cam') cam?: ElementRef<HTMLVideoElement>;
  info: any = null; lines: any[] = []; err = ''; typed = ''; ar = false; busy = false; code = ''; qr = ''; paidTotal = 0;
  camOn = false; private stream: MediaStream | null = null; private detector: any = null; private loop: any; private last = ''; private lastAt = 0;
  private company = ''; private token = '';
  constructor(private http: HttpClient, private route: ActivatedRoute) {}
  get camOk(): boolean { return 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia; }
  get cur(): string { return this.info?.currency || 'AED'; }
  get total(): number { return Math.round(this.lines.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100; }
  T(e: string, a: string): string { return this.ar ? a : e; }
  m(x: any): string { return (+x || 0).toFixed(2); }
  private base(): string { return `${environment.apiBaseUrl}/zeo-pos/api/public/go/${encodeURIComponent(this.token)}/?schema=${encodeURIComponent(this.company)}`; }

  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    this.ar = (navigator.language || '').startsWith('ar');
    try { this.lines = JSON.parse(localStorage.getItem('zeo-go:' + this.token) || '[]'); } catch { this.lines = []; }
    try { this.info = await firstValueFrom(this.http.get<any>(this.base())); } catch { this.err = this.T('Scan & Go is not open in this store.', 'خدمة امسح وانطلق غير متاحة في هذا المتجر.'); }
  }
  ngOnDestroy(): void { this.stopCam(); }
  private keep(): void { try { localStorage.setItem('zeo-go:' + this.token, JSON.stringify(this.lines)); } catch { /* private window */ } }

  async lookup(code: string): Promise<void> {
    code = (code || '').trim(); if (!code) return;
    this.err = '';
    try {
      const x = await firstValueFrom(this.http.get<any>(this.base() + '&code=' + encodeURIComponent(code)));
      const i = this.lines.findIndex(l => l.product === x.product && !x.weighed);
      if (i >= 0) this.lines[i].qty += 1; else this.lines.push({ ...x, qty: x.qty || 1 });
      this.typed = ''; this.keep();
      try { navigator.vibrate?.(60); } catch { /* no vibration */ }
    } catch (e: any) { this.err = e?.error?.detail || e?.error?.error || this.T('Not found – please ask at the till.', 'غير موجود – يرجى السؤال عند الصندوق.'); }
  }
  qty(i: number, d: number): void { const l = this.lines[i]; if (!l) return; l.qty = Math.round((l.qty + d) * 1000) / 1000; if (l.qty <= 0) this.lines.splice(i, 1); this.keep(); }

  async startCam(): Promise<void> {
    try {
      this.detector = new (window as any).BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code', 'data_matrix'] });
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      this.camOn = true;
      setTimeout(async () => {
        const v = this.cam?.nativeElement; if (!v || !this.stream) return;
        v.srcObject = this.stream; await v.play();
        this.loop = setInterval(async () => {
          try {
            const xs = await this.detector.detect(v);
            const c = xs?.[0]?.rawValue; const now = Date.now();
            if (c && (c !== this.last || now - this.lastAt > 2500)) { this.last = c; this.lastAt = now; this.lookup(c); }
          } catch { /* next frame */ }
        }, 350);
      });
    } catch { this.err = this.T('The camera cannot be used – type the barcode.', 'لا يمكن استخدام الكاميرا – اكتب الباركود.'); this.stopCam(); }
  }
  stopCam(): void { clearInterval(this.loop); this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.camOn = false; }

  async pay(): Promise<void> {
    this.busy = true; this.err = '';
    try {
      const r = await firstValueFrom(this.http.post<any>(this.base(), { lines: this.lines.map(l => ({ product: l.product, qty: l.qty })) }));
      this.code = r.code; this.paidTotal = r.total; this.stopCam();
      this.qr = await QRCode.toDataURL('GO-' + r.code, { margin: 1, width: 260 });
      try { localStorage.setItem('zeo-go-code:' + this.token, r.code); } catch { /* private window */ }
    } catch (e: any) { this.err = e?.error?.detail || e?.error?.error || 'Error'; } finally { this.busy = false; }
  }
  newBasket(): void { this.lines = []; this.code = ''; this.qr = ''; this.keep(); }
}
