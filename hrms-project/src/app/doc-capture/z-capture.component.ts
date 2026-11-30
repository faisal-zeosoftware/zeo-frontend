// v1.79.4 Document capture: upload or paste a customer enquiry, a customer PO, a supplier quote or a purchase request;
// ZEO reads it (the company's AI, else the built-in reader), matches the customer / supplier, the items and the prices,
// the user reviews every line and creates the quotation, sales order, supplier quote, PO, request or RFQ.
import { Component, OnDestroy, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';
import { ZaApiService, ZaClient } from '../zeo-apps/za-api.service';

interface Opt { id: number; label: string; code?: string; unit?: string; score?: number; email?: string; number?: string; }

const KIND_UI: Record<string, { icon: string; who: string; hint: string }> = {
  sales_quote: { icon: 'request_quote', who: 'customer', hint: 'An enquiry or RFQ from a customer – an e-mail, a PDF, an Excel list or a photo. ZEO makes the sales quotation with your prices.' },
  sales_order: { icon: 'shopping_cart', who: 'customer', hint: "The customer's purchase order (LPO). ZEO makes the sales order with the customer's prices and confirms it (approvals and credit holds still apply)." },
  purchase_quote: { icon: 'local_offer', who: 'supplier', hint: "A supplier's quotation. ZEO makes a draft purchase order, or records the quote on an open RFQ to compare suppliers." },
  purchase_request: { icon: 'playlist_add', who: 'supplier', hint: 'A list of what a site or department needs. ZEO makes a purchase request, an RFQ to suppliers or a draft PO.' },
  price_list: { icon: 'sell', who: 'supplier', hint: "A supplier's price list – Excel, PDF, CSV or e-mail. ZEO matches the items (the supplier's own codes too) and updates Purchase › Supplier prices: new prices are added, changed prices start a new row and the old one is kept as history." },
};

@Component({
  selector: 'z-capture',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, MatIconModule],
  encapsulation: ViewEncapsulation.None,
  template: `
<div class="zc">
  <header class="zc-hero">
    <div class="zc-hi"><mat-icon>document_scanner</mat-icon></div>
    <div class="zc-ht">
      <h1>Read a document</h1>
      <p>Upload or paste – ZEO reads it, matches your customers, suppliers, items and prices, and you check every line before anything is created.</p>
    </div>
    <span class="zc-ai" [class.on]="meta?.ai" [title]="meta?.ai ? 'Read by the company AI (Settings › AI settings › documents)' : 'The company AI is off for documents – the built-in reader is used'">
      <mat-icon>{{ meta?.ai ? 'auto_awesome' : 'memory' }}</mat-icon>{{ meta?.ai ? 'Company AI' : 'Built-in reader' }}
    </span>
  </header>

  <div class="zc-kinds" *ngIf="meta">
    <button *ngFor="let k of meta.kinds" [disabled]="!k.allowed" [class.on]="kind === k.value" (click)="setKind(k.value)" [attr.data-kind]="k.value">
      <mat-icon>{{ ui(k.value).icon }}</mat-icon><span>{{ k.label }}</span>
    </button>
  </div>
  <div class="zc-err" *ngIf="error">{{ error }}</div>

  <!-- 1 the document -->
  <section class="zc-card zc-in" *ngIf="!job && kind">
    <p class="zc-hint"><mat-icon>info</mat-icon>{{ ui(kind).hint }}</p>
    <div class="zc-in-row">
      <label class="zc-drop" [class.over]="over" (dragover)="$event.preventDefault(); over = true" (dragleave)="over = false" (drop)="drop($event)">
        <input type="file" [accept]="meta?.accept" (change)="pick($event)" data-capture-file hidden>
        <mat-icon>{{ file ? 'description' : 'upload_file' }}</mat-icon>
        <b>{{ file ? file.name : 'Drop the file here or click to choose' }}</b>
        <small>{{ file ? (file.size / 1024 | number:'1.0-0') + ' KB' : 'PDF, photo or scan, Excel, CSV, Word, e-mail (.eml), text – up to 15 MB' }}</small>
        <a *ngIf="file" (click)="$event.preventDefault(); file = null">Remove</a>
      </label>
      <div class="zc-or">or</div>
      <textarea [(ngModel)]="text" placeholder="Paste the e-mail or the list here…" data-capture-text></textarea>
    </div>
    <div class="zc-actions">
      <button class="zc-btn primary" (click)="read()" [disabled]="busy || (!file && !text.trim())" data-capture-read>
        <mat-icon>{{ busy ? 'hourglass_top' : 'auto_awesome' }}</mat-icon>{{ busy ? 'Reading…' : 'Read it' }}
      </button>
    </div>
    <div class="zc-recent" *ngIf="meta?.recent?.length">
      <h4>Recently read</h4>
      <div *ngFor="let r of meta.recent" class="zc-rrow">
        <span>{{ r.kind }}</span><span class="src">{{ r.source }}</span>
        <a *ngIf="r.link" [routerLink]="path(r.link)" [queryParams]="query(r.link)">{{ r.number }}</a><a *ngIf="!r.link" (click)="open(r.id)">Open</a>
        <small>{{ r.at | date:'dd/MM/yyyy HH:mm' }}</small>
      </div>
    </div>
  </section>

  <!-- 2 review -->
  <section class="zc-review" *ngIf="job && !done">
    <div class="zc-src zc-card">
      <div class="zc-src-h"><mat-icon>description</mat-icon><b>{{ job.source_name }}</b>
        <span class="zc-chip">{{ job.reader === 'built-in' ? 'Built-in reader' : (job.reader === 'ai+vision' ? 'AI – read the image' : 'Company AI') }}</span>
        <a (click)="restart()">Read another</a></div>
      <img *ngIf="fileUrl && job.is_image" [src]="fileUrl" alt="The document">
      <iframe *ngIf="safeUrl && job.is_pdf" [src]="safeUrl" title="The document"></iframe>
      <pre *ngIf="!job.is_image && !job.is_pdf">{{ job.text }}</pre>
    </div>

    <div class="zc-form zc-card">
      <div class="zc-note" *ngIf="job.note"><mat-icon>info</mat-icon>{{ job.note }}</div>
      <div class="zc-sum">
        <span class="ok"><mat-icon>check_circle</mat-icon>{{ count('matched') }} matched</span>
        <span class="chk"><mat-icon>help</mat-icon>{{ count('check') }} to check</span>
        <span class="no"><mat-icon>cancel</mat-icon>{{ count('none') }} not found</span>
        <span class="tot" *ngIf="kind !== 'price_list'">≈ {{ estTotal() | number:'1.2-2' }} before VAT</span>
      </div>
      <div class="zc-warn" *ngFor="let w of p.warnings"><mat-icon>warning</mat-icon>{{ w }}</div>

      <h3>{{ ui(kind).who === 'customer' ? 'Customer' : 'Supplier' }}</h3>
      <div class="zc-partner" *ngIf="!newPartner">
        <span class="zc-st" [ngClass]="p.partner.status">{{ stLabel(p.partner.status) }}</span>
        <div class="zc-pick">
          <input [(ngModel)]="partnerQ" (input)="searchPartners()" [placeholder]="partnerLabel || 'Search ' + ui(kind).who + 's…'" data-capture-partner>
          <div class="zc-drop-list" *ngIf="partnerResults.length">
            <a *ngFor="let o of partnerResults" (click)="setPartner(o)">{{ o.label }} <small>{{ o.number }} {{ o.email }}</small></a>
          </div>
        </div>
        <small class="zc-by" *ngIf="p.partner.by">by {{ p.partner.by }}</small>
        <a class="zc-link" (click)="newPartner = true">+ New {{ ui(kind).who }}</a>
      </div>
      <div class="zc-said" *ngIf="said()">The document says: {{ said() }}</div>
      <div class="zc-newp" *ngIf="newPartner">
        <input [(ngModel)]="np.name" placeholder="Name"><input [(ngModel)]="np.email" placeholder="E-mail">
        <input [(ngModel)]="np.phone" placeholder="Phone"><input [(ngModel)]="np.trn" placeholder="TRN">
        <a class="zc-link" (click)="newPartner = false">Choose an existing one instead</a>
      </div>

      <div class="zc-grid">
        <label>Create<select [(ngModel)]="target" data-capture-target><option *ngFor="let t of targets()" [value]="t.value">{{ t.label }}</option></select></label>
        <label *ngIf="target === 'bill'">Purchase order<select [(ngModel)]="poId"><option [ngValue]="null">Find it from the document</option><option *ngFor="let r of meta?.orders" [ngValue]="r.id">{{ r.label }}</option></select></label>
        <label *ngIf="target === 'bill'">Invoice date<input type="date" [(ngModel)]="p.date"></label>
        <label *ngIf="target === 'rfq_quote'">RFQ<select [(ngModel)]="rfqId"><option [ngValue]="null">Choose…</option><option *ngFor="let r of meta?.rfqs" [ngValue]="r.id">{{ r.label }}</option></select></label>
        <label *ngIf="target !== 'request' && target !== 'rfq' && kind !== 'price_list'">{{ kind === 'sales_order' ? 'Customer PO no.' : (kind.startsWith('purchase') ? "Supplier's ref." : 'Their reference') }}<input [(ngModel)]="p.reference"></label>
        <label *ngIf="kind === 'sales_quote' || kind === 'sales_order'">Date<input type="date" [(ngModel)]="p.date"></label>
        <label *ngIf="kind === 'price_list' || (kind === 'purchase_quote' && updatePrices)">Prices valid from<input type="date" [(ngModel)]="p.valid_from" [placeholder]="'today'"></label>
        <label *ngIf="kind === 'sales_quote' || target === 'rfq_quote' || kind === 'price_list' || (kind === 'purchase_quote' && updatePrices)">Valid until<input type="date" [(ngModel)]="p.valid_until"></label>
        <label *ngIf="kind !== 'price_list'">{{ target === 'request' ? 'Needed by' : 'Delivery' }}<input type="date" [(ngModel)]="p.delivery_date"></label>
        <label *ngIf="kind === 'price_list' || kind === 'purchase_quote'">Lead time (days)<input type="number" [(ngModel)]="p.lead_days" min="0"></label>
        <label *ngIf="target !== 'request' && target !== 'rfq'">Currency<input [(ngModel)]="p.currency" maxlength="3" placeholder="Company currency"></label>
        <label *ngIf="target === 'request'">For (department, project)<input [(ngModel)]="department"></label>
      </div>
      <label class="zc-upd" *ngIf="kind === 'purchase_quote' && meta?.can_update_prices" data-update-prices>
        <input type="checkbox" [(ngModel)]="updatePrices"> Save these prices to {{ partnerLabel || "the supplier" }}'s price list (Purchase › Supplier prices) – a changed price starts a new row, the old one stays as history
      </label>

      <h3>Lines</h3>
      <div class="zc-lines">
        <div class="zc-line" *ngFor="let l of p.lines" [class.skip]="l.skip" [ngClass]="l.item.status" [attr.data-line]="l.n">
          <div class="zc-l1">
            <span class="zc-n">{{ l.n }}</span>
            <div class="zc-says"><small>Document</small><b>{{ l.code }} {{ l.description }}</b><small *ngIf="l.unit">{{ l.unit }}</small></div>
            <mat-icon class="zc-arrow">east</mat-icon>
            <div class="zc-item">
              <small><span class="zc-st" [ngClass]="l.newItem ? 'new' : l.item.status">{{ l.newItem ? 'New item' : stLabel(l.item.status) }}</span> {{ l.newItem ? '' : l.item.by }}</small>
              <div class="zc-cands" *ngIf="!l.newItem">
                <button type="button" class="zc-cand" *ngFor="let o of shown(l)" [class.on]="l.pid === o.id" (click)="choose(l, o)" [attr.data-cand]="o.id">
                  <span class="zc-thumb"><img *ngIf="o.has_image && thumbs[o.id]" [src]="thumbs[o.id]" alt=""><mat-icon *ngIf="!(o.has_image && thumbs[o.id])">inventory_2</mat-icon></span>
                  <span class="zc-ct"><b>{{ o.name || o.label }}</b><small>{{ o.code }}{{ o.unit ? ' · ' + o.unit : '' }}{{ o.by && o.by !== l.item.by ? ' · ' + o.by : '' }}</small></span>
                  <span class="zc-pct" [ngClass]="band(o.score)"><i [style.width.%]="pct(o.score)"></i><em>{{ pct(o.score) }} %</em></span>
                  <mat-icon class="zc-tick">{{ l.pid === o.id ? 'radio_button_checked' : 'radio_button_unchecked' }}</mat-icon>
                </button>
                <div class="zc-cand-none" *ngIf="!l.choices.length">No similar item found – search, match by photo or add it as a new item.</div>
                <button type="button" class="zc-cand none-of" [class.on]="l.pid === null" (click)="choose(l, null)" *ngIf="l.choices.length">
                  <mat-icon>block</mat-icon><span class="zc-ct"><b>{{ needItem() ? 'None of these' : 'None of these – keep it as a text line' }}</b></span>
                </button>
                <a class="zc-more" *ngIf="l.choices.length > 4" (click)="l.more = !l.more">{{ l.more ? 'Fewer' : 'Show ' + (l.choices.length - 4) + ' more' }}</a>
              </div>
              <div class="zc-tools" *ngIf="!l.newItem">
                <div class="zc-pick small">
                  <input [(ngModel)]="l.q" (input)="searchItems(l)" placeholder="Not listed? Search items…">
                  <div class="zc-drop-list" *ngIf="l.results?.length"><a *ngFor="let o of l.results" (click)="useItem(l, o)">{{ o.label }}</a></div>
                </div>
                <label class="zc-tool" [class.busy]="l.photoBusy" [attr.data-photo]="l.n"><mat-icon>{{ l.photoBusy ? 'hourglass_top' : 'photo_camera' }}</mat-icon>{{ l.photoBusy ? 'Comparing…' : 'Match by photo' }}
                  <input type="file" accept="image/*" hidden (change)="photo(l, $event)"></label>
                <a class="zc-tool" (click)="startNew(l)" [attr.data-new-item]="l.n"><mat-icon>add_box</mat-icon>New item</a>
              </div>
              <div class="zc-photo" *ngIf="l.photoUrl">
                <img [src]="l.photoUrl" alt="Photo of the item"><div><small>{{ l.photoNote || 'Items that look like the photo are listed with their match %.' }}</small>
                <label class="zc-save" *ngIf="l.pid && !l.newItem"><input type="checkbox" [(ngModel)]="l.save_photo"> Save this photo as a picture of the chosen item</label></div>
              </div>
              <div class="zc-newitem" *ngIf="l.newItem">
                <input [(ngModel)]="l.new_item.code" placeholder="Code (SKU)"><input [(ngModel)]="l.new_item.name" placeholder="Name">
                <input type="number" [(ngModel)]="l.new_item.price" [placeholder]="kind.startsWith('sales') ? 'Selling price' : 'Purchase price'">
                <a class="zc-link" (click)="l.newItem = false; l.new_item = null">Choose an existing item instead</a>
                <small>Added to Masters › Items when you create the document{{ l.photoUrl ? ', with the photo as its picture' : '' }}.</small>
              </div>
            </div>
          </div>
          <div class="zc-l2">
            <label *ngIf="kind !== 'price_list'">Qty<input type="number" [(ngModel)]="l.qty" min="0"></label>
            <label *ngIf="kind === 'price_list'" title="The price is valid from this quantity (price breaks); 0 = any quantity">From qty<input type="number" [(ngModel)]="l.min_qty" min="0"></label>
            <label *ngIf="target !== 'request' && target !== 'rfq'">Price<input type="number" [(ngModel)]="l.price" [placeholder]="l.system_price != null ? (l.system_price | number:'1.2-2') : ''"></label>
            <label *ngIf="target !== 'request' && target !== 'rfq'">Disc. %<input type="number" [(ngModel)]="l.discount_pct"></label>
            <span class="zc-from" *ngIf="l.price == null && l.system_price && kind !== 'price_list'">uses the {{ l.system_price_from }}</span>
            <span class="zc-from" *ngIf="kind === 'price_list' && l.system_price != null && l.pid === l.item?.id">now {{ l.system_price | number:'1.2-2' }}{{ l.price != null && l.system_price ? ' → ' + ((l.price - l.system_price) / l.system_price * 100 | number:'1.1-1') + ' %' : '' }}</span>
            <label class="zc-skip"><input type="checkbox" [(ngModel)]="l.skip"> Leave out</label>
          </div>
          <div class="zc-lnote" *ngFor="let n of l.notes"><mat-icon>error_outline</mat-icon>{{ n }}</div>
        </div>
      </div>
      <label class="zc-notes">Notes<textarea [(ngModel)]="p.notes" rows="2"></textarea></label>
      <div class="zc-actions">
        <button class="zc-btn" (click)="restart()">Cancel</button>
        <button class="zc-btn primary" (click)="create()" [disabled]="busy" data-capture-create><mat-icon>task_alt</mat-icon>{{ busy ? 'Saving…' : (target === 'price_list' ? "Update the supplier's price list" : 'Create ' + targetLabel()) }}</button>
      </div>
    </div>
  </section>

  <!-- 3 done -->
  <section class="zc-card zc-done" *ngIf="done">
    <mat-icon>verified</mat-icon>
    <h2>{{ done.message }}</h2>
    <div class="zc-changes" *ngIf="done.prices?.changes?.length"><h4>Changed prices</h4>
      <div *ngFor="let c of done.prices.changes"><span>{{ c.item }}</span><span>{{ c.old | number:'1.2-2' }} → <b>{{ c.new | number:'1.2-2' }}</b></span><em [class.up]="c.pct > 0">{{ c.pct > 0 ? '+' : '' }}{{ c.pct }} %</em></div></div>
    <p *ngIf="done.learnt">ZEO remembered {{ done.learnt }} item match{{ done.learnt === 1 ? '' : 'es' }} you chose – next time it matches them by itself.</p>
    <div class="zc-actions"><a class="zc-btn primary" [routerLink]="path(done.link)" [queryParams]="query(done.link)" data-capture-open><mat-icon>open_in_new</mat-icon>Open {{ done.number }}</a>
      <button class="zc-btn" (click)="restart()">Read another document</button></div>
  </section>
</div>`,
  styles: [`
.zc{padding:18px 22px;max-width:1500px;margin:0 auto;font-family:inherit;color:#1B1440}
.zc-hero{display:flex;gap:16px;align-items:center;padding:22px 26px;border-radius:18px;color:#fff;background:linear-gradient(120deg,#4C2BD9,#7B4DFF 55%,#B36BF2);box-shadow:0 12px 30px rgba(76,43,217,.25)}
.zc-hi{width:54px;height:54px;border-radius:14px;background:rgba(255,255,255,.18);display:grid;place-items:center}.zc-hi mat-icon{font-size:30px;width:30px;height:30px}
.zc-ht{flex:1}.zc-ht h1{margin:0;font-size:24px;font-weight:700}.zc-ht p{margin:4px 0 0;opacity:.9;font-size:14px}
.zc-ai{display:flex;align-items:center;gap:6px;padding:7px 14px;border-radius:20px;background:rgba(255,255,255,.16);font-size:13px;font-weight:600}.zc-ai.on{background:#fff;color:#4C2BD9}
.zc-kinds{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:16px 0}
.zc-kinds button{display:flex;align-items:center;gap:10px;padding:14px 16px;border-radius:14px;border:1.5px solid #E4DEF3;background:#fff;cursor:pointer;text-align:left;font:inherit;font-size:13.5px;color:#3A3F55;transition:.15s}
.zc-kinds button:hover:not([disabled]){border-color:#7B4DFF}.zc-kinds button.on{border-color:#6D4AFF;background:#F3EFFF;color:#2A1B6E;font-weight:600;box-shadow:0 4px 14px rgba(109,74,255,.15)}
.zc-kinds button[disabled]{opacity:.45;cursor:not-allowed}.zc-kinds mat-icon{color:#6D4AFF}
.zc-card{background:#fff;border:1px solid #E7E2F5;border-radius:16px;padding:18px 20px;box-shadow:0 2px 10px rgba(27,20,64,.04)}
.zc-hint{display:flex;gap:8px;align-items:flex-start;margin:0 0 14px;color:#4B5168;font-size:14px}.zc-hint mat-icon{color:#6D4AFF;font-size:20px}
.zc-in-row{display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:stretch}
.zc-drop{border:2px dashed #CFC6EE;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:26px;cursor:pointer;background:#FBFAFF;min-height:170px;text-align:center}
.zc-drop.over{border-color:#6D4AFF;background:#F1ECFF}.zc-drop mat-icon{font-size:40px;width:40px;height:40px;color:#7B4DFF}.zc-drop small{color:#6B7185}.zc-drop a{color:#C2334F;font-size:13px}
.zc-or{align-self:center;color:#8A90A2;font-weight:600}
.zc-in-row textarea{border:1.5px solid #E4DEF3;border-radius:14px;padding:12px;font:inherit;font-size:13.5px;min-height:170px;resize:vertical}
.zc-actions{display:flex;gap:10px;justify-content:flex-end;margin-top:14px}
.zc-btn{display:inline-flex;align-items:center;gap:6px;padding:10px 18px;border-radius:10px;border:1px solid #D9D2F0;background:#fff;font:inherit;font-weight:600;cursor:pointer;color:#2A1B6E;text-decoration:none}
.zc-btn.primary{background:linear-gradient(120deg,#5B37E8,#7B4DFF);color:#fff;border:0;box-shadow:0 6px 16px rgba(91,55,232,.28)}.zc-btn[disabled]{opacity:.5;cursor:default}
.zc-err{background:#FDECEF;color:#A3203A;padding:10px 14px;border-radius:10px;margin-bottom:12px}
.zc-recent{margin-top:18px;border-top:1px solid #EEE9F8;padding-top:10px}.zc-recent h4{margin:4px 0 8px;font-size:13px;color:#6B7185}
.zc-rrow{display:grid;grid-template-columns:260px 1fr 120px 130px;gap:10px;font-size:13px;padding:5px 0;border-bottom:1px solid #F4F1FA}.zc-rrow .src{color:#6B7185}.zc-rrow a{color:#6D4AFF;cursor:pointer;font-weight:600}
.zc-review{display:grid;grid-template-columns:minmax(360px,0.9fr) 1.3fr;gap:16px;align-items:start}
.zc-src{position:sticky;top:10px;max-height:calc(100vh - 120px);display:flex;flex-direction:column}
.zc-src-h{display:flex;align-items:center;gap:8px;margin-bottom:10px}.zc-src-h b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.zc-src-h a{color:#6D4AFF;cursor:pointer;font-size:13px}
.zc-src img{max-width:100%;border-radius:8px;border:1px solid #EEE}.zc-src iframe{width:100%;height:72vh;border:1px solid #EEE;border-radius:8px}
.zc-src pre{white-space:pre-wrap;font-size:12.5px;background:#FAF9FD;padding:12px;border-radius:10px;overflow:auto;max-height:72vh;margin:0}
.zc-chip{font-size:11px;padding:3px 8px;border-radius:10px;background:#F1ECFF;color:#4C2BD9;font-weight:600}
.zc-note{display:flex;gap:6px;font-size:13px;color:#4B5168;background:#F6F4FB;padding:8px 10px;border-radius:8px;margin-bottom:10px}.zc-note mat-icon{font-size:18px;color:#6D4AFF}
.zc-sum{display:flex;gap:14px;flex-wrap:wrap;font-size:13.5px;font-weight:600;margin-bottom:8px}.zc-sum span{display:flex;align-items:center;gap:4px}
.zc-sum .ok{color:#1E8A55}.zc-sum .chk{color:#B26B00}.zc-sum .no{color:#C2334F}.zc-sum .tot{margin-left:auto;color:#2A1B6E}.zc-sum mat-icon{font-size:18px;width:18px;height:18px}
.zc-warn{display:flex;gap:6px;align-items:center;background:#FFF5E6;color:#8A5300;padding:8px 10px;border-radius:8px;font-size:13px;margin:6px 0}
.zc-form h3{margin:16px 0 8px;font-size:15px;color:#2A1B6E}
.zc-partner{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.zc-by{color:#6B7185}.zc-link{color:#6D4AFF;cursor:pointer;font-size:13px;font-weight:600}
.zc-said{font-size:12.5px;color:#6B7185;margin-top:4px}
.zc-st{font-size:11px;font-weight:700;padding:3px 8px;border-radius:10px;text-transform:uppercase;letter-spacing:.3px}
.zc-st.matched{background:#E3F6EC;color:#1E8A55}.zc-st.check{background:#FFF1D6;color:#9A5B00}.zc-st.none,.zc-st.new{background:#FDE8EC;color:#B02545}
.zc-pick{position:relative;flex:1;min-width:240px}.zc-pick input{width:100%;box-sizing:border-box}
.zc-pick.small{margin-top:4px}.zc-pick.small input{font-size:12px;padding:5px 8px}
.zc-drop-list{position:absolute;z-index:20;left:0;right:0;top:100%;background:#fff;border:1px solid #DDD5F2;border-radius:10px;box-shadow:0 10px 24px rgba(27,20,64,.15);max-height:260px;overflow:auto}
.zc-drop-list a{display:block;padding:8px 10px;cursor:pointer;font-size:13px}.zc-drop-list a:hover{background:#F3EFFF}.zc-drop-list small{color:#8A90A2;margin-left:6px}
.zc-form input,.zc-form select,.zc-form textarea{border:1px solid #DCD6EE;border-radius:8px;padding:7px 9px;font:inherit;font-size:13px;background:#fff}
.zc-newp{display:grid;grid-template-columns:1.4fr 1.2fr 1fr 1fr auto;gap:8px;align-items:center}
.zc-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:12px}.zc-grid label,.zc-l2 label,.zc-notes{display:flex;flex-direction:column;gap:3px;font-size:12px;color:#6B7185;font-weight:600}
.zc-lines{display:flex;flex-direction:column;gap:8px}
.zc-line{border:1px solid #ECE7F7;border-left:4px solid #CFC6EE;border-radius:12px;padding:10px 12px}
.zc-line.matched{border-left-color:#2EAD6B}.zc-line.check{border-left-color:#F2A33A;background:#FFFCF6}.zc-line.none{border-left-color:#E3567A;background:#FFF8F9}.zc-line.skip{opacity:.45}
.zc-l1{display:grid;grid-template-columns:26px 0.8fr 22px 1.6fr;gap:10px;align-items:start}
.zc-n{width:24px;height:24px;border-radius:50%;background:#F1ECFF;color:#4C2BD9;font-size:12px;font-weight:700;display:grid;place-items:center}
.zc-says,.zc-item{display:flex;flex-direction:column;gap:2px;font-size:13px}.zc-says small,.zc-item small{color:#8A90A2;font-size:11px}
.zc-arrow{color:#B9AEE6;margin-top:14px}
.zc-cands{display:flex;flex-direction:column;gap:5px;margin-top:3px}
.zc-cand{display:grid;grid-template-columns:42px 1fr 120px 22px;gap:9px;align-items:center;padding:5px 8px;border:1.5px solid #ECE7F7;border-radius:10px;background:#fff;cursor:pointer;text-align:left;font:inherit}
.zc-cand:hover{border-color:#B9A6FF}.zc-cand.on{border-color:#6D4AFF;background:#F5F1FF;box-shadow:0 2px 8px rgba(109,74,255,.14)}
.zc-cand.none-of{grid-template-columns:42px 1fr;color:#6B7185}.zc-cand.none-of mat-icon{justify-self:center;color:#B0B4C3}
.zc-thumb{width:40px;height:40px;border-radius:8px;background:#F3F1F9;display:grid;place-items:center;overflow:hidden}.zc-thumb img{width:100%;height:100%;object-fit:cover}.zc-thumb mat-icon{color:#B9AEE6}
.zc-ct{display:flex;flex-direction:column;min-width:0}.zc-ct b{font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.zc-ct small{font-size:11px;color:#8A90A2}
.zc-pct{position:relative;height:20px;border-radius:10px;background:#F0EEF6;overflow:hidden}.zc-pct i{position:absolute;left:0;top:0;bottom:0;border-radius:10px}
.zc-pct em{position:relative;display:block;text-align:center;font-style:normal;font-size:11.5px;font-weight:700;line-height:20px;color:#1B1440}
.zc-pct.hi i{background:linear-gradient(90deg,#7FD6A6,#2EAD6B)}.zc-pct.mid i{background:linear-gradient(90deg,#FFD58A,#F2A33A)}.zc-pct.lo i{background:linear-gradient(90deg,#F7B3C2,#E3567A)}
.zc-tick{color:#6D4AFF;font-size:20px}.zc-more{font-size:12px;color:#6D4AFF;cursor:pointer;font-weight:600}.zc-cand-none{font-size:12px;color:#B02545;padding:4px 0}
.zc-tools{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}.zc-tools .zc-pick{min-width:180px;margin:0}
.zc-tool{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:600;color:#4C2BD9;background:#F1ECFF;border-radius:8px;padding:5px 9px;cursor:pointer}.zc-tool mat-icon{font-size:16px;width:16px;height:16px}.zc-tool.busy{opacity:.6}
.zc-photo{display:flex;gap:10px;align-items:center;margin-top:6px;background:#FAF9FD;border-radius:8px;padding:6px}.zc-photo img{width:64px;height:64px;object-fit:cover;border-radius:8px}.zc-photo small{color:#6B7185}
.zc-save{display:flex;gap:6px;align-items:center;font-size:12px;margin-top:4px;color:#2A1B6E}
.zc-newitem{display:grid;grid-template-columns:1fr 1.6fr 1fr;gap:6px;margin-top:6px}.zc-newitem small{grid-column:1/-1;color:#6B7185;font-size:11px}.zc-newitem .zc-link{grid-column:1/-1}
.zc-l2{display:flex;gap:10px;align-items:flex-end;margin:8px 0 0 36px;flex-wrap:wrap}.zc-l2 input{width:110px}
.zc-from{font-size:12px;color:#6B7185;padding-bottom:8px}.zc-skip{flex-direction:row!important;align-items:center;margin-left:auto}
.zc-lnote{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#9A5B00;margin:6px 0 0 36px}.zc-lnote mat-icon{font-size:16px;width:16px;height:16px}
.zc-notes{margin-top:12px}
.zc-upd{display:flex;gap:8px;align-items:flex-start;margin-top:12px;padding:10px 12px;border-radius:10px;background:#EFFAF4;color:#1E5B3D;font-size:13px;font-weight:600}
.zc-changes{max-width:620px;margin:10px auto;text-align:left;border:1px solid #ECE7F7;border-radius:12px;padding:10px 14px}.zc-changes h4{margin:0 0 6px;font-size:13px;color:#6B7185}
.zc-changes div{display:grid;grid-template-columns:1fr 170px 70px;gap:8px;font-size:13px;padding:4px 0;border-top:1px solid #F4F1FA}.zc-changes em{font-style:normal;font-weight:700;color:#1E8A55;text-align:right}.zc-changes em.up{color:#C2334F}
.zc-done{text-align:center;padding:40px}.zc-done>mat-icon{font-size:56px;width:56px;height:56px;color:#2EAD6B}.zc-done h2{font-size:20px;margin:10px 0}.zc-done p{color:#4B5168}.zc-done .zc-actions{justify-content:center}
.zc mat-icon{opacity:1!important;visibility:visible!important;font-family:'Material Icons'!important}
.zc .zc-tool,.zc a.zc-tool{display:inline-flex!important;background:#F1ECFF!important;color:#4C2BD9!important;text-decoration:none!important}
.zc .zc-tool mat-icon{color:#4C2BD9!important}.zc .zc-lnote mat-icon{color:#B26B00!important}.zc .zc-warn mat-icon{color:#B26B00!important}
.zc .zc-note mat-icon,.zc .zc-hint mat-icon{color:#6D4AFF!important}.zc .zc-cand.none-of mat-icon{color:#B0B4C3!important}
@media (max-width:1100px){.zc-review{grid-template-columns:1fr}.zc-src{position:static}.zc-kinds{grid-template-columns:1fr 1fr}.zc-in-row{grid-template-columns:1fr}}
`],
})
export class ZCaptureComponent implements OnInit, OnDestroy {
  api!: ZaClient;
  meta: any = null;
  kind = '';
  file: File | null = null;
  text = '';
  over = false;
  busy = false;
  error = '';
  job: any = null;
  p: any = null;
  target = '';
  rfqId: number | null = null;
  poId: number | null = null;   // v1.96.0 (#242) the purchase order a supplier bill is matched to
  department = '';
  done: any = null;
  fileUrl = '';
  safeUrl: SafeResourceUrl | null = null;
  partnerId: number | null = null;
  partnerLabel = '';
  partnerQ = '';
  partnerResults: Opt[] = [];
  newPartner = false;
  np: any = { name: '', email: '', phone: '', trn: '' };
  private timer: any;
  thumbs: Record<number, string> = {};
  private asked = new Set<number>();

