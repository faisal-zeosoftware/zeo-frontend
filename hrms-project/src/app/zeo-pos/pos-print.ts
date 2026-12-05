/** v1.98.0 ZEO POS – printing without a cable.
 *
 *  Every receipt, KOT and label is drawn on a canvas (so Arabic, the logo, barcodes and QR codes print the same on any thermal printer), turned
 *  into black and white dots, put in the printer's language and sent by one of the routes:
 *    escpos  – a network printer through the store hub (the hub passes the bytes to the printer on port 9100)
 *    bt      – a Bluetooth printer paired with this device (Chrome's Web Bluetooth – Android, Windows, Mac)
 *    epos    – an Epson printer with ePOS-Print, straight from the browser (no hub)
 *    webprnt – a Star printer with WebPRNT, straight from the browser (no hub)
 *  Languages: ESC/POS raster (receipt printers), ZPL (Zebra) and TSPL (TSC, Xprinter / Rongta label printers) for labels.
 *  If the job does not get through the caller falls back to the browser's print dialog. */
import JsBarcode from 'jsbarcode';
import * as QRCode from 'qrcode';

export type Route = 'browser' | 'escpos' | 'bt' | 'epos' | 'webprnt' | '';
export interface Mono { w: number; h: number; row: number; data: Uint8Array }   // 1 = black, the highest bit first, rows padded to bytes
export interface Target { route: Route; address?: string; hub?: string; paper?: number; drawer?: boolean; copies?: number }

const AR = /[؀-ۿ]/;
export const dotsFor = (paper?: number) => (paper === 58 ? 384 : 576);

