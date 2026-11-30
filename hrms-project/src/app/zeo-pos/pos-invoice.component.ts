/** v1.98.0 ZEO POS – the customer asks for a full tax invoice from the QR code on the receipt (no sign-in): /pos-invoice/<company>/<token>. */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Component({
  selector: 'app-pos-invoice',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-daylight" [attr.dir]="ar ? 'rtl' : 'ltr'" data-inv>
  <header class="pos-top"><b>{{ ar ? 'فاتورة ضريبية' : 'Tax invoice' }}</b><span class="pos-where">{{ data?.store }}</span>
    <div class="pos-lang"><button type="button" [class.on]="!ar" (click)="ar = false">EN</button><button type="button" [class.on]="ar" (click)="ar = true">ع</button></div></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <main class="pos-main" style="flex-direction:column;max-width:560px;margin:0 auto;width:100%" *ngIf="data">
    <p>{{ ar ? 'الإيصال' : 'Receipt' }} <b>{{ data.number }}</b> · {{ data.date }} · {{ data.currency }} {{ data.total | number:'1.2-2' }}</p>
    <div class="pos-flash" *ngIf="res || data.requested" data-inv-done>
      <ng-container *ngIf="(res || data.requested).status === 'done'">{{ ar ? 'تم إصدار الفاتورة الضريبية' : 'The tax invoice is made' }} {{ (res || data.requested).doc }}</ng-container>
      <ng-container *ngIf="(res || data.requested).status !== 'done'">{{ ar ? 'تم استلام طلبك' : 'Your request is received' }}. {{ (res || data.requested).note }}</ng-container></div>
    <ng-container *ngIf="!res && !data.requested">
      <label>{{ ar ? 'اسم الشركة' : 'Company name' }}<input [(ngModel)]="f.company" data-inv-company></label>
      <label>{{ ar ? 'الرقم الضريبي (15 رقماً)' : 'TRN (15 digits)' }}<input [(ngModel)]="f.trn" inputmode="numeric" data-inv-trn></label>
      <label>{{ ar ? 'العنوان' : 'Address' }}<input [(ngModel)]="f.address"></label>
      <label>{{ ar ? 'البريد الإلكتروني' : 'Email' }}<input [(ngModel)]="f.email" type="email"></label>
      <div class="pos-acts"><button type="button" class="pos-pay" (click)="send()" [disabled]="busy" data-inv-send>{{ ar ? 'اطلب الفاتورة الضريبية' : 'Ask for the tax invoice' }}</button></div>
    </ng-container>
  </main>
</div>`,
})
export class PosInvoiceComponent implements OnInit {
  data: any = null; err = ''; ar = false; busy = false; res: any = null; f: any = { company: '', trn: '', address: '', email: '' };
  private company = ''; private token = '';
  constructor(private http: HttpClient, private route: ActivatedRoute) {}
  private url(): string { return `${environment.apiBaseUrl}/zeo-pos/api/public/invoice/${encodeURIComponent(this.token)}/?schema=${encodeURIComponent(this.company)}`; }
  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    try { this.data = await firstValueFrom(this.http.get(this.url())); } catch (e: any) { this.err = e?.error?.detail || 'This link is not valid.'; }
  }
  async send(): Promise<void> {
    this.busy = true; this.err = '';
    try { this.res = await firstValueFrom(this.http.post(this.url(), this.f)); } catch (e: any) { this.err = e?.error?.detail || 'The request could not be sent.'; } finally { this.busy = false; }
  }
}