  constructor(private za: ZaApiService, private route: ActivatedRoute, private router: Router, private san: DomSanitizer) {}

  ui(k: string) { return KIND_UI[k] || KIND_UI['sales_quote']; }

  async ngOnInit(): Promise<void> {
    this.api = this.za.for('doc-capture');
    try { this.meta = await this.api.get('meta/'); } catch (e) { this.error = ZaApiService.error(e, 'Document capture could not be opened.'); return; }
    this.route.paramMap.subscribe(m => { const k = m.get('kind'); if (k && k !== this.kind && this.meta) { this.kind = k; this.restart(); } });
    const q = this.route.snapshot.paramMap.get('kind') || this.route.snapshot.queryParamMap.get('kind') || '';
    const ok = (this.meta.kinds || []).filter((k: any) => k.allowed);
    this.kind = ok.find((k: any) => k.value === q)?.value || ok[0]?.value || '';
    if (!ok.length) this.error = 'You have no right to create quotations, orders or purchase documents.';
    const j = this.route.snapshot.queryParamMap.get('job');
    if (j) this.open(+j);
  }
  ngOnDestroy(): void { if (this.fileUrl) URL.revokeObjectURL(this.fileUrl); Object.values(this.thumbs).forEach(u => URL.revokeObjectURL(u)); }