// ------------------------------------------------------------------ drawing
export class Sheet {
  readonly c: HTMLCanvasElement; readonly x: CanvasRenderingContext2D; y = 0; readonly pad: number; readonly base: number;
  constructor(readonly width: number, height = 6000) {
    this.c = document.createElement('canvas'); this.c.width = width; this.c.height = height;
    this.x = this.c.getContext('2d')!; this.x.fillStyle = '#fff'; this.x.fillRect(0, 0, width, height); this.x.fillStyle = '#000'; this.x.textBaseline = 'top';
    this.pad = Math.round(width / 64); this.base = width >= 500 ? 24 : width >= 380 ? 21 : 18;
  }
  private font(size: number, bold: boolean) { this.x.font = `${bold ? 'bold ' : ''}${size}px Arial, "Noto Naskh Arabic", "Segoe UI", sans-serif`; }
  private grow(h: number) {
    if (this.y + h < this.c.height - 10) return;
    const old = this.c.getContext('2d')!.getImageData(0, 0, this.c.width, this.c.height); const nh = this.c.height * 2;
    this.c.height = nh; this.x.fillStyle = '#fff'; this.x.fillRect(0, 0, this.c.width, nh); this.x.putImageData(old, 0, 0); this.x.fillStyle = '#000'; this.x.textBaseline = 'top';
  }
  /** wrapped text; Arabic right to left */
  text(s: string, o: { align?: 'left' | 'center' | 'right'; size?: number; bold?: boolean; inverse?: boolean } = {}): this {
    s = String(s ?? ''); if (!s.trim()) return this;
    const size = Math.round((o.size || 1) * this.base); this.font(size, !!o.bold);
    const rtl = AR.test(s); const max = this.width - this.pad * 2;
    const lines: string[] = [];
    for (const para of s.split('\n')) {
      let cur = '';
      for (const w of para.split(/\s+/)) {
        const t = cur ? cur + ' ' + w : w;
        if (this.x.measureText(t).width > max && cur) { lines.push(cur); cur = w; } else cur = t;
      }
      lines.push(cur);
    }
    const lh = Math.round(size * 1.3);
    for (const ln of lines) {
      this.grow(lh);
      if (o.inverse) { this.x.fillRect(0, this.y, this.width, lh); this.x.fillStyle = '#fff'; }
      this.x.direction = rtl ? 'rtl' : 'ltr';
      const a = o.align || (rtl ? 'right' : 'left'); this.x.textAlign = a;
      const px = a === 'center' ? this.width / 2 : a === 'right' ? this.width - this.pad : this.pad;
      this.x.fillText(ln, px, this.y + Math.round(size * 0.12)); this.x.fillStyle = '#000';
      this.y += lh;
    }
    this.x.direction = 'ltr';
    return this;
  }
  /** a row of columns; widths are fractions of the paper */
  cols(cells: { t: string; w: number; a?: 'left' | 'right' | 'center' }[], o: { size?: number; bold?: boolean } = {}): this {
    const size = Math.round((o.size || 1) * this.base); this.font(size, !!o.bold);
    const lh = Math.round(size * 1.3); this.grow(lh);
    let left = this.pad; const usable = this.width - this.pad * 2;
    for (const c of cells) {
      const w = usable * c.w; let t = String(c.t ?? '');
      // v1.106.16 (QA 8/16): what does not fit is printed smaller, not cut – on 58 mm paper 10998.00 printed as "10998.0" and the
      // time as "13:4"; only text still too long at 60 % is shortened, with "…"
      let fs = size; this.font(fs, !!o.bold);
      while (fs > Math.round(size * 0.6) && this.x.measureText(t).width > w - 4) { fs--; this.font(fs, !!o.bold); }
      if (this.x.measureText(t).width > w - 4) { while (t.length > 1 && this.x.measureText(t + '…').width > w - 4) t = t.slice(0, -1); t += '…'; }
      const rtl = AR.test(t); this.x.direction = rtl ? 'rtl' : 'ltr';
      const a = c.a || (rtl ? 'right' : 'left'); this.x.textAlign = a;
      this.x.fillText(t, a === 'right' ? left + w : a === 'center' ? left + w / 2 : left, this.y + Math.round(size * 0.12) + Math.round((size - fs) * 0.7));
      left += w; this.font(size, !!o.bold);
    }
    this.x.direction = 'ltr'; this.y += lh; return this;
  }
  /** left text and right amount on one line */
  pair(l: string, r: string, o: { size?: number; bold?: boolean } = {}): this { return this.cols([{ t: l, w: 0.68 }, { t: r, w: 0.32, a: 'right' }], o); }
  rule(dashed = true): this {
    this.grow(12); this.y += 5; this.x.fillStyle = '#000';
    if (dashed) for (let i = this.pad; i < this.width - this.pad; i += 10) this.x.fillRect(i, this.y, 6, 2); else this.x.fillRect(this.pad, this.y, this.width - this.pad * 2, 2);
    this.y += 7; return this;
  }
  gap(n = 1): this { this.y += Math.round(this.base * 0.6 * n); return this; }
  image(img: HTMLCanvasElement, maxW = this.width - this.pad * 2): this {
    const s = Math.min(1, maxW / img.width); const w = Math.round(img.width * s), h = Math.round(img.height * s);
    this.grow(h + 4); this.x.drawImage(img, Math.round((this.width - w) / 2), this.y, w, h); this.y += h + 4; return this;
  }
  barcode(code: string, o: { height?: number; text?: boolean; format?: string } = {}): this {
    const bc = barcodeCanvas(code, { height: o.height || Math.round(this.base * 2.6), text: o.text !== false, font: Math.round(this.base * 0.8), format: o.format });
    return bc ? this.image(bc) : this;
  }
  async qr(text: string, size = 0.42): Promise<this> {
    if (!text) return this;
    const c = document.createElement('canvas');
    await QRCode.toCanvas(c, text, { margin: 1, width: Math.round(this.width * size), errorCorrectionLevel: 'M' });
    return this.image(c);
  }
  done(): HTMLCanvasElement {
    const h = Math.max(1, Math.min(this.c.height, this.y + this.pad));
    const o = document.createElement('canvas'); o.width = this.width; o.height = h; o.getContext('2d')!.drawImage(this.c, 0, 0); return o;
  }
}

export function barcodeCanvas(code: string, o: { height?: number; text?: boolean; font?: number; format?: string; width?: number } = {}): HTMLCanvasElement | null {
  if (!code) return null;
  const c = document.createElement('canvas');
  const fmt = o.format || (/^\d{13}$/.test(code) ? 'EAN13' : /^\d{8}$/.test(code) ? 'EAN8' : 'CODE128');
  try { JsBarcode(c, code, { format: fmt, height: o.height || 60, displayValue: o.text !== false, fontSize: o.font || 18, margin: 4, width: o.width || 2 }); return c; }
  catch { try { JsBarcode(c, code, { format: 'CODE128', height: o.height || 60, displayValue: o.text !== false, fontSize: o.font || 18, margin: 4, width: o.width || 2 }); return c; } catch { return null; } }
}

/** black and white dots (1 = black) from a canvas */
export function toMono(c: HTMLCanvasElement, threshold = 150): Mono {
  const w = c.width, h = c.height, row = Math.ceil(w / 8);
  const px = c.getContext('2d')!.getImageData(0, 0, w, h).data; const data = new Uint8Array(row * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; const lum = px[i + 3] < 128 ? 255 : 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    if (lum < threshold) data[y * row + (x >> 3)] |= 0x80 >> (x & 7);
  }
  return { w, h, row, data };
}
function slice(m: Mono, y0: number, y1: number): Mono { return { w: m.w, h: y1 - y0, row: m.row, data: m.data.slice(y0 * m.row, y1 * m.row) }; }
const b64 = (u: Uint8Array) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };
const cat = (parts: (Uint8Array | number[])[]) => { const n = parts.reduce((a, p) => a + p.length, 0); const o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p as any, k); k += p.length; } return o; };
const ascii = (s: string) => Uint8Array.from(Array.from(s, ch => ch.charCodeAt(0) & 0xff));

