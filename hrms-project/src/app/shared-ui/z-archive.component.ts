// v1.105.7 Settings › Archive and delete – history in two steps: archive (reversible, with the ZIP: Excel + data + files), then delete for good
import { ChangeDetectorRef, Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { TPipe, ZDatePipe, i18nT } from './i18n.service';
import { ZRecordService } from './z-record.service';
import { ZAD_STYLES, ZAdminBase, downloadBlob } from './z-admin-pages.component';
import { zConfirm } from './z-confirm';

function bytes(n: number): string {
  if (!n) { return '0'; }
  const u = ['B', 'KB', 'MB', 'GB'];
  let i = 0; let v = n;
  while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${u[i]}`;
}

@Component({
  selector: 'z-archive',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, TPipe, ZDatePipe],
  encapsulation: ViewEncapsulation.None,
  styles: [ZAD_STYLES, `.zar-steps{display:flex;gap:12px;flex-wrap:wrap;margin:6px 0 12px}.zar-steps div{flex:1;min-width:220px;border:1px solid #e3e5ef;border-radius:10px;padding:10px 12px}
    .zar-grp{font-weight:600;margin:10px 0 4px;color:#3b3f5c}.zar-kind{display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px solid #f0f1f6}
    .zar-json{font-family:monospace;font-size:12px;white-space:pre-wrap;max-height:260px;overflow:auto;background:#f7f8fb;border-radius:8px;padding:8px}`],
  template: `
<div class="zad" data-archive>
  <h2>{{ 'Archive and delete' | t }}</h2>
  <div class="zar-steps">
    <div><b>1 · {{ 'Archive' | t }}</b><div class="zad-muted">{{ 'The records leave the live screens and are kept in the archive with a ZIP file (Excel, data and documents). Restore puts them back.' | t }}</div></div>
    <div><b>2 · {{ 'Delete' | t }}</b><div class="zad-muted">{{ 'After the waiting days, once the file is downloaded and a second administrator approves: removed for good; the tables are compacted at night.' | t }}</div></div>
  </div>
  <p class="zad-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</p>

  <section class="zad-card" *ngIf="o" data-arc-new>
    <h3><mat-icon>inventory</mat-icon>{{ 'Archive history' | t }}</h3>
    <ng-container *ngFor="let g of groups()">
      <div class="zar-grp">{{ g | t }}</div>
      <label class="zar-kind" *ngFor="let k of byGroup(g)" [attr.data-kind]="k.key">
        <input type="radio" name="kind" [value]="k.key" [(ngModel)]="kind" (change)="pick(k)">
        <div><b>{{ k.label | t }}</b><div class="zad-muted">{{ k.description | t }}</div>
          <div class="zad-muted">{{ 'Up to' | t }} {{ k.latest_cut | date:'dd/MM/yyyy' }} {{ lockText(k.lock) | t }}</div></div>
      </label>
    </ng-container>
    <div class="zad-act" style="margin-top:10px">
      <label>{{ 'Cut-off date' | t }} <input type="date" [(ngModel)]="cut" [max]="maxCut" data-arc-cut></label>
      <input [(ngModel)]="note" placeholder="{{ 'Note (optional)' | t }}" style="width:220px">
      <button type="button" class="zad-btn" (click)="preview()" [disabled]="busy || !kind || !cut" data-arc-preview>{{ 'Preview' | t }}</button>
      <button type="button" class="zad-btn primary" (click)="archive()" [disabled]="busy || !pv?.records" data-arc-go>{{ 'Archive' | t }}</button>
    </div>
    <div *ngIf="pv" class="zad-muted" data-arc-pv style="margin-top:6px">
      <b>{{ pv.records | number }}</b> {{ 'records' | t }} ({{ typesText() }}) · {{ pv.rows | number }} {{ 'rows with their lines, links and notes' | t }} · {{ pv.files }} {{ 'files' | t }}
      <span *ngIf="pv.amount"> · {{ 'amount' | t }} {{ pv.amount | number:'1.2-2' }}</span>
      <span *ngIf="pv.links_emptied"> · {{ pv.links_emptied }} {{ 'links on records that stay are emptied (put back by Restore)' | t }}</span>
      <div *ngIf="pv.skipped" class="zad-warn">{{ pv.skipped }} {{ 'left out because records that stay still use them' | t }}: <span *ngFor="let s of pv.skipped_sample">{{ s.record }} – {{ s.reason }}; </span></div>
      <div *ngIf="pv.more" class="zad-warn">{{ 'More than 20,000 records: archive again after this one.' | t }}</div>
    </div>
  </section>

  <section class="zad-card" *ngIf="o" data-arc-list>
    <h3><mat-icon>history</mat-icon>{{ 'Archives' | t }}</h3>
    <table class="zad-t"><tr><th>{{ 'Archive' | t }}</th><th>{{ 'What' | t }}</th><th>{{ 'Records' | t }}</th><th>{{ 'Status' | t }}</th><th>{{ 'File' | t }}</th><th></th></tr>
      <tr *ngFor="let b of o.batches" [attr.data-batch]="b.number">
        <td><b>{{ b.number }}</b><div class="zad-muted">{{ b.archived_at | date:'dd/MM/yyyy HH:mm' }} · {{ b.archived_by }}</div></td>
        <td>{{ b.label | t }}<div class="zad-muted" *ngIf="b.cut_off">{{ 'up to' | t }} {{ b.cut_off | date:'dd/MM/yyyy' }}</div></td>
        <td>{{ b.records | number }}<div class="zad-muted">{{ b.rows | number }} {{ 'rows' | t }} · {{ b.files }} {{ 'files' | t }}</div></td>
        <td>{{ b.status_label | t }}
          <div class="zad-muted" *ngIf="b.status === 'archived'">{{ 'delete from' | t }} {{ b.delete_from | date:'dd/MM/yyyy' }}{{ b.downloaded_at ? '' : ' · ' + ('download the file first' | t) }}</div>
          <div class="zad-muted" *ngIf="b.status === 'approved'">{{ 'approved by' | t }} {{ b.approved_by }}</div>
          <div class="zad-muted" *ngIf="b.compacted_at">{{ 'space given back' | t }}: {{ fmt(b.size_before - (b.size_after || 0)) }}</div></td>
        <td><button type="button" class="zad-btn sm" *ngIf="b.file" (click)="download(b)" [attr.data-dl]="b.number">{{ b.file }}</button><div class="zad-muted" *ngIf="b.file">{{ fmt(b.file_size) }}</div></td>
        <td class="zad-act">
          <button type="button" class="zad-btn sm" (click)="open(b)" *ngIf="b.status !== 'deleted' && b.status !== 'restored'" [attr.data-view]="b.number">{{ 'View' | t }}</button>
          <button type="button" class="zad-btn sm" (click)="act2(b, 'restore')" *ngIf="b.status === 'archived' || b.status === 'approved'" [attr.data-restore]="b.number">{{ 'Restore' | t }}</button>
          <button type="button" class="zad-btn sm" (click)="act2(b, 'approve')" *ngIf="b.status === 'archived'" [attr.data-approve]="b.number">{{ 'Approve the delete' | t }}</button>
          <ng-container *ngIf="b.status === 'approved'"><input [(ngModel)]="confirmName" placeholder="{{ 'Company name' | t }}" style="width:150px">
            <button type="button" class="zad-btn sm danger" (click)="act2(b, 'delete')" [attr.data-delete]="b.number">{{ 'Delete for good' | t }}</button></ng-container>
          <button type="button" class="zad-btn sm" (click)="act2(b, 'compact')" *ngIf="b.status === 'deleted' && !b.compacted_at">{{ 'Compact now' | t }}</button>
        </td></tr></table>
    <div class="zad-act" style="margin-top:8px"><label class="zad-btn sm">{{ 'Load an archive file (to view)' | t }}<input type="file" accept=".zip" hidden (change)="loadEv($event)"></label></div>
  </section>

  <section class="zad-card" *ngIf="view" data-arc-view>
    <h3><mat-icon>visibility</mat-icon>{{ view.batch.number }} · {{ view.batch.label | t }}</h3>
    <div class="zad-act"><select [(ngModel)]="vModel" (change)="reload()"><option value="">{{ 'The records chosen' | t }}</option><option *ngFor="let m of view.items.models" [value]="m">{{ m }}</option></select>
      <input [(ngModel)]="vq" (keyup.enter)="reload()" placeholder="{{ 'Search' | t }}"><span class="zad-muted">{{ view.items.total | number }} {{ 'rows' | t }}</span>
      <button type="button" class="zad-btn sm" (click)="view = null">{{ 'Close' | t }}</button></div>
    <table class="zad-t"><tr><th>{{ 'Table' | t }}</th><th>{{ 'Record' | t }}</th><th>{{ 'Date' | t }}</th><th></th></tr>
      <ng-container *ngFor="let r of view.items.rows"><tr><td>{{ r.model }}</td><td>{{ r.title }}</td><td>{{ r.date | date:'dd/MM/yyyy' }}</td>
        <td><button type="button" class="zad-btn sm" (click)="r._open = !r._open">{{ r._open ? ('Hide' | t) : ('Fields' | t) }}</button></td></tr>
        <tr *ngIf="r._open"><td colspan="4"><div class="zar-json">{{ r.data | json }}</div></td></tr></ng-container></table>
    <div class="zad-act"><button type="button" class="zad-btn sm" (click)="pg(-1)" [disabled]="vPage <= 1">‹</button><span class="zad-muted">{{ vPage }}</span>
      <button type="button" class="zad-btn sm" (click)="pg(1)" [disabled]="vPage * 50 >= view.items.total">›</button></div>
  </section>

  <section class="zad-card" *ngIf="o" data-arc-settings>
    <h3><mat-icon>lock_clock</mat-icon>{{ 'Locks and waits' | t }}</h3>
    <div class="zad-act">
      <label>{{ 'Keep financial records for (years)' | t }} <input type="number" min="5" [(ngModel)]="s.lock_years" style="width:70px"></label>
      <label>{{ 'Keep change history and punches for (days)' | t }} <input type="number" min="365" [(ngModel)]="s.audit_days" style="width:80px"></label>
      <label>{{ 'Days between archiving and deleting' | t }} <input type="number" min="7" [(ngModel)]="s.wait_days" style="width:70px"></label>
      <label class="zad-chk"><input type="checkbox" [(ngModel)]="s.compact_nightly"> {{ 'Compact the tables at night after a delete' | t }}</label>
      <button type="button" class="zad-btn" (click)="saveS()" [disabled]="busy">{{ 'Save' | t }}</button></div>
    <p class="zad-muted">{{ 'UAE: corporate tax records 7 years, VAT 5 years, real estate 15 years. Legal holds keep records out of every archive.' | t }}</p>
  </section>
</div>`,
})
export class ZArchiveComponent extends ZAdminBase implements OnInit {
  o: any = null; s: any = {}; kind = ''; cut = ''; maxCut = ''; note = ''; pv: any = null; confirmName = '';
  view: any = null; vModel = ''; vq = ''; vPage = 1;
  constructor(http: HttpClient, rec: ZRecordService, cd: ChangeDetectorRef) { super(http, rec, cd); }
  async ngOnInit(): Promise<void> { await this.load(); }
  fmt(n: number): string { return bytes(Math.max(n || 0, 0)); }
  async load(): Promise<void> { await this.act(async () => { this.o = await this.get('/zeo-admin/api/archive/'); this.s = { ...this.o.settings }; }); }
  groups(): string[] { return [...new Set<string>((this.o?.kinds || []).map((k: any) => k.group))]; }
  byGroup(g: string): any[] { return (this.o?.kinds || []).filter((k: any) => k.group === g); }
  lockText(l: string): string { return l === 'legal' ? '(the legal lock)' : l === 'audit' ? '(kept at least a year)' : l === 'noise' ? '(at least 7 days)' : ''; }
  pick(k: any): void { this.maxCut = k.latest_cut; this.cut = k.latest_cut; this.pv = null; }
  typesText(): string { return Object.entries(this.pv?.by_type || {}).map(([k, v]) => `${v} ${i18nT(k)}`).join(', '); }
  async preview(): Promise<void> { await this.act(async () => { this.pv = (await this.post('/zeo-admin/api/archive/', { action: 'preview', kind: this.kind, cut_off: this.cut })).preview; }); }
  async archive(): Promise<void> {
    if (!(await zConfirm(`${i18nT('Archive')} ${this.pv.records} ${i18nT('records')}? ${i18nT('They leave the live screens; Restore puts them back.')}`))) { return; }
    await this.act(async () => { const r = await this.post('/zeo-admin/api/archive/', { action: 'archive', kind: this.kind, cut_off: this.cut, note: this.note }); this.say(r.message); });
    this.pv = null; await this.load();
  }
  async download(b: any): Promise<void> { await this.act(() => downloadBlob(this.http, this.u(`/zeo-admin/api/archive/${b.id}/file/`), b.file)); await this.load(); }
  async act2(b: any, a: string): Promise<void> {
    const ask: any = { restore: 'Put every record of this archive back?', approve: 'Approve deleting this archive for good?', delete: 'Delete for good? The downloaded file will be the only copy.', compact: 'Compact the tables now? They are locked while it runs.' };
    if (!(await zConfirm(i18nT(ask[a])))) { return; }
    await this.act(async () => { const r = await this.post(`/zeo-admin/api/archive/${b.id}/${a}/`, { confirm: this.confirmName }); this.say(r.message); });
    this.confirmName = ''; await this.load();
  }
  async open(b: any): Promise<void> { this.vModel = ''; this.vq = ''; this.vPage = 1; this.view = { batch: b, items: { rows: [], models: [], total: 0 } }; await this.reload(); }
  async reload(): Promise<void> {
    const b = this.view.batch;
    await this.act(async () => { this.view = await this.get(`/zeo-admin/api/archive/${b.id}/?model=${encodeURIComponent(this.vModel)}&q=${encodeURIComponent(this.vq)}&page=${this.vPage}`); });
  }
  async pg(d: number): Promise<void> { this.vPage += d; await this.reload(); }
  async saveS(): Promise<void> { await this.act(async () => { this.o = await this.put('/zeo-admin/api/archive/', this.s); this.s = { ...this.o.settings }; }, i18nT('Saved.')); }
  async loadFile(f: File): Promise<void> {
    const fd = new FormData(); fd.append('file', f);
    await this.act(async () => { const r: any = await this.post('/zeo-admin/api/archive/load/', fd); this.say(r.message); });
    await this.load();
  }
  async loadEv(e: any): Promise<void> { const f = e?.target?.files?.[0]; if (f) { await this.loadFile(f); } }
}
