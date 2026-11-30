/** v1.99.0 ZEO POS – the devices of phase 6: the pole display (2 × 20 characters on the counter), the customer display (a second window on
 *  this PC, or a separate tablet / TV reading the bill from ZEO or from the store hub), GS1 barcodes, and the Cashdro cash machine.
 *  Pole displays speak ESC/POS (Epson DM-D, CD5220 and most), AEDEX, or plain text; they hang on this PC's USB / serial port (Web Serial in
 *  Chrome or Edge), behind the receipt printer (ESC/POS pass-through), or on the hub PC's serial port. */

// ------------------------------------------------------------------ the pole display
export type PoleRoute = '' | 'serial' | 'printer' | 'hub';
export interface Pole { route: PoleRoute; protocol: string; cols: number; baud: number; port?: string; hub?: string; printer?: { route: string; address?: string; hub?: string } }

/** a pole display shows only plain letters: accents and Arabic are taken out (most poles have no Arabic) */
export function poleText(s: string, cols: number): string {
  const t = (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7e]/g, '').replace(/\s+/g, ' ').trim();
  return t.length > cols ? t.slice(0, cols) : t;
}
/** two lines: the left part and the right part of each line kept apart (the amount on the right) */
export function poleLine(left: string, right: string, cols: number): string {
  const r = poleText(right, cols); const l = poleText(left, Math.max(0, cols - r.length - (r ? 1 : 0)));
  return (l + ' '.repeat(Math.max(0, cols - l.length - r.length)) + r).slice(0, cols);
}

export function poleBytes(protocol: string, cols: number, l1: string, l2: string): Uint8Array {
  const a = poleText(l1, cols).padEnd(cols, ' '); const b = poleText(l2, cols).padEnd(cols, ' ');
  const enc = (s: string) => Array.from(s).map(c => c.charCodeAt(0) & 0x7f);
  if (protocol === 'aedex') return Uint8Array.from([...enc('!#1'), ...enc(a), 0x0d, ...enc('!#2'), ...enc(b), 0x0d]);
  if (protocol === 'plain') return Uint8Array.from([0x0c, ...enc(a), ...enc(b)]);
  // ESC/POS (Epson DM-D / CD5220): initialise, clear, line 1 (ESC Q A … CR), line 2 (ESC Q B … CR)
  return Uint8Array.from([0x1b, 0x40, 0x0c, 0x1b, 0x51, 0x41, ...enc(a), 0x0d, 0x1b, 0x51, 0x42, ...enc(b), 0x0d]);
}

let polePort: any = null;
export const serialOk = () => !!(navigator as any).serial;
/** Web Serial: the cashier picks the pole's port once (Chrome remembers it for this site) */
export async function poleConnect(baud = 9600): Promise<string> {
  const ser = (navigator as any).serial;
  if (!ser) throw new Error('This browser cannot reach a USB / serial device – use Chrome or Edge on a PC.');
  const ports = await ser.getPorts();
  polePort = ports[0] || await ser.requestPort();
  try { await polePort.open({ baudRate: baud }); } catch (e: any) { if (!/already open/i.test(e?.message || '')) throw e; }
  return 'serial';
}
async function poleSerial(bytes: Uint8Array, baud: number): Promise<void> {
  if (!polePort) {
    const ports = await (navigator as any).serial?.getPorts?.() || [];
    if (!ports.length) throw new Error('Connect the pole display first (☰ › Connect pole display).');
    polePort = ports[0];
    try { await polePort.open({ baudRate: baud }); } catch { /* open already */ }
  }
  const w = polePort.writable.getWriter();
  try { await w.write(bytes); } finally { w.releaseLock(); }
}
const b64 = (u: Uint8Array) => { let s = ''; u.forEach(x => s += String.fromCharCode(x)); return btoa(s); };
const hex = (u: Uint8Array) => Array.from(u).map(x => x.toString(16).padStart(2, '0')).join('');