// ------------------------------------------------------------------ printer languages
/** ESC/POS: raster image in bands (GS v 0), feed, partial cut; the cash drawer kick first when asked */
export function escpos(m: Mono, o: { cut?: boolean; drawer?: boolean } = {}): Uint8Array {
  const parts: (Uint8Array | number[])[] = [[0x1b, 0x40]];
  if (o.drawer) parts.push([0x1b, 0x70, 0x00, 0x19, 0xfa]);
  for (let y = 0; y < m.h; y += 255) {
    const b = slice(m, y, Math.min(m.h, y + 255));
    parts.push([0x1d, 0x76, 0x30, 0x00, m.row & 0xff, m.row >> 8, b.h & 0xff, b.h >> 8], b.data);
  }
  parts.push([0x1b, 0x64, 0x04]);
  if (o.cut !== false) parts.push([0x1d, 0x56, 0x42, 0x00]);
  return cat(parts);
}
/** ZPL: the label as one graphic field */
export function zpl(m: Mono, copies = 1): Uint8Array {
  let hex = ''; for (const b of m.data) hex += (b < 16 ? '0' : '') + b.toString(16).toUpperCase();
  const total = m.data.length;
  return ascii(`^XA^PW${m.row * 8}^LL${m.h}^LH0,0^FO0,0^GFA,${total},${total},${m.row},${hex}^FS^PQ${Math.max(1, copies)},0,1,Y^XZ\n`);
}
/** TSPL: the label as a bitmap (TSPL prints the 0 bits, so the dots are inverted) */
export function tspl(m: Mono, wmm: number, hmm: number, copies = 1): Uint8Array {
  const inv = m.data.map(b => (~b) & 0xff);
  return cat([ascii(`SIZE ${wmm} mm,${hmm} mm\r\nGAP 2 mm,0 mm\r\nDIRECTION 1\r\nCLS\r\nBITMAP 0,0,${m.row},${m.h},0,`), inv, ascii(`\r\nPRINT 1,${Math.max(1, copies)}\r\n`)]);
}
/** Epson ePOS-Print XML in its SOAP envelope */
export function eposXml(m: Mono, o: { cut?: boolean; drawer?: boolean } = {}): string {
  const img = `<image width="${m.row * 8}" height="${m.h}" color="color_1" mode="mono">${b64(m.data)}</image>`;
  return '<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body>'
    + '<epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print">'
    + (o.drawer ? '<pulse drawer="drawer_1" time="pulse_100"/>' : '') + '<text align="center"/>' + img + '<feed line="3"/>'
    + (o.cut !== false ? '<cut type="feed"/>' : '') + '</epos-print></s:Body></s:Envelope>';
}
/** Star WebPRNT: requests of at most 2400 dots each (the printer refuses longer ones) */
export function webprntXml(m: Mono, o: { cut?: boolean; drawer?: boolean } = {}): string[] {
  const out: string[] = [];
  for (let y = 0; y < m.h; y += 2400) {
    const b = slice(m, y, Math.min(m.h, y + 2400)); const last = y + 2400 >= m.h;
    let r = `<root>${y === 0 && o.drawer ? '<peripheral channel="1" on="200" off="200"/>' : ''}<bitimage width="${m.row * 8}" height="${b.h}">${b64(b.data)}</bitimage>`;
    if (last && o.cut !== false) r += '<cutpaper feed="true" type="partial"/>';
    r += '</root>';
    out.push('<StarWebPrint xmlns="http://www.star-m.jp" xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Request>'
      + r.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</Request></StarWebPrint>');
  }
  return out;
}

// ------------------------------------------------------------------ routes
const url = (addr: string, path: string) => (/^https?:\/\//.test(addr) ? addr.replace(/\/$/, '') : `${location.protocol === 'https:' ? 'https' : 'http'}://${addr}`) + path;
async function timed(input: string, init: RequestInit, ms = 15000): Promise<Response> {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(input, { ...init, signal: ac.signal }); } finally { clearTimeout(t); }
}
function netError(e: any, where: string): Error {
  const m = String(e?.message || e || '');
  if (e?.name === 'AbortError') return new Error(`${where} did not answer in time.`);
  return new Error(`${where} not reached${m ? ' (' + m + ')' : ''} – check it is on, on the shop network` + (location.protocol === 'https:' ? ' and uses https (open its address once on this device to accept its certificate).' : '.'));
}

export async function sendHub(hub: string, printer: string, bytes: Uint8Array, copies = 1): Promise<void> {
  if (!hub) throw new Error('The store has no hub address (POS › Stores).');
  let r: Response;
  try { r = await timed(hub.replace(/\/$/, '') + '/pos-hub/print', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ printer, data: b64(bytes), copies }) }); }
  catch (e) { throw netError(e, 'The store hub'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error || `The store hub answered ${r.status}.`);
}