  setKind(k: string): void {   // a sales kind opens in Sales, a purchase kind in Purchase (their menus stay beside the page)
    const app = k.startsWith('sales') ? 'zeo-sales' : 'zeo-purchase';
    if (!this.router.url.includes('/' + app + '/')) { this.router.navigate(['/main-sidebar', app, 'capture', k]); return; }
    this.kind = k; this.restart(); this.router.navigate(['/main-sidebar', app, 'capture', k], { replaceUrl: true });
  }
  pick(ev: any): void { this.file = ev.target.files?.[0] || null; }
  drop(ev: DragEvent): void { ev.preventDefault(); this.over = false; this.file = ev.dataTransfer?.files?.[0] || null; }
  targets(): any[] { return (this.meta?.kinds || []).find((k: any) => k.value === this.kind)?.targets || []; }
  targetLabel(): string { return (this.targets().find(t => t.value === this.target)?.label || '').replace(/ \(.*\)$/, '').toLowerCase(); }
  needItem(): boolean { return ['request', 'rfq', 'rfq_quote', 'price_list', 'bill'].includes(this.target); }
  updatePrices = true;
  stLabel(s: string): string { return ({ matched: 'Matched', check: 'Check', none: 'Not found', new: 'Not found' } as any)[s] || s; }
  count(s: string): number { return (this.p?.lines || []).filter((l: any) => !l.skip && l.item.status === s).length; }
  said(): string { const t = this.p?.partner_text || {}; return [t.name, t.email, t.phone, t.trn ? 'TRN ' + t.trn : ''].filter(Boolean).join(' · '); }
  estTotal(): number {
    return (this.p?.lines || []).filter((l: any) => !l.skip).reduce((s: number, l: any) =>
      s + (+l.qty || 0) * (l.price != null && l.price !== '' ? +l.price : (l.system_price || 0)) * (1 - (+l.discount_pct || 0) / 100), 0);
  }

