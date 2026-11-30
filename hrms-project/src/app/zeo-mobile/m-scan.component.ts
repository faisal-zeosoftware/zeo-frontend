import { ChangeDetectorRef, Component, ElementRef, HostListener, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { I18N_UI } from '../shared-ui/i18n.service';
import { ZeoMobileService, T, errText } from './m.service';

/**
 * v1.96.0 (#243) – /m/scan: receive, pick, count and transfer by scanning on the phone, with or without the internet.
 * Each scan is kept on the phone first (with its own id) and sent to the draft stock document when the phone is online; the server adds
 * a scan once however often it is sent. The items' codes are kept on the phone so a scan is recognised offline too.
 */
const KQ = 'zeo_scan_queue', KC = 'zeo_scan_catalogue', KD = 'zeo_scan_docs';
function lsGet(k: string): any { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }
function lsPut(k: string, v: any): void { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage off */ } }
function uid(): string { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }

@Component({
  selector: 'zm-scan',
  standalone: true,
  imports: [CommonModule, FormsModule, ...I18N_UI],
  styleUrls: ['./m.css'],
  template: `
<header class="ptitle"><button type="button" class="back" (click)="back()" [attr.aria-label]="'Back' | t"><span class="material-icons" aria-hidden="true">arrow_back</span></button>
  <h1>{{ (doc ? doc.kind_label + ' ' + doc.number : 'Scan stock') | t }}</h1>
  <span class="net" [class.off]="!online">{{ (online ? 'Online' : 'Offline') | t }}</span></header>
<main class="page">
  <div class="mmsg" *ngIf="msg">{{ msg }}</div>
  <div class="mmsg ok" *ngIf="ok">{{ ok }}</div>
  <section class="card" *ngIf="pending() > 0">
    <div class="li" style="border:0;padding:0"><span class="ic"><span class="material-icons" aria-hidden="true">cloud_upload</span></span>
      <span class="tx"><b>{{ '{0} scans waiting to be sent' | t:pending() }}</b><span>{{ (online ? 'They are sent now.' : 'They are sent when the phone is online.') | t }}</span></span>
      <button type="button" class="mbtn sm" (click)="sync()" [disabled]="!online || busy">{{ 'Send' | t }}</button></div>
  </section>

  <ng-container *ngIf="!doc">
    <section class="card"><h2>{{ 'Documents to scan into' | t }}</h2><div class="list">
      <button type="button" class="li" *ngFor="let d of docs" (click)="open(d)"><span class="ic"><span class="material-icons" aria-hidden="true">{{ icon(d.kind) }}</span></span>
        <span class="tx"><b>{{ d.kind_label }} {{ d.number }}</b><span>{{ d.warehouse }}<ng-container *ngIf="d.partner"> · {{ d.partner }}</ng-container> · {{ '{0} lines' | t:d.lines }}</span></span>
        <span class="material-icons chev" aria-hidden="true">chevron_right</span></button>
      <div class="empty" *ngIf="loaded && !docs.length"><span class="material-icons">qr_code_scanner</span>{{ 'No draft receipt, picking, count or transfer. Start one below.' | t }}</div>
    </div></section>
    <section class="card" *ngIf="online"><h2>{{ 'Start' | t }}</h2>
      <label class="fld">{{ 'What' | t }}<select [(ngModel)]="newKind"><option *ngFor="let k of kinds" [value]="k.value">{{ k.label }}</option></select></label>
      <label class="fld">{{ 'Warehouse' | t }}<select [(ngModel)]="newWh"><option *ngFor="let w of whs" [ngValue]="w.id">{{ w.code }} {{ w.name }}</option></select></label>
      <label class="fld" *ngIf="newKind === 'transfer'">{{ 'To warehouse' | t }}<select [(ngModel)]="newTo"><option *ngFor="let w of whs" [ngValue]="w.id">{{ w.code }} {{ w.name }}</option></select></label>
      <button type="button" class="mbtn" (click)="start()" [disabled]="busy || !newKind || !newWh">{{ 'Start scanning' | t }}</button>
    </section>
  </ng-container>

  <ng-container *ngIf="doc">
    <section class="card">
      <label class="fld">{{ 'Scan or type the code (item, lot, serial, bin)' | t }}
        <input #code [(ngModel)]="code" (keyup.enter)="add()" autocomplete="off" autocapitalize="off" inputmode="text" [placeholder]="'Barcode' | t"></label>
      <div style="display:flex;gap:8px">
        <label class="fld" style="flex:1">{{ 'Quantity' | t }}<input type="number" [(ngModel)]="qty" min="0" step="any"></label>
        <label class="fld" style="flex:1">{{ 'Bin' | t }}<input [(ngModel)]="bin" [placeholder]="'Optional' | t"></label>
      </div>
      <button type="button" class="mbtn" (click)="add()" [disabled]="!code">{{ 'Add' | t }}</button>
      <p class="empty" style="padding:6px 0 0" *ngIf="last">{{ last }}</p>
    </section>
    <section class="card"><h2>{{ 'Scanned' | t }}</h2><div class="list">
      <div class="li" *ngFor="let s of mine()"><span class="ic"><span class="material-icons" aria-hidden="true">{{ s.result === 'ok' ? 'check_circle' : (s.result === 'error' ? 'error' : 'schedule') }}</span></span>
        <span class="tx"><b>{{ s.name || s.code }}</b><span>{{ s.qty }}<ng-container *ngIf="s.bin"> · {{ 'bin {0}' | t:s.bin }}</ng-container> · {{ (s.message || (s.result ? '' : 'Waiting to be sent')) | t }}</span></span></div>
      <div class="empty" *ngIf="!mine().length">{{ 'Nothing scanned yet.' | t }}</div>
    </div></section>
    <button type="button" class="mbtn ghost" (click)="close()">{{ 'Done – back to the documents' | t }}</button>
  </ng-container>
</main>`,
  styles: [`.net{margin-left:auto;font-size:12px;padding:3px 9px;border-radius:12px;background:#e3f5ea;color:#1e6b4f}.net.off{background:#fde8e8;color:#9a2b2b}
            .fld{display:flex;flex-direction:column;gap:4px;font-size:13px;margin-bottom:10px}.fld input,.fld select{font:inherit;font-size:16px;padding:10px;border:1px solid #cfd6df;border-radius:10px}`],
})
export class MScanComponent implements OnInit, OnDestroy {
  @ViewChild('code') codeEl?: ElementRef<HTMLInputElement>;
  online = navigator.onLine; loaded = false; busy = false; msg = ''; ok = ''; last = '';
  docs: any[] = []; kinds: any[] = []; whs: any[] = []; doc: any = null;
  newKind = 'receipt'; newWh: any = null; newTo: any = null;
  code = ''; qty: number = 1; bin = '';
  queue: any[] = lsGet(KQ) || [];
  index: Record<string, any> = {};
  private timer: any;