export async function sendEpos(addr: string, xml: string): Promise<void> {
  let r: Response;
  try { r = await timed(url(addr, '/cgi-bin/epos/service.cgi?devid=local_printer&timeout=10000'), { method: 'POST', headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: '""' }, body: xml }); }
  catch (e) { throw netError(e, 'The Epson printer'); }
  const t = await r.text();
  if (!r.ok || !/success\s*=\s*"true"/i.test(t)) { const code = (t.match(/code\s*=\s*"([^"]*)"/i) || [])[1]; throw new Error(`The Epson printer did not print${code ? ' (' + code + ')' : ''}.`); }
}

export async function sendStar(addr: string, xmls: string[]): Promise<void> {
  for (const x of xmls) {
    let r: Response;
    try { r = await timed(url(addr, '/StarWebPRNT/SendMessage'), { method: 'POST', headers: { 'Content-Type': 'text/xml; charset=UTF-8' }, body: x }); }
    catch (e) { throw netError(e, 'The Star printer'); }
    const t = await r.text();
    if (!r.ok || /<success>\s*false|SuccessResponse>\s*false/i.test(t)) throw new Error(`The Star printer did not print (${r.status}).`);
  }
}

// Bluetooth: the printers' usual serial services; the first characteristic that can be written takes the job
const BT_SERVICES = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb'];
let btDevice: any = null; let btChar: any = null;
export const btSupported = () => !!(navigator as any).bluetooth;
export const btName = () => btDevice?.name || (() => { try { return localStorage.getItem('zeo-pos-bt') || ''; } catch { return ''; } })();

/** pair a Bluetooth printer (needs a tap: the browser shows its list of devices) */
export async function btPair(): Promise<string> {
  const bt = (navigator as any).bluetooth;
  if (!bt) throw new Error('This browser cannot reach Bluetooth printers – use Chrome on Android, Windows or Mac (or the RawBT app for older printers).');
  btDevice = await bt.requestDevice({ acceptAllDevices: true, optionalServices: BT_SERVICES });
  btChar = null; await btWriter();
  try { localStorage.setItem('zeo-pos-bt', btDevice.name || 'Bluetooth printer'); } catch { /* the name is only shown */ }
  return btDevice.name || 'Bluetooth printer';
}
async function btWriter(): Promise<any> {
  if (btChar && btDevice?.gatt?.connected) return btChar;
  if (!btDevice) {   // after a reload: the printer the browser already allowed
    const bt = (navigator as any).bluetooth;
    const known = bt?.getDevices ? await bt.getDevices() : [];
    const name = btName(); btDevice = known.find((d: any) => d.name === name) || known[0] || null;
    if (!btDevice) throw new Error('Pair the Bluetooth printer first (the printer button on the till).');
  }
  const server = await btDevice.gatt.connect();
  for (const s of BT_SERVICES) {
    try {
      const svc = await server.getPrimaryService(s);
      for (const ch of await svc.getCharacteristics()) if (ch.properties.writeWithoutResponse || ch.properties.write) { btChar = ch; return ch; }
    } catch { /* not this service */ }
  }
  throw new Error('This Bluetooth device has no printer service the browser can use (older "classic" printers: use the RawBT app).');
}
export async function sendBt(bytes: Uint8Array): Promise<void> {
  const ch = await btWriter();
  const size = ch.properties.writeWithoutResponse ? 180 : 100;
  for (let i = 0; i < bytes.length; i += size) {
    const part = bytes.slice(i, i + size);
    if (ch.properties.writeWithoutResponse && ch.writeValueWithoutResponse) { await ch.writeValueWithoutResponse(part); await new Promise(r => setTimeout(r, 8)); }
    else await ch.writeValue(part);
  }
}