/** what the till shows on the pole; a pole that cannot be reached is skipped quietly (the sale never waits for it) */
export async function poleShow(p: Pole, l1: string, l2: string, send: { hub?: (b: Uint8Array) => Promise<void>; bt?: (b: Uint8Array) => Promise<void> } = {}): Promise<void> {
  if (!p.route) return;
  const bytes = poleBytes(p.protocol, p.cols || 20, l1, l2);
  if (p.route === 'serial') return poleSerial(bytes, p.baud || 9600);
  if (p.route === 'hub') {
    const r = await fetch((p.hub || '').replace(/\/$/, '') + '/pos-hub/pole', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ port: p.port, baud: p.baud, data: b64(bytes) }) });
    const j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error || `The store hub answered ${r.status}.`);
    return;
  }
  if (p.route === 'printer' && p.printer) {
    // ESC = 2: the bytes go to the display behind the printer; ESC = 1: back to the printer
    const wrapped = Uint8Array.from([0x1b, 0x3d, 0x02, ...bytes, 0x1b, 0x3d, 0x01]);
    if (p.printer.route === 'escpos' && send.hub) return send.hub(wrapped);
    if (p.printer.route === 'bt' && send.bt) return send.bt(wrapped);
    if (p.printer.route === 'epos') {
      const xml = `<?xml version="1.0" encoding="utf-8"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/"><s:Body><epos-print xmlns="http://www.epson-pos.com/schemas/2011/03/epos-print"><command>${hex(wrapped)}</command></epos-print></s:Body></s:Envelope>`;
      const u = /^https?:/.test(p.printer.address || '') ? p.printer.address! : (location.protocol === 'https:' ? 'https://' : 'http://') + p.printer.address;
      await fetch(u.replace(/\/$/, '') + '/cgi-bin/epos/service.cgi?devid=local_printer&timeout=5000', { method: 'POST', headers: { 'Content-Type': 'text/xml; charset=utf-8' }, body: xml });
    }
  }
}

// ------------------------------------------------------------------ the customer display
export interface DisplayLink { channel: BroadcastChannel | null; server?: (state: any) => Promise<any>; hub?: string; key?: string }
let pushTimer: any = null; let lastState: any = null;
/** the bill for the customer: at once to a window on this PC; to a separate screen through the store hub (shop network) and ZEO, a little later */
export function displayPush(link: DisplayLink, state: any): void {
  try { link.channel?.postMessage(state); } catch { /* no window */ }
  if (!link.key) return;
  lastState = state;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    const s = lastState;
    if (link.hub) fetch(link.hub.replace(/\/$/, '') + '/pos-hub/display', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: link.key, state: s }) }).catch(() => undefined);
    link.server?.(s).catch(() => undefined);
  }, 250);
}

/** a window on the other monitor (Chrome's window placement; else a normal window the cashier drags over) */
export async function openOnSecondScreen(url: string): Promise<Window | null> {
  try {
    const sd = await (window as any).getScreenDetails?.();
    const other = sd?.screens?.find((s: any) => s !== sd.currentScreen);
    if (other) return window.open(url, 'zeo-pos-display', `left=${other.availLeft},top=${other.availTop},width=${other.availWidth},height=${other.availHeight}`);
  } catch { /* the browser asked and was refused, or cannot place windows */ }
  return window.open(url, 'zeo-pos-display', 'width=1024,height=640');
}

// ------------------------------------------------------------------ GS1 barcodes
const FIXED: Record<string, number> = { '00': 18, '01': 14, '02': 14, '11': 6, '12': 6, '13': 6, '15': 6, '16': 6, '17': 6, '20': 2 };
const VAR: Record<string, number> = { '10': 20, '21': 20, '22': 20, '30': 8, '37': 8, '240': 30, '241': 30, '250': 30, '400': 30 };
export interface Gs1 { gtin: string; lot: string; serial: string; expiry: string | null; weight: number | null }

