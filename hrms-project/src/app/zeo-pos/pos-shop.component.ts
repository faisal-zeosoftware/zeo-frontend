/** v1.98.0 ZEO POS – the store's own online ordering page (no sign-in): /pos-shop/<company>/<store link key>. Pickup or delivery, a time,
 *  name and mobile; the order goes to the kitchen and the till; paid at pickup or delivery (online payment when a provider is switched on). */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pos-shop',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-fresh" [attr.dir]="ar ? 'rtl' : 'ltr'" data-shop>
  <header class="pos-top"><b>{{ ar && data?.store?.name_ar ? data.store.name_ar : data?.store?.name || '…' }}</b>
    <span class="pos-where" *ngIf="data?.open_from">{{ data.open_from }}–{{ data.open_to }}</span>
    <div class="pos-lang"><button type="button" [class.on]="!ar" (click)="ar = false">EN</button><button type="button" [class.on]="ar" (click)="ar = true">ع</button></div></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <div class="pos-flash big" *ngIf="done" data-shop-done>{{ ar ? 'شكراً – رقم طلبك' : 'Thank you – your order number' }} <b>{{ done.call_no || done.bill }}</b>
    {{ done.time ? (ar ? ' · جاهز في ' : ' · ready at ') + hhmm(done.time) : '' }} · {{ data?.currency }} {{ done.total | number:'1.2-2' }}</div>
  <main class="pos-main" *ngIf="data && !done" style="flex-direction:column">
    <div class="pos-chips"><button type="button" [class.on]="!cat" (click)="cat = 0">{{ ar ? 'الكل' : 'All' }}</button>
      <button type="button" *ngFor="let c of cats" [class.on]="cat === c.id" (click)="cat = c.id">{{ ar && c.name_ar ? c.name_ar : c.name }}</button></div>
    <div class="pos-grid"><button type="button" class="pos-tile" *ngFor="let it of items" (click)="add(it)" [attr.data-shop-item]="it.id">
      <img class="pos-pic" *ngIf="it.img" [src]="it.img" alt=""><b>{{ ar && it.name_ar ? it.name_ar : it.name }}</b><span>{{ it.price | number:'1.2-2' }}</span>
      <small *ngIf="it.desc || it.desc_ar">{{ ar && it.desc_ar ? it.desc_ar : it.desc }}</small>
      <small *ngIf="it.kcal || it.allergens?.length">{{ it.kcal ? it.kcal + ' kcal' : '' }}{{ it.allergens?.length ? ' · ⚠ ' + it.allergens.join(', ') : '' }}</small></button></div>
    <div class="pos-bill" *ngIf="cart.length" style="flex:none">
      <div class="pos-line" *ngFor="let l of cart; let i = index"><div class="nm"><b>{{ ar && l.name_ar ? l.name_ar : l.name }}</b></div>
        <div class="qt"><button type="button" (click)="l.qty = l.qty - 1; l.qty <= 0 && cart.splice(i, 1)">−</button><span>{{ l.qty }}</span><button type="button" (click)="l.qty = l.qty + 1">+</button></div>
        <div class="am">{{ l.qty * l.price | number:'1.2-2' }}</div><span></span></div></div>
    <div class="pos-dlg" *ngIf="cart.length" style="position:static;max-width:none">
      <div class="pos-chips"><button type="button" *ngFor="let o of data.order_types" [class.on]="type?.id === o.id" (click)="type = o" [attr.data-shop-type]="o.service">{{ ar && o.name_ar ? o.name_ar : o.name }}</button></div>
      <div class="pos-form2"><label>{{ ar ? 'الاسم' : 'Name' }}<input [(ngModel)]="name" data-shop-name></label><label>{{ ar ? 'الجوال' : 'Mobile' }}<input [(ngModel)]="phone" inputmode="tel" data-shop-phone></label>
        <label *ngIf="type?.service === 'delivery'" style="grid-column:1/-1">{{ ar ? 'عنوان التوصيل' : 'Delivery address' }}<input [(ngModel)]="address" data-shop-address></label>
        <label>{{ ar ? 'الوقت' : 'Time' }}<select [(ngModel)]="time" data-shop-time><option [ngValue]="''">{{ ar ? 'في أقرب وقت' : 'As soon as possible' }}</option><option *ngFor="let s of slots" [ngValue]="s">{{ hhmm(s) }}</option></select></label>
        <label>{{ ar ? 'ملاحظة' : 'Note' }}<input [(ngModel)]="note"></label></div>
      <p class="pos-muted" *ngIf="type?.service === 'delivery' && data.delivery_fee">{{ ar ? 'رسوم التوصيل' : 'Delivery charge' }} {{ data.delivery_fee | number:'1.2-2' }}</p>
      <p class="pos-muted" *ngIf="data.min_order">{{ ar ? 'الحد الأدنى للطلب' : 'Minimum order' }} {{ data.min_order | number:'1.2-2' }}</p>
      <div class="pos-acts"><button type="button" class="pos-pay" (click)="send()" [disabled]="busy || !type" data-shop-send>{{ ar ? 'أرسل الطلب' : 'Place the order' }} · {{ total | number:'1.2-2' }} ({{ ar ? 'الدفع عند الاستلام' : 'pay on pickup / delivery' }})</button></div>
    </div>
  </main>
</div>`,
})
export class PosShopComponent implements OnInit {
  data: any = null; cart: any[] = []; cat = 0; err = ''; ar = false; busy = false; done: any = null;
  type: any = null; name = ''; phone = ''; address = ''; time = ''; note = '';
  private company = ''; private token = '';
  constructor(private http: HttpClient, private route: ActivatedRoute) {}
  get pos(): boolean { return (this.data?.pos_categories || []).length > 0; }
  get cats(): any[] { return this.pos ? this.data.pos_categories : this.data?.categories || []; }
  get items(): any[] { return (this.data?.items || []).filter((x: any) => !this.cat || (this.pos ? (x.pos_cats || []).includes(this.cat) : x.category === this.cat)); }
  get total(): number { return this.cart.reduce((s, l) => s + l.qty * l.price, 0); }
  get slots(): string[] { const step = (this.type?.slot_minutes || 15) * 60000; const out: string[] = []; let t = Math.ceil((Date.now() + 20 * 60000) / step) * step; for (let i = 0; i < 32; i++, t += step) out.push(new Date(t).toISOString()); return out; }
  hhmm(s: string): string { return s ? new Date(s).toTimeString().slice(0, 5) : ''; }
  private url(): string { return `${environment.apiBaseUrl}/zeo-pos/api/public/shop/${encodeURIComponent(this.token)}/?schema=${encodeURIComponent(this.company)}`; }
  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    try { this.data = await firstValueFrom(this.http.get(this.url())); this.type = (this.data.order_types || [])[0] || null; }
    catch (e: any) { this.err = e?.error?.detail || 'This ordering link is not valid.'; }
  }
  add(it: any): void { const x = this.cart.find(l => l.product === it.id); if (x) x.qty++; else this.cart.push({ product: it.id, name: it.name, name_ar: it.name_ar, price: it.price, qty: 1 }); }
  async send(): Promise<void> {
    this.busy = true; this.err = '';
    try { this.done = await firstValueFrom(this.http.post(this.url(), { lines: this.cart.map(l => ({ product: l.product, qty: l.qty })), order_type: this.type?.id, name: this.name,
      phone: this.phone, address: this.address, time: this.time || null, note: this.note })); this.cart = []; }
    catch (e: any) { this.err = e?.error?.detail || 'The order could not be sent – please call the store.'; } finally { this.busy = false; }
  }
}