/** a receipt or KOT image to a receipt printer by the target's route */
export async function printImage(t: Target, img: HTMLCanvasElement, o: { cut?: boolean; drawer?: boolean } = {}): Promise<void> {
  const m = toMono(img); const copies = Math.max(1, t.copies || 1);
  if (t.route === 'escpos') return sendHub(t.hub || '', t.address || '', escpos(m, o), copies);
  if (t.route === 'bt') { for (let i = 0; i < copies; i++) await sendBt(escpos(m, i ? { ...o, drawer: false } : o)); return; }
  if (t.route === 'epos') { for (let i = 0; i < copies; i++) await sendEpos(t.address || '', eposXml(m, i ? { ...o, drawer: false } : o)); return; }
  if (t.route === 'webprnt') { for (let i = 0; i < copies; i++) await sendStar(t.address || '', webprntXml(m, i ? { ...o, drawer: false } : o)); return; }
  throw new Error('browser');
}

/** the drawer alone (no sale: the "no sale" button) */
export async function openDrawer(t: Target): Promise<void> {
  const kick = Uint8Array.from([0x1b, 0x40, 0x1b, 0x70, 0x00, 0x19, 0xfa]);
  if (t.route === 'escpos') return sendHub(t.hub || '', t.address || '', kick);
  if (t.route === 'bt') return sendBt(kick);
  if (t.route === 'epos') return sendEpos(t.address || '', '<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print"><pulse drawer="drawer_1" time="pulse_100"/></epos-print></s:Body></s:Envelope>');
  if (t.route === 'webprnt') return sendStar(t.address || '', ['<StarWebPrint xmlns="http://www.star-m.jp" xmlns:i="http://www.w3.org/2001/XMLSchema-instance"><Request>&lt;root&gt;&lt;peripheral channel="1" on="200" off="200"/&gt;&lt;/root&gt;</Request></StarWebPrint>']);
}

// ------------------------------------------------------------------ what is drawn
const money = (x: any) => (x === null || x === undefined || x === '' ? '' : (+x).toFixed(2));

