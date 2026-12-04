/** v1.96.0 ZEO POS – the kitchen screen (KDS) of a station: the tickets in the order they came, minutes since sent (red when late), bump to
 *  cooking → ready → served. Refreshes every 10 seconds.
 *  v1.98.0 CANCEL tickets (items taken off after they were sent) and the Arabic names; "Print KOTs here" makes this screen print the KOTs
 *  of the store's stations with a printer (QR orders too, when no till is open). */
import { Component, ElementRef, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ZaApiService, ZaClient } from '../zeo-apps/za-api.service';
import { drawKot, printImage } from './pos-print';

@Component({
  selector: 'app-pos-kds',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  template: `
<div class="pos th-night kds" data-kds>
  <header class="pos-top"><b>Kitchen · {{ data?.station || 'choose the station' }}</b><span class="pos-where"></span>
    <select [(ngModel)]="station" (change)="save(); load()" style="width:auto"><option [ngValue]="0">–</option><option *ngFor="let s of stations" [ngValue]="s.id">{{ s.name }}</option></select>
    <label class="pos-muted" style="display:flex;gap:4px;align-items:center"><button type="button" class="pos-tog" role="checkbox" [attr.aria-checked]="printHere" aria-label="Print KOTs here" [class.on]="printHere" (click)="printHere = !printHere; save()" data-kds-printhere>{{ printHere ? '✓' : '' }}</button> Print KOTs here</label>
    <span class="pos-muted">{{ at }}{{ printed ? ' · ' + printed + ' KOT printed' : '' }}</span></header>
  <p class="pos-err" *ngIf="err">{{ err }}</p>
  <main class="kds-grid">
    <div class="kds-t" *ngFor="let t of data?.tickets || []" [class.late]="t.late" [class.ready]="t.status === 'ready'" [class.cancel]="t.kind === 'cancel'" [attr.data-kds-ticket]="t.id">
      <div class="kds-x" *ngIf="t.kind === 'cancel'">CANCEL · إلغاء</div>
      <div class="kds-h"><b>{{ t.call_no ? '#' + t.call_no + ' · ' : '' }}{{ t.table ? 'Table ' + t.table : t.service || 'Takeaway' }}</b><span>{{ t.bill }} · course {{ t.course }}</span><span class="kds-m">{{ t.minutes }}′</span></div>
      <div class="kds-tags" *ngIf="t.brand || t.scheduled || t.tags?.length"><b *ngIf="t.brand">{{ t.brand }}</b><span *ngIf="t.scheduled">⏰ {{ t.scheduled }}</span><span *ngFor="let g of t.tags">#{{ g }}</span></div>
      <div class="kds-l" *ngFor="let l of t.lines"><b>{{ t.kind === 'cancel' ? '−' + abs(l.qty) : l.qty }} ×</b> {{ l.name }}<small *ngIf="l.name_ar" dir="rtl">{{ l.name_ar }}</small><small *ngIf="l.mods?.length">+ {{ l.mods.join(', ') }}</small><small *ngIf="l.note">“{{ l.note }}”</small><small *ngIf="l.seat">seat {{ l.seat }}</small></div>
      <button type="button" class="pri" (click)="bump(t)" [attr.data-kds-bump]="t.id">{{ t.kind === 'cancel' ? 'Seen' : t.status === 'new' ? 'Start' : t.status === 'cooking' ? 'Ready' : 'Served' }}</button>
    </div>
    <p class="pos-muted" *ngIf="data && !data.tickets.length">No tickets.</p>
  </main>
</div>`,
  styles: [`.kds-grid{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;padding:10px;align-content:start}
    .kds-t{background:var(--panel);border:2px solid var(--line);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px}
    .kds-t.late{border-color:#e53935}.kds-t.ready{border-color:#43a047}.kds-h{display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between}
    .kds-m{font-weight:800;font-size:1.3em}.kds-l small{display:block;color:var(--muted)}.kds-t.late .kds-m{color:#ff6b6b}
    .kds-t.cancel{border-color:#e53935;background:#3a1515}.kds-x{background:#e53935;color:#fff;font-weight:800;text-align:center;border-radius:6px;padding:4px}
    .kds-t.cancel .kds-l{text-decoration:line-through}.kds-tags{display:flex;gap:8px;flex-wrap:wrap;color:#ffb74d;font-weight:700}`],
})
export class PosKdsComponent implements OnInit, OnDestroy {
  c!: ZaClient; station = 0; stations: any[] = []; data: any = null; err = ''; at = ''; private timer: any;
  printHere = false; printed = 0; private printing = false;
  abs(x: any): number { return Math.abs(+x || 0); }
  constructor(private api: ZaApiService, private route: ActivatedRoute, private host: ElementRef<HTMLElement>) {}
  async ngOnInit(): Promise<void> {
    this.c = this.api.for('zeo-pos');
    try { document.body.appendChild(this.host.nativeElement); } catch { /* keep it */ }
    try { this.station = +(this.route.snapshot.queryParamMap.get('station') || localStorage.getItem('zeo-kds-station') || 0); this.printHere = localStorage.getItem('zeo-kds-print') === '1'; } catch { /* defaults */ }
    try { this.stations = (await this.c.get<any>('pos/kds/')).stations || []; } catch (e: any) { this.err = ZaApiService.error(e); }
    await this.load();
    this.timer = setInterval(() => this.load(), 10000);
  }
  ngOnDestroy(): void { clearInterval(this.timer); try { this.host.nativeElement.remove(); } catch { /* gone */ } }
  save(): void { try { localStorage.setItem('zeo-kds-station', String(this.station)); localStorage.setItem('zeo-kds-print', this.printHere ? '1' : '0'); } catch { /* not kept */ } }
  /** the KOTs waiting for the store's printers, printed from this screen */
  async printKots(): Promise<void> {
    if (!this.printHere || this.printing || !this.data?.store) return;
    this.printing = true;
    try {
      const tickets = (await this.c.post<any>('pos/kot_claim/', { store: this.data.store })).tickets || [];
      const failed: number[] = [];
      for (const k of tickets) {
        try { await printImage({ route: k.route, address: k.address, hub: this.data.hub, paper: k.paper, copies: k.copies }, drawKot(k), { cut: true }); this.printed++; }
        catch (e: any) { failed.push(k.id); this.err = 'KOT not printed: ' + (e?.message || e); }
      }
      if (failed.length) await this.c.post('pos/kot_failed/', { ids: failed });
    } catch (e: any) { this.err = ZaApiService.error(e); } finally { this.printing = false; }
  }
  async load(): Promise<void> {
    if (!this.station) return;
    try { this.data = await this.c.get('pos/kds/', { station: this.station }); this.err = ''; this.at = new Date().toLocaleTimeString(); } catch (e: any) { this.err = ZaApiService.error(e); }
    await this.printKots();
  }
  async bump(t: any): Promise<void> { try { await this.c.post('pos/bump/', { ticket: t.id }); await this.load(); } catch (e: any) { this.err = ZaApiService.error(e); } }
}
