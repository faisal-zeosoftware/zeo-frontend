import { zQuickForm, zQuickMeta } from './z-quick-create';   // v1.73.5
import { i18nT } from './i18n-core';
import { Directive, ElementRef, HostListener, Input, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

let zpsSeq = 0;

/** v1.67.4 (masters) – business partner names suggested on a typed supplier / vendor / customer / buyer / merchant field.
 *  The field stays free text (nothing typed is lost); a name picked from the list links the record to that business partner when
 *  it is saved – the server links a typed name to the partner of exactly that name. Use: <input [(ngModel)]="x.vendor" zPartnerSuggest> */
@Directive({ selector: 'input[zPartnerSuggest]', standalone: true })
export class ZPartnerSuggestDirective implements OnInit, OnDestroy {
  @Input() zPartnerSuggest = '';   // what the field is (supplier, customer…) – shown as the tooltip
  private list?: HTMLDataListElement;
  private timer: any;
  private last: string | null = null;

  constructor(private el: ElementRef<HTMLInputElement>, private http: HttpClient) {}

  ngOnInit(): void {
    this.list = document.createElement('datalist');
    this.list.id = 'zps-' + (++zpsSeq);
    document.body.appendChild(this.list);
    const i = this.el.nativeElement;
    i.setAttribute('list', this.list.id);
    i.setAttribute('autocomplete', 'off');
    i.setAttribute('data-partner-suggest', this.zPartnerSuggest || 'partner');
  }

  ngOnDestroy(): void { this.list?.remove(); clearTimeout(this.timer); this.btn?.remove(); }

  // v1.73.5 "+ Create new" for a typed name that is not a business partner yet (the field stays free text; on save the server
  // links the record to the partner of exactly that name)
  private btn?: HTMLButtonElement;
  private meta: any = null;
  private names = new Set<string>();
  private async offer(q: string): Promise<void> {
    if (this.meta === null) { this.meta = (await zQuickMeta('/zeo-masters/api/options/partners/').catch(() => null)) || { ok: false }; }
    const show = !!this.meta?.ok && !!q && !this.names.has(q.toLowerCase());
    const i = this.el.nativeElement;
    if (show && !this.btn) {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-zqc-entry', '');
      b.style.cssText = 'margin-top:4px;border:0;background:none;padding:0;color:#5b4fe0;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;text-align:start';
      b.addEventListener('mousedown', ev => ev.preventDefault());
      b.addEventListener('click', async () => {
        const rec = await zQuickForm(this.meta, (i.value || '').trim());
        if (!rec) { return; }
        const name = rec.name || rec.label || (i.value || '').trim();
        i.value = name; i.dispatchEvent(new Event('input', { bubbles: true }));
        this.names.add(String(name).toLowerCase()); this.btn?.remove(); this.btn = undefined;
      });
      i.insertAdjacentElement('afterend', b); this.btn = b;
    }
    if (this.btn) { this.btn.hidden = !show; this.btn.textContent = '+ ' + i18nT('Create new {0}…', [i18nT(this.meta?.title || 'Business partner')]) + (q ? ` “${q}”` : ''); }
  }

  @HostListener('focus') onFocus(): void { this.load(); }
  @HostListener('input') onInput(): void { clearTimeout(this.timer); this.timer = setTimeout(() => this.load(), 250); }

  private load(): void {
    const q = (this.el.nativeElement.value || '').trim();
    if (q === this.last) return;
    this.last = q;
    const schema = localStorage.getItem('selectedSchema') || '';
    const url = `${environment.apiBaseUrl}/zeo-masters/api/options/partners/?schema=${encodeURIComponent(schema)}&limit=20` + (q ? `&q=${encodeURIComponent(q)}` : '');
    this.http.get<any[]>(url).subscribe({ next: rows => { this.fill(rows || []); this.offer(q); }, error: () => this.fill([]) });
  }

  private fill(rows: any[]): void {
    if (!this.list) return;
    this.list.innerHTML = '';
    const seen = new Set<string>();
    for (const r of rows) {
      const label = String(r?.label || '');
      const name = label.replace(/ \((BP|[A-Z]{2,4})-\d+\).*$/, '').trim();   // "Name (BP-00012) · phone" → "Name"
      if (!name || seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      this.names.add(name.toLowerCase());
      const o = document.createElement('option');
      o.value = name;
      o.label = label;
      this.list.appendChild(o);
    }
  }
}