/** the receipt (tax invoice, credit note, bill, gift receipt, Z) as the printer prints it */
export async function drawReceipt(r: any, paper: number, o: { preBill?: boolean; returnDays?: number; barcode?: boolean; logo?: HTMLImageElement | null } = {}): Promise<HTMLCanvasElement> {
  const s = new Sheet(dotsFor(paper)); const lang = r.language || 'both'; const en = lang !== 'ar'; const ar = lang !== 'en';
  const two = (e: string, a: string, opt: any = {}) => { if (en) s.text(e, opt); if (ar && a) s.text(a, { ...opt, align: opt.align === 'center' ? 'center' : 'right' }); };
  if (o.logo) { const c = document.createElement('canvas'); c.width = o.logo.naturalWidth; c.height = o.logo.naturalHeight; c.getContext('2d')!.drawImage(o.logo, 0, 0); s.image(c, s.width * 0.5); }
  if (r.brand) two(r.brand, '', { align: 'center', bold: true, size: 1.3 });
  two(r.company || r.store || '', r.company_ar || '', { align: 'center', bold: true, size: 1.25 });
  s.text([r.store, r.address].filter(Boolean).join(' · '), { align: 'center', size: 0.85 });
  if (r.phone) s.text(r.phone, { align: 'center', size: 0.85 });
  if (r.trn) s.text(`${en ? 'TRN ' : ''}${r.trn}${ar ? ' الرقم الضريبي' : ''}`, { align: 'center', bold: true });
  s.gap(0.5);
  const title = o.preBill ? ['Bill – not a tax invoice', 'فاتورة مبدئية'] : [r.title || '', r.title_ar || ''];
  if (en) s.text(title[0], { align: 'center', bold: true, size: 1.15, inverse: true });
  if (ar && title[1]) s.text(title[1], { align: 'center', bold: true, size: 1.15, inverse: !en });
  s.gap(0.3);
  if (r.call_no) { s.text(String(r.call_no), { align: 'center', bold: true, size: 2.6 }); two('Your order number', 'رقم طلبك', { align: 'center', size: 0.9 }); }
  s.pair(`${en ? 'No. ' : ''}${r.number || ''}`, String(r.at || '').replace('T', ' ').slice(0, 16), { size: 0.9 });
  s.pair(`${r.register || ''} · ${r.cashier || ''}`, r.table ? `${en ? 'Table ' : 'طاولة '}${r.table}` : '', { size: 0.9 });
  if (r.original) s.text(`${en ? 'Original receipt ' : 'الإيصال الأصلي '}${r.original}`, { size: 0.9 });
  if (r.customer) {
    s.text(`${en ? 'Customer: ' : 'العميل: '}${r.customer.name || ''}`, { size: 0.9 });
    if (r.customer.trn) s.text(`${en ? 'TRN ' : 'الرقم الضريبي '}${r.customer.trn}`, { size: 0.9 });
    if (r.customer.address) s.text(r.customer.address, { size: 0.85 });
  }
  s.rule();
  s.cols([{ t: en ? 'Item' : 'الصنف', w: 0.46 }, { t: en ? 'Qty' : 'الكمية', w: 0.12, a: 'right' }, { t: en ? 'Price' : 'السعر', w: 0.2, a: 'right' }, { t: en ? 'Total' : 'الإجمالي', w: 0.22, a: 'right' }], { size: 0.85, bold: true });
  if (en && ar) s.cols([{ t: 'الصنف', w: 0.46, a: 'left' }, { t: 'الكمية', w: 0.12, a: 'right' }, { t: 'السعر', w: 0.2, a: 'right' }, { t: 'الإجمالي', w: 0.22, a: 'right' }], { size: 0.75 });
  s.rule();
  for (const l of r.lines || []) {
    if (en) s.text(l.name || '', { size: 0.95 }); if (ar && l.name_ar) s.text(l.name_ar, { size: 0.95 });
    if (!en && !l.name_ar) s.text(l.name || '', { size: 0.95 });
    for (const md of l.mods || []) s.text(`  + ${md}`, { size: 0.8 });
    if (l.lot) s.text(`  Lot ${l.lot}`, { size: 0.8 }); if (l.serial) s.text(`  S/N ${l.serial}`, { size: 0.8 });
    if (l.warranty_until) s.text(`  ${en ? 'Warranty until ' : 'الضمان حتى '}${l.warranty_until}`, { size: 0.8 });   // v1.99.0
    if (r.total !== null && r.total !== undefined) s.cols([{ t: l.vat_rate !== undefined && l.vat_rate !== '' ? `VAT ${l.vat_rate}%` : '', w: 0.46 }, { t: String(l.qty ?? ''), w: 0.12, a: 'right' }, { t: money(l.price), w: 0.2, a: 'right' }, { t: money(l.total), w: 0.22, a: 'right' }], { size: 0.9 });
    else s.cols([{ t: '', w: 0.46 }, { t: String(l.qty ?? ''), w: 0.12, a: 'right' }], { size: 0.9 });
    if (l.discount) s.pair(en ? '  Discount' : '  خصم', '-' + money(l.discount), { size: 0.85 });
  }
  s.rule();
  if (r.total !== null && r.total !== undefined) {
    const L = (e: string, a: string) => en && ar ? `${e} ${a}` : en ? e : a;
    s.pair(L('Total before VAT', 'قبل الضريبة'), money(r.subtotal));
    if (r.discount) s.pair(L('Discounts', 'الخصومات'), money(r.discount));
    s.pair(L('VAT', 'الضريبة'), money(r.vat));
    if (r.service_charge) s.pair(L('Service charge', 'رسوم الخدمة'), money(r.service_charge));
    if (r.rounding) s.pair(L('Cash rounding', 'تقريب نقدي'), money(r.rounding));   // v1.99.0
    s.pair(`${L('Total', 'الإجمالي')} ${r.currency || ''}`, money(r.total), { size: 1.3, bold: true });
    for (const v of r.vat_rates || []) s.cols([{ t: `${L('VAT', 'ضريبة')} ${v.rate}%`, w: 0.46 }, { t: money(v.net), w: 0.27, a: 'right' }, { t: money(v.vat), w: 0.27, a: 'right' }], { size: 0.85 });
    s.rule();
    for (const p of r.payments || []) s.pair(`${p.method || ''} ${p.fx || ''}${p.ref ? ' #' + p.ref : ''}`, money(p.amount));
    if (r.change) s.pair(L('Change', 'الباقي'), money(r.change), { bold: true });
  } else two('Gift receipt – prices not shown', 'إيصال هدية', { align: 'center' });
  if (r.points) two(`Points earned: ${r.points}`, `النقاط المكتسبة: ${r.points}`, { size: 0.9 });
  if (r.car) two(`Car: ${r.car}`, `السيارة: ${r.car}`, { size: 0.9 });
  for (const c of r.coupons || []) {   // v1.99.0 the coupon for the next visit
    s.rule(); two('Your next visit', 'زيارتك القادمة', { align: 'center', bold: true });
    s.text(c.amount ? `${money(c.amount)} ${r.currency || ''} off` : `${c.percent}% off`, { align: 'center', bold: true, size: 1.4 });
    s.text(`${c.code}${c.expires ? ' · until ' + c.expires : ''}`, { align: 'center', size: 0.9 }); s.barcode(c.code, { text: false });
  }
  if (r.offline) two('Sold offline – sent when the internet is back', 'بيع دون اتصال', { size: 0.8 });
  s.rule();
  if (r.footer && en) s.text(r.footer, { align: 'center', size: 0.9 }); if (r.footer_ar && ar) s.text(r.footer_ar, { align: 'center', size: 0.9 });
  const days = r.return_days || o.returnDays || 30;
  two(`Returns within ${days} days with this receipt`, `الإرجاع خلال ${days} يوماً مع هذا الإيصال`, { align: 'center', size: 0.8 });
  if (o.barcode !== false && r.barcode !== false && r.number && !o.preBill && !/^Z /.test(r.number)) { s.gap(0.5); s.barcode(String(r.number), { text: true }); }
  if (r.qr) { s.gap(0.3); await s.qr(r.qr, 0.4); }
  if (r.invoice_link) { two('Scan for a full tax invoice', 'امسح للحصول على فاتورة ضريبية', { align: 'center', size: 0.8 }); await s.qr(r.invoice_link, 0.32); }
  for (const tk of r.tickets || []) {   // v1.99.0 each ticket with its QR code, checked once at the door
    s.rule(); two('TICKET', 'تذكرة', { align: 'center', bold: true, size: 1.2, inverse: true });
    s.text(tk.event || '', { align: 'center', bold: true }); if (tk.event_ar && ar) s.text(tk.event_ar, { align: 'center' });
    s.text(`${tk.at}${tk.place ? ' · ' + tk.place : ''}`, { align: 'center', size: 0.9 }); await s.qr(tk.code, 0.35); s.text(tk.code, { align: 'center', size: 0.9 });
  }
  return s.done();
}

