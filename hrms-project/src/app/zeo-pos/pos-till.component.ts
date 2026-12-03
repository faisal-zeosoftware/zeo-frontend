/** v1.94.0 ZEO POS – the till. One screen for every counter, in five layouts (Standard; A supermarket lane; B restaurant tables – v1.96.0;
 *  C boutique catalogue; D Arabic right to left; E mobile handheld) and five themes (Daylight, Night, Souq, Express, Fresh), chosen per register
 *  or per cashier. PIN sign-in, shift with float, paid in / out, safe drop, no sale, X report, Z close with the cash count by notes and coins;
 *  scan (keyboard-wedge scanners, scale barcodes with the weight or the price inside), search, categories; customer by phone or quick add;
 *  line and bill discounts with a reason and the supervisor PIN above the limit; park and recall, layaway, customer orders; returns and
 *  exchanges by the receipt, refunds to the original method or store credit; cash in AED and foreign cash at the day's rate with the change in
 *  AED, card with its reference, split payments, tips, gift cards, store credit, points, credit sales; receipts in English and Arabic (simplified
 *  tax invoice, tax invoice for a VAT-registered customer above AED 10,000, tax credit note, gift receipt).
 *  Light offline: the catalogue and the PIN hashes in IndexedDB, sales queued with the register's own receipt number and a hidden unique id,
 *  uploaded oldest first when the internet is back ("Offline – N sales waiting"). */
import { Component, ElementRef, HostListener, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ZaApiService, ZaClient } from '../zeo-apps/za-api.service';
import { PosStore, pinOk, r2, scaleCode, sha256hex, splitVat, uuid4 } from './pos-store';
import { tr } from './pos-i18n';
import * as QRCode from 'qrcode';
import { Target, barcodeCanvas, btName, btPair, btSupported, drawKot, drawReceipt, openDrawer, printImage, sendBt, sendHub } from './pos-print';
import { CashMachine, Pole, cashdroPay, displayPush, gs1Parse, gtinKeys, openOnSecondScreen, poleConnect, poleLine, poleShow, serialOk } from './pos-device';

type Modal = '' | 'register' | 'pin' | 'open' | 'pay' | 'approve' | 'customer' | 'return' | 'cash' | 'close' | 'x' | 'recall' | 'mods' | 'menu' | 'stock' | 'receipt' | 'line' | 'gift'
  | 'prompt' | 'grid' | 'check' | 'orders' | 'dues' | 'booking' | 'eod' | 'margin' | 'askprint' | 'kiosk'
  | 'warranty' | 'repairs' | 'repair' | 'event' | 'tickets' | 'tip' | 'cashm';   // v1.99.0

@Component({
  selector: 'app-pos-till',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styleUrls: ['./pos.css'],
  templateUrl: './pos-till.component.html',
})
export class PosTillComponent implements OnInit, OnDestroy {
  c!: ZaClient;
  boot: any = null;
  regs: any[] = [];
  regId = 0;
  me: any = null;                 // the cashier signed in with the PIN
  shift: any = null;
  lang = 'en';
  layout = 'standard';
  theme = 'daylight';
  online = navigator.onLine;
  waiting = 0;
  syncing = false;
  persisted = true;
  lastNo = 0;
  modal: Modal = '';
  msg = '';
  err = '';
  busy = false;
  // catalogue
  q = '';
  cat: number | null = null;
  view: any[] = [];
  itemsById: Record<number, any> = {};
  byBarcode: Record<string, any> = {};
  // the bill
  bill: any = this.newBill();
  sel = -1;
  pays: any[] = [];
  payMethod: any = null;
  payAmount = '';
  payRef = '';
  payCard = '';
  payTip = '';
  keypad = '';
  // dialogs
  pin = '';
  pinCashier: any = null;
  approvalPin = '';
  approvalText: string[] = [];
  approvalThen: ((pin: string) => void) | null = null;
  floatAmt = '';
  cashKind = 'in';
  cashAmt = '';
  cashReason: any = null;
  cashNote = '';
  count: Record<string, number> = {};
  closeNote = '';
  xrep: any = null;
  zrep: any = null;
  custQ = '';
  custs: any[] = [];
  newCust: any = { name: '', phone: '', trn: '', member: false };
  retNo = '';
  ret: any = null;
  retReason: any = null;
  parked: any[] = [];
  modItem: any = null;
  modGroups: any[] = [];
  modPick: Record<string, boolean> = {};
  stockRows: any[] = [];
  receipt: any = null;
  coupon = '';
  floors: any[] = [];
  floor = 0;
  lineEdit: any = null;
  lineDisc = '';
  linePrice = '';
  lineReason: any = null;
  giftCode = '';
  giftAmt = '';
  private wedge = '';
  private wedgeAt = 0;
  private timer: any = null;
  private display: BroadcastChannel | null = null;

  constructor(private api: ZaApiService, private route: ActivatedRoute, private router: Router, private host: ElementRef<HTMLElement>) {}