  async read(): Promise<void> {
    this.busy = true; this.error = '';
    try {
      const fd = ZaApiService.form({ kind: this.kind, text: this.file ? '' : this.text }, this.file ? [this.file] : [], 'file');
      this.load(await this.api.post('read/', fd));
    } catch (e) { this.error = ZaApiService.error(e, 'The document could not be read.'); }
    this.busy = false;
  }
  async open(id: number): Promise<void> {
    try { this.load(await this.api.get(`jobs/${id}/`)); } catch (e) { this.error = ZaApiService.error(e); }
  }
  private async load(j: any): Promise<void> {
    this.job = j; this.kind = j.kind; this.p = j.proposal; this.done = null;
    this.target = this.targets()[0]?.value || '';
    const pt = this.p.partner || {};
    this.partnerId = pt.id || null; this.partnerLabel = pt.label || ''; this.partnerQ = '';
    this.newPartner = !pt.id && !!(this.p.partner_text || {}).name && this.kind !== 'purchase_request';
    const t = this.p.partner_text || {};
    this.np = { name: t.name || '', email: t.email || '', phone: t.phone || '', trn: t.trn || '' };
    for (const l of this.p.lines) this.prepLine(l);
    if (this.fileUrl) URL.revokeObjectURL(this.fileUrl);
    this.fileUrl = ''; this.safeUrl = null;
    if (j.has_file && (j.is_image || j.is_pdf)) {
      try {
        const b = await this.api.blob(`jobs/${j.id}/file/`);
        this.fileUrl = URL.createObjectURL(b);
        this.safeUrl = this.san.bypassSecurityTrustResourceUrl(this.fileUrl);
      } catch { /* the text is shown instead */ }
    }
  }
  private prepLine(l: any): void {
    l.pid = l.item?.status === 'none' ? null : (l.item?.id || null);
    const c: Opt[] = [];
    if (l.item?.id) c.push({ ...l.item });
    for (const o of l.item?.options || []) if (!c.find(x => x.id === o.id)) c.push(o);
    c.sort((a: any, b: any) => (b.id === l.pid ? 1 : 0) - (a.id === l.pid ? 1 : 0) || (b.score || 0) - (a.score || 0));
    l.choices = c; l.q = ''; l.results = []; l.skip = l.skip || false; l.more = false;
    this.loadThumbs(c);
  }
  path(link: string): string { return (link || '').split('?')[0]; }
  query(link: string): any { const q = (link || '').split('?')[1]; return q ? Object.fromEntries(new URLSearchParams(q)) : null; }
  shown(l: any): any[] { return (l.choices || []).slice(0, l.more ? 12 : 4); }
  pct(s: any): number { return Math.round((+s || 0) * 100); }
  band(s: any): string { const p = this.pct(s); return p >= 85 ? 'hi' : p >= 60 ? 'mid' : 'lo'; }
  choose(l: any, o: Opt | null): void { l.pid = o ? o.id : null; l.changed = l.pid !== (l.item?.id || null); }
  private loadThumbs(list: any[]): void {
    for (const o of list) {
      if (!o?.has_image || this.asked.has(o.id)) continue;
      this.asked.add(o.id);
      this.api.blob(`item-image/${o.id}/`).then(b => this.thumbs[o.id] = URL.createObjectURL(b)).catch(() => {});
    }
  }
  startNew(l: any): void {
    l.newItem = true; l.pid = null;
    l.new_item = { code: l.code || '', name: l.description || '', price: l.price ?? null };
  }
  async photo(l: any, ev: any): Promise<void> {
    const f: File | undefined = ev.target.files?.[0];
    ev.target.value = '';
    if (!f) return;
    if (l.photoUrl) URL.revokeObjectURL(l.photoUrl);
    l.photoUrl = URL.createObjectURL(f); l.photoBusy = true; l.photoNote = '';
    try {
      const r: any = await this.api.post(`jobs/${this.job.id}/photo/`, ZaApiService.form({ n: l.n }, [f], 'file'));
      const byId = new Map<number, any>((l.choices || []).map((o: any) => [o.id, o]));
      for (const c of r.candidates || []) {
        const o = byId.get(c.id);
        if (o) { o.score = Math.max(o.score || 0, c.score); o.by = c.by; o.has_image = true; } else byId.set(c.id, c);
      }
      l.choices = Array.from(byId.values()).sort((a: any, b: any) => (b.score || 0) - (a.score || 0));
      l.more = true;
      this.loadThumbs(l.choices);
      const best = (r.candidates || [])[0];
      const cur = l.choices.find((o: any) => o.id === l.pid);
      if (best && best.score >= 0.8 && (!cur || (cur.score || 0) < best.score)) { this.choose(l, best); }   // a clear photo match takes the line (the user can still change it)
      l.photoNote = r.note || ((r.candidates || []).length ? 'Items that look like the photo are listed with their match %. Pick the right one.' : 'No item picture looks like the photo.');
    } catch (e) { l.photoNote = ZaApiService.error(e, 'The photo could not be compared.'); }
    l.photoBusy = false;
  }
  searchItems(l: any): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(async () => {
      l.results = l.q.trim().length < 2 ? [] : await this.api.get('search/products/', { q: l.q, kind: this.kind }).catch(() => []);
    }, 250);
  }
  useItem(l: any, o: Opt): void {
    if (!l.choices.find((x: Opt) => x.id === o.id)) l.choices = [{ ...o, by: 'your search' }, ...l.choices];
    this.loadThumbs([o]);
    l.pid = o.id; l.q = ''; l.results = []; l.changed = true;
  }
  searchPartners(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(async () => {
      this.partnerResults = this.partnerQ.trim().length < 2 ? [] : await this.api.get('search/partners/', { q: this.partnerQ }).catch(() => []);
    }, 250);
  }
  async setPartner(o: Opt): Promise<void> {
    this.partnerId = o.id; this.partnerLabel = o.label; this.partnerQ = ''; this.partnerResults = [];
    this.p.partner = { ...this.p.partner, id: o.id, label: o.label, status: 'matched', by: 'chosen by you' };
    try {   // the supplier's own codes and prices change with the partner
      const r: any = await this.api.post(`jobs/${this.job.id}/rematch/`, { partner_id: o.id });
      const keep = new Map((this.p.lines || []).map((l: any) => [l.n, l]));
      this.p.lines = r.lines.map((l: any) => { const old: any = keep.get(l.n); this.prepLine(l); if (old?.changed || old?.newItem) { Object.assign(l, { pid: old.pid, choices: old.choices, changed: old.changed, newItem: old.newItem, new_item: old.new_item }); } Object.assign(l, { qty: old?.qty ?? l.qty, price: old?.price ?? l.price, skip: old?.skip, photoUrl: old?.photoUrl, photoNote: old?.photoNote, save_photo: old?.save_photo }); return l; });
    } catch { /* keep the lines */ }
  }
  restart(): void { this.job = null; this.p = null; this.done = null; this.file = null; this.text = ''; this.error = ''; this.api.get('meta/').then(m => this.meta = m).catch(() => {}); }

  async create(): Promise<void> {
    this.busy = true; this.error = '';
    const body: any = {
      target: this.target, partner_id: this.newPartner ? null : this.partnerId, new_partner: this.newPartner ? this.np : null,
      reference: this.p.reference, date: this.p.date, valid_until: this.p.valid_until, delivery_date: this.p.delivery_date, currency: this.p.currency,
      notes: this.p.notes, lead_days: this.p.lead_days, rfq_id: this.rfqId, po_id: this.poId, department: this.department,
      valid_from: this.p.valid_from, update_prices: this.kind === 'purchase_quote' && this.updatePrices && !!this.meta?.can_update_prices,
      lines: this.p.lines.map((l: any) => ({ n: l.n, product: l.newItem ? null : l.pid, description: l.description || l.code, qty: l.qty, price: l.price,
                                             discount_pct: l.discount_pct, skip: l.skip, changed: !!l.changed, code: l.code, min_qty: l.min_qty || 0,
                                             new_item: l.newItem ? l.new_item : null, save_photo: !!(l.save_photo || (l.newItem && l.photoUrl)) })),
    };
    try { this.done = await this.api.post(`jobs/${this.job.id}/create/`, body); }
    catch (e) { this.error = ZaApiService.error(e, 'It could not be created.'); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    this.busy = false;
  }
}