/** a KOT – big, so the kitchen reads it from a distance; CANCEL tickets in white on black */
export function drawKot(t: any): HTMLCanvasElement {
  const s = new Sheet(dotsFor(t.paper));
  const cancel = t.kind === 'cancel';
  const lang = t.language || 'both'; const en = lang !== 'ar'; const ar = lang !== 'en';
  s.text(cancel ? 'CANCEL · إلغاء' : `KOT · ${t.station || ''}`, { align: 'center', bold: true, size: 1.5, inverse: true });
  if (!cancel) s.text(t.station_code || '', { align: 'center', size: 0.9 });
  if (t.brand) s.text(t.brand, { align: 'center', bold: true, size: 1.1 });
  if (t.call_no) { s.text(String(t.call_no), { align: 'center', bold: true, size: 2.4 }); s.text(en && ar ? 'Order · طلب' : en ? 'Order' : 'طلب', { align: 'center', size: 0.9 }); }
  s.text(t.table ? `Table ${t.table}` : (t.service || ''), { size: 1.5, bold: true });
  s.text(`#${t.number || ''}`, { size: 0.9 });
  if (t.scheduled) s.text(`${en ? 'Ready for ' : ''}${t.scheduled}`, { bold: true, size: 1.2, inverse: true, align: 'center' });
  if ((t.tags || []).length) s.text(t.tags.map((x: string) => '#' + x).join('  '), { bold: true });
  s.pair(`${t.waiter || ''}${t.covers ? ' · ' + t.covers + ' covers' : ''}`, `${t.at || ''}`, { size: 0.9 });
  if (t.course) s.text(`Course ${t.course}`, { bold: true });
  s.rule(false);
  for (const l of t.lines || []) {
    const q = Math.abs(+l.qty || 0);
    const nm = en ? (l.name || '') : (l.name_ar || l.name || '');
    s.cols([{ t: `${cancel ? '-' : ''}${q % 1 ? q.toFixed(2) : q}`, w: 0.16, a: 'left' }, { t: nm, w: 0.84 }], { size: 1.35, bold: true });
    if (en && ar && l.name_ar) s.text(l.name_ar, { size: 1.2, align: 'right' });
    for (const md of l.mods || []) s.text(`   + ${md}`, { size: 1.1 });
    if (l.note) s.text(`   ! ${l.note}`, { size: 1.1, bold: true });
    if (l.seat) s.text(`   seat ${l.seat}`, { size: 0.9 });
  }
  s.rule(false);
  if (t.note) s.text(t.note, { bold: true });
  return s.done();
}