  constructor(private m: ZeoMobileService, private cd: ChangeDetectorRef) {}

  async ngOnInit(): Promise<void> {
    this.docs = lsGet(KD) || [];
    this.buildIndex(lsGet(KC));
    await this.load();
    this.timer = setInterval(() => { if (this.online && this.pending()) { void this.sync(); } }, 20000);
  }
  ngOnDestroy(): void { clearInterval(this.timer); }

  @HostListener('window:online') goOnline(): void { this.online = true; void this.sync(); void this.load(); }
  @HostListener('window:offline') goOffline(): void { this.online = false; this.cd.detectChanges(); }

  async load(): Promise<void> {
    if (!this.online) { this.loaded = true; this.cd.detectChanges(); return; }
    try {
      const r: any = await this.m.get('/zeo-inventory/api/scan/docs/');
      this.docs = r.docs || []; this.kinds = r.kinds || []; this.whs = r.warehouses || [];
      this.newWh = this.newWh || this.whs[0]?.id || null;
      lsPut(KD, this.docs);
      const c: any = await this.m.get('/zeo-inventory/api/scan/catalogue/');
      lsPut(KC, c); this.buildIndex(c);
    } catch (e) { this.msg = errText(e, 'The documents could not be loaded – the ones kept on the phone are shown.'); }
    this.loaded = true; this.cd.detectChanges();
  }

