import { ChangeDetectorRef, Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { ZRecordService } from './z-record.service';
import { TPipe, ZDatePipe, i18nT } from './i18n.service';
import { zConfirm } from './z-confirm';
import { ZAD_STYLES, ZAdminBase } from './z-admin-pages.component';

/**
 * v1.102.0 – Settings › Integrations (ZEO Connect). ZEO works with other business software:
 *  Connections  Odoo, Zoho Books / Inventory, Business Central, Sage 300 or any software with a REST API – keys kept encrypted
 *  Rules        which ZEO document goes where, from which state; hand-off (continues there, status comes back) or copy
 *  Mapping      ZEO customers, items, taxes, accounts … and their ids there (filled by itself, changed by hand)
 *  Outbox       every document sent, waiting, failed (tried again) and the status read back
 *  API          the other way: other software reads and creates ZEO documents with API v1 and hears about them by webhook
 */
const FIELDS: Record<string, { url?: string; url_hint?: string; database?: string; company_ref?: string; username?: string; secret?: string; secret2?: string; opts: [string, string, string?][] }> = {
  odoo: { url: 'Odoo address', url_hint: 'https://mycompany.odoo.com', database: 'Database', company_ref: 'Company id (several companies)', username: 'Login (XML-RPC only)', secret: 'API key',
          opts: [['api', 'API', 'json2|xmlrpc'], ['request_vendor', 'Supplier for requests without one'], ['journal', 'Journal code for ZEO entries'], ['walkin_partner', 'Customer for POS summaries']] },
  zoho_books: { url: 'API domain', url_hint: 'https://www.zohoapis.com', company_ref: 'Organisation id', username: 'Client id', secret: 'Client secret', secret2: 'Refresh token',
                opts: [['accounts_url', 'Accounts address (other data centres)'], ['request_vendor', 'Vendor for requests without one'], ['walkin_partner', 'Customer for POS summaries']] },
  zoho_inventory: { url: 'API domain', url_hint: 'https://www.zohoapis.com', company_ref: 'Organisation id', username: 'Client id', secret: 'Client secret', secret2: 'Refresh token',
                    opts: [['accounts_url', 'Accounts address (other data centres)'], ['request_vendor', 'Vendor for requests without one']] },
  bc: { url: 'API address (…/api/v2.0)', url_hint: 'https://api.businesscentral.dynamics.com/v2.0/<tenant>/Production/api/v2.0', company_ref: 'Company id', username: 'Client id (Microsoft Entra app)',
        secret: 'Client secret', opts: [['tenant', 'Tenant id'], ['journal', 'General journal code'], ['request_vendor', 'Vendor for requests without one'], ['token_url', 'Token address (only if not Microsoft\'s)']] },
  sage300: { url: 'Sage 300 Web API server', url_hint: 'https://sage.mycompany.com', database: 'Company (e.g. SAMLTD)', username: 'User', secret: 'Password',
             opts: [['vendor_group', 'Vendor group for new vendors'], ['customer_group', 'Customer group for new customers'], ['request_vendor', 'Vendor number for requests'],
                    // v1.106.9 Sage 300 creates the items it does not have (category and account set are needed by Sage 300)
                    ['create_items', 'Create missing items in Sage 300', 'bool'], ['item_category', 'Item category for new items'], ['item_account_set', 'Account set for new items'],
                    ['item_unit', 'Stocking unit for new items (default EA)'], ['item_structure', 'Item structure code (optional)'], ['item_price_list', 'Price list code (optional)']] },
  rest: { url: 'Address', url_hint: 'https://erp.example.com/api/zeo', secret: 'Bearer token (optional)', secret2: 'Signing secret (X-ZEO-Signature)',
          opts: [['path', 'Path for documents (default /documents)'], ['test_path', 'Path to test the connection (default /)'], ['auth_header', 'Header of the token (default Authorization)'], ['no_poll', 'Do not read the status (it is sent to ZEO)', 'bool']] },
  // v1.104.0 UAE e-invoicing: posted tax invoices and credit notes to the Adept ASP Connector (it checks them, makes the PINT AE XML and sends it through the company's ASP)
  adept_asp: { url: 'Connector address', url_hint: 'https://einvoice.adept-sol.com', secret: 'API key (adk_…)',
               opts: [['credit_reason_code', 'Credit note reason code', 'DL8.61.1.A|DL8.61.1.B|DL8.61.1.C|DL8.61.1.D|DL8.61.1.E|VD']] },
};

@Component({
  selector: 'z-connect',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TPipe, ZDatePipe],
  encapsulation: ViewEncapsulation.None,
  styles: [ZAD_STYLES + `
  .zc-flow { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 12.5px; color: #3c4450; margin: 6px 0 12px; }
  .zc-flow span { background: #f1f0fe; border: 1px solid #d9d5fb; border-radius: 14px; padding: 3px 10px; } .zc-flow mat-icon { font-size: 16px; width: 16px; height: 16px; color: #7d8590; }
  .zc-flow span.ext { background: #e8f4ee; border-color: #bfe0cd; }
  .zc-conns { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; margin-bottom: 14px; }
  .zc-conn { border: 1px solid #e3e6ea; border-radius: 10px; padding: 12px 14px; background: #fff; border-inline-start: 4px solid #b9c0c8; }
  .zc-conn.ok { border-inline-start-color: #2e9a57; } .zc-conn.bad { border-inline-start-color: #c63c2f; } .zc-conn.off { opacity: .65; }
  .zc-conn h4 { margin: 0 0 2px; font-size: 14.5px; display: flex; gap: 6px; align-items: center; } .zc-conn .k { font-size: 12px; color: #5d6670; }
  .zc-nums { display: flex; gap: 10px; font-size: 12px; margin: 6px 0; } .zc-nums b { font-size: 13.5px; }
  .zc-doc { white-space: pre; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 11.5px; background: #f6f7f9; border: 1px solid #e3e6ea; border-radius: 6px; padding: 8px; max-height: 340px; overflow: auto; }
  .zc-log { font-size: 12px; margin: 4px 0 0; padding-inline-start: 16px; } .zc-log li { margin: 1px 0; }
  .zc-sub { font-size: 12px; color: #5d6670; }`],
  template: `
<div class="zad" data-integrations-hub>
  <h2>{{ 'Integrations' | t }}</h2>
  <p class="zad-muted">{{ 'ZEO works with the other business software of the company. A document can be handed off – for example a purchase request and order are made in ZEO, the approved order goes to Odoo and the receipt, the bill and the payment are done there; ZEO reads back that it was received, billed and paid. Other software can also read and create ZEO documents through the API.' | t }}</p>
  <div class="zc-flow" aria-hidden="true"><span>{{ 'Request' | t }}</span><mat-icon>east</mat-icon><span>{{ 'Purchase order (approved)' | t }}</span><mat-icon>east</mat-icon>
    <span class="ext">{{ 'Odoo: receipt, bill, payment' | t }}</span><mat-icon>west</mat-icon><span>{{ 'Status back: received, billed, paid' | t }}</span></div>
  <p class="zad-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</p>
  <div class="zad-tabs" role="tablist">
    <button type="button" role="tab" [class.on]="tab === 'conn'" (click)="tab = 'conn'" data-tab-conn>{{ 'Connections' | t }}</button>
    <button type="button" role="tab" [class.on]="tab === 'rules'" (click)="tab = 'rules'" data-tab-rules>{{ 'What goes where' | t }}</button>
    <button type="button" role="tab" [class.on]="tab === 'map'" (click)="tab = 'map'; loadMap()" data-tab-map>{{ 'Mapping' | t }}</button>
    <button type="button" role="tab" [class.on]="tab === 'out'" (click)="tab = 'out'; loadOut()" data-tab-out>{{ 'Outbox' | t }}<span class="zad-pill bad" *ngIf="problems()" style="margin-inline-start:6px">{{ problems() }}</span></button>
    <button type="button" role="tab" [class.on]="tab === 'api'" (click)="tab = 'api'" data-tab-api>{{ 'API for other software' | t }}</button>
  </div>

  <!-- ------------------------------------------------------------ connections -->
  <ng-container *ngIf="tab === 'conn'">
    <div class="zc-conns">
      <div class="zc-conn" *ngFor="let c of conns" [class.ok]="c.last_ok && !c.last_error" [class.bad]="!!c.last_error" [class.off]="!c.active" [attr.data-conn]="c.id">
        <h4>{{ c.name }}</h4><div class="k">{{ c.kind_label }} · {{ c.url || c.company_ref }}</div>
        <div class="zc-nums"><span><b>{{ c.counts?.sent || 0 }}</b> {{ 'sent' | t }}</span><span><b>{{ (c.counts?.queued || 0) + (c.counts?.failed || 0) }}</b> {{ 'waiting' | t }}</span>
          <span [class.zad-bad]="c.counts?.stopped"><b>{{ c.counts?.stopped || 0 }}</b> {{ 'stopped' | t }}</span></div>
        <div class="zc-sub" *ngIf="c.last_ok && !c.last_error">{{ 'Last OK' | t }} {{ c.last_ok | date:'dd/MM/yyyy HH:mm' }}</div>
        <div class="zc-sub zad-bad" *ngIf="c.last_error">{{ c.last_error }}</div>
        <div class="zad-act"><button type="button" class="zad-btn sm" (click)="test(c)" [disabled]="busy" data-conn-test>{{ 'Test' | t }}</button>
          <button type="button" class="zad-btn sm" (click)="editConn(c)">{{ 'Change' | t }}</button>
          <button type="button" class="zad-btn sm" (click)="toggleConn(c)">{{ (c.active ? 'Switch off' : 'Switch on') | t }}</button>
          <button type="button" class="zad-btn sm danger" (click)="delConn(c)">{{ 'Delete' | t }}</button></div>
      </div>
      <div class="zc-conn" *ngIf="!conns.length"><h4>{{ 'No connection yet' | t }}</h4><div class="k">{{ 'Add the system the company works with.' | t }}</div></div>
    </div>
    <section class="zad-card" data-conn-form><h3><mat-icon>{{ cf.id ? 'edit' : 'add' }}</mat-icon>{{ (cf.id ? 'Change the connection' : 'New connection') | t }}</h3>
      <div class="zad-grid">
        <label>{{ 'System' | t }}<select [(ngModel)]="cf.kind" (ngModelChange)="cf.options = {}" data-conn-kind><option *ngFor="let k of kinds" [value]="k.value">{{ k.label }}</option></select></label>
        <label>{{ 'Name' | t }}<input [(ngModel)]="cf.name" placeholder="Odoo – head office" data-conn-name></label>
        <label *ngIf="f().url" style="grid-column: span 2">{{ f().url! | t }}<input [(ngModel)]="cf.url" [placeholder]="f().url_hint || ''" data-conn-url></label>
        <label *ngIf="f().database">{{ f().database! | t }}<input [(ngModel)]="cf.database" data-conn-db></label>
        <label *ngIf="f().company_ref">{{ f().company_ref! | t }}<input [(ngModel)]="cf.company_ref" data-conn-company></label>
        <label *ngIf="f().username">{{ f().username! | t }}<input [(ngModel)]="cf.username" autocomplete="off" data-conn-user></label>
        <label *ngIf="f().secret">{{ f().secret! | t }}<input type="password" [(ngModel)]="cf.secret" autocomplete="new-password" [placeholder]="cf.has_secret ? ('kept – type to replace' | t) : ''" data-conn-secret></label>
        <label *ngIf="f().secret2">{{ f().secret2! | t }}<input type="password" [(ngModel)]="cf.secret2" autocomplete="new-password" [placeholder]="cf.has_secret2 ? ('kept – type to replace' | t) : ''" data-conn-secret2></label>
        <label>{{ 'Read the status every … minutes (0 = never)' | t }}<input type="number" min="0" [(ngModel)]="cf.poll_minutes"></label>
        <ng-container *ngFor="let o of f().opts">
          <label *ngIf="o[2] !== 'bool'">{{ o[1] | t }}
            <select *ngIf="o[2] && o[2] !== 'bool'" [(ngModel)]="cf.options[o[0]]"><option *ngFor="let v of o[2]!.split('|')" [value]="v">{{ v === 'json2' ? 'JSON-2 (Odoo 19+)' : v === 'xmlrpc' ? 'XML-RPC (Odoo 14 – 18)' : v }}</option></select>
            <input *ngIf="!o[2]" [(ngModel)]="cf.options[o[0]]"></label>
          <label class="zad-chk" *ngIf="o[2] === 'bool'"><input type="checkbox" [(ngModel)]="cf.options[o[0]]"> {{ o[1] | t }}</label>
        </ng-container>
      </div>
      <p class="zad-muted">{{ 'Keys, passwords and secrets are kept encrypted; they are never shown again or written to a log.' | t }}
        <span *ngIf="cf.kind === 'odoo'">{{ 'Odoo: make an API key under My profile › Account security.' | t }}</span>
        <span *ngIf="cf.kind.startsWith('zoho')">{{ 'Zoho: a self client in the Zoho API console gives the client id, secret and refresh token (scope ZohoBooks.fullaccess.all or ZohoInventory.fullaccess.all).' | t }}</span>
        <span *ngIf="cf.kind === 'bc'">{{ 'Business Central: register an app in Microsoft Entra with the Dynamics 365 Business Central API permission and add it in Business Central (Microsoft Entra applications).' | t }}</span>
        <span *ngIf="cf.kind === 'rest'">{{ 'ZEO posts each document as JSON to the address (the path can be changed) and expects its id back; the status is read at the address followed by /documents/ and the id, or sent to ZEO through the API.' | t }}</span></p>
      <div class="zad-act"><button type="button" class="zad-btn primary" (click)="saveConn()" [disabled]="busy || !cf.name" data-conn-save>{{ 'Save' | t }}</button>
        <button type="button" class="zad-btn" *ngIf="cf.id" (click)="resetConn()">{{ 'Cancel' | t }}</button></div></section>
  </ng-container>

  <!-- ------------------------------------------------------------ rules -->
  <ng-container *ngIf="tab === 'rules'">
    <section class="zad-card" data-rule-form><h3><mat-icon>{{ rf.id ? 'edit' : 'add' }}</mat-icon>{{ (rf.id ? 'Change the rule' : 'New rule') | t }}</h3>
      <div class="zad-grid">
        <label>{{ 'ZEO document' | t }}<select [(ngModel)]="rf.doc" (ngModelChange)="docChanged()" data-rule-doc><option value="">{{ 'Choose…' | t }}</option>
          <optgroup *ngFor="let g of docGroups()" [label]="g.app | t"><option *ngFor="let d of g.docs" [value]="d.key">{{ d.label | t }}</option></optgroup></select></label>
        <label>{{ 'Goes to' | t }}<select [(ngModel)]="rf.connection" data-rule-conn><option [ngValue]="null">{{ 'Choose…' | t }}</option>
          <option *ngFor="let c of conns" [ngValue]="c.id" [disabled]="!takes(c, rf.doc)">{{ c.name }}{{ takes(c, rf.doc) ? '' : ' – ' + ('does not take it' | t) }}</option></select></label>
        <label>{{ 'When it is' | t }}<select [(ngModel)]="rf.trigger" data-rule-trigger><option *ngFor="let s of doc()?.triggers || []" [value]="s.value">{{ s.label | t }}</option></select></label>
        <label>{{ 'Then' | t }}<select [(ngModel)]="rf.mode" data-rule-mode [disabled]="doc()?.app === 'core'">
          <option value="handoff">{{ 'Hand-off – it continues there' | t }}</option><option value="copy">{{ 'Copy – ZEO carries on too' | t }}</option></select></label>
      </div>
      <label class="zad-chk"><input type="checkbox" [(ngModel)]="rf.status_back"> {{ 'Read its status back (received, billed, paid …)' | t }}</label>
      <label class="zad-chk"><input type="checkbox" [(ngModel)]="rf.confirm"> {{ 'Confirm / post it there (not a draft)' | t }}</label>
      <div class="zad-muted" *ngIf="branches.length > 1" style="margin-top:6px">{{ 'Only these branches (none ticked: every branch)' | t }}</div>
      <div style="display:flex;flex-wrap:wrap;gap:4px 16px;margin:4px 0" *ngIf="branches.length > 1">
        <label class="zad-chk" *ngFor="let b of branches"><input type="checkbox" [checked]="rf.branches.includes(b.id)" (change)="tog(rf.branches, b.id)"> {{ b.name }}</label></div>
      <p class="zad-warn" *ngIf="rf.mode === 'handoff' && doc()?.handoff">{{ 'Hand-off: once it is sent, ZEO does not make the next steps of it (receipts, bills, deliveries …) – they are done in the other system and their status comes back to ZEO.' | t }}</p>
      <div class="zad-act"><button type="button" class="zad-btn primary" (click)="saveRule()" [disabled]="busy || !rf.doc || !rf.connection" data-rule-save>{{ 'Save' | t }}</button>
        <button type="button" class="zad-btn" *ngIf="rf.id" (click)="resetRule()">{{ 'Cancel' | t }}</button>
        <button type="button" class="zad-btn" *ngIf="rf.doc" (click)="preview(rf.doc)" data-rule-preview>{{ 'What is sent' | t }}</button></div>
      <div class="zc-doc" *ngIf="prev" data-preview>{{ prev | json }}</div></section>
    <section class="zad-card"><table class="zad-t"><tr><th>{{ 'ZEO document' | t }}</th><th>{{ 'When' | t }}</th><th>{{ 'Goes to' | t }}</th><th>{{ 'Then' | t }}</th><th>{{ 'Sent' | t }}</th><th></th></tr>
      <tr *ngFor="let r of rules" [attr.data-rule]="r.doc"><td><b>{{ r.doc_label | t }}</b><div class="zad-muted">{{ appOf(r.doc) | t }}</div></td><td>{{ r.trigger_label | t }}</td>
        <td>{{ r.connection_name }}</td><td>{{ (r.mode === 'handoff' ? 'Hand-off' : 'Copy') | t }}<div class="zad-muted">{{ r.status_back ? ('status back' | t) : '' }}{{ r.active ? '' : ' · ' + ('switched off' | t) }}</div></td>
        <td>{{ r.sent }}<span class="zad-bad" *ngIf="r.waiting"> · {{ r.waiting }} {{ 'waiting' | t }}</span></td>
        <td style="white-space:nowrap"><button type="button" class="zad-btn sm" (click)="editRule(r)">{{ 'Change' | t }}</button>
          <button type="button" class="zad-btn sm" (click)="backfill(r)" data-rule-backfill>{{ 'Send the earlier ones' | t }}</button>
          <button type="button" class="zad-btn sm danger" (click)="delRule(r)">{{ 'Delete' | t }}</button></td></tr>
      <tr *ngIf="!rules.length"><td colspan="6" class="zad-muted">{{ 'No rule yet – nothing is sent.' | t }}</td></tr></table>
      <div class="zad-act" *ngIf="rules.length"><span class="zad-muted">{{ 'Earlier documents from' | t }}</span><input type="date" [(ngModel)]="since" data-backfill-since></div></section>
  </ng-container>

  <!-- ------------------------------------------------------------ mapping -->
  <ng-container *ngIf="tab === 'map'">
    <section class="zad-card"><h3><mat-icon>compare_arrows</mat-icon>{{ 'ZEO and the other system' | t }}</h3>
      <p class="zad-muted">{{ 'Customers, suppliers and items are found in the other system (by number, tax number or name) or created there the first time, and remembered here. Taxes are matched by their rate; accounts by their code. Add a line when a record has another code there.' | t }}</p>
      <div class="zad-grid"><label>{{ 'Connection' | t }}<select [(ngModel)]="mf.connection" (ngModelChange)="loadMap()"><option *ngFor="let c of conns" [ngValue]="c.id">{{ c.name }}</option></select></label>
        <label>{{ 'Kind' | t }}<select [(ngModel)]="mf.kind" (ngModelChange)="loadMap()"><option value="">{{ 'All' | t }}</option><option *ngFor="let k of mapKinds" [value]="k.value">{{ k.label | t }}</option></select></label>
        <label>{{ 'ZEO number / code' | t }}<input [(ngModel)]="mf.zeo_ref" placeholder="BP-00012, VAT5, 1200" data-map-zeo></label>
        <label>{{ 'Id or code there' | t }}<input [(ngModel)]="mf.external_ref" data-map-ext></label></div>
      <div class="zad-act"><button type="button" class="zad-btn primary" (click)="addMap()" [disabled]="busy || !mf.connection || !mf.kind || !mf.zeo_ref || !mf.external_ref" data-map-add>{{ 'Add' | t }}</button>
        <input [(ngModel)]="mq" (keyup.enter)="loadMap()" [placeholder]="'Search' | t"></div></section>
    <section class="zad-card"><table class="zad-t"><tr><th>{{ 'Kind' | t }}</th><th>{{ 'In ZEO' | t }}</th><th>{{ 'There' | t }}</th><th>{{ 'How' | t }}</th><th></th></tr>
      <tr *ngFor="let m of maps" data-map-row><td>{{ m.kind_label | t }}</td><td>{{ m.zeo_label || m.zeo_ref }}<div class="zad-muted">{{ m.zeo_ref }}</div></td><td>{{ m.external_ref }}<div class="zad-muted">{{ m.external_label }}</div></td>
        <td>{{ (m.auto ? 'found / created' : 'by hand') | t }}<div class="zad-muted">{{ m.updated_at | date:'dd/MM/yyyy' }}</div></td>
        <td><button type="button" class="zad-btn sm danger" (click)="delMap(m)">{{ 'Remove' | t }}</button></td></tr>
      <tr *ngIf="!maps.length"><td colspan="5" class="zad-muted">{{ 'Nothing mapped yet.' | t }}</td></tr></table></section>
  </ng-container>

  <!-- ------------------------------------------------------------ outbox -->
  <ng-container *ngIf="tab === 'out'">
    <section class="zad-card"><div class="zad-grid">
      <label>{{ 'State' | t }}<select [(ngModel)]="of.state" (ngModelChange)="loadOut()" data-out-state><option value="">{{ 'All' | t }}</option><option *ngFor="let s of states" [value]="s.value">{{ s.label | t }}</option></select></label>
      <label>{{ 'Document' | t }}<select [(ngModel)]="of.doc" (ngModelChange)="loadOut()"><option value="">{{ 'All' | t }}</option><option *ngFor="let d of docs" [value]="d.key">{{ d.label | t }}</option></select></label>
      <label>{{ 'Number' | t }}<input [(ngModel)]="of.q" (keyup.enter)="loadOut()"></label></div>
      <div class="zad-act"><span class="zad-muted">{{ 'Send one now:' | t }}</span><select [(ngModel)]="sf.doc"><option value="">{{ 'Document…' | t }}</option><option *ngFor="let r of rules" [value]="r.doc">{{ r.doc_label | t }} → {{ r.connection_name }}</option></select>
        <input [(ngModel)]="sf.number" [placeholder]="'Number' | t" data-send-number><button type="button" class="zad-btn" (click)="sendOne()" [disabled]="busy || !sf.doc || !sf.number" data-send-one>{{ 'Send' | t }}</button></div></section>
    <section class="zad-card"><table class="zad-t"><tr><th>{{ 'Document' | t }}</th><th>{{ 'To / from' | t }}</th><th>{{ 'State' | t }}</th><th>{{ 'There' | t }}</th><th>{{ 'Status there' | t }}</th><th></th></tr>
      <ng-container *ngFor="let x of out"><tr [attr.data-link]="x.number"><td><b>{{ x.number }}</b><div class="zad-muted">{{ x.doc_label | t }}{{ x.direction === 'in' ? ' · ' + ('created by the other system' | t) : '' }}</div></td>
        <td>{{ x.connection }}<div class="zad-muted">{{ (x.mode === 'handoff' ? 'Hand-off' : 'Copy') | t }}</div></td>
        <td><span class="zad-pill" [class.ok]="x.state === 'sent' || x.state === 'received'" [class.warn]="x.state === 'queued' || x.state === 'failed'" [class.bad]="x.state === 'stopped'">{{ x.state_label | t }}</span>
          <div class="zad-muted" *ngIf="x.error">{{ x.error | slice:0:140 }}</div><div class="zad-muted" *ngIf="x.next_try">{{ 'next try' | t }} {{ x.next_try | date:'dd/MM HH:mm' }}</div></td>
        <td>{{ x.external_number || x.external_id }}<div class="zad-muted">{{ x.sent_at | date:'dd/MM/yyyy HH:mm' }}</div></td>
        <td><b *ngIf="x.ext_status">{{ x.ext_status.replace('_', ' ') | t }}</b><div class="zad-muted">{{ x.status_at | date:'dd/MM/yyyy HH:mm' }}</div></td>
        <td style="white-space:nowrap"><button type="button" class="zad-btn sm" (click)="openLink(x)">{{ 'Details' | t }}</button>
          <button type="button" class="zad-btn sm" *ngIf="x.direction === 'out' && ['failed', 'stopped', 'queued'].includes(x.state)" (click)="linkAct(x, 'send')" data-link-send>{{ 'Send again' | t }}</button>
          <button type="button" class="zad-btn sm" *ngIf="x.state === 'sent' && x.connection" (click)="linkAct(x, 'status')" data-link-status>{{ 'Read the status' | t }}</button>
          <button type="button" class="zad-btn sm danger" *ngIf="['failed', 'stopped', 'queued'].includes(x.state)" (click)="linkAct(x, 'cancel')">{{ 'Cancel' | t }}</button></td></tr>
        <tr *ngIf="det && det.id === x.id"><td colspan="6"><ul class="zc-log"><li *ngFor="let l of det.log">{{ l.at | date:'dd/MM/yyyy HH:mm:ss' }} – {{ l.text }}</li></ul>
          <div class="zc-doc" *ngIf="det.document">{{ det.document | json }}</div></td></tr></ng-container>
      <tr *ngIf="!out.length"><td colspan="6" class="zad-muted">{{ 'Nothing here.' | t }}</td></tr></table>
      <div class="zad-act" *ngIf="pages > 1"><button type="button" class="zad-btn sm" [disabled]="page <= 1" (click)="page = page - 1; loadOut()">‹</button><span class="zad-muted">{{ page }} / {{ pages }}</span>
        <button type="button" class="zad-btn sm" [disabled]="page >= pages" (click)="page = page + 1; loadOut()">›</button></div>
      <p class="zad-muted">{{ 'A document that could not be sent is tried again after 1, 5, 30 minutes, 2 and 6 hours; then it stops here until it is sent again. The status is read every few minutes as set on the connection.' | t }}</p></section>
  </ng-container>

  <!-- ------------------------------------------------------------ API for other software -->
  <ng-container *ngIf="tab === 'api'">
    <section class="zad-card" data-api-erp><h3><mat-icon>api</mat-icon>{{ 'Other software works with ZEO' | t }}</h3>
      <p class="zad-muted">{{ 'Make an API key with the scopes erp:read (and erp:write to create documents and send their status) in Settings › API keys and webhooks. Webhooks tell the other software at once when a ZEO document is created or changed – each delivery carries the document.' | t }}</p>
      <table class="zad-t"><tr><th>{{ 'Address' | t }}</th><th>{{ 'Method' | t }}</th><th>{{ 'Scope' | t }}</th><th></th></tr>
        <tr><td><code>/api/v1/erp/</code></td><td>GET</td><td><code>erp:read</code></td><td class="zad-muted">{{ 'the documents and their states' | t }}</td></tr>
        <tr><td><code>/api/v1/erp/&lt;doc&gt;/</code></td><td>GET</td><td><code>erp:read</code></td><td class="zad-muted">updated_since, status, number, after_id, page, page_size</td></tr>
        <tr><td><code>/api/v1/erp/&lt;doc&gt;/&lt;id&gt;/</code></td><td>GET</td><td><code>erp:read</code></td><td class="zad-muted">{{ 'one document, with where it was sent' | t }}</td></tr>
        <tr><td><code>/api/v1/erp/&lt;doc&gt;/</code></td><td>POST</td><td><code>erp:write</code></td><td class="zad-muted">{{ 'create: customer / supplier, item, purchase request, purchase order, sales quotation, work order – external_id makes it once only' | t }}</td></tr>
        <tr><td><code>/api/v1/erp/&lt;doc&gt;/&lt;id&gt;/status/</code></td><td>POST</td><td><code>erp:write</code></td><td class="zad-muted">{{ '{status, external_id, external_number} – received, billed, paid …' | t }}</td></tr></table>
      <p class="zad-muted" style="margin-top:8px">{{ 'Documents' | t }} (<code>&lt;doc&gt;</code>):</p>
      <div style="display:flex;flex-wrap:wrap;gap:4px 8px"><span class="zad-pill" *ngFor="let d of docs" [class.ok]="d.creatable"><code>{{ d.path }}</code> {{ d.label | t }}</span></div>
      <p class="zad-muted" style="margin-top:8px">{{ 'Example' | t }}:</p>
      <p class="zad-secret">curl -H "Authorization: Api-Key zeo_…" "{{ apiBase }}/api/v1/erp/purchase-order/?schema={{ schema }}&amp;status=approved"</p>
      <p class="zad-secret">curl -X POST -H "Authorization: Api-Key zeo_…" -H "Content-Type: application/json" -d '{{ '{' }}"status": "received", "external_number": "WH/IN/00012"{{ '}' }}' "{{ apiBase }}/api/v1/erp/purchase-order/12/status/?schema={{ schema }}"</p></section>
  </ng-container>
</div>`,
})
export class ZConnectComponent extends ZAdminBase implements OnInit {
  tab: 'conn' | 'rules' | 'map' | 'out' | 'api' = 'conn';
  conns: any[] = []; rules: any[] = []; docs: any[] = []; kinds: any[] = []; states: any[] = []; mapKinds: any[] = []; branches: any[] = []; totals: any = {};
  cf: any = this.blankConn(); rf: any = this.blankRule(); prev: any = null; since = '';
  maps: any[] = []; mf: any = { connection: null, kind: '', zeo_ref: '', external_ref: '' }; mq = '';
  out: any[] = []; of: any = { state: '', doc: '', q: '' }; page = 1; pages = 1; det: any = null; sf: any = { doc: '', number: '' };
  apiBase = this.rec.api; schema = (() => { try { return localStorage.getItem('selectedSchema') || ''; } catch { return ''; } })();
  constructor(http: HttpClient, rec: ZRecordService, cd: ChangeDetectorRef) { super(http, rec, cd); }
  async ngOnInit(): Promise<void> { await this.load(); }
  async load(): Promise<void> {
    try {
      const r = await this.get('/zeo-connect/api/overview/');
      Object.assign(this, { conns: r.connections, rules: r.rules, docs: r.docs, kinds: r.kinds, states: r.states, mapKinds: r.map_kinds, branches: r.branches, totals: r.totals || {} });
      if (!this.mf.connection && this.conns.length) { this.mf.connection = this.conns[0].id; }
    } catch (e: any) { this.say(e?.error?.detail || i18nT('Integrations could not be loaded.'), true); }
    this.cd.markForCheck();
  }
  problems(): number { return (this.totals.stopped || 0) + (this.totals.failed || 0); }
  f() { return FIELDS[this.cf.kind] || FIELDS['rest']; }
  blankConn(): any { return { kind: 'odoo', name: '', url: '', database: '', company_ref: '', username: '', secret: '', secret2: '', poll_minutes: 30, options: { api: 'json2' } }; }
  blankRule(): any { return { doc: '', connection: null, trigger: '', mode: 'handoff', status_back: true, confirm: true, branches: [] }; }
  resetConn(): void { this.cf = this.blankConn(); }
  resetRule(): void { this.rf = this.blankRule(); this.prev = null; }
  editConn(c: any): void { this.cf = { ...c, options: { ...(c.options || {}) }, secret: '', secret2: '' }; this.cd.markForCheck(); }
  editRule(r: any): void { this.rf = { ...r, branches: [...(r.branches || [])] }; this.prev = null; this.cd.markForCheck(); }
  tog(list: number[], v: number): void { const i = list.indexOf(v); if (i >= 0) { list.splice(i, 1); } else { list.push(v); } }
  doc(): any { return this.docs.find(d => d.key === this.rf.doc); }
  docChanged(): void { const d = this.doc(); this.rf.trigger = d?.default || '*'; if (d?.app === 'core') { this.rf.mode = 'copy'; } this.prev = null; }
  docGroups(): { app: string; docs: any[] }[] { const g: Record<string, any[]> = {}; for (const d of this.docs) { (g[d.app_label] ||= []).push(d); } return Object.keys(g).map(a => ({ app: a, docs: g[a] })); }
  appOf(key: string): string { return this.docs.find(d => d.key === key)?.app_label || ''; }
  takes(c: any, doc: string): boolean { const d = this.docs.find(x => x.key === doc); return !d || !c.supports || c.supports.includes(d.type); }
  async saveConn(): Promise<void> {
    const body = { ...this.cf }; if (!body.secret) { delete body.secret; } if (!body.secret2) { delete body.secret2; }
    if (await this.act(() => this.cf.id ? this.patch(`/zeo-connect/api/connections/${this.cf.id}/`, body) : this.post('/zeo-connect/api/connections/', body), i18nT('Saved.'))) { this.resetConn(); await this.load(); }
  }
  async test(c: any): Promise<void> {
    this.busy = true; this.cd.markForCheck();
    try { const r = await this.post(`/zeo-connect/api/connections/${c.id}/test/`); this.say(`${c.name}: ${r.detail}`, !r.ok); } catch (e: any) { this.say(e?.error?.detail || 'Error', true); }
    this.busy = false; await this.load();
  }
  async toggleConn(c: any): Promise<void> { if (await this.act(() => this.patch(`/zeo-connect/api/connections/${c.id}/`, { active: !c.active }))) { await this.load(); } }
  async delConn(c: any): Promise<void> { if (!(await zConfirm(i18nT('Delete the connection "{0}" with its rules and mapping?', [c.name])))) { return; } if (await this.act(() => this.del(`/zeo-connect/api/connections/${c.id}/`), i18nT('Deleted.'))) { await this.load(); } }
  async saveRule(): Promise<void> {
    if (await this.act(() => this.rf.id ? this.patch(`/zeo-connect/api/rules/${this.rf.id}/`, this.rf) : this.post('/zeo-connect/api/rules/', this.rf), i18nT('Saved.'))) { this.resetRule(); await this.load(); }
  }
  async delRule(r: any): Promise<void> { if (!(await zConfirm(i18nT('Delete the rule? Documents are no longer sent; those sent stay linked.')))) { return; } if (await this.act(() => this.del(`/zeo-connect/api/rules/${r.id}/`), i18nT('Deleted.'))) { await this.load(); } }
  async backfill(r: any): Promise<void> {
    if (!(await zConfirm(i18nT('Send the {0} documents already in this state{1}?', [r.doc_label, this.since ? ' ' + i18nT('from {0}', [this.since]) : ''])))) { return; }
    await this.act(async () => { const x = await this.post(`/zeo-connect/api/rules/${r.id}/backfill/`, { since: this.since }); this.say(i18nT('{0} queued.', [x.queued])); });
    await this.load();
  }
  async preview(doc: string): Promise<void> { try { this.prev = await this.get(`/zeo-connect/api/preview/?doc=${encodeURIComponent(doc)}`); } catch (e: any) { this.prev = null; this.say(e?.error?.detail || '', true); } this.cd.markForCheck(); }
  async loadMap(): Promise<void> {
    const q = new URLSearchParams(); if (this.mf.connection) { q.set('connection', this.mf.connection); } if (this.mf.kind) { q.set('kind', this.mf.kind); } if (this.mq) { q.set('q', this.mq); }
    try { this.maps = (await this.get(`/zeo-connect/api/mappings/?${q.toString()}`)).rows; } catch { this.maps = []; } this.cd.markForCheck();
  }
  async addMap(): Promise<void> { if (await this.act(() => this.post('/zeo-connect/api/mappings/', this.mf), i18nT('Added.'))) { this.mf.zeo_ref = ''; this.mf.external_ref = ''; await this.loadMap(); } }
  async delMap(m: any): Promise<void> { if (await this.act(() => this.del(`/zeo-connect/api/mappings/${m.id}/`))) { await this.loadMap(); } }
  async loadOut(): Promise<void> {
    const q = new URLSearchParams({ page: String(this.page) }); for (const k of ['state', 'doc', 'q']) { if (this.of[k]) { q.set(k, this.of[k]); } }
    try { const r = await this.get(`/zeo-connect/api/outbox/?${q.toString()}`); this.out = r.rows; this.pages = r.pages; this.page = r.page; } catch { this.out = []; } this.cd.markForCheck();
  }
  async openLink(x: any): Promise<void> { if (this.det?.id === x.id) { this.det = null; return; } try { this.det = await this.get(`/zeo-connect/api/outbox/${x.id}/`); } catch { this.det = null; } this.cd.markForCheck(); }
  async linkAct(x: any, a: string): Promise<void> {
    if (await this.act(async () => { const r = await this.post(`/zeo-connect/api/outbox/${x.id}/${a}/`); this.say(`${r.number}: ${i18nT(r.state_label)}${r.ext_status ? ' · ' + r.ext_status : ''}${r.error ? ' – ' + r.error : ''}`, !!r.error); })) { await this.loadOut(); await this.load(); }
  }
  async sendOne(): Promise<void> {
    const r = this.rules.find(x => x.doc === this.sf.doc); if (!r) { return; }
    if (await this.act(async () => { const x = await this.post('/zeo-connect/api/outbox/', { doc: r.doc, connection: r.connection, number: this.sf.number }); this.say(`${x.number}: ${i18nT(x.state_label)}`, x.state === 'stopped'); })) { this.sf.number = ''; await this.loadOut(); }
  }
}