/** GS1-128 / DataMatrix with or without brackets: (01) GTIN, (10) lot, (21) serial, (17) expiry, (310n) net weight in kg */
export function gs1Parse(code: string): Gs1 | null {
  let s = (code || '').trim().replace(/^\]C1|^\]d2|^\]Q3/, '');
  const parts: Record<string, string> = {};
  if (s.includes('(')) { for (const m of s.matchAll(/\((\d{2,4})\)([^(]*)/g)) parts[m[1]] = m[2]; }
  else {
    if (!(/^0[12]/.test(s) && s.length >= 16)) return null;
    let i = 0;
    while (i < s.length) {
      if (s[i] === '\x1d') { i++; continue; }
      const ai = s.slice(i, i + 2);
      if (FIXED[ai]) { parts[ai] = s.slice(i + 2, i + 2 + FIXED[ai]); i += 2 + FIXED[ai]; continue; }
      if (ai === '31' || ai === '32') { const a4 = s.slice(i, i + 4); parts[a4] = s.slice(i + 4, i + 10); i += 10; continue; }
      const a3 = s.slice(i, i + 3); const key = VAR[a3] ? a3 : ai;
      if (!VAR[key]) break;
      const v = s.slice(i + key.length).split('\x1d')[0].slice(0, VAR[key]);
      parts[key] = v; i += key.length + v.length;
    }
  }
  const gtin = parts['01'] || parts['02']; if (!gtin) return null;
  let expiry: string | null = null;
  const e = parts['17'] || parts['15'];
  if (e && /^\d{6}$/.test(e)) {
    const y = 2000 + +e.slice(0, 2), m = +e.slice(2, 4), d = +e.slice(4, 6);
    const dt = d === 0 ? new Date(Date.UTC(y, m, 0)) : new Date(Date.UTC(y, m - 1, d));
    expiry = dt.toISOString().slice(0, 10);
  }
  let weight: number | null = null;
  for (const [k, v] of Object.entries(parts)) if (/^310\d$/.test(k) && /^\d+$/.test(v)) weight = +v / Math.pow(10, +k[3]);
  return { gtin, lot: parts['10'] || '', serial: parts['21'] || '', expiry, weight };
}
export const gtinKeys = (g: string) => { const out = [g]; if (g.length === 14 && g.startsWith('0')) { out.push(g.slice(1)); if (g.startsWith('00')) out.push(g.slice(2)); } return out; };

// ------------------------------------------------------------------ the Cashdro cash machine (to be tried on the machine)
export interface CashMachine { kind: string; url: string; user: string; password: string }
async function cd(m: CashMachine, op: string, extra: Record<string, string> = {}): Promise<any> {
  const q = new URLSearchParams({ operation: op, name: m.user, password: m.password, ...extra });
  let r: Response;
  try { r = await fetch(`${m.url}/Cashdro3WS/index.php?${q.toString()}`, { method: 'GET' }); }
  catch { throw new Error(`The cash machine at ${m.url} cannot be reached – open ${m.url} once on this till to accept its certificate.`); }
  const j = await r.json().catch(() => ({}));
  if (+j.code < 0 || !r.ok) throw new Error(`The cash machine answered ${j.code ?? r.status}${j.data ? ': ' + j.data : ''}.`);
  return j;
}
/** the customer pays the amount into the machine; the machine gives the change. Resolves with what went in and what came out. */
export async function cashdroPay(m: CashMachine, amount: number, tick: (inserted: number) => void, cancelled: () => boolean): Promise<{ inserted: number; change: number }> {
  const start = await cd(m, 'startOperation', { type: '4', parameters: JSON.stringify({ amount: String(Math.round(amount * 100)) }) });
  const id = String(start.data);
  await cd(m, 'acknowledgeOperationId', { operationId: id });
  for (let i = 0; i < 600; i++) {
    await new Promise(res => setTimeout(res, 1000));
    if (cancelled()) { await cd(m, 'finishOperation', { operationId: id, type: '2' }).catch(() => undefined); throw new Error('Cancelled at the cash machine.'); }
    const a = await cd(m, 'askOperation', { operationId: id });
    const op = (typeof a.data === 'string' ? JSON.parse(a.data) : a.data)?.operation || {};
    const inserted = (+op.totalin || 0) / 100;
    tick(inserted);
    if (op.state === 'F') return { inserted, change: (+op.totalout || 0) / 100 };
  }
  throw new Error('The cash machine did not finish in 10 minutes.');
}