  Math = Math;
  t(s: string): string { return tr(s, this.lang); }
  modNames(l: any): string { return (l.modifiers || []).map((m: any) => this.lang === 'ar' && m.name_ar ? m.name_ar : m.name).join(', '); }
  get rtl(): boolean { return this.lang === 'ar' || this.layout === 'arabic'; }
  get st(): any { return this.boot?.settings || {}; }
  /** v1.98.0 an advanced feature is used only when it is switched on in POS settings › Features */
  on(f: string): boolean { const x = this.boot?.features; return !x || x[f] !== false; }
  get inclusive(): boolean { const r = this.boot?.register; return r && r.inclusive !== undefined && r.inclusive !== null ? !!r.inclusive : this.st.inclusive !== false; }
  get training(): boolean { return !!this.me?.training; }
  get kiosk(): boolean { return this.layout === 'kiosk'; }
  get cur(): string { return this.st.currency || 'AED'; }
  get reasons(): any[] { return this.boot?.reasons || []; }
  reasonsOf(k: string): any[] { return this.reasons.filter((r: any) => r.kind === k); }
  get methods(): any[] {
    const allowed: number[] = this.on('till_pages') ? (this.boot?.register?.methods || []) : [];
    return (this.boot?.methods || []).filter((m: any) => (this.online || m.offline) && (!allowed.length || allowed.includes(m.id)) && (!this.kiosk || m.kiosk));
  }
  get notes(): string[] { return this.st.notes || ['1000', '500', '200', '100', '50', '20', '10', '5']; }
  get coins(): string[] { return this.st.coins || ['1', '0.5', '0.25']; }
  name(x: any): string { return this.lang === 'ar' && x?.name_ar ? x.name_ar : (x?.name || ''); }
  money(x: any): string { return (+x || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  async ngOnInit(): Promise<void> {
    this.c = this.api.for('zeo-pos');
    // the till is full screen: above the menus of ZEO (the side menu would cover it otherwise)
    try { document.body.appendChild(this.host.nativeElement); } catch { /* keep it where it is */ }
    this.regId = +(this.route.snapshot.queryParamMap.get('register') || localStorage.getItem('zeo-pos-register') || 0);
    this.lang = localStorage.getItem('zeo-pos-lang') || 'en';
    window.addEventListener('online', this.onOnline);
    window.addEventListener('offline', this.onOffline);
    this.registerWorker();
    this.persisted = await PosStore.persist();
    await this.load();
    this.waiting = await PosStore.count();
    this.timer = setInterval(() => this.tick(), 30000);
    try { this.display = new BroadcastChannel('zeo-pos-display'); } catch { this.display = null; }
    if (this.display) this.display.onmessage = e => { if (e.data?.hello) this.displayHello(); };   // v1.99.0 a display window opened: its settings and the bill
  }

  ngOnDestroy(): void {
    try { this.host.nativeElement.remove(); } catch { /* gone */ }
    window.removeEventListener('online', this.onOnline);
    window.removeEventListener('offline', this.onOffline);
    clearInterval(this.timer);
    this.display?.close();
  }

  private onOnline = () => { this.online = true; this.flush(); };
  private onOffline = () => { this.online = false; };

  /** a page that cannot be closed while sales are waiting (the data would stay, but the cashier is told) */
  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(e: BeforeUnloadEvent): void { if (this.waiting) { e.preventDefault(); e.returnValue = ''; } }

  private registerWorker(): void {
    try {
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('/pos-sw.js').catch(() => undefined);
      if (!document.querySelector('link[rel=manifest]')) {
        const l = document.createElement('link'); l.rel = 'manifest'; l.href = '/pos.webmanifest'; document.head.appendChild(l);
      }
    } catch { /* no service worker in this browser */ }
  }

  async load(): Promise<void> {
    this.err = '';
    try {
      const b: any = await this.c.get('pos/boot/', this.regId ? { register: this.regId } : {});
      this.regs = b.registers || [];
      if (!this.regId || !b.register) { this.modal = 'register'; return; }
      this.boot = b;
      await PosStore.set('boot:' + this.regId, b);
      this.online = true;
    } catch (e: any) {
      let cached = this.regId ? await PosStore.get('boot:' + this.regId) : null;
      const hubUrl = cached?.store?.mode === 'hub' ? (cached.store.hub_url || '') : '';
      if (hubUrl) {   // phase 2: the newest catalogue from the store hub
        try { const r = await fetch(hubUrl.replace(/\/$/, '') + '/pos-hub/catalogue'); if (r.ok) { const c = await r.json(); cached = { ...cached, ...c, register: cached.register, shift: cached.shift }; } } catch { /* the cached one */ }
      }
      if (!cached) { this.err = ZaApiService.error(e, 'The POS could not be opened.'); if (e?.status === 0 || !navigator.onLine) this.err = this.t('Waiting for the internet'); return; }
      this.boot = cached; this.regs = cached.registers || []; this.online = false;
    }
    this.lastNo = Math.max(this.boot.register.last_no || 0, +(localStorage.getItem('zeo-pos-last:' + this.regId) || 0));
    this.layout = this.boot.register.layout; this.theme = this.boot.register.theme;
    this.index();
    this.shift = this.boot.shift;
    const saved = localStorage.getItem('zeo-pos-cashier:' + this.regId);
    const c = saved ? (this.boot.cashiers || []).find((x: any) => x.id === +saved) : null;
    if (c && this.shift && this.shift.cashier === c.id) this.signIn(c); else this.modal = 'pin';
    if (this.layout === 'tables') this.loadFloor();
  }

  private index(): void {
    this.itemsById = {}; this.byBarcode = {};
    const rp = this.boot.register?.prices || {}; const dv = this.boot.register?.default_vat;
    for (const it of this.boot.items || []) {
      if (rp[it.id] !== undefined) it.price = rp[it.id];   // v1.98.0 the register's price list
      if (!it.tax && dv !== null && dv !== undefined) it.vat = dv;   // items without a VAT code: the register's default VAT
      this.itemsById[it.id] = it;
      if (it.barcode) this.byBarcode[it.barcode] = { item: it, factor: 1 };
      if (it.code) this.byBarcode[it.code.toUpperCase()] = { item: it, factor: 1 };
      if (it.number) this.byBarcode[it.number.toUpperCase()] = { item: it, factor: 1 };
      for (const u of it.units || []) this.byBarcode[u.barcode] = { item: it, factor: u.factor, uom: u.uom, uom_code: u.uom_code };
    }
    this.soldOut = new Set(this.boot.sold_out || []);
    if (this.boot.company?.logo && !this.logoImg) { const im = new Image(); im.onload = () => this.logoImg = im; im.src = this.boot.company.logo; }
    if (this.cat === null && this.on('till_pages') && this.boot.register?.start_category) this.cat = this.boot.register.start_category;
    if (!this.bill.order_type) { const d = this.orderTypes.find((o: any) => o.default); if (d) this.setOrderType(d); }
    if (this.bill.vat_treatment === undefined || this.bill.vat_treatment === '') this.bill.vat_treatment = this.on('bill_vat') ? (this.boot.register?.vat_treatment || '') : '';
    this.filter();
  }

  chooseRegister(r: any): void { this.regId = r.id; localStorage.setItem('zeo-pos-register', String(r.id)); this.modal = ''; this.load(); }

  // ------------------------------------------------------------------ cashier and shift
  pinFor(c: any): void { this.pinCashier = c; this.pin = ''; }
  pinKey(k: string): void { if (k === 'C') this.pin = ''; else if (k === '<') this.pin = this.pin.slice(0, -1); else if (this.pin.length < 8) this.pin += k; }

  async pinGo(): Promise<void> {
    const c = this.pinCashier; if (!c || !this.pin) return;
    this.err = '';
    try {
      if (this.online) await this.c.post('pos/pin/', { register: this.regId, cashier: c.id, pin: this.pin });
      else if (!(await pinOk(this.pin, c.pin))) throw { error: { detail: 'Wrong PIN.' } };
      this.signIn(c);
    } catch (e: any) { this.err = ZaApiService.error(e, 'Wrong PIN.'); this.pin = ''; }
  }

  signIn(c: any): void {
    this.me = c; this.pin = ''; this.pinCashier = null;
    localStorage.setItem('zeo-pos-cashier:' + this.regId, String(c.id));
    if (c.layout) this.layout = c.layout;
    if (c.theme) this.theme = c.theme;
    if (c.language && !localStorage.getItem('zeo-pos-lang')) this.lang = c.language;
    this.modal = this.shift ? '' : 'open';
    this.focusScan();
  }

  signOut(): void { this.me = null; localStorage.removeItem('zeo-pos-cashier:' + this.regId); this.modal = 'pin'; }

  async openShift(): Promise<void> {
    this.err = '';
    try {
      this.shift = await this.c.post('pos/open/', { register: this.regId, cashier: this.me.id, float: +this.floatAmt || 0 });
      this.modal = ''; this.floatAmt = ''; this.focusScan();
    } catch (e: any) { this.err = ZaApiService.error(e); }
  }

  setLang(l: string): void { this.lang = l; localStorage.setItem('zeo-pos-lang', l); }

  // ------------------------------------------------------------------ items
  filter(): void {
    const q = this.q.trim().toLowerCase();
    let xs = (this.boot?.items || []) as any[];
    const rc: number[] = this.on('till_pages') ? (this.posCats ? this.boot?.register?.pos_categories || [] : this.boot?.register?.categories || []) : [];
    if (rc.length) xs = xs.filter(x => this.posCats ? (x.pos_cats || []).some((c: number) => rc.includes(c)) : rc.includes(x.category));
    if (this.brand) { const b = this.brand; xs = xs.filter(x => (b.categories || []).includes(x.category) || (x.pos_cats || []).some((c: number) => (b.pos_categories || []).includes(c))); }
    if (this.page) { const keys = (this.page.keys || []); this.view = keys.map((k: any) => this.itemsById[k.product] ? { ...this.itemsById[k.product], key: k } : null).filter((x: any) => x); return; }
    if (this.cat) xs = xs.filter(x => this.posCats ? (x.pos_cats || []).includes(this.cat) : x.category === this.cat);
    if (q) xs = xs.filter(x => (x.name || '').toLowerCase().includes(q) || (x.name_ar || '').includes(this.q.trim()) || (x.barcode || '').startsWith(q) || (x.code || '').toLowerCase().startsWith(q));
    this.view = xs.slice(0, 120);
  }
  /** v1.98.0 the POS categories when they are set up, else the item categories (limited to the register's when it has some) */
  get posCats(): boolean { return (this.boot?.pos_categories || []).length > 0; }
  get cats(): any[] {
    const items = this.boot?.items || [];
    const rc: number[] = this.on('till_pages') ? (this.posCats ? this.boot?.register?.pos_categories || [] : this.boot?.register?.categories || []) : [];
    if (this.posCats) return (this.boot.pos_categories || []).filter((c: any) => (!rc.length || rc.includes(c.id)) && items.some((i: any) => (i.pos_cats || []).includes(c.id)));
    return (this.boot?.categories || []).filter((c: any) => (!rc.length || rc.includes(c.id)) && items.some((i: any) => i.category === c.id));
  }
  page: any = null; brand: any = null; soldOut = new Set<number>();
  get pages(): any[] { return this.on('till_pages') ? this.boot?.register?.quick_pages || [] : []; }
  pickPage(p: any): void { this.page = this.page === p ? null : p; this.cat = null; this.filter(); }
  pickCat(id: number | null): void { this.cat = id; this.page = null; this.filter(); }
  /** sold out, or its menu is not on now (menus by time of day) */
  unavailable(it: any): string {
    if (this.soldOut.has(it.id)) return this.t('Sold out');
    if (this.on('kitchen_plus')) {
      const now = new Date(); const wd = (now.getDay() + 6) % 7; const hm = now.toTimeString().slice(0, 5);
      const ruled: any[] = (this.boot?.schedules || []).filter((s: any) => (s.categories || []).includes(it.category) || (s.pos_categories || []).some((c: number) => (it.pos_cats || []).includes(c)));
      if (ruled.length && !ruled.some((s: any) => (!s.days?.length || s.days.map(Number).includes(wd)) && (s.from <= s.to ? hm >= s.from && hm < s.to : hm >= s.from || hm < s.to))) return this.t('Not on the menu now');
    }
    return '';
  }

  /** keyboard-wedge scanners type fast and end with Enter */
  @HostListener('window:keydown', ['$event'])
  key(e: KeyboardEvent): void {
    const tag = ((e.target as HTMLElement)?.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || this.modal) return;
    const now = Date.now();
    if (now - this.wedgeAt > 80) this.wedge = '';
    this.wedgeAt = now;
    if (e.key === 'Enter') { if (this.wedge.length >= 4) { this.scan(this.wedge); e.preventDefault(); } this.wedge = ''; return; }
    if (e.key.length === 1) this.wedge += e.key;
  }

  scanBox(): void { const code = this.q.trim(); if (!code) return; if (this.scan(code)) { this.q = ''; this.filter(); } }

  scan(code: string): boolean {
    code = code.trim();
    if (/^GO-?[A-Z0-9]{6}$/i.test(code) && this.on('scan_go') && this.online) { this.goBasket(code.toUpperCase()); return true; }   // v1.99.0 a Scan & Go basket
    if (this.gs1(code)) return true;   // v1.99.0 a GS1 barcode
    const hit = this.byBarcode[code] || this.byBarcode[code.toUpperCase()];
    if (hit) { this.add(hit.item, hit.factor > 1 ? 1 : 1, { uom: hit.uom, factor: hit.factor, price: hit.factor !== 1 ? r2(hit.item.price * hit.factor) : undefined }); return true; }
    const sc = scaleCode(code, this.boot.register.scale_prefix);
    if (sc) {
      const it = (this.boot.items || []).find((x: any) => x.code === sc.item || x.number === sc.item || (x.barcode || '').startsWith(code.slice(0, 7)));
      if (it) { const qty = sc.kind === 'weight' ? sc.value : (it.price ? Math.round(sc.value / it.price * 1000) / 1000 : 1); this.add(it, qty, { scale: sc.kind }); return true; }
    }
    if (this.online) {
      this.c.get('pos/item/', { register: this.regId, code }).then((x: any) => {
        const it = this.itemsById[x.id] || { id: x.id, name: x.name, name_ar: x.name_ar, price: x.price, vat: x.vat, tracking: x.tracking };
        this.add(it, x.qty || 1, { uom: x.uom, factor: x.factor, scale: x.scale });
      }).catch(e => {
        if (/^[A-Z0-9]{1,12}-[A-Z0-9-]*\d{4,}$/i.test(code) && !this.bill.lines.length) {   // v1.98.0 the barcode of a receipt: its return starts
          this.startReturn(); this.retNo = code.toUpperCase(); this.findReceipt(); return;
        }
        this.flash(ZaApiService.error(e), true);
      });
      return true;
    }
    this.flash(`${code}: ?`, true);
    return false;
  }

  tap(it: any): void {
    const groups = (this.boot.modifiers || []).filter((g: any) => (g.products || []).includes(it.id));
    if (groups.length) { this.modItem = it; this.modGroups = groups; this.modPick = {}; this.modal = 'mods'; return; }
    this.add(it, 1);
  }

  pickMod(g: any, i: number, on: boolean): void {
    if (on && g.max === 1) (g.options || []).forEach((_: any, j: number) => this.modPick[g.id + ':' + j] = false);   // one choice: the others are cleared
    this.modPick = { ...this.modPick, [g.id + ':' + i]: on };
  }

  modsOk(): void {
    const mods: any[] = [];
    for (const g of this.modGroups) {
      const chosen = (g.options || []).filter((o: any, i: number) => this.modPick[g.id + ':' + i]);
      if ((g.required || g.min) && chosen.length < Math.max(1, g.min || 0)) { this.flash(`${this.name(g)}: ${this.t('Required')}`, true); return; }
      if (g.max && chosen.length > g.max) { this.flash(`${this.name(g)}: max ${g.max}`, true); return; }
      for (const o of chosen) mods.push({ group: g.name, name: o.name, name_ar: o.name_ar, price: +o.price || 0, product: o.product || null, qty: o.qty || 1 });
    }
    this.add(this.modItem, 1, { modifiers: mods });
    this.modal = ''; this.modItem = null;
  }

  add(it: any, qty = 1, o: any = {}): void {
    if (!this.me || !this.shift) { this.modal = this.me ? 'open' : 'pin'; return; }
    const na = this.unavailable(it); if (na && this.bill.kind === 'sale') { this.flash(`${it.name}: ${na}`, true); return; }
    if (!o.variantDone && this.on('variants') && this.boot?.variants?.[it.id]) { this.openGrid(it, qty); return; }
    if (!o.promptDone && this.on('prompts')) { const ps = this.itemPrompts(it); if (ps.length) { this.askPrompts(ps, ans => this.add(it, qty, { ...o, promptDone: true, answers: ans })); return; } }
    if (!o.eventDone && this.bill.kind === 'sale' && this.eventsOf(it).length) { this.evItem = it; this.evQty = qty; this.modal = 'event'; return; }   // v1.99.0 which event
    if (o.price === undefined) { const p = this.priceOf(it); if (p !== it.price) o = { ...o, price: p }; }
    if (this.bill.kind === 'return' && this.bill.original) { this.flash('Find the receipt', true); return; }
    const same = !o.modifiers?.length && !o.scale && !o.event && !o.serial && this.bill.lines.findIndex((l: any) => l.product === it.id && !l.discount && !l.modifiers?.length && l.price === (o.price ?? it.price) && !l.sent);
    if (same !== false && same >= 0 && it.tracking !== 'serial') { this.bill.lines[same].qty = r2(this.bill.lines[same].qty + qty); this.sel = same; }
    else {
      this.bill.lines.push({ product: it.id, name: o.eventName ? `${it.name} – ${o.eventName}`.slice(0, 200) : it.name, name_ar: it.name_ar, qty, price: o.price ?? it.price, vat: it.vat, discount: 0, reason: null, promo: '',
                             uom: o.uom || null, factor: o.factor || 1, scale: o.scale || '', modifiers: o.modifiers || [], note: '', tracking: it.tracking,
                             lot: o.lot || '', serial: o.serial || '', expiry: o.expiry || null, course: 0, seat: 0, min_price: it.min_price, salesperson: null, answers: o.answers || [],
                             event: o.event || null });
      this.sel = this.bill.lines.length - 1;
      if (it.tracking === 'serial' && !o.serial) { this.lineEdit = this.bill.lines[this.sel]; this.linePrice = ''; this.lineDisc = ''; this.modal = 'line'; }
    }
    this.bill.priced = false;
    this.show();
  }

  lineTotal(l: any): number { const mod = (l.modifiers || []).reduce((s: number, m: any) => s + (+m.price || 0), 0); return r2((l.price + mod) * l.qty - (l.discount || 0)); }
  lineVat(l: any): { net: number; vat: number } { return splitVat(this.lineTotal(l), this.bill.vat_treatment ? 0 : (l.vat || 0), this.inclusive); }
  get total(): number {
    if (!this.inclusive || this.bill.vat_treatment) return r2(this.net + this.vat + this.svc);   // prices before VAT: VAT added at the total
    return r2(this.bill.lines.reduce((s: number, l: any) => s + this.lineTotal(l), 0) + this.svc);
  }
  get svc(): number {
    const ot = this.orderType; const on = ot ? !!ot.charge : this.bill.service === 'dine_in';
    return on && this.st.service_charge ? r2(this.net * this.st.service_charge / 100) : 0;
  }
  get net(): number { return r2(this.bill.lines.reduce((s: number, l: any) => s + this.lineVat(l).net, 0)); }
  get vat(): number { return r2(this.bill.lines.reduce((s: number, l: any) => s + this.lineVat(l).vat, 0)); }
  get disc(): number { return r2(this.bill.lines.reduce((s: number, l: any) => s + (l.discount || 0), 0)); }
  get count_(): number { return r2(this.bill.lines.reduce((s: number, l: any) => s + l.qty, 0)); }
  get paid(): number { return r2(this.pays.reduce((s, p) => s + (+p.amount || 0), 0)); }
  get due(): number { return r2(Math.abs(this.payTotal) - this.paid); }
  get last(): any { return this.bill.lines[this.bill.lines.length - 1]; }

  qtyKey(d: number): void {
    const l = this.bill.lines[this.sel]; if (!l) return;
    if (l.sent && d < 0) {   // v1.98.0 an item already in the kitchen comes off with the supervisor; sending the order again prints the CANCEL KOT
      const i = this.sel;
      if (this.me?.role === 'cashier') {
        this.ask([`${this.t('Cancel')}: ${l.name} (${this.t('Kitchen')})`], async pin => {
          try { const a: any = await this.c.post('pos/approve/', { register: this.regId, pin }); this.modal = ''; this.reduceSent(i, d, a.id); } catch (e: any) { this.flash(ZaApiService.error(e), true); }
        });
      } else this.reduceSent(i, d, this.me?.id);
      return;
    }
    l.qty = r2(l.qty + d); if (l.qty <= 0) this.voidLine(this.sel); this.bill.priced = false; this.show();
  }

  private reduceSent(i: number, d: number, by: any): void {
    const l = this.bill.lines[i]; if (!l) return;
    l.qty = r2(l.qty + d); this.bill.approved_by = by || this.bill.approved_by;
    if (l.qty <= 0) this.voidLine(i);
    this.bill.priced = false; this.show(); this.flash(this.t('Send to kitchen') + ' → CANCEL KOT');
  }
  setQty(): void { const l = this.bill.lines[this.sel]; const v = parseFloat(this.keypad); if (!l || !(v > 0)) return; l.qty = v; this.keypad = ''; this.bill.priced = false; this.show(); }

  voidLine(i: number): void {
    const l = this.bill.lines[i]; if (!l) return;
    if (this.online && this.shift) this.c.post('pos/voidline/', { shift: this.shift.id, cashier: this.me?.id, name: l.name, amount: this.lineTotal(l) }).catch(() => undefined);
    this.bill.lines.splice(i, 1); this.sel = Math.min(this.sel, this.bill.lines.length - 1); this.show();
  }

  editLine(i: number): void { this.sel = i; this.lineEdit = this.bill.lines[i]; this.lineDisc = ''; this.linePrice = ''; this.lineReason = null; this.modal = 'line'; }

  lineOk(): void {
    const l = this.lineEdit; if (!l) return;
    if (this.linePrice !== '') { l.price = +this.linePrice; l.price_changed = true; }
    if (this.lineDisc !== '') {
      const v = this.lineDisc.trim();
      const gross = (l.price + (l.modifiers || []).reduce((s: number, m: any) => s + (+m.price || 0), 0)) * l.qty;
      l.discount = v.endsWith('%') ? r2(gross * parseFloat(v) / 100) : r2(+v);
      l.reason = this.lineReason?.id || null;
      if (l.discount && !l.reason) { this.flash(this.t('Reason') + '?', true); return; }
    }
    if (l.tracking === 'serial' && !l.serial) { this.flash(this.t('Serial') + '?', true); return; }
    this.modal = ''; this.lineEdit = null; this.bill.priced = false; this.show();
  }

  billDiscount(): void {
    const v = this.keypad.trim(); if (!v) return;
    const r = this.reasonsOf('discount')[0];
    const gross = this.bill.lines.reduce((s: number, l: any) => s + this.lineTotal(l) + (l.discount || 0), 0);
    const amt = v.endsWith('%') ? gross * parseFloat(v) / 100 : +v;
    for (const l of this.bill.lines) { const g = this.lineTotal(l) + (l.discount || 0); l.discount = r2((l.discount || 0) + (gross ? amt * g / gross : 0)); l.reason = l.reason || r?.id; }
    this.keypad = ''; this.show();
  }

  newBill(): any { return { uuid: uuid4(), lines: [], customer: null, customer_name: '', customer_phone: '', customer_trn: '', kind: 'sale', original: '', status: 'done', table: null, service: '', covers: 0, note: '', priced: false, id: 0 }; }
  clearBill(): void { const keep = this.receipt && Date.now() - this.doneAt < 1500; this.bill = this.newBill(); this.pays = []; this.sel = -1; this.coupon = ''; if (!keep) this.show(); this.focusScan(); }
  private doneAt = 0;

  /** the customer display (a second window or screen) follows the bill */
  show(mode: 'bill' | 'pay' | 'done' | 'idle' = 'bill', extra: any = {}): void {
    const state = { mode: this.bill.lines.length || mode === 'done' ? mode : 'idle', cur: this.cur, total: this.payTotal, vat: this.vat, disc: this.disc, rounding: this.rnd,
      paid: this.paid, due: Math.max(0, this.due), change: this.change, customer: this.bill.customer_name || '', car: this.bill.car || '',
      drive: this.orderType?.service === 'drive' || this.bill.service === 'drive',
      lines: this.bill.lines.map((l: any) => ({ name: l.name, name_ar: l.name_ar, qty: l.qty, total: this.lineTotal(l), discount: l.discount || 0, mods: this.modNames(l) })),
      // the old customer display page of 1.94 reads these
      ...extra };
    displayPush(this.displayLink, state);
    this.poleFor(state);
  }
  /** v1.99.0 the customer display: a window on the second monitor of this PC, or the link of a separate screen */
  async openDisplay(): Promise<void> {
    const r = this.boot?.register || {};
    if (r.display_mode === 'device') {
      try { const x: any = await this.c.get('pos/display_link/', { register: this.regId }); this.flash(`${this.t('Customer display')}: ${location.origin}${x.link.replace(/^https?:\/\/[^/]+/, '')}`); }
      catch (e: any) { this.flash(ZaApiService.error(e), true); }
      return;
    }
    await openOnSecondScreen('/pos-display');
  }

  focusScan(): void { setTimeout(() => (document.querySelector('[data-pos-scan]') as HTMLInputElement)?.focus(), 50); }

  flash(m: string, bad = false): void { this.msg = (bad ? '⚠ ' : '') + m; setTimeout(() => { if (this.msg.endsWith(m)) this.msg = ''; }, 4000); }

  // ------------------------------------------------------------------ customers
  async findCust(): Promise<void> {
    const q = this.custQ.trim();
    if (!this.online) { const t = q.replace(/\D/g, '').slice(-9); this.custs = (this.boot.customers || []).filter((c: any) => (t.length >= 6 && (c.phone || '').replace(/\D/g, '').endsWith(t)) || (c.name || '').toLowerCase().includes(q.toLowerCase())).slice(0, 20); return; }
    try { this.custs = (await this.c.get<any>('pos/customers/', { q })).customers; } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  pickCust(c: any): void { this.bill.customer = c.id; this.bill.customer_name = c.name; this.bill.customer_phone = c.phone || ''; this.bill.customer_trn = c.trn || ''; this.bill.member = c.member || null; this.modal = ''; this.bill.priced = false; this.custPrices(); }
  async addCust(): Promise<void> {
    this.err = '';
    if (!this.online) { this.bill.customer_name = this.newCust.name; this.bill.customer_phone = this.newCust.phone; this.bill.customer_trn = this.newCust.trn; this.modal = ''; return; }
    try { const c: any = await this.c.post('pos/customer/', this.newCust); this.pickCust(c); this.newCust = { name: '', phone: '', trn: '', member: false }; } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  noCust(): void { this.bill.customer = null; this.bill.customer_name = ''; this.bill.customer_phone = ''; this.bill.customer_trn = ''; this.bill.member = null; }

  // ------------------------------------------------------------------ promotions and payment
  async price(): Promise<void> {
    if (!this.online || this.bill.kind === 'return' || !this.bill.lines.length) return;
    try {
      const res: any = await this.c.post('pos/price/', { register: this.regId, customer: this.bill.customer, coupon: this.coupon,
        lines: this.bill.lines.map((l: any) => ({ product: l.product, qty: l.qty, price: l.price + (l.modifiers || []).reduce((s: number, m: any) => s + (+m.price || 0), 0) })) });
      res.lines.forEach((x: any, i: number) => {
        const l = this.bill.lines[i];
        if (!l) return;
        if (x.promo) { l.discount = Math.max(l.reason ? l.discount : 0, x.discount); if (!l.reason || x.discount >= l.discount) { l.promo = x.promo; l.reason = null; l.discount = x.discount; } }
        else if (l.promo) { l.promo = ''; l.discount = 0; }
      });
      this.bill.priced = true;
      if (res.applied?.length) this.flash(this.t('Promotion') + ': ' + res.applied.join(', '));
    } catch { /* the bill is sold at the shelf price */ }
  }

  async toPay(): Promise<void> {
    if (!this.bill.lines.length) return;
    await this.price();
    this.pays = []; this.payMethod = this.methods.find(m => m.kind === 'cash') || this.methods[0]; this.payAmount = ''; this.payRef = ''; this.payCard = ''; this.payTip = '';
    this.modal = 'pay'; this.show('pay');
  }

  payKey(k: string): void { if (k === 'C') this.payAmount = ''; else if (k === '<') this.payAmount = this.payAmount.slice(0, -1); else this.payAmount += k; }
  quick(n: number): void { this.payAmount = String(n); this.addPay(); }

  addPay(exact = false): void {
    const m = this.payMethod; if (!m) return;
    let amt = exact || this.payAmount === '' ? this.due : +this.payAmount;
    if (!(amt > 0)) return;
    const p: any = { method: m.id, code: m.code, name: this.name(m), kind: m.kind, reference: this.payRef, tip: m.tip ? +this.payTip || 0 : 0 };
    if (m.kind === 'foreign') { p.foreign_amount = amt; p.rate = m.rate; amt = r2(amt * (m.rate || 0)); p.label = `${p.foreign_amount} ${m.currency}`; }
    if (m.kind === 'giftcard' || m.kind === 'storecredit') { p.card = this.payCard.trim().toUpperCase(); if (!p.card && this.bill.kind === 'sale') { this.flash(this.t('Gift card') + '?', true); return; } }
    if (m.ref && !p.reference && this.kiosk) p.reference = 'KIOSK';   // the kiosk's card terminal: no one to type the slip number
    if (m.ref && !p.reference && this.bill.kind === 'sale') { this.flash(this.t('Reference') + '?', true); return; }
    if (!m.change && amt > this.due + 0.001 && this.bill.kind === 'sale') amt = this.due;
    p.amount = r2(amt);
    this.pays.push(p);
    this.payAmount = ''; this.payRef = ''; this.payTip = '';
    this.show('pay');
    if (this.paid >= Math.abs(this.payTotal) - 0.001) this.finish();
  }
  get change(): number { return this.bill.kind === 'sale' ? Math.max(0, r2(this.paid - this.payTotal)) : 0; }

  /** the sale goes to the server; without the internet it is queued with the register's own receipt number */
  async finish(status = 'done', pin: string | null = null): Promise<void> {
    if (this.busy) return;
    if (status === 'done' && this.bill.kind === 'sale' && !this.bill.answersDone && this.on('prompts')) {
      const ps = (this.boot?.prompts || []).filter((p: any) => p.when === 'sale');
      if (ps.length) { this.askPrompts(ps, ans => { this.bill.answers = ans; this.bill.answersDone = true; this.finish(status, pin); }); return; }
    }
    if (status === 'done' && this.bill.kind === 'return' && !this.bill.answersDone && this.on('prompts')) {
      const ps = (this.boot?.prompts || []).filter((p: any) => p.when === 'return');
      if (ps.length) { this.askPrompts(ps, ans => { this.bill.answers = ans; this.bill.answersDone = true; this.finish(status, pin); }); return; }
    }
    if (status === 'done' && this.on('prompts') && this.st.tag_required && (this.st.order_tags || []).length && !(this.bill.tags || []).length && this.bill.kind === 'sale') {
      this.flash(this.t('Choose the order tag'), true); this.modal = 'pay'; return;
    }
    if (status === 'done' && this.st.salesperson_required && this.on('controls') && this.bill.kind === 'sale' && !this.bill.salesperson && !this.bill.lines.some((l: any) => l.salesperson)) {
      this.flash(this.t('Choose the salesperson'), true); return;
    }
    if (this.training) { this.trainingSale(status); return; }
    this.busy = true; this.err = '';
    const number = this.bill.number || `${this.boot.register.prefix}-${String(this.lastNo + 1).padStart(6, '0')}`;
    const data: any = {
      register: this.regId, cashier: this.me.id, uuid: this.bill.uuid, number, at: new Date().toISOString(), kind: this.bill.kind, status,
      original: this.bill.original, customer: this.bill.customer, customer_name: this.bill.customer_name, customer_phone: this.bill.customer_phone,
      customer_trn: this.bill.customer_trn, note: this.bill.note, table: this.bill.table, service: this.bill.service, covers: this.bill.covers,
      order_kind: this.bill.order_kind || '', deliver_on: this.bill.deliver_on || null, approved_by: this.bill.approved_by || null, full_invoice: !!this.bill.full_invoice,
      lines: this.bill.lines.map((l: any) => ({ product: l.product, name: l.name, qty: l.qty, price: l.price, discount: l.discount || 0, reason: l.reason, promo: l.promo,
        uom: l.uom, factor: l.factor, scale: l.scale, modifiers: l.modifiers, note: l.note, lot: l.lot, serial: l.serial, original_line: l.original_line, course: l.course,
        seat: l.seat, sent: !!l.sent, approved_by: l.approved_by || null, no_receipt: this.bill.kind === 'return' && !this.bill.original, salesperson: l.salesperson, giftcard: l.giftcard,
        answers: l.answers || [], event: l.event || null, expiry: l.expiry || null,
        warranty_for: l.warranty_key ? this.bill.lines.findIndex((x: any) => x.key === l.warranty_key) : null })),
      car: this.bill.car || '', go_code: this.bill.go_code || '',
      order_type: this.bill.order_type || null, vat_treatment: this.bill.vat_treatment || '', tags: this.bill.tags || [], answers: this.bill.answers || [],
      brand: this.brand?.id || null, scheduled_at: this.bill.scheduled_at || null, sales_order: this.bill.sales_order || '', salesperson: this.bill.salesperson || null,
      payments: this.pays.map(p => ({ method: p.method, amount: p.amount, reference: p.reference, foreign_amount: p.foreign_amount, card: p.card, tip: p.tip })),
    };
    if (pin) data.approval_pin = pin;
    try {
      if (!this.online) throw { status: 0 };
      const res: any = await this.c.post('pos/sale/', data);
      this.seen(res.number);
      this.done(res.receipt, status);
    } catch (e: any) {
      if (e?.status === 0 || e?.status === 504 || !navigator.onLine) { await this.queue(data, status); }
      else if (e?.error?.approval) { this.ask(e.error.approval, p => this.finish(status, p)); }
      else { this.err = ZaApiService.error(e); }
    } finally { this.busy = false; }
  }

  private seen(num: string): void {
    const n = +(num || '').split('-').pop()!;
    if (n > this.lastNo) { this.lastNo = n; localStorage.setItem('zeo-pos-last:' + this.regId, String(n)); }
  }

  private async queue(data: any, status: string): Promise<void> {
    this.online = false;
    if (data.kind === 'return' && data.original) { this.err = this.t('Waiting for the internet'); return; }
    if (this.pays.some(p => !['cash', 'card', 'foreign', 'other'].includes(p.kind))) { this.err = this.t('Waiting for the internet'); return; }
    if (status !== 'done') { this.err = this.t('Waiting for the internet'); return; }
    // offline approvals are checked against the supervisor's PIN hash on the register (and logged on upload)
    for (const l of data.lines) {
      const pct = l.discount && l.price ? l.discount / (l.price * l.qty) * 100 : 0;
      if ((pct > (this.me.limit || 0) || (l.min_price && l.price < l.min_price)) && !l.approved_by && !l.promo) {
        this.ask([`${l.name}: ${pct.toFixed(1)} %`], async p => { const s = await this.offlineApprover(p); if (s) { data.lines.forEach((x: any) => x.approved_by = x.approved_by || s.id); await this.queue(data, status); } });
        return;
      }
    }
    data.offline = true;
    // phase 2: a store with a hub sends the sale to the hub on the shop network (it keeps it and sends it to ZEO); else the browser keeps it
    const hub = this.boot.store?.mode === 'hub' ? (this.boot.store.hub_url || '').replace(/\/$/, '') : '';
    if (hub) {
      try {
        const r = await fetch(hub + '/pos-hub/sale', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        if (r.ok) { this.seen(data.number); this.flash(this.t('Offline') + ' – store hub ✓'); this.done(this.localReceipt(data), status); return; }
      } catch { /* the hub cannot be reached either: the register keeps the sale */ }
    }
    await PosStore.push(data);
    this.seen(data.number);
    this.waiting = await PosStore.count();
    this.done(this.localReceipt(data), status);
  }

  private async offlineApprover(pin: string): Promise<any> {
    for (const c of (this.boot.cashiers || []).filter((x: any) => x.role !== 'cashier')) { if (await pinOk(pin, c.pin)) return c; }
    this.flash('Wrong PIN.', true); return null;
  }

  private done(rec: any, status: string): void {
    if (this.kitchenAfter && rec?.id) this.sendKitchen(rec.id); else if (status !== 'done' || this.bill.table) this.printKots();
    this.kitchenAfter = false;
    this.modal = ''; this.receipt = rec;
    if (status === 'done' && rec) this.doneAt = Date.now();
    if (status === 'done' && rec) this.show('done', { change: rec.change ?? this.change, paid: rec.paid ?? this.paid, total: rec.total ?? this.payTotal, coupons: rec.coupons || [],
                                                     invoice_link: rec.invoice_link || '', call_no: rec.call_no || null });
    if (status === 'done' && rec) {
      const rp = this.on('till_pages') ? this.boot?.register?.receipt_print || 'auto' : 'auto';
      if (rp === 'auto') this.print(rec, false, this.hadCash());
      else if (rp === 'ask') { this.askPrintRec = rec; this.askPrintCash = this.hadCash(); setTimeout(() => this.modal = 'askprint'); }
      else if (this.hadCash()) { const tg = this.printTarget; if (tg.route && tg.route !== 'browser' && tg.drawer) openDrawer(tg).catch(() => undefined); }
      if (this.on('controls') && +this.st.drawer_limit > 0 && this.hadCash()) this.checkDrawer();
    }
    if (this.bill.table) this.loadFloor();
    this.clearBill();
    if (status === 'parked') this.flash(this.t('Hold') + ' ✓');
  }

  /** the receipt of a sale queued offline, made on the register from the same figures */
  localReceipt(d: any): any {
    const b = this.boot;
    const lines = this.bill.lines.map((l: any) => { const v = this.lineVat(l); return { name: l.name, name_ar: l.name_ar, qty: l.qty, price: l.price, discount: l.discount, vat_rate: l.vat, net: v.net, vat: v.vat, total: r2(v.net + v.vat), lot: l.lot, serial: l.serial, mods: (l.modifiers || []).map((m: any) => m.name) }; });
    const rates: Record<string, any> = {};
    lines.forEach((l: any) => { const k = String(l.vat_rate); rates[k] = rates[k] || { rate: l.vat_rate, net: 0, vat: 0 }; rates[k].net = r2(rates[k].net + l.net); rates[k].vat = r2(rates[k].vat + l.vat); });
    return { number: d.number, title: d.kind === 'return' ? 'Tax Credit Note' : 'Tax Invoice', title_ar: d.kind === 'return' ? 'إشعار دائن ضريبي' : 'فاتورة ضريبية',
      at: new Date().toLocaleString('en-GB'), company: b.company.name, company_ar: b.company.name_ar, store: b.store.name, store_ar: b.store.name_ar, address: b.store.address,
      address_ar: b.store.address_ar, phone: b.store.phone, trn: b.store.trn, register: b.register.code, cashier: this.me.name, lines, subtotal: this.net, discount: this.disc,
      vat: this.vat, total: this.total, vat_rates: Object.values(rates), payments: this.pays.map(p => ({ method: p.name, amount: p.amount, ref: p.reference, fx: p.label || '' })),
      paid: this.paid, change: this.change, currency: this.cur, language: this.st.receipt_language, footer: this.st.footer, footer_ar: this.st.footer_ar, offline: true,
      qr: `${d.number}|${b.store.trn}|${d.at}|${this.total}|${this.vat}` };
  }

  // ------------------------------------------------------------------ approvals
  ask(why: string[], then: (pin: string) => void): void { this.approvalText = why; this.approvalPin = ''; this.approvalThen = then; this.modal = 'approve'; }
  approveKey(k: string): void { if (k === 'C') this.approvalPin = ''; else if (k === '<') this.approvalPin = this.approvalPin.slice(0, -1); else this.approvalPin += k; }
  approveGo(): void { const f = this.approvalThen; const p = this.approvalPin; this.approvalThen = null; this.modal = 'pay'; if (f) f(p); }

  // ------------------------------------------------------------------ park, recall, layaway, orders
  async park(): Promise<void> { if (!this.bill.lines.length) return; this.pays = []; await this.finish('parked'); }
  async recall(): Promise<void> {
    this.err = '';
    try { this.parked = (await this.c.get<any>('pos/parked/', { register: this.regId })).bills; this.modal = 'recall'; } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  open(b: any): void {
    this.bill = { ...this.newBill(), uuid: b.uuid, number: b.number, id: b.id, status: b.status, customer_name: b.customer, table: null, deposit: b.paid,
      lines: b.lines.map((l: any) => ({ ...l, vat: l.vat, sent: !!l.sent })) };
    this.modal = ''; this.show();
  }
  layaway(): void { this.bill.status = 'layaway'; this.toPay(); }
  async payLayaway(): Promise<void> { await this.finish(this.bill.status === 'layaway' && this.paid < this.due ? 'layaway' : 'done'); }
  async voidBill(b: any): Promise<void> {
    const r = this.reasonsOf('void')[0];
    const go = async (pin: string | null) => {
      try { await this.c.post('pos/void/', { sale: b.id, reason: r?.id, cashier: this.me.id, approval_pin: pin }); this.flash(this.t('Void') + ' ✓'); this.recall(); }
      catch (e: any) { if (e?.error?.approval_pin && !pin) this.ask([this.t('Void') + ' ' + b.number], p => go(p)); else this.err = ZaApiService.error(e); }
    };
    if (this.me.role === 'cashier') this.ask([this.t('Void') + ' ' + b.number], p => go(p)); else go(null);
  }

  // ------------------------------------------------------------------ returns
  startReturn(): void { this.clearBill(); this.bill.kind = 'return'; this.ret = null; this.retNo = ''; this.retReason = this.reasonsOf('return')[0] || null; this.modal = 'return'; }
  async findReceipt(): Promise<void> {
    this.err = '';
    try { this.ret = await this.c.get('pos/lookup/', { number: this.retNo.trim() }); this.ret.lines.forEach((l: any) => l.back = 0); }
    catch (e: any) { this.err = ZaApiService.error(e); }
  }
  takeReturn(): void {
    const rows = this.ret.lines.filter((l: any) => l.back > 0);
    if (!rows.length || !this.retReason) return;
    this.bill.kind = 'return'; this.bill.original = this.ret.sale.number; this.bill.customer = this.ret.sale.customer; this.bill.customer_name = this.ret.sale.customer_name;
    this.bill.lines = rows.map((l: any) => ({ product: l.product, name: l.name, qty: Math.min(l.back, l.can), price: l.price, vat: this.itemsById[l.product]?.vat || 0, discount: 0,
      reason: this.retReason.id, original_line: l.line, lot: l.lot, serial: l.serial, modifiers: [] }));
    this.modal = ''; this.show();
  }
  noReceiptReturn(): void { this.bill.kind = 'return'; this.bill.original = ''; this.modal = ''; this.flash(this.t('Return without receipt')); }
  async refund(): Promise<void> {
    if (!this.bill.lines.length) return;
    const go = () => { this.pays = []; this.payMethod = this.methods.find(m => this.ret?.sale?.methods?.includes(m.code)) || this.methods[0]; this.modal = 'pay'; };
    if (this.me.role === 'cashier' && (!this.bill.original || Math.abs(this.total) > (this.st.offline_refund_limit || 0))) {
      this.ask([this.t('Refund') + ' ' + this.money(Math.abs(this.total))], p => {
        if (this.online) { this.c.post('pos/approve/', { register: this.regId, pin: p }).then((a: any) => { this.bill.approved_by = a.id; go(); }).catch(e => this.err = ZaApiService.error(e)); }
        else this.offlineApprover(p).then(a => { if (a) { this.bill.approved_by = a.id; go(); } });
      });
    } else go();
  }

  // ------------------------------------------------------------------ cash, X, Z
  cashOpen(kind: string): void { this.cashKind = kind; this.cashAmt = ''; this.cashNote = ''; this.cashReason = this.reasonsOf(kind === 'in' ? 'paid_in' : 'paid_out')[0] || null; this.modal = 'cash'; }
  async cashGo(pin: string | null = null): Promise<void> {
    this.err = '';
    try {
      await this.c.post('pos/move/', { shift: this.shift.id, cashier: this.me.id, kind: this.cashKind, amount: +this.cashAmt, reason: this.cashReason?.id, note: this.cashNote,
        approval_pin: pin, uuid: uuid4() });
      this.modal = ''; this.flash(this.t(this.cashKind === 'in' ? 'Paid in' : this.cashKind === 'out' ? 'Paid out' : 'Safe drop') + ' ✓');
    } catch (e: any) { if (e?.error?.approval_pin && !pin) this.ask([this.t('Paid out') + ' ' + this.cashAmt], p => this.cashGo(p)); else this.err = ZaApiService.error(e); }
  }
  async noSale(): Promise<void> {
    try { await this.c.post('pos/nosale/', { shift: this.shift.id, cashier: this.me.id, reason: this.reasonsOf('no_sale')[0]?.id }); this.flash(this.t('No sale') + ' – logged');
      const tg = this.printTarget; if (tg.route && tg.route !== 'browser' && tg.drawer) openDrawer(tg).catch((e: any) => this.flash(e?.message || String(e), true)); }
    catch (e: any) { this.err = ZaApiService.error(e); }
  }
  async xReport(): Promise<void> { this.err = ''; try { this.xrep = await this.c.get('pos/x/', { shift: this.shift.id, cashier: this.me.id }); this.modal = 'x'; } catch (e: any) { this.err = ZaApiService.error(e); } }
  closeOpen(): void { this.count = {}; this.closeNote = ''; this.zrep = null; this.modal = 'close'; }
  get counted(): number { return r2(Object.entries(this.count).reduce((s, [k, n]) => s + (+k) * (+n || 0), 0)); }
  async closeGo(pin: string | null = null): Promise<void> {
    if (this.waiting) { await this.flush(); if (this.waiting) { this.err = `${this.waiting} ${this.t('sales waiting')} – ${this.t('Waiting for the internet')}`; return; } }
    this.err = '';
    try {
      this.zrep = await this.c.post('pos/close/', { shift: this.shift.id, cashier: this.me.id, count: this.count, note: this.closeNote, post: this.boot.rights?.manager,
                                                    ...(pin ? { approval_pin: pin } : {}) });
      this.printZ(this.zrep);
      this.shift = null;
    } catch (e: any) {
      if (e?.error?.approval && !pin) {   // v1.99.0 over / short above the limit: a manager closes
        this.ask([ZaApiService.error(e)], p => { this.modal = 'close'; this.closeGo(p); });
        return;
      }
      this.err = ZaApiService.error(e);
    }
  }
  zDone(): void { this.modal = 'open'; this.zrep = null; }

  // ------------------------------------------------------------------ offline queue
  async tick(): Promise<void> {
    if (navigator.onLine && !this.online) this.online = true;
    // v1.106.9 "seen" only with a register open: before one was picked it was refused (400) every 30 s and the till marked itself offline
    if (this.online) { await this.flush(); if (this.regId) { this.c.post('pos/seen/', { register: this.regId, waiting: this.waiting }).catch(() => { this.online = false; }); } }
    if (this.online && this.regId) this.c.get('pos/soldout/', { register: this.regId }).then((x: any) => { this.soldOut = new Set(x.sold_out || []); }).catch(() => undefined);
    this.idleCheck();
  }
  async flush(): Promise<void> {
    if (this.syncing) return;
    const q = await PosStore.queue();
    if (!q.length) { this.waiting = 0; return; }
    this.syncing = true;
    try {
      const res: any = await this.c.post('pos/upload/', { register: this.regId, sales: q, waiting: q.length });
      for (const r of res.results || []) { if (r.ok) await PosStore.drop(r.uuid); }
      this.waiting = await PosStore.count();
      this.online = true;
      if (res.failed) this.flash(`${res.failed} sale(s) kept for the manager (POS › Uploads)`, true);
      for (const r of res.results || []) { if (!r.ok) await PosStore.drop(r.uuid); }   // kept on the server in the upload's list of errors
      this.waiting = await PosStore.count();
    } catch { this.online = false; } finally { this.syncing = false; }
  }
  get offlineHours(): number {
    const at = this.boot?.at ? new Date(this.boot.at).getTime() : Date.now();
    return Math.floor((Date.now() - at) / 3600000);
  }

  // ------------------------------------------------------------------ other stores' stock, gift cards
  async otherStock(l: any): Promise<void> {
    this.err = '';
    try { this.stockRows = (await this.c.get<any>('pos/stock/', { product: l.product })).stores; this.modal = 'stock'; } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  sellGift(): void {
    const amt = +this.giftAmt; if (!(amt > 0)) return;
    this.bill.lines.push({ product: null, name: 'Gift card', name_ar: 'بطاقة هدية', qty: 1, price: amt, vat: 0, discount: 0, modifiers: [], giftcard: this.giftCode.trim() || true });
    this.giftAmt = ''; this.giftCode = ''; this.modal = ''; this.show();
  }

  // ------------------------------------------------------------------ restaurant (v1.96.0)
  async loadFloor(): Promise<void> {
    if (!this.online) return;
    try { this.floors = (await this.c.get<any>('pos/floor/', { register: this.regId })).floors; if (!this.floor && this.floors.length) this.floor = this.floors[0].id; } catch { this.floors = []; }
  }
  get tables(): any[] { return (this.floors.find(f => f.id === this.floor) || { tables: [] }).tables; }
  async table(tb: any): Promise<void> {
    if (tb.bills?.length) {
      const bills = (await this.c.get<any>('pos/parked/', { register: this.regId })).bills.filter((b: any) => tb.bills.includes(b.id));
      if (bills[0]) { this.open(bills[0]); this.bill.table = tb.id; this.bill.service = 'dine_in'; }
    } else {
      this.clearBill(); this.bill.table = tb.id; this.bill.service = 'dine_in'; this.bill.covers = tb.seats;
      this.c.post('pos/table/', { table: tb.id, status: 'seated' }).catch(() => undefined);
    }
    this.layoutTablesBill = true;
  }
  layoutTablesBill = false;
  private kitchenAfter = false;
  /** the bill is kept open on the table and its new lines go to the kitchen stations */
  async kitchen(): Promise<void> { if (!this.bill.lines.length) return; this.kitchenAfter = true; this.pays = []; await this.finish('parked'); }
  async sendKitchen(id: number): Promise<void> { try { await this.c.post('pos/kitchen/', { sale: id }); this.flash(this.t('Send to kitchen') + ' ✓'); this.printKots(); } catch (e: any) { this.err = ZaApiService.error(e); } }
  /** v1.98.0 category-wise KOTs: the tickets of the stations with a printer (this order's and any waiting, e.g. QR orders) printed from here */
  async printKots(): Promise<void> {
    if (!this.online || !this.boot?.register?.kot_printers) return;
    let tickets: any[] = [];
    try { tickets = (await this.c.post('pos/kot_claim/', { store: this.boot.store?.id })).tickets || []; } catch { return; }
    const failed: number[] = []; let why = '';
    for (const k of tickets) {
      try { await printImage({ route: k.route, address: k.address, hub: this.boot.store?.hub_url, paper: k.paper, copies: k.copies }, drawKot(k), { cut: true }); }
      catch (e: any) { failed.push(k.id); why = e?.message || String(e); }
    }
    if (failed.length) { this.c.post('pos/kot_failed/', { ids: failed }).catch(() => undefined); this.flash(`${this.t('KOT not printed')}: ${why}`, true); }
  }
  get printTarget(): Target { const r = this.boot?.register || {}; return { route: r.printer || 'browser', address: r.printer_address, hub: this.boot?.store?.hub_url, paper: r.paper, drawer: r.drawer }; }
  hadCash(): boolean { return this.pays.some(p => (this.boot?.methods || []).find((m: any) => m.id === (p.method?.id ?? p.method))?.kind === 'cash' || p.kind === 'cash'); }
  btPrinter = btName();
  get btOk(): boolean { return btSupported(); }
  async pairBt(): Promise<void> { try { this.btPrinter = await btPair(); this.flash(`${this.t('Printer')}: ${this.btPrinter} ✓`); } catch (e: any) { if (e?.name !== 'NotFoundError') this.flash(e?.message || String(e), true); } }
  async testPrint(): Promise<void> {
    this.print({ number: 'TEST', title: 'Printer test', title_ar: 'تجربة الطابعة', at: new Date().toISOString(), company: this.boot?.company?.name, store: this.boot?.store?.name,
      register: this.boot?.register?.name, cashier: this.me?.name || '', lines: [{ name: 'Test line', name_ar: 'سطر تجربة', qty: 1, price: 1, vat_rate: 5, total: 1.05 }],
      subtotal: 1, vat: 0.05, total: 1.05, currency: this.cur, language: 'both', barcode: false });
  }
  async printBill(): Promise<void> { this.print(this.localReceipt({ number: this.bill.number || '—', kind: 'sale', at: new Date().toISOString() }), true); if (this.bill.table) this.c.post('pos/table/', { table: this.bill.table, status: 'bill' }).catch(() => undefined); }

  // ------------------------------------------------------------------ printing
  /** v1.98.0 straight to the register's printer (hub, Bluetooth, Epson ePOS, Star WebPRNT); the browser's print dialog when it is not set or fails */
  print(r: any, preBill = false, drawer = false): void {
    const tg = this.printTarget;
    if (!tg.route || tg.route === 'browser') { this.printHtml(r, preBill); return; }
    drawReceipt(r, tg.paper || 80, { preBill, returnDays: this.st.return_days, barcode: this.st.receipt_barcode !== false, logo: this.logoImg })
      .then(img => printImage(tg, img, { cut: true, drawer: drawer && !!tg.drawer }))
      .catch((e: any) => { this.flash(`${this.t('Printer')}: ${e?.message || e} – ${this.t('printing in the browser')}`, true); this.printHtml(r, preBill); });
  }
  logoImg: HTMLImageElement | null = null;
  printHtml(r: any, preBill = false, qr: string | null = null): void {
    if (r.invoice_link && qr === null) { QRCode.toDataURL(r.invoice_link, { margin: 1, width: 160 }).then(u => this.printHtml(r, preBill, u)).catch(() => this.printHtml(r, preBill, '')); return; }
    const both = r.language !== 'en'; const ar = r.language !== 'ar' ? false : true;
    const L = (en: string, a: string) => ar ? a : both ? `${en} / ${a}` : en;
    const m = (x: any) => x === null || x === undefined ? '' : (+x).toFixed(2);
    const rows = (r.lines || []).map((l: any) => `<tr><td>${esc(ar && l.name_ar ? l.name_ar : l.name)}${both && l.name_ar && !ar ? `<br><span dir="rtl">${esc(l.name_ar)}</span>` : ''}${(l.mods || []).length ? `<br><small>+ ${esc(l.mods.join(', '))}</small>` : ''}${l.lot ? `<br><small>Lot ${esc(l.lot)}</small>` : ''}${l.serial ? `<br><small>S/N ${esc(l.serial)}</small>` : ''}${l.warranty_until ? `<br><small>${L('Warranty until', 'الضمان حتى')} ${esc(l.warranty_until)}</small>` : ''}</td><td class="n">${l.qty}</td><td class="n">${m(l.price)}</td><td class="n">${l.vat_rate ?? ''}%</td><td class="n">${m(l.total)}</td></tr>${l.discount ? `<tr><td colspan="4"><small>${L('Discount', 'خصم')}</small></td><td class="n">-${m(l.discount)}</td></tr>` : ''}`).join('');
    const vat = (r.vat_rates || []).map((v: any) => `<tr><td>${L('VAT', 'ضريبة')} ${v.rate}%</td><td class="n">${m(v.net)}</td><td class="n">${m(v.vat)}</td></tr>`).join('');
    const pays = (r.payments || []).map((p: any) => `<tr><td>${esc(p.method)} ${esc(p.fx || '')} ${p.ref ? '#' + esc(p.ref) : ''}</td><td class="n">${m(p.amount)}</td></tr>`).join('');
    const cust = r.customer ? `<p>${L('Customer', 'العميل')}: ${esc(r.customer.name)}<br>${r.customer.trn ? L('TRN', 'الرقم الضريبي') + ': ' + esc(r.customer.trn) : ''}<br>${esc(r.customer.address || '')}</p>` : '';
    const title = preBill ? L('Bill – not a tax invoice', 'فاتورة مبدئية') : L(r.title, r.title_ar);
    const bcv = !preBill && r.number && r.barcode !== false && this.st.receipt_barcode !== false && !/^Z /.test(r.number) ? barcodeCanvas(String(r.number), { height: 50 }) : null;
    const bc = bcv ? bcv.toDataURL('image/png') : '';
    if ((r.tickets || []).length && !r._tq) {   // v1.99.0 the tickets' QR codes first, then the print
      Promise.all(r.tickets.map((tk: any) => QRCode.toDataURL(tk.code, { margin: 1, width: 150 }))).then(us => { r._tq = us; this.printHtml(r, preBill, qr); }).catch(() => { r._tq = []; this.printHtml(r, preBill, qr); });
      return;
    }
    const tix = (r.tickets || []).map((tk: any, i: number) => `<hr><h2>${L('Ticket', 'تذكرة')}</h2><p><b>${esc(tk.event)}</b><br>${esc(tk.at)} ${esc(tk.place || '')}</p>${r._tq?.[i] ? `<p><img src="${r._tq[i]}" style="width:30mm"></p>` : ''}<p>${esc(tk.code)}</p>`).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(r.number)}</title><style>
      body{font:12px/1.35 'Courier New',monospace;width:72mm;margin:0 auto;color:#000}h1{font-size:15px;text-align:center;margin:4px 0}h2{font-size:13px;text-align:center;margin:6px 0;border:1px solid #000;padding:2px}
      p{margin:3px 0;text-align:center}table{width:100%;border-collapse:collapse}td{vertical-align:top;padding:1px 0}.n{text-align:right;white-space:nowrap}.t td{font-weight:bold;font-size:14px;border-top:1px dashed #000}
      hr{border:0;border-top:1px dashed #000}small{font-size:10px}</style></head><body>
      ${this.boot?.company?.logo ? `<p><img src="${this.boot.company.logo}" style="max-width:40mm;max-height:20mm" alt=""></p>` : ''}${r.brand ? `<h1>${esc(r.brand)}</h1>` : ''}${r.call_no ? `<h2>${L('Order', 'طلب')} ${r.call_no}</h2>` : ''}
      <h1>${esc(r.company || r.store)}${both && r.company_ar ? `<br><span dir="rtl">${esc(r.company_ar)}</span>` : ''}</h1><p>${esc(r.store)} · ${esc(r.address || '')}<br>${esc(r.phone || '')}</p>
      <p>${L('TRN', 'الرقم الضريبي')}: <b>${esc(r.trn || '')}</b></p><h2>${title}</h2>
      <p>${L('No.', 'رقم')} ${esc(r.number)} · ${esc(r.at)}<br>${L('Register', 'الصندوق')} ${esc(r.register)} · ${esc(r.cashier)}${r.table ? ' · ' + L('Table', 'طاولة') + ' ' + esc(r.table) : ''}${r.original ? '<br>' + L('Original receipt', 'الإيصال الأصلي') + ' ' + esc(r.original) : ''}</p>${cust}
      <hr><table><tr><td>${L('Item', 'الصنف')}</td><td class="n">${L('Qty', 'الكمية')}</td><td class="n">${L('Price', 'السعر')}</td><td class="n">VAT</td><td class="n">${L('Total', 'الإجمالي')}</td></tr>${rows}</table><hr>
      ${r.total !== null && r.total !== undefined ? `<table><tr><td>${L('Total before VAT', 'الإجمالي قبل الضريبة')}</td><td class="n">${m(r.subtotal)}</td></tr>${r.discount ? `<tr><td>${L('Discounts', 'الخصومات')}</td><td class="n">${m(r.discount)}</td></tr>` : ''}
      <tr><td>${L('VAT', 'ضريبة القيمة المضافة')}</td><td class="n">${m(r.vat)}</td></tr>${r.service_charge ? `<tr><td>${L('Service charge', 'رسوم الخدمة')}</td><td class="n">${m(r.service_charge)}</td></tr>` : ''}${r.rounding ? `<tr><td>${L('Cash rounding', 'تقريب نقدي')}</td><td class="n">${m(r.rounding)}</td></tr>` : ''}
      <tr class="t"><td>${L('Total', 'الإجمالي')} ${esc(r.currency)}</td><td class="n">${m(r.total)}</td></tr></table>
      <table>${vat}</table><hr><table>${pays}${r.change ? `<tr><td>${L('Change', 'الباقي')}</td><td class="n">${m(r.change)}</td></tr>` : ''}</table>` : `<p>${L('Gift receipt – prices not shown', 'إيصال هدية')}</p>`}
      ${r.points ? `<p>${L('Points earned', 'النقاط المكتسبة')}: ${r.points}</p>` : ''}${r.car ? `<p>${L('Car', 'السيارة')}: ${esc(r.car)}</p>` : ''}
      ${(r.coupons || []).map((c: any) => `<hr><h2>${L('Your next visit', 'زيارتك القادمة')}</h2><p><b style="font-size:16px">${c.amount ? m(c.amount) + ' ' + esc(r.currency) : c.percent + '%'} ${L('off', 'خصم')}</b><br>${esc(c.code)}${c.expires ? ' · ' + esc(c.expires) : ''}</p>`).join('')}${r.offline ? `<p><small>${L('Sold offline – sent when the internet is back', 'بيع دون اتصال')}</small></p>` : ''}
      <hr><p>${esc(r.footer || '')}${both ? `<br><span dir="rtl">${esc(r.footer_ar || '')}</span>` : ''}</p><p><small>${L('Returns within', 'الإرجاع خلال')} ${r.return_days || this.st.return_days || 30} ${L('days with this receipt', 'يوماً مع هذا الإيصال')}</small></p>
      ${bc ? `<p><img src="${bc}" style="max-width:60mm;height:14mm" alt=""></p>` : ''}${qr ? `<p><small>${L('Scan for a full tax invoice', 'امسح للحصول على فاتورة ضريبية')}</small><br><img src="${qr}" style="width:30mm" alt=""></p>` : ''}<p><small>${esc(r.qr || '')}</small></p>${tix}</body></html>`;
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    f.contentDocument!.open(); f.contentDocument!.write(html); f.contentDocument!.close();
    setTimeout(() => { try { f.contentWindow!.print(); } catch { /* the cashier prints from the receipt dialog */ } setTimeout(() => f.remove(), 3000); }, 250);
  }
  async reprint(gift = false): Promise<void> {
    if (!this.receipt?.id) { if (this.receipt) this.print(this.receipt); return; }
    try { this.print(await this.c.get('pos/receipt/', { id: this.receipt.id, gift: gift ? 1 : 0 })); } catch (e: any) { this.err = ZaApiService.error(e); }
  }
  printZ(z: any): void {
    const m = (x: any) => (+x || 0).toFixed(2);
    this.print({ number: `Z ${z.z_no}`, title: 'Z report', title_ar: 'تقرير Z', at: z.closed, company: this.boot.company.name, store: z.store, register: z.register, cashier: z.cashier,
      lines: (z.methods || []).map((x: any) => ({ name: x.name, qty: x.count, price: null, vat_rate: '', total: x.amount })), subtotal: z.net_sales, vat: z.vat, total: z.total,
      vat_rates: z.vat_rates, payments: [{ method: 'Expected cash', amount: z.expected_cash }, { method: 'Counted', amount: z.counted_cash }, { method: 'Over / short', amount: z.over_short }]
        .filter(p => p.amount !== null && p.amount !== undefined), currency: this.cur, language: 'en', footer: `Sales ${z.sales_count} · returns ${z.returns_count} · voids ${z.voids} · no sale ${z.no_sales} · ${m(z.discounts)} discounts` });
  }


  // ------------------------------------------------------------------ v1.98.0 phase 5 at the till
  kioskHelp = false;
  get layouts(): string[] { return ['standard', 'lane', 'tables', 'catalogue', 'arabic', 'mobile', ...(this.on('kiosk') ? ['kiosk'] : [])]; }
  /** the kiosk's menu needs a supervisor (staff) PIN */
  kioskStaff(): void { this.ask([this.t('Staff only')], async pin => { try { await this.c.post('pos/approve/', { register: this.regId, pin }); this.modal = 'menu'; } catch (e: any) { this.flash(ZaApiService.error(e), true); } }); }
  get orderTypes(): any[] {
    if (!this.on('order_types')) return [];
    const only: number[] = this.boot?.register?.order_types || [];
    return (this.boot?.order_types || []).filter((o: any) => !only.length || only.includes(o.id));
  }
  get orderType(): any { return (this.boot?.order_types || []).find((o: any) => o.id === this.bill.order_type) || null; }
  custPriceMap: Record<string, number> = {};
  /** the price of an item now: the order type's price list, the customer's, else the register / store price */
  priceOf(it: any): number {
    const ot = this.orderType;
    if (ot?.prices && ot.prices[it.id] !== undefined) return ot.prices[it.id];
    if (this.custPriceMap[it.id] !== undefined) return this.custPriceMap[it.id];
    return it.price;
  }
  private reprice(): void {
    for (const l of this.bill.lines) { if (l.manual || l.price_changed || l.sent || l.scale || !this.itemsById[l.product]) continue; l.price = this.priceOf(this.itemsById[l.product]); }
    this.bill.priced = false; this.show();
  }
  setOrderType(o: any): void {
    this.bill.order_type = o?.id || null;
    if (o?.service) this.bill.service = o.service;
    this.reprice();
  }
  async custPrices(): Promise<void> {
    this.custPriceMap = {};
    if (!this.online || !this.bill.customer || !this.on('order_types')) { this.reprice(); return; }
    try {
      const ids = [...new Set(this.bill.lines.map((l: any) => l.product).filter((x: any) => x))].join(',');
      const all = ids || (this.view || []).slice(0, 100).map((x: any) => x.id).join(',');
      const r: any = await this.c.get('pos/prices/', { register: this.regId, customer: this.bill.customer, items: all });
      this.custPriceMap = r.prices || {}; if (r.book) this.flash(`${this.t('Price list')}: ${r.book}`);
    } catch { /* store prices */ }
    this.reprice();
  }

  // the size / colour grid
  grid: any = null; gridItem: any = null; gridQty = 1; gridSel: Record<number, number> = {};
  openGrid(it: any, qty: number): void { this.gridItem = it; this.grid = this.boot.variants[it.id]; this.gridQty = qty; this.gridSel = {}; this.modal = 'grid'; }
  gridCell(): any {
    if (!this.grid) return null;
    const key = this.grid.axes.map((_: any, i: number) => this.gridSel[i]).join('-');
    const keys = [key, this.grid.axes.map((_: any, i: number) => this.gridSel[i]).join(',')];
    for (const k of keys) { const pid = this.grid.cells[k]; if (pid && this.itemsById[pid]) return this.itemsById[pid]; }
    return null;
  }
  gridOk(): void { const v = this.gridCell(); if (!v) { this.flash(this.t('Not available'), true); return; } this.modal = ''; this.add(v, this.gridQty, { variantDone: true }); }

  // prompts (infocodes)
  promptList: any[] = []; promptIdx = 0; promptAns: any[] = []; promptVal = ''; private promptThen: ((a: any[]) => void) | null = null;
  itemPrompts(it: any): any[] {
    return (this.boot?.prompts || []).filter((p: any) => p.when === 'item' && ((p.products || []).includes(it.id) || (p.categories || []).includes(it.category)
      || (p.pos_categories || []).some((c: number) => (it.pos_cats || []).includes(c))));
  }
  askPrompts(ps: any[], then: (a: any[]) => void): void { this.promptList = ps; this.promptIdx = 0; this.promptAns = []; this.promptVal = ''; this.promptThen = then; this.modal = 'prompt'; }
  get prompt(): any { return this.promptList[this.promptIdx]; }
  promptNext(skip = false): void {
    const p = this.prompt; let v = skip ? '' : String(this.promptVal ?? '').trim();
    if (!v && p.required) { this.flash(this.t('Answer the question'), true); return; }
    if (v && p.kind === 'age') {
      const d = new Date(v); const now = new Date(); let age = now.getFullYear() - d.getFullYear();
      if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) age--;
      if (isNaN(age) || age < (p.min_age || 18)) { this.flash(`${this.t('Age')} ${isNaN(age) ? '?' : age} < ${p.min_age || 18}`, true); this.modal = ''; this.promptThen = null; return; }
    }
    if (v && p.kind === 'number' && isNaN(+v)) { this.flash(this.t('Enter a number'), true); return; }
    this.promptAns.push({ prompt: p.id, code: p.code, question: p.question, answer: v });
    this.promptIdx++; this.promptVal = '';
    if (this.promptIdx >= this.promptList.length) { const f = this.promptThen; this.promptThen = null; this.modal = ''; f?.(this.promptAns); }
  }

  // training mode: nothing is saved – the receipt says TRAINING
  private trainingSale(status: string): void {
    const rec = this.localReceipt({ number: 'TRAINING', kind: this.bill.kind, at: new Date().toISOString() });
    rec.title = 'TRAINING – NOT A RECEIPT'; rec.title_ar = 'تدريب – ليس إيصالاً'; rec.barcode = false;
    this.busy = false; this.modal = ''; this.receipt = null;
    if (status === 'done') this.printHtml(rec);
    this.clearBill(); this.flash(this.t('Training – nothing saved'));
  }

  // receipt printing: ask
  askPrintRec: any = null; askPrintCash = false;
  askPrintGo(yes: boolean): void { this.modal = ''; if (yes && this.askPrintRec) this.print(this.askPrintRec, false, this.askPrintCash); this.askPrintRec = null; }

  // the drawer limit: a safe drop is due
  async checkDrawer(): Promise<void> {
    try { const x: any = await this.c.get('pos/x/', { shift: this.shift.id, cashier: this.me.id }); if (+x.expected_cash > +this.st.drawer_limit) this.flash(`${this.t('Cash in the drawer')} ${(+x.expected_cash).toFixed(2)} – ${this.t('make a safe drop')}`, true); } catch { /* next sale */ }
  }

  // idle sign-out
  private lastAct = Date.now();
  @HostListener('window:pointerdown') @HostListener('window:keydown.capture') act(): void { this.lastAct = Date.now(); }
  private idleCheck(): void {
    const m = this.on('controls') ? +this.st.idle_minutes || 0 : 0;
    if (m > 0 && this.me && !this.kiosk && Date.now() - this.lastAct > m * 60000 && !this.bill.lines.length && this.modal !== 'pay') { this.signOut(); this.flash(this.t('Signed out – idle')); }
  }

  // badge sign-in: the badge scanned (or typed) on the sign-in screen
  badge = '';
  async badgeGo(): Promise<void> {
    const code = this.badge.trim(); this.badge = ''; if (!code) return;
    try {
      if (this.online) { const c: any = await this.c.post('pos/badge/', { register: this.regId, badge: code }); this.signIn({ ...(this.boot.cashiers || []).find((x: any) => x.id === c.id), ...c }); return; }
      const h = await sha256hex('zeo-badge:' + code);
      const c = (this.boot.cashiers || []).find((x: any) => x.badge && x.badge === h);
      if (!c) throw { error: { detail: 'This badge is not known – sign in with the PIN.' } };
      this.signIn(c);
    } catch (e: any) { this.err = ZaApiService.error(e, 'This badge is not known.'); }
  }

  // price check
  checkCode = ''; checked: any = null;
  async priceCheck(): Promise<void> {
    const code = this.checkCode.trim(); if (!code) return; this.checked = null;
    try { this.checked = await this.c.get('pos/pricecheck/', { register: this.regId, code }); }
    catch (e: any) { const hit = this.byBarcode[code] || this.byBarcode[code.toUpperCase()]; this.checked = hit ? { ...hit.item, offline: true } : null; if (!hit) this.flash(ZaApiService.error(e), true); }
    this.checkCode = '';
  }
  async toggleSoldOut(it: any): Promise<void> {
    try { const x: any = await this.c.post('pos/soldout/', { register: this.regId, product: it.id, sold_out: !this.soldOut.has(it.id) }); this.soldOut = new Set(x.sold_out || []); this.filter(); }
    catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }

  // Sales orders and the customer's invoices
  soList: any[] = []; soQ = ''; dues: any[] = []; duePick: Record<number, boolean> = {}; dueAmt = ''; dueMethod: any = null;
  async loadOrders(): Promise<void> { try { this.soList = (await this.c.get<any>('pos/orders/', { register: this.regId, customer: this.bill.customer || '', q: this.soQ })).orders || []; this.modal = 'orders'; } catch (e: any) { this.flash(ZaApiService.error(e), true); } }
  async takeOrder(o: any): Promise<void> {
    try {
      const x: any = await this.c.get('pos/order_lines/', { register: this.regId, id: o.id });
      this.clearBill(); this.bill.sales_order = x.order; this.bill.customer = x.customer; this.bill.customer_name = x.customer_name;
      for (const l of x.lines) { const it = this.itemsById[l.product] || { id: l.product, name: l.name, name_ar: l.name_ar, price: l.price, vat: l.vat }; this.add(it, l.qty, { price: l.price, variantDone: true, promptDone: true }); if (l.discount_pct) { const ln = this.last; ln.discount = r2(this.lineTotal(ln) * l.discount_pct / 100); ln.promo = 'SO'; } }
      this.modal = ''; this.flash(`${this.t('Sales order')} ${x.order}`);
    } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }
  async loadDues(): Promise<void> {
    if (!this.bill.customer) { this.modal = 'customer'; this.flash(this.t('Choose the customer'), true); return; }
    try { this.dues = (await this.c.get<any>('pos/invoices/', { register: this.regId, customer: this.bill.customer })).invoices || []; this.duePick = {}; this.dueAmt = '';
      this.dueMethod = this.methods.find((m: any) => m.kind === 'cash'); this.modal = 'dues'; } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }
  get dueSel(): number { const xs = this.dues.filter(d => this.duePick[d.id]); return r2((xs.length ? xs : this.dues).reduce((s, d) => s + d.balance, 0)); }
  async collectGo(): Promise<void> {
    try {
      const r: any = await this.c.post('pos/collect/', { register: this.regId, cashier: this.me.id, customer: this.bill.customer, method: this.dueMethod?.id,
        amount: +this.dueAmt || this.dueSel, invoices: this.dues.filter(d => this.duePick[d.id]).map(d => d.id) });
      this.modal = ''; this.flash(`${this.t('Received')} ${(+r.amount).toFixed(2)} – ${(r.paid || []).map((x: any) => x.invoice).join(', ')}`);
      this.printHtml({ number: (r.paid || []).map((x: any) => x.receipt).join(', '), title: 'Payment received', title_ar: 'سند قبض', at: new Date().toISOString(), company: this.boot?.company?.name,
        store: this.boot?.store?.name, register: this.boot?.register?.name, cashier: this.me?.name, customer: { name: this.bill.customer_name },
        lines: (r.paid || []).map((x: any) => ({ name: `Invoice ${x.invoice}`, qty: 1, price: x.amount, vat_rate: '', total: x.amount })), subtotal: r.amount, vat: 0, total: r.amount,
        payments: [{ method: this.dueMethod?.name, amount: r.amount }], currency: this.cur, language: 'both', barcode: false });
      if (this.dueMethod?.kind === 'cash') { const tg = this.printTarget; if (tg.route && tg.route !== 'browser' && tg.drawer) openDrawer(tg).catch(() => undefined); }
    } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }

  // reservations and the waitlist
  bookings: any[] = []; soon: Record<string, any> = {}; bk: any = { kind: 'booking', name: '', phone: '', party: 2, at: '', table: null, note: '' };
  async loadBookings(open = true): Promise<void> {
    if (!this.on('reservations')) return;
    try { const r: any = await this.c.get('pos/reservations/', { register: this.regId }); this.bookings = r.list || []; this.soon = r.soon || {}; if (open) this.modal = 'booking'; } catch (e: any) { if (open) this.flash(ZaApiService.error(e), true); }
  }
  async bookGo(): Promise<void> { try { await this.c.post('pos/reserve/', { register: this.regId, ...this.bk }); this.bk = { kind: this.bk.kind, name: '', phone: '', party: 2, at: '', table: null, note: '' }; await this.loadBookings(); } catch (e: any) { this.flash(ZaApiService.error(e), true); } }
  async seatGo(b: any, table: any): Promise<void> { try { await this.c.post('pos/seat/', { id: b.id, table: table || b.table_id }); await this.loadBookings(); this.loadFloor(); } catch (e: any) { this.flash(ZaApiService.error(e), true); } }
  async bookStatus(b: any, s: string): Promise<void> { try { await this.c.post('pos/reservation/', { id: b.id, status: s }); await this.loadBookings(); } catch (e: any) { this.flash(ZaApiService.error(e), true); } }

  // hold and fire, scheduled orders
  get courses(): number[] { return [...new Set(this.bill.lines.map((l: any) => l.course || 1))].sort() as number[]; }
  async fire(course: number): Promise<void> {
    if (!this.bill.id) { this.flash(this.t('Send to kitchen') + ' ?', true); return; }
    try { await this.c.post('pos/kitchen/', { sale: this.bill.id, course }); this.flash(`${this.t('Course')} ${course} → ${this.t('kitchen')}`); this.printKots(); } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }
  slots(): string[] {
    const ot = this.orderType; const step = (ot?.slot_minutes || 15) * 60000; const out: string[] = [];
    let t0 = Math.ceil((Date.now() + 15 * 60000) / step) * step;
    for (let i = 0; i < 24; i++, t0 += step) out.push(new Date(t0).toISOString());
    return out;
  }
  hhmm(iso: string): string { return iso ? new Date(iso).toTimeString().slice(0, 5) : ''; }

  // order tags
  toggleTag(tg: string): void { const xs: string[] = this.bill.tags || (this.bill.tags = []); const i = xs.indexOf(tg); if (i >= 0) xs.splice(i, 1); else xs.push(tg); }

  // export / designated zone (supervisor)
  vatTreatment(v: string): void {
    if (v === (this.bill.vat_treatment || '')) return;
    if (this.me?.role === 'cashier' && v) { this.ask([`VAT: ${v === 'export' ? 'export (0%)' : 'designated zone'}`], async pin => { try { const a: any = await this.c.post('pos/approve/', { register: this.regId, pin }); this.bill.approved_by = a.id; this.bill.vat_treatment = v; this.show(); } catch (e: any) { this.flash(ZaApiService.error(e), true); } }); return; }
    this.bill.vat_treatment = v; this.show();
  }

  // wallet top-up
  topUp(amount: number): void {
    if (!this.bill.customer) { this.modal = 'customer'; this.flash(this.t('Choose the customer'), true); return; }
    if (!(amount > 0)) return;
    this.bill.lines.push({ product: null, name: 'Wallet top-up', name_ar: 'شحن المحفظة', qty: 1, price: amount, vat: 0, discount: 0, giftcard: { wallet: true }, modifiers: [], course: 0, seat: 0 });
    this.show(); this.modal = '';
  }

  // end of day
  eod: any = null;
  async eodGo(send = false): Promise<void> {
    try {
      this.eod = await this.c.post('pos/eod/', { register: this.regId, send }); this.modal = 'eod';
      if (send && this.eod.print) this.printHtml({ number: `EOD ${this.eod.totals.day}`, title: 'End of day – product mix', title_ar: 'نهاية اليوم', at: new Date().toISOString(),
        company: this.boot?.company?.name, store: this.boot?.store?.name, register: this.boot?.register?.name, cashier: this.me?.name,
        lines: this.eod.mix.map((m: any) => ({ name: m.item, qty: m.qty, price: null, vat_rate: '', total: m.total })), subtotal: this.eod.totals.sales, vat: this.eod.totals.vat,
        total: this.eod.totals.sales + this.eod.totals.returns, currency: this.cur, language: 'en', barcode: false });
    } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }

  // cost and margin (managers)
  marginRes: any = null;
  async marginGo(): Promise<void> {
    try { this.marginRes = await this.c.post('pos/margin/', { register: this.regId, lines: this.bill.lines.filter((l: any) => l.product).map((l: any) => ({ product: l.product, qty: l.qty, net: this.lineVat(l).net })) }); this.modal = 'margin'; }
    catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }

  // the scale on the counter (Web Serial: Chrome / Edge on a PC)
  weight: number | null = null; private scalePort: any = null;
  get scaleOk(): boolean { return this.on('scale') && this.boot?.register?.scale_link === 'serial' && !!(navigator as any).serial; }
  async connectScale(): Promise<void> {
    try {
      const port = await (navigator as any).serial.requestPort(); await port.open({ baudRate: this.boot.register.scale_baud || 9600 }); this.scalePort = port;
      const dec = new TextDecoderStream(); port.readable.pipeTo(dec.writable).catch(() => undefined); const rd = dec.readable.getReader(); let buf = '';
      (async () => { for (;;) { const { value, done } = await rd.read(); if (done) break; buf += value; const parts = buf.split(/[\r\n]+/); buf = parts.pop() || '';
        for (const ln of parts) { const m = ln.replace(',', '.').match(/([-+]?\d+\.\d+|\d+)\s*(kg|g)?/i); if (m) { let w = parseFloat(m[1]); if ((m[2] || '').toLowerCase() === 'g') w = w / 1000; this.weight = Math.round(w * 1000) / 1000; } } } })();
      this.flash(this.t('Scale connected'));
    } catch (e: any) { if (e?.name !== 'NotFoundError') this.flash(e?.message || String(e), true); }
  }
  async weigh(): Promise<void> {
    if (this.scalePort && this.boot?.register?.scale_link === 'serial') { try { const w = this.scalePort.writable.getWriter(); await w.write(new TextEncoder().encode('W\r')); w.releaseLock(); } catch { /* continuous scales */ } }
    await new Promise(r => setTimeout(r, 400));
    const l = this.sel >= 0 ? this.bill.lines[this.sel] : null;
    if (!l || !(this.weight && this.weight > 0)) { this.flash(this.t('No weight'), true); return; }
    l.qty = this.weight; l.scale = 'weight'; this.show();
  }

  goBack(): void { this.router.navigate(['/main-sidebar/zeo-pos/home']); }

  // ================================================================== v1.99.0 phase 6
  // ---- the customer display and the pole display
  get displayLink(): any {
    const r = this.boot?.register || {};
    return { channel: this.display, key: r.display_mode === 'device' ? r.display_token : undefined, hub: this.boot?.store?.hub_url || undefined,
             server: (s: any) => this.online ? this.c.post('pos/display/', { register: this.regId, state: s }) : Promise.resolve(null) };
  }
  private async displayHello(): Promise<void> {
    try { const cfg: any = await this.c.get('pos/display_config/', { register: this.regId }); this.display?.postMessage({ config: cfg }); } catch { /* offline: the welcome only */ }
    this.show(this.modal === 'pay' ? 'pay' : 'bill');
  }
  get pole(): Pole | null {
    const r = this.boot?.register || {};
    if (!r.pole_route || !this.on('display')) return null;
    return { route: r.pole_route, protocol: r.pole_protocol || 'epson', cols: r.pole_cols || 20, baud: r.pole_baud || 9600, port: r.pole_port, hub: this.boot?.store?.hub_url,
             printer: { route: r.printer, address: r.printer_address, hub: this.boot?.store?.hub_url } };
  }
  private poleBusy = false; private poleNext: [string, string] | null = null;
  private poleFor(s: any): void {
    const p = this.pole; if (!p) return;
    const c = p.cols; const cur = this.cur;
    let a: [string, string];
    const fit = (x: string, short: string) => (x && x.length <= c ? x : short);
    if (s.mode === 'done') a = [poleLine(fit(this.st.display_thanks, 'Thank you'), '', c), s.change ? poleLine('Change', this.money(s.change), c) : poleLine('Total', this.money(s.total), c)];
    else if (s.mode === 'pay') a = [poleLine('Total ' + cur, this.money(s.total), c), s.paid ? poleLine(s.change ? 'Change' : 'Paid', this.money(s.change || s.paid), c) : poleLine('', '', c)];
    else if (!s.lines?.length) a = [poleLine(fit(this.st.display_welcome, 'Welcome'), '', c), poleLine(this.boot?.store?.name || '', '', c)];
    else { const l = this.bill.lines[this.sel] || this.last; a = [poleLine(l?.name || '', '', c), poleLine(`${l?.qty} x ${this.money(l?.price)}`, `${cur} ${this.money(s.total)}`, c)]; }
    this.poleNext = a; if (!this.poleBusy) this.poleSend();
  }
  private async poleSend(): Promise<void> {
    const p = this.pole; const a = this.poleNext; this.poleNext = null; if (!p || !a) return;
    this.poleBusy = true;
    try {
      await poleShow(p, a[0], a[1], { hub: b => sendHub(p.printer?.hub || '', p.printer?.address || '', b), bt: b => sendBt(b) });
    } catch (e: any) { if (!this.poleWarned) { this.poleWarned = true; this.flash(`${this.t('Pole display')}: ${e?.message || e}`, true); } }
    finally { this.poleBusy = false; if (this.poleNext) this.poleSend(); }
  }
  private poleWarned = false;
  get poleSerial(): boolean { return this.boot?.register?.pole_route === 'serial' && serialOk(); }
  async connectPole(): Promise<void> { try { await poleConnect(this.boot.register.pole_baud || 9600); this.poleWarned = false; this.show(); this.flash(this.t('Pole display') + ' ✓'); } catch (e: any) { this.flash(e?.message || String(e), true); } }

  // ---- cash rounding: the amount to pay rounded to 0.05 / 0.25 / 0.50 / 1.00 for cash (or every bill)
  get rnd(): number {
    const step = +this.st.cash_rounding || 0;
    if (!step || !this.on('rounding') || this.bill.kind !== 'sale') return 0;
    const cashOnly = this.pays.every(p => p.kind === 'cash') && (!this.payMethod || this.payMethod.kind === 'cash' || this.pays.length > 0 && this.paid >= this.total);
    if (!this.st.rounding_all && !cashOnly) return 0;
    return r2(Math.round(this.total / step) * step - this.total);
  }
  get payTotal(): number { return r2(this.total + this.rnd); }

  // ---- GS1 barcodes: the item with its lot, expiry, serial or weight
  private gs1(code: string): boolean {
    if (!this.st.gs1 || !this.on('gs1')) return false;
    const g = gs1Parse(code); if (!g) return false;
    let hit: any = null; for (const k of gtinKeys(g.gtin)) { hit = this.byBarcode[k]; if (hit) break; }
    if (!hit) return false;
    this.add(hit.item, g.weight || 1, { scale: g.weight ? 'weight' : '', lot: g.lot, serial: g.serial, expiry: g.expiry });
    const l = this.bill.lines[this.sel];
    if (l && (g.lot || g.serial || g.expiry)) { l.lot = g.lot || l.lot; l.serial = g.serial || l.serial; l.expiry = g.expiry || l.expiry; if (this.modal === 'line' && l.serial) this.modal = ''; }
    return true;
  }

  // ---- Scan & Go: the customer's basket by its code
  async goBasket(code: string): Promise<void> {
    try {
      const b: any = await this.c.get('pos/gobasket/', { register: this.regId, code });
      this.clearBill(); this.bill.go_code = b.code;
      for (const x of b.lines) { const it = this.itemsById[x.product] || { id: x.product, name: x.name, price: x.price, vat: 0 }; this.add(it, x.qty, { price: x.price, promptDone: true, variantDone: true }); }
      if (b.name) this.bill.customer_name = b.name; if (b.phone) this.bill.customer_phone = b.phone;
      this.flash(`Scan & Go ${b.code} · ${this.money(b.total)}`);
    } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }

  // ---- warranties
  wSerial = ''; wRes: any = null; wFault = ''; wAction = '';
  openWarranty(serial = ''): void { this.wSerial = serial; this.wRes = null; this.wFault = ''; this.wAction = ''; this.modal = 'warranty'; if (serial) this.warrantyGo(); }
  async warrantyGo(): Promise<void> { try { this.wRes = await this.c.get('pos/warranty/', { serial: this.wSerial.trim() }); } catch (e: any) { this.wRes = null; this.flash(ZaApiService.error(e), true); } }
  async claimGo(): Promise<void> {
    try { this.wRes = await this.c.post('pos/warranty_claim/', { serial: this.wSerial.trim(), fault: this.wFault, action: this.wAction }); this.wFault = ''; this.wAction = ''; this.flash(this.t('Claim') + ' ✓'); }
    catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }
  /** the extended warranties that fit a serial-numbered line (its price and category) */
  plansFor(l: any): any[] {
    if (!l?.serial || !this.on('warranty')) return [];
    const it = this.itemsById[l.product] || {};
    return (this.boot?.warranty_plans || []).filter((p: any) => (!p.categories.length || p.categories.includes(it.category)) && l.price >= (p.min || 0) && (!p.max || l.price <= p.max));
  }
  addPlan(l: any, p: any): void {
    const it = this.itemsById[p.product]; if (!it) { this.flash(this.t('Not available'), true); return; }
    if (!l.key) l.key = uuid4();
    this.bill.lines.push({ product: it.id, name: `${it.name} – ${l.serial}`, name_ar: it.name_ar, qty: 1, price: this.priceOf(it), vat: it.vat, discount: 0, reason: null, promo: '',
      uom: null, factor: 1, scale: '', modifiers: [], note: '', tracking: '', lot: '', serial: '', course: 0, seat: 0, salesperson: null, answers: [], warranty_key: l.key });
    this.modal = ''; this.lineEdit = null; this.bill.priced = false; this.show();
  }
  warrantyMonths(l: any): number { return +(this.boot?.item_warranty || {})[l.product] || 0; }

  // ---- repairs
  repList: any[] = []; repQ = ''; rep: any = null;
  repSteps = [['checking', 'Checking'], ['waiting', 'Waiting for parts / approval'], ['ready', 'Ready to collect'], ['cancelled', 'Cancelled']];
  async loadRepairs(): Promise<void> { try { this.repList = (await this.c.get<any>('pos/repairs/', { register: this.regId, q: this.repQ })).repairs || []; this.modal = 'repairs'; } catch (e: any) { this.flash(ZaApiService.error(e), true); } }
  newRepair(): void { this.rep = { name: this.bill.customer_name || '', phone: this.bill.customer_phone || '', customer: this.bill.customer, item: '', serial: '', fault: '', accessories: '', estimate: 0 }; this.modal = 'repair'; }
  openRepair(r: any): void { this.rep = { ...r }; this.modal = 'repair'; }
  async saveRepair(status: string | null = null): Promise<void> {
    try {
      const r: any = await this.c.post('pos/repair/', { register: this.regId, cashier: this.me?.id, ...this.rep, ...(status ? { status } : {}) });
      const isNew = !this.rep.id; this.rep = r;
      if (isNew) this.printRepairSlip(r);
      this.flash(`${r.number} · ${r.status_name}`);
    } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }
  /** a deposit or the collection goes on the bill as the repair item */
  repairLine(r: any, kind: 'deposit' | 'collect', amount: number): void {
    const item = (this.boot?.items || []).find((x: any) => x.id === this.boot?.repair_item) || (this.boot?.items || []).find((x: any) => /repair/i.test(x.name) && !x.stock);
    if (!item) { this.flash(this.t('Add a service item named "Repair" in Items'), true); return; }
    if (!(amount > 0) && kind === 'collect') { this.saveRepair('collected'); this.modal = ''; return; }
    this.bill.lines.push({ product: item.id, name: `${item.name} ${r.number} – ${r.item}${kind === 'deposit' ? ' (' + this.t('Deposit') + ')' : ''}`.slice(0, 200), name_ar: item.name_ar, qty: 1,
      price: r2(amount), vat: item.vat, discount: 0, reason: null, promo: '', uom: null, factor: 1, scale: '', modifiers: [], note: '', tracking: '', lot: '', serial: '',
      course: 0, seat: 0, salesperson: null, answers: [{ repair: r.id, kind }] });
    if (!this.bill.customer_name) { this.bill.customer_name = r.name; this.bill.customer_phone = r.phone; }
    this.modal = ''; this.bill.priced = false; this.show();
  }
  printRepairSlip(r: any): void {
    const esc2 = (s: any) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]);
    const bc = barcodeCanvas(r.number, { height: 50 })?.toDataURL('image/png') || '';
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc2(r.number)}</title><style>body{font:12px/1.4 'Courier New',monospace;width:72mm;margin:0 auto}h1,h2,p{text-align:center;margin:4px 0}h2{border:1px solid #000}td{vertical-align:top}</style></head><body>
      <h1>${esc2(this.boot?.company?.name || '')}</h1><p>${esc2(this.boot?.store?.name || '')} · ${esc2(this.boot?.store?.phone || '')}</p><h2>Repair slip · إيصال صيانة</h2>
      <p><b>${esc2(r.number)}</b> · ${esc2(r.received)}</p><table><tr><td>Customer</td><td>${esc2(r.name)} ${esc2(r.phone)}</td></tr><tr><td>Item</td><td>${esc2(r.item)}</td></tr>
      <tr><td>S/N</td><td>${esc2(r.serial)}</td></tr><tr><td>Fault</td><td>${esc2(r.fault)}</td></tr><tr><td>Left with it</td><td>${esc2(r.accessories)}</td></tr>
      <tr><td>Warranty</td><td>${r.under_warranty ? 'Yes' : 'No'} ${esc2(r.warranty_note)}</td></tr><tr><td>Estimate</td><td>${(+r.estimate).toFixed(2)}</td></tr><tr><td>Ready by</td><td>${esc2(r.promised_on || '')}</td></tr></table>
      ${bc ? `<p><img src="${bc}" style="max-width:60mm;height:14mm"></p>` : ''}<p><small>Bring this slip to collect the item.</small></p><p>________________<br><small>Customer signature</small></p></body></html>`;
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    f.contentDocument!.open(); f.contentDocument!.write(html); f.contentDocument!.close();
    setTimeout(() => { try { f.contentWindow!.print(); } catch { /* reprint from the repair */ } setTimeout(() => f.remove(), 3000); }, 250);
  }

  // ---- event tickets
  evItem: any = null; evQty = 1;
  eventsOf(it: any): any[] { return this.on('tickets') ? (this.boot?.events || []).filter((e: any) => e.product === it.id) : []; }
  pickEvent(e: any): void { const it = this.evItem; this.modal = ''; this.evItem = null; this.add(it, this.evQty, { event: e.id, eventName: e.name, eventDone: true }); }
  tCode = ''; tRes: any = null;
  async ticketGo(): Promise<void> {
    const code = this.tCode.trim(); this.tCode = ''; if (!code) return;
    try { this.tRes = await this.c.post('pos/ticket_check/', { register: this.regId, cashier: this.me?.id, code }); } catch (e: any) { this.tRes = { ok: false, code, error: ZaApiService.error(e) }; }
  }

  // ---- tip after payment (card bills, the same shift)
  tipAmt = '';
  async tipGo(): Promise<void> {
    try { const r: any = await this.c.post('pos/tip/', { register: this.regId, cashier: this.me?.id, sale: this.receipt.id, amount: +this.tipAmt }); this.flash(`${r.number} · ${this.t('Tip')} ${this.money(r.tip)}`); this.modal = ''; this.tipAmt = ''; }
    catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }

  // ---- joined tables
  joinMain: any = null; joinPick: Record<number, boolean> = {}; joining = false;
  openDrive(): void { window.open('/main-sidebar/zeo-pos/drive', 'zeo-pos-drive'); this.modal = ''; }
  startJoin(tb: any): void { this.joinMain = tb; this.joinPick = {}; this.flash(this.t('Choose the tables to join') + ` → ${tb.code}`); }
  async joinGo(release = false): Promise<void> {
    try {
      await this.c.post('pos/link_tables/', { register: this.regId, table: this.joinMain.id, others: Object.keys(this.joinPick).filter(k => this.joinPick[+k]).map(Number), release });
      this.joinMain = null; this.joinPick = {}; this.joining = false; this.loadFloor();
    } catch (e: any) { this.flash(ZaApiService.error(e), true); }
  }
  catPic(c: any): string { return this.on('till_pages') ? (this.boot?.cat_pictures || {})[c.id] || '' : ''; }
  get notesQuick(): string[] { return this.on('kitchen_plus') ? this.st.quick_notes || [] : []; }
  toggleNote(l: any, n: string): void { const xs = (l.note || '').split(',').map((x: string) => x.trim()).filter(Boolean); const i = xs.indexOf(n); if (i >= 0) xs.splice(i, 1); else xs.push(n); l.note = xs.join(', '); }
  hasNote(l: any, n: string): boolean { return (l.note || '').split(',').map((x: string) => x.trim()).includes(n); }

  // ---- the cash machine
  cm: CashMachine | null = null; cmIn = 0; cmBusy = false; private cmStop = false;
  get cashMachine(): CashMachine | null { return this.on('cash_machine') ? this.boot?.register?.cash_machine || null : null; }
  async cashMachineGo(): Promise<void> {
    const m = this.cashMachine; if (!m) return;
    const amount = this.due; if (!(amount > 0)) return;
    this.cmIn = 0; this.cmBusy = true; this.cmStop = false; this.modal = 'cashm';
    try {
      const r = await cashdroPay(m, amount, x => this.cmIn = x, () => this.cmStop);
      const cash = this.methods.find(x => x.kind === 'cash');
      this.modal = 'pay';
      this.pays.push({ method: cash?.id, code: cash?.code, name: (cash ? this.name(cash) : 'Cash') + ' · Cashdro', kind: 'cash', reference: '', tip: 0, amount: r2(r.inserted) });
      if (this.paid >= Math.abs(this.payTotal) - 0.001) this.finish();
    } catch (e: any) { this.modal = 'pay'; this.flash(e?.message || String(e), true); } finally { this.cmBusy = false; }
  }
  cashMachineStop(): void { this.cmStop = true; }
}

function esc(s: any): string { return String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as any)[c]); }
