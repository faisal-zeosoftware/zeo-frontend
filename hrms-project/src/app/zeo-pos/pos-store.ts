/** v1.94.0 ZEO POS – light offline (phase 1): the register keeps the catalogue (items, barcodes, prices, promotions, VAT, customers,
 *  cashier PINs as salted hashes, receipt texts) and the queue of sales made offline in the browser's IndexedDB. Each queued sale has the
 *  register's own receipt number and a hidden unique id, so a repeated upload is saved once. */

const DB = 'zeo-pos';
const VER = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('queue')) db.createObjectStore('queue', { keyPath: 'uuid' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    const q = fn(s);
    let out: T | undefined;
    if (q) q.onsuccess = () => { out = q.result; };
    t.oncomplete = () => { db.close(); res(out); };
    t.onerror = () => { db.close(); rej(t.error); };
  });
}

export const PosStore = {
  async get(key: string): Promise<any> { try { return await tx('kv', 'readonly', s => s.get(key)); } catch { return null; } },
  async set(key: string, v: any): Promise<void> { await tx('kv', 'readwrite', s => s.put(v, key)); },
  async queue(): Promise<any[]> { try { return ((await tx<any[]>('queue', 'readonly', s => s.getAll())) || []).sort((a, b) => (a.at || '').localeCompare(b.at || '')); } catch { return []; } },
  async push(sale: any): Promise<void> { await tx('queue', 'readwrite', s => s.put(sale)); },
  async drop(uuid: string): Promise<void> { await tx('queue', 'readwrite', s => s.delete(uuid)); },
  async count(): Promise<number> { try { return (await tx<number>('queue', 'readonly', s => s.count())) || 0; } catch { return 0; } },
  /** asks the browser to keep the data (not cleared when the disk is low) */
  async persist(): Promise<boolean> {
    try { const n: any = navigator; return n.storage && n.storage.persist ? await n.storage.persist() : false; } catch { return false; }
  },
};

/** a v4 uuid (the hidden unique id of a sale) */
export function uuid4(): string {
  const c: any = (globalThis as any).crypto;
  if (c && c.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  (c && c.getRandomValues ? c.getRandomValues(b) : b.forEach((_, i) => b[i] = Math.floor(Math.random() * 256)));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** checks a PIN offline against the cashier's salted hash (Django pbkdf2_sha256$iterations$salt$hash) */
export async function pinOk(pin: string, hash: string): Promise<boolean> {
  try {
    const [alg, it, salt, want] = (hash || '').split('$');
    if (alg !== 'pbkdf2_sha256') return false;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: +it, hash: 'SHA-256' }, key, 256);
    const got = btoa(String.fromCharCode(...new Uint8Array(bits)));
    return got === want;
  } catch { return false; }
}

/** EAN-13 with the weight or the price inside: 2P IIIII VVVVV C */
export function scaleCode(code: string, prefixes: string): { item: string; kind: 'weight' | 'price'; value: number } | null {
  if (!/^\d{13}$/.test(code)) return null;
  const pre = (prefixes || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!pre.includes(code.slice(0, 2))) return null;
  let s = 0;
  for (let i = 0; i < 12; i++) s += +code[i] * (i % 2 ? 3 : 1);
  if ((10 - s % 10) % 10 !== +code[12]) return null;
  const isPrice = pre.length > 1 && code.slice(0, 2) === pre[pre.length - 1];
  return { item: code.slice(2, 7), kind: isPrice ? 'price' : 'weight', value: +code.slice(7, 12) / (isPrice ? 100 : 1000) };
}

export function r2(x: number): number { return Math.round((x + Number.EPSILON) * 100) / 100; }

/** net and VAT of a line amount (prices with VAT: the VAT is taken out) – the same rounding as the server */
export function splitVat(gross: number, rate: number, inclusive: boolean): { net: number; vat: number } {
  gross = r2(gross);
  if (!rate) return { net: gross, vat: 0 };
  if (inclusive) { const net = r2(gross * 100 / (100 + rate)); return { net, vat: r2(gross - net) }; }
  return { net: gross, vat: r2(gross * rate / 100) };
}

/** v1.98.0 SHA-256 in hex (badge sign-in while offline: the badge is kept only as this hash) */
export async function sha256hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d)).map(b => b.toString(16).padStart(2, '0')).join('');
}