  buildIndex(c: any): void {
    this.index = {};
    for (const it of c?.items || []) { for (const k of it.codes || []) { this.index[String(k).toLowerCase()] = it; } }
  }

  icon(k: string): string { return ({ receipt: 'move_to_inbox', delivery: 'outbox', count: 'fact_check', transfer: 'swap_horiz' } as any)[k] || 'inventory_2'; }
  pending(): number { return this.queue.filter(s => !s.result).length; }
  mine(): any[] { return this.queue.filter(s => this.doc && s.doc === this.doc.id).slice().reverse(); }

  open(d: any): void { this.doc = d; this.msg = this.ok = this.last = ''; this.cd.detectChanges(); setTimeout(() => this.codeEl?.nativeElement.focus(), 50); }
  close(): void { this.doc = null; void this.load(); }
  back(): void { if (this.doc) { this.close(); } else { history.back(); } }

  async start(): Promise<void> {
    this.busy = true; this.msg = '';
    try {
      const d: any = await this.m.post('/zeo-inventory/api/scan/docs/', { kind: this.newKind, warehouse: this.newWh, to_warehouse: this.newTo });
      const k = this.kinds.find(x => x.value === d.kind);
      const doc = { id: d.id, number: d.number, kind: d.kind, kind_label: k ? k.label : d.kind, warehouse_id: d.warehouse_id, lines: 0 };
      this.docs.unshift(doc); lsPut(KD, this.docs); this.open(doc);
    } catch (e) { this.msg = errText(e, 'The document could not be started.'); }
    this.busy = false; this.cd.detectChanges();
  }

  add(): void {
    const code = (this.code || '').trim();
    if (!code || !this.doc) { return; }
    const it = this.index[code.toLowerCase()];
    const s = { uid: uid(), doc: this.doc.id, code, qty: Number(this.qty) || 1, bin: (this.bin || '').trim(), at: new Date().toISOString(),
                name: it ? it.name : '', result: '', message: it ? '' : T('Not known on the phone – checked when sent') };
    this.queue.push(s); lsPut(KQ, this.queue);
    this.last = it ? T('{0} – {1} {2}', it.name, s.qty, it.unit || '') : T('{0} kept – checked when sent', code);
    this.code = ''; this.qty = 1; this.cd.detectChanges();
    this.codeEl?.nativeElement.focus();
    if (this.online) { void this.sync(); }
  }

  async sync(): Promise<void> {
    if (this.busy || !this.online) { return; }
    const byDoc: Record<string, any[]> = {};
    for (const s of this.queue) { if (!s.result) { (byDoc[s.doc] = byDoc[s.doc] || []).push(s); } }
    if (!Object.keys(byDoc).length) { return; }
    this.busy = true; let sent = 0, bad = 0;
    for (const [docId, scans] of Object.entries(byDoc)) {
      try {
        const r: any = await this.m.post('/zeo-inventory/api/scan/sync/', { doc: Number(docId), scans: scans.map(s => ({ uid: s.uid, code: s.code, qty: s.qty, bin: s.bin, at: s.at })) });
        for (const x of r.results || []) {
          const s = this.queue.find(q => q.uid === x.uid);
          if (s) { s.result = x.result; s.message = x.message; if (x.result === 'ok') { sent++; } else { bad++; } }
        }
      } catch (e: any) {
        if (e?.status === 404 || e?.status === 409) {   // the document was posted or removed: the scans stay on the phone, marked
          for (const s of scans) { s.result = 'error'; s.message = errText(e, 'The document cannot take scans any more.'); bad++; }
        } else { this.msg = errText(e, 'The scans could not be sent – they stay on the phone.'); break; }
      }
    }
    this.queue = this.queue.filter(s => !s.result || Date.now() - Date.parse(s.at) < 3 * 86400000);   // sent scans kept 3 days for the list
    lsPut(KQ, this.queue);
    if (sent || bad) { this.ok = T('{0} scans sent', sent) + (bad ? ' · ' + T('{0} not added – see the list', bad) : ''); }
    this.busy = false; this.cd.detectChanges();
  }
}