/** a label of the given size in millimetres (the shelf label: name, Arabic name, price with VAT, barcode; lot and expiry when there) */
export function drawLabel(l: any, wmm: number, hmm: number, dpmm: number, currency = 'AED'): HTMLCanvasElement {
  const w = Math.round(wmm * dpmm), h = Math.round(hmm * dpmm);
  const c = document.createElement('canvas'); c.width = Math.ceil(w / 8) * 8; c.height = h;
  const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, h); x.fillStyle = '#000'; x.textBaseline = 'top';
  const pad = Math.round(dpmm * 1.2); let y = pad; const fs = (k: number) => Math.max(10, Math.round(h * k));
  const fit = (s: string, size: number, bold = false, align: CanvasTextAlign = 'left', maxW = w - pad * 2) => {
    x.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`; let t = s || '';
    if (x.measureText(t).width > maxW) { while (t.length > 1 && x.measureText(t + '…').width > maxW) t = t.slice(0, -1); t += '…'; }   // v1.106.16: shortened with "…"
    const rtl = AR.test(t); x.direction = rtl ? 'rtl' : 'ltr'; const a = rtl ? 'right' : align; x.textAlign = a;
    x.fillText(t, a === 'right' ? w - pad : a === 'center' ? w / 2 : pad, y); x.direction = 'ltr'; y += Math.round(size * 1.15);
  };
  const small = hmm < 30;
  fit(l.name, fs(small ? 0.15 : 0.12), true);
  if (l.name_ar) fit(l.name_ar, fs(small ? 0.13 : 0.11));
  if (l.price !== undefined && l.price !== null) {
    // v1.106.16 (QA 8/16): the price is made smaller until it and "incl. VAT" fit side by side; on a narrow label "incl. VAT" goes under
    // the price – AED 48750.00 ran into "incl. VAT 5%" on a 38 mm label
    const vt = `incl. VAT ${l.vat ?? 5}%${l.unit ? ' · ' + l.unit : ''}`, pt = `${currency} ${(+l.price).toFixed(2)}`;
    x.font = `${fs(0.075)}px Arial, sans-serif`; const vw = x.measureText(vt).width;
    let ps = fs(small ? 0.2 : 0.18); const p0 = ps; x.font = `bold ${ps}px Arial, sans-serif`;
    while (ps > Math.round(p0 * 0.6) && x.measureText(pt).width + vw + 6 > w - pad * 2) { ps--; x.font = `bold ${ps}px Arial, sans-serif`; }
    const below = x.measureText(pt).width + vw + 6 > w - pad * 2;
    if (below) { ps = p0; x.font = `bold ${ps}px Arial, sans-serif`; while (ps > 10 && x.measureText(pt).width > w - pad * 2) { ps--; x.font = `bold ${ps}px Arial, sans-serif`; } }
    x.textAlign = 'left'; x.fillText(pt, pad, y);
    x.font = `${fs(0.075)}px Arial, sans-serif`; x.textAlign = 'right';
    if (below) { y += Math.round(ps * 1.05); x.fillText(vt, w - pad, y); y += Math.round(fs(0.075) * 1.2); }
    else { x.fillText(vt, w - pad, y + Math.round(ps * 0.35)); y += Math.round(ps * 1.1); }
  }
  if (l.lot || l.expiry) fit(`${l.lot ? 'Lot ' + l.lot : ''}${l.lot && l.expiry ? ' · ' : ''}${l.expiry ? 'Exp ' + l.expiry : ''}`, fs(0.085), true);
  const code = l.barcode || l.code;
  const room = h - y - pad;
  if (code && room > dpmm * 6) {
    const bc = barcodeCanvas(code, { height: Math.round(room * 0.72), text: true, font: Math.max(10, Math.round(room * 0.18)), width: wmm >= 50 ? 2 : 1 });
    if (bc) { const s = Math.min(1, (w - pad * 2) / bc.width, room / bc.height); const bw = bc.width * s, bh = bc.height * s; x.imageSmoothingEnabled = false; x.drawImage(bc, (w - bw) / 2, y, bw, bh); }
  }
  if (l.shelf && hmm >= 30) { x.font = `${fs(0.07)}px Arial, sans-serif`; x.textAlign = 'right'; x.fillText(l.shelf, w - pad, pad); }
  return c;
}

/** labels to a label printer by its route and language */
export async function printLabels(t: { route: Route; address?: string; hub?: string; lang: 'zpl' | 'tspl' | 'escpos'; size: string; dpi: number },
                                  labels: any[], currency = 'AED'): Promise<number> {
  const [wmm, hmm] = t.size.split('x').map(Number); const dpmm = t.dpi >= 300 ? 12 : 8; let n = 0;
  for (const l of labels) {
    const copies = Math.max(1, Math.min(999, +l.copies || 1));
    const m = toMono(drawLabel(l, wmm, hmm, dpmm, currency));
    const bytes = t.lang === 'zpl' ? zpl(m, copies) : t.lang === 'tspl' ? tspl(m, wmm, hmm, copies) : escpos(m, { cut: true });
    const times = t.lang === 'escpos' ? copies : 1;
    for (let i = 0; i < times; i++) {
      if (t.route === 'escpos') await sendHub(t.hub || '', t.address || '', bytes); else if (t.route === 'bt') await sendBt(bytes); else throw new Error('browser');
    }
    n += copies;
  }
  return n;
}
