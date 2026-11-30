/** v1.96.0 ZEO POS – QR ordering at the table (no sign-in): /pos-order/<company>/<table token>. The guest picks from the menu and sends
 *  the order; it lands as an open bill on the table and goes to the kitchen; the waiter takes the payment at the till. */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pos-order',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-fresh" [attr.dir]="ar ? 'rtl' : 'ltr'" data-qr>
  <header class="pos-top"><b>{{ data?.store?.name || '…' }}</b><span class="pos-where">{{ ar ? 'طاولة' : 'Table' }} {{ data?.table }}</span>
    <div class="pos-lang"><button type="button" [class.on]="!ar" (click)="ar = false">EN</button><button type="button" [class.on]="ar" (click)="ar = true">ع</button></div></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <p class="pos-flash" *ngIf="sent">{{ ar ? 'تم إرسال طلبك' : 'Your order is on its way to the kitchen' }} – {{ sent }}</p>
  <main class="pos-main" *ngIf="data" style="flex-direction:column">
    <div class="pos-chips"><button type="button" [class.on]="!cat" (click)="cat = 0">{{ ar ? 'الكل' : 'All' }}</button>
      <button type="button" *ngFor="let c of cats" [class.on]="cat === c.id" (click)="cat = c.id">{{ ar && c.name_ar ? c.name_ar : c.name }}</button></div>
    <div class="pos-grid"><button type="button" class="pos-tile" *ngFor="let it of items" (click)="add(it)" [attr.data-qr-item]="it.id">
      <img class="pos-pic" *ngIf="it.img" [src]="it.img" alt=""><b>{{ ar && it.name_ar ? it.name_ar : it.name }}</b><span>{{ it.price | number:'1.2-2' }}</span>
      <small *ngIf="it.desc || it.desc_ar">{{ ar && it.desc_ar ? it.desc_ar : it.desc }}</small>
      <small *ngIf="it.kcal || it.allergens?.length || it.veg || it.spicy">{{ it.kcal ? it.kcal + ' kcal' : '' }}{{ it.veg ? ' · 🌱' : '' }}{{ it.spicy ? ' · ' + '🌶'.repeat(it.spicy) : '' }}{{ it.allergens?.length ? ' · ⚠ ' + it.allergens.join(', ') : '' }}</small></button></div>
    <div class="pos-bill" *ngIf="cart.length" style="flex:none">
      <div class="pos-line" *ngFor="let l of cart; let i = index"><div class="nm"><b>{{ ar && l.name_ar ? l.name_ar : l.name }}</b></div>
        <div class="qt"><button type="button" (click)="l.qty = l.qty - 1; l.qty <= 0 && cart.splice(i, 1)">−</button><span>{{ l.qty }}</span><button type="button" (click)="l.qty = l.qty + 1">+</button></div>
        <div class="am">{{ l.qty * l.price | number:'1.2-2' }}</div><span></span></div></div>
    <div class="pos-acts" *ngIf="cart.length"><button type="button" class="pos-pay" (click)="send()" [disabled]="busy" data-qr-send>{{ ar ? 'أرسل الطلب' : 'Send the order' }} · {{ total | number:'1.2-2' }}</button></div>
  </main>
</div>`,
})
export class PosOrderComponent implements OnInit {
  data: any = null; cart: any[] = []; cat = 0; err = ''; sent = ''; ar = false; busy = false;
  private company = ''; private token = '';
  constructor(private http: HttpClient, private route: ActivatedRoute) {}
  get pos(): boolean { return (this.data?.pos_categories || []).length > 0; }
  get cats(): any[] { return this.pos ? this.data.pos_categories : this.data?.categories || []; }
  get items(): any[] { return (this.data?.items || []).filter((x: any) => !this.cat || (this.pos ? (x.pos_cats || []).includes(this.cat) : x.category === this.cat)); }
  get total(): number { return this.cart.reduce((s, l) => s + l.qty * l.price, 0); }
  private url(): string { return `${environment.apiBaseUrl}/zeo-pos/api/order/${encodeURIComponent(this.token)}/?schema=${encodeURIComponent(this.company)}`; }
  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    try { this.data = await firstValueFrom(this.http.get(this.url())); } catch { this.err = 'This table link is not valid – please ask the waiter.'; }
  }
  add(it: any): void { const x = this.cart.find(l => l.product === it.id); if (x) x.qty++; else this.cart.push({ product: it.id, name: it.name, name_ar: it.name_ar, price: it.price, qty: 1 }); }
  async send(): Promise<void> {
    this.busy = true; this.err = '';
    try { const r: any = await firstValueFrom(this.http.post(this.url(), { lines: this.cart.map(l => ({ product: l.product, qty: l.qty })) })); this.sent = r.bill; this.cart = []; }
    catch (e: any) { this.err = e?.error?.detail || 'The order could not be sent – please ask the waiter.'; } finally { this.busy = false; }
  }
}
