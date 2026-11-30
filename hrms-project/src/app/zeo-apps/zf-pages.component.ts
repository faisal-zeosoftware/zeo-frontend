/** v1.97.0 Manufacturing screens that are not a plain register: the shop floor (operators by PIN, the operations of a work centre with their
 *  steps) and the resource planning Gantt (people and equipment by resource, role or project). */
import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ZaApiService, ZaClient } from './za-api.service';

const MF = '/main-sidebar/zeo-manufacturing/';

function store(k: string, v?: string | null): string {
  try {
    if (v === undefined) return sessionStorage.getItem(k) || '';
    if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v);
  } catch { /* private window: nothing kept */ }
  return v || '';
}

@Component({
  selector: 'app-zf-floor',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  styles: [`
    .zf { --ink:#1d2433; --soft:#5d6579; --line:#e2e5ee; --bg:#f4f6fa; --go:#16794c; --go-bg:#e8f6ee; --stop:#b42318; --stop-bg:#fdeceb; --hold:#8a5a00; --hold-bg:#fff4dc;
          --acc:#2f4fb8; --acc-bg:#ecf0fd; color:var(--ink); }
    .zf-top { display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; margin-bottom:14px; }
    .zf-top h1 { font-size:22px; margin:0; }
    .zf-who { display:flex; gap:10px; align-items:center; font-size:15px; }
    .zf-who b { font-size:16px; }
    .zf-btn { border:1px solid var(--line); background:#fff; border-radius:10px; min-height:48px; padding:0 18px; font-size:16px; font-weight:600; cursor:pointer; color:var(--ink); }
    .zf-btn:focus-visible, .zf-tile:focus-visible, .zf-key:focus-visible { outline:3px solid var(--acc); outline-offset:2px; }
    .zf-btn.go { background:var(--go); border-color:var(--go); color:#fff; }
    .zf-btn.stop { background:var(--stop); border-color:var(--stop); color:#fff; }
    .zf-btn.acc { background:var(--acc); border-color:var(--acc); color:#fff; }
    .zf-btn[disabled] { opacity:.45; cursor:not-allowed; }
    .zf-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:12px; }
    .zf-tile { text-align:left; border:1px solid var(--line); border-radius:14px; background:#fff; padding:16px; cursor:pointer; min-height:96px; font:inherit; color:inherit; }
    .zf-tile:hover { border-color:var(--acc); }
    .zf-tile .big { font-size:18px; font-weight:700; display:block; }
    .zf-tile .sub { color:var(--soft); font-size:14px; display:block; margin-top:4px; }
    .zf-tile.run { border-left:6px solid var(--go); }
    .zf-tile.wait { border-left:6px solid var(--hold); }
    .zf-tag { display:inline-block; border-radius:999px; padding:3px 10px; font-size:13px; font-weight:600; margin-top:8px; }
    .zf-tag.run { background:var(--go-bg); color:var(--go); } .zf-tag.wait { background:var(--hold-bg); color:var(--hold); } .zf-tag.bad { background:var(--stop-bg); color:var(--stop); }
    .zf-pin { max-width:360px; }
    .zf-dots { font-size:30px; letter-spacing:10px; text-align:center; min-height:44px; }
    .zf-keys { display:grid; grid-template-columns:repeat(3, 1fr); gap:10px; margin-top:10px; }
    .zf-key { min-height:64px; font-size:24px; font-weight:700; border-radius:12px; border:1px solid var(--line); background:#fff; cursor:pointer; color:var(--ink); }
    .zf-op { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1.3fr) minmax(260px, .8fr); gap:14px; align-items:start; }
    @media (max-width: 1100px) { .zf-op { grid-template-columns:1fr; } }
    .zf-panel { background:#fff; border:1px solid var(--line); border-radius:14px; padding:16px; }
    .zf-panel h2 { font-size:15px; margin:0 0 10px; color:var(--soft); font-weight:700; }
    .zf-instr { white-space:pre-wrap; font-size:15px; line-height:1.55; }
    .zf-step { border-top:1px solid var(--line); padding:12px 0; }
    .zf-step:first-of-type { border-top:0; }
    .zf-step .t { font-weight:700; font-size:16px; }
    .zf-step .d { color:var(--soft); font-size:14px; white-space:pre-wrap; margin:4px 0 8px; }
    .zf-step .row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; }
    .zf-step input[type=number], .zf-step input[type=text], .zf-fin input { min-height:48px; font-size:17px; border:1px solid var(--line); border-radius:10px; padding:0 12px; width:180px; }
    .zf-res { font-weight:700; } .zf-res.ok { color:var(--go); } .zf-res.bad { color:var(--stop); }
    .zf-clock { font-size:44px; font-weight:800; font-variant-numeric:tabular-nums; text-align:center; margin:6px 0 12px; }
    .zf-acts { display:grid; gap:10px; }
    .zf-fin label { display:block; font-size:14px; color:var(--soft); margin-top:8px; }
    .zf-fin textarea { width:100%; min-height:70px; font-size:15px; border:1px solid var(--line); border-radius:10px; padding:8px; }
    .zf-list { font-size:14px; } .zf-list td { padding:5px 4px; border-bottom:1px solid var(--line); } .zf-list td.n { text-align:right; font-variant-numeric:tabular-nums; }
    .zf-msg { border-radius:10px; padding:12px 14px; font-size:15px; margin-bottom:12px; }
    .zf-msg.ok { background:var(--go-bg); color:var(--go); } .zf-msg.err { background:var(--stop-bg); color:var(--stop); }
    .zf-block { background:var(--hold-bg); color:var(--hold); border-radius:10px; padding:10px 12px; font-size:14px; margin-bottom:10px; }
  `],
  template: `
<div class="container"><div class="comapny_section zf">
  <div class="zf-top">
    <div><h1>Shop floor<span *ngIf="wcName"> · {{ wcName }}</span></h1></div>
    <div class="zf-who">
      <ng-container *ngIf="me"><span>Signed in: <b>{{ me.name }}</b></span><button type="button" class="zf-btn" (click)="signOut()" data-zf-out>Sign out</button></ng-container>
      <button type="button" class="zf-btn" *ngIf="wc" (click)="back()" data-zf-back>{{ op ? 'Back to the work' : 'Other work centre' }}</button>
    </div>
  </div>
  <div class="zf-msg err" *ngIf="err" role="alert">{{ err }}</div>
  <div class="zf-msg ok" *ngIf="ok" role="status">{{ ok }}</div>

  <!-- 1 the work centre -->
  <ng-container *ngIf="!wc">
    <p class="ex-desc">Choose the work centre of this screen.</p>
    <div class="zf-grid">
      <button type="button" class="zf-tile" *ngFor="let w of home?.work_centres" (click)="pickWc(w)" [attr.data-zf-wc]="w.code">
        <span class="big">{{ w.name }}</span><span class="sub">{{ w.code }} · {{ w.open }} operation(s) to do</span></button>
    </div>
    <p *ngIf="home && !home.work_centres.length" class="ex-desc">No work centre yet – add them in Manufacturing › Work centres.</p>
  </ng-container>

  <!-- 2 sign in with the PIN -->
  <ng-container *ngIf="wc && !me">
    <div class="zf-panel zf-pin" *ngIf="!who">
      <h2>Who are you?</h2>
      <div class="zf-grid" style="grid-template-columns:1fr">
        <button type="button" class="zf-tile" *ngFor="let o of home?.operators" (click)="who = o; pin = ''" [disabled]="o.locked || !o.has_pin" [attr.data-zf-op]="o.id">
          <span class="big">{{ o.name }}</span><span class="sub" *ngIf="o.locked">Locked – ask the production manager</span>
          <span class="sub" *ngIf="!o.locked && !o.has_pin">No PIN yet</span></button>
      </div>
      <p *ngIf="home && !home.operators.length" class="ex-desc">No shop floor operators yet – add them in Manufacturing › Shop floor operators and set their PIN.</p>
    </div>
    <div class="zf-panel zf-pin" *ngIf="who">
      <h2>{{ who.name }} – your PIN</h2>
      <div class="zf-dots" aria-live="polite">{{ dots() }}</div>
      <div class="zf-keys">
        <button type="button" class="zf-key" *ngFor="let k of keys" (click)="key(k)" [attr.aria-label]="k === '⌫' ? 'Delete' : k">{{ k }}</button>
      </div>
      <div class="zf-acts" style="margin-top:12px">
        <button type="button" class="zf-btn acc" (click)="signIn()" [disabled]="pin.length < 4" data-zf-signin>Sign in</button>
        <button type="button" class="zf-btn" (click)="who = null">Someone else</button>
      </div>
    </div>
  </ng-container>

  <!-- 3 the work of the work centre -->
  <ng-container *ngIf="wc && me && !op">
    <div class="zf-grid">
      <button type="button" class="zf-tile" *ngFor="let q of queue" (click)="open(q.id)" [class.run]="q.running" [class.wait]="q.waiting && !q.running" [attr.data-zf-q]="q.id">
        <span class="big">{{ q.order }} · {{ q.seq }} {{ q.name }}</span>
        <span class="sub">{{ q.item }} – {{ q.done_qty }} of {{ q.qty }} made</span>
        <span class="sub">{{ q.planned_min | number:'1.0-0' }} min planned<span *ngIf="q.due"> · due {{ q.due | date:'dd/MM' }}</span></span>
        <span class="zf-tag run" *ngIf="q.running">Running – {{ q.running.operator }}</span>
        <span class="zf-tag wait" *ngIf="q.waiting && !q.running">Waits for the step before</span></button>
    </div>
    <p *ngIf="!queue.length" class="ex-desc">Nothing to do at this work centre – the released production orders with operations here show up.</p>
    <div style="margin-top:12px"><button type="button" class="zf-btn" (click)="loadQueue()">Refresh</button></div>
  </ng-container>

  <!-- 4 one operation -->
  <ng-container *ngIf="op">
    <div class="zf-block" *ngIf="op.blocked_by.length">Quality check(s) to pass before this operation is finished: {{ op.blocked_by.join(', ') }}.</div>
    <div class="zf-op">
      <div class="zf-panel">
        <h2>{{ op.order }} · {{ op.item }}</h2>
        <p style="font-size:18px;font-weight:700;margin:0 0 6px">{{ op.seq }} {{ op.name }}</p>
        <p class="ex-desc" style="margin:0 0 10px">{{ op.done_qty }} of {{ op.qty }} made<span *ngIf="op.scrap_qty"> · {{ op.scrap_qty }} scrapped</span> · {{ op.planned_min | number:'1.0-0' }} min planned</p>
        <h2>Instructions</h2>
        <div class="zf-instr" *ngIf="op.instructions">{{ op.instructions }}</div>
        <p class="ex-desc" *ngIf="!op.instructions">No instructions on the operation.</p>
        <div *ngFor="let f of op.files" style="margin-top:6px"><button type="button" class="zf-btn" (click)="file(f)">{{ f.name }}</button></div>
        <h2 style="margin-top:14px">Components</h2>
        <table class="zf-list" style="width:100%"><tr *ngFor="let c of op.components"><td>{{ c.item }}</td><td class="n">{{ c.issued }} / {{ c.planned }}</td></tr></table>
      </div>

      <div class="zf-panel" data-zf-steps>
        <h2>Steps</h2>
        <p class="ex-desc" *ngIf="!op.steps.length">No steps – start, do the work, finish.</p>
        <div class="zf-step" *ngFor="let s of op.steps" [attr.data-zf-step]="s.id">
          <div class="t">{{ s.seq }} {{ s.title }} <span *ngIf="!s.required" class="ex-desc">(optional)</span></div>
          <div class="d" *ngIf="s.text">{{ s.text }}</div>
          <div class="d" *ngIf="s.kind === 'measure'">Between {{ s.min ?? '–' }} and {{ s.max ?? '–' }} {{ s.unit }}</div>
          <div class="d" *ngIf="s.kind === 'lot' && s.component">Lot / serial of {{ s.component }}</div>
          <div class="row" *ngIf="!s.result || !s.result.ok || s.kind === 'photo'">
            <ng-container [ngSwitch]="s.kind">
              <button *ngSwitchCase="'instruction'" type="button" class="zf-btn go" (click)="step(s, {})" [disabled]="!running()">Done</button>
              <ng-container *ngSwitchCase="'check'">
                <button type="button" class="zf-btn go" (click)="step(s, { ok: true })" [disabled]="!running()">Pass</button>
                <button type="button" class="zf-btn stop" (click)="step(s, { ok: false })" [disabled]="!running()">Fail</button></ng-container>
              <ng-container *ngSwitchCase="'measure'">
                <input type="number" inputmode="decimal" [(ngModel)]="vals[s.id]" [attr.aria-label]="s.title" [disabled]="!running()">
                <button type="button" class="zf-btn go" (click)="step(s, { value: vals[s.id] })" [disabled]="!running() || vals[s.id] === undefined || vals[s.id] === null">Save</button></ng-container>
              <ng-container *ngSwitchCase="'photo'">
                <button type="button" class="zf-btn go" *ngIf="!s.result" (click)="step(s, {})" [disabled]="!running()">Start the photo step</button>
                <label class="zf-btn" *ngIf="s.result" style="display:inline-flex;align-items:center">Take / add a photo
                  <input type="file" accept="image/*" capture="environment" (change)="photo(s, $event)" style="display:none"></label></ng-container>
              <ng-container *ngSwitchDefault>
                <input type="text" [(ngModel)]="vals[s.id]" [attr.aria-label]="s.title" [disabled]="!running()">
                <button type="button" class="zf-btn go" (click)="step(s, { text: vals[s.id] })" [disabled]="!running() || !vals[s.id]">Save</button></ng-container>
            </ng-container>
          </div>
          <div *ngIf="s.result" class="zf-res" [class.ok]="s.result.ok && (s.kind !== 'photo' || s.result.photos)" [class.bad]="!s.result.ok">
            {{ s.result.ok ? (s.kind === 'photo' ? (s.result.photos ? s.result.photos + ' photo(s) – done' : 'Add the photo') : 'Done') : 'Failed – a quality alert is raised; do it again when fixed' }}
            <span *ngIf="s.result.value !== null"> · {{ s.result.value }} {{ s.unit }}</span><span *ngIf="s.result.text"> · {{ s.result.text }}</span></div>
        </div>
      </div>

      <div class="zf-panel">
        <h2>Time</h2>
        <div class="zf-clock" aria-live="off">{{ clock }}</div>
        <p class="ex-desc" style="text-align:center" *ngIf="op.running && !op.running.mine">Running – {{ op.running.operator }}</p>
        <div class="zf-acts" *ngIf="!fin">
          <button type="button" class="zf-btn go" *ngIf="!op.running" (click)="act('start')" data-zf-start>Start</button>
          <ng-container *ngIf="running()">
            <button type="button" class="zf-btn" (click)="fin = 'pause'" data-zf-pause>Pause</button>
            <button type="button" class="zf-btn acc" (click)="openFinish()" data-zf-finish>Finish</button></ng-container>
          <button type="button" class="zf-btn stop" (click)="alerting = !alerting" data-zf-alert>Quality problem</button>
        </div>
        <div class="zf-fin" *ngIf="fin">
          <label>Good units<input type="number" inputmode="decimal" [(ngModel)]="f.good"></label>
          <label>Rejected units<input type="number" inputmode="decimal" [(ngModel)]="f.reject"></label>
          <label>Stopped (minutes)<input type="number" inputmode="decimal" [(ngModel)]="f.down"></label>
          <ng-container *ngIf="fin === 'finish' && op.last">
            <label>Made – into stock<input type="number" inputmode="decimal" [(ngModel)]="f.produce" data-zf-produce></label>
            <label>Scrapped<input type="number" inputmode="decimal" [(ngModel)]="f.scrap"></label>
            <label *ngIf="op.tracking === 'lot'">Lot made<input type="text" [(ngModel)]="f.lot" data-zf-lot></label>
            <label *ngIf="op.tracking === 'serial'">Serial numbers (one per line)<textarea [(ngModel)]="f.serials"></textarea></label>
          </ng-container>
          <p class="ex-desc" *ngIf="fin === 'finish' && op.missing.length">Steps to do first: {{ op.missing.join('; ') }}</p>
          <div class="zf-acts" style="margin-top:10px">
            <button type="button" class="zf-btn acc" (click)="act(fin)" data-zf-confirm>{{ fin === 'finish' ? 'Finish the operation' : 'Pause' }}</button>
            <button type="button" class="zf-btn" (click)="fin = ''">Cancel</button></div>
        </div>
        <div class="zf-fin" *ngIf="alerting">
          <label>What is wrong<input type="text" [(ngModel)]="alertTitle" style="width:100%" data-zf-alert-title></label>
          <label>Details<textarea [(ngModel)]="alertText"></textarea></label>
          <div class="zf-acts" style="margin-top:10px"><button type="button" class="zf-btn stop" (click)="alert()" [disabled]="!alertTitle">Raise the quality alert</button></div>
        </div>
        <ng-container *ngIf="op.inspections.length">
          <h2 style="margin-top:14px">Quality checks</h2>
          <table class="zf-list" style="width:100%"><tr *ngFor="let i of op.inspections"><td>{{ i.number }} {{ i.plan }}</td>
            <td><span class="zf-tag" [class.run]="i.result === 'pass'" [class.bad]="i.result === 'fail'" [class.wait]="i.result === 'open'">{{ i.result === 'open' ? 'To check' : i.result === 'pass' ? 'Passed' : 'Failed' }}</span></td></tr></table>
        </ng-container>
      </div>
    </div>
  </ng-container>
</div></div>`,
})
export class ZfFloorComponent implements OnInit, OnDestroy {
  api!: ZaClient;
  home: any = null; wc: number | null = null; wcName = ''; queue: any[] = []; op: any = null;
  me: any = null; who: any = null; pin = ''; token = '';
  keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];
  vals: Record<number, any> = {}; f: any = {}; fin = ''; alerting = false; alertTitle = ''; alertText = '';
  err = ''; ok = ''; clock = '00:00:00'; private tick: any = null; private idle: any = null;
  constructor(private za: ZaApiService) {}

  async ngOnInit(): Promise<void> {
    this.api = this.za.for('zeo-manufacturing');
    this.token = store('zf_token');
    try { this.me = JSON.parse(store('zf_me') || 'null'); } catch { this.me = null; }
    if (!this.token) this.me = null;
    try { this.home = await this.api.get('floor/'); } catch (e) { this.err = ZaApiService.error(e); return; }
    const w = Number(store('zf_wc') || 0);
    const hit = (this.home.work_centres || []).find((x: any) => x.id === w);
    if (hit) this.pickWc(hit);
    this.tick = setInterval(() => this.tock(), 1000);
  }
  ngOnDestroy(): void { clearInterval(this.tick); clearTimeout(this.idle); }

  private flash(ok: string, err = ''): void { this.ok = ok; this.err = err; }
  pickWc(w: any): void { this.wc = w.id; this.wcName = w.name; store('zf_wc', String(w.id)); if (this.me) this.loadQueue(); }
  back(): void { if (this.op) { this.op = null; this.fin = ''; this.alerting = false; this.loadQueue(); } else { this.wc = null; this.wcName = ''; store('zf_wc', null); } }
  dots(): string { return '●'.repeat(this.pin.length) || ' '; }
  key(k: string): void {
    if (k === '⌫') { this.pin = this.pin.slice(0, -1); return; }
    if (k === 'OK') { this.signIn(); return; }
    if (this.pin.length < 8) this.pin += k;
  }
  async signIn(): Promise<void> {
    if (!this.who || this.pin.length < 4) return;
    try {
      const r: any = await this.api.post('floor/sign-in/', { operator: this.who.id, pin: this.pin });
      this.token = r.token; this.me = r.operator; store('zf_token', r.token); store('zf_me', JSON.stringify(r.operator));
      this.pin = ''; this.who = null; this.flash(''); this.loadQueue(); this.touch();
    } catch (e) { this.pin = ''; this.flash('', ZaApiService.error(e)); }
  }
  signOut(): void { this.me = null; this.token = ''; this.op = null; store('zf_token', null); store('zf_me', null); this.flash('Signed out.'); }
  private touch(): void { clearTimeout(this.idle); this.idle = setTimeout(() => { if (this.me && !this.running()) this.signOut(); }, 15 * 60 * 1000); }

  async loadQueue(): Promise<void> {
    if (!this.wc) return;
    try { const r: any = await this.api.get('floor/queue/', { work_centre: this.wc }); this.queue = r.operations; this.wcName = r.work_centre; }
    catch (e) { this.flash('', ZaApiService.error(e)); }
  }
  async open(id: number): Promise<void> {
    try { this.op = await this.api.get(`floor/op/${id}/`, { op_token: this.token }); this.vals = {}; this.fin = ''; this.alerting = false; this.flash(''); this.touch(); }
    catch (e) { this.flash('', ZaApiService.error(e)); }
  }
  running(): boolean { return !!(this.op && this.op.running && this.op.running.mine); }
  private tock(): void {
    if (!this.op || !this.op.running) { this.clock = '00:00:00'; return; }
    const s = Math.max(0, Math.floor((Date.now() - new Date(this.op.running.since).getTime()) / 1000));
    const p = (x: number) => String(x).padStart(2, '0');
    this.clock = `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  }
  openFinish(): void { this.fin = 'finish'; this.f = { good: '', reject: '', down: '', produce: '', scrap: '', lot: this.op.lot_manual ? '' : this.op.lot, serials: '' }; }

  async act(what: string): Promise<void> {
    if (!this.op) return;
    try {
      const body: any = { do: what, op_token: this.token };
      if (what !== 'start') Object.assign(body, this.f);
      const r: any = await this.api.post(`floor/op/${this.op.id}/`, body);
      this.op = r.detail; this.fin = ''; this.f = {}; this.flash(r.message); this.touch();
      if (what === 'finish') { this.op = null; this.loadQueue(); }
    } catch (e) { this.flash('', ZaApiService.error(e)); }
  }
  async step(s: any, extra: any): Promise<void> {
    try {
      const r: any = await this.api.post(`floor/op/${this.op.id}/`, { do: 'step', step: s.id, op_token: this.token, ...extra });
      this.op = r.detail; this.flash(r.message, r.ok ? '' : r.message); if (!r.ok) this.ok = ''; this.touch();
    } catch (e) { this.flash('', ZaApiService.error(e)); }
  }
  async photo(s: any, ev: any): Promise<void> {
    const file: File | undefined = ev.target.files?.[0];
    if (!file || !s.result) return;
    const fd = new FormData(); fd.append('file', file); fd.append('op_token', this.token);
    try { const r: any = await this.api.post(`floor/photo/${s.result.id}/`, fd); this.op = r.detail; this.flash(r.message); }
    catch (e) { this.flash('', ZaApiService.error(e)); }
    ev.target.value = '';
  }
  async alert(): Promise<void> {
    try {
      const r: any = await this.api.post(`floor/op/${this.op.id}/`, { do: 'alert', op_token: this.token, title: this.alertTitle, text: this.alertText });
      this.op = r.detail; this.alerting = false; this.alertTitle = ''; this.alertText = ''; this.flash(r.message);
    } catch (e) { this.flash('', ZaApiService.error(e)); }
  }
  async file(f: any): Promise<void> {
    try { const b = await this.api.blob(`files/${f.id}/`); window.open(URL.createObjectURL(b), '_blank'); } catch (e) { this.flash('', ZaApiService.error(e)); }
  }
}


@Component({
  selector: 'app-zf-planning',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styleUrls: ['../expense/expense.css', './za.css'],
  styles: [`
    .zg { --line:#e2e5ee; --soft:#5d6579; --wk:#f7f8fb; }
    .zg-bar { display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin:10px 0 14px; }
    .zg-bar select, .zg-bar input { min-height:38px; border:1px solid var(--line); border-radius:8px; padding:0 10px; font-size:14px; }
    .zg-wrap { overflow-x:auto; border:1px solid var(--line); border-radius:12px; background:#fff; }
    .zg-t { min-width:900px; }
    .zg-row { display:grid; grid-template-columns:200px 1fr; border-top:1px solid var(--line); min-height:46px; }
    .zg-row:first-child { border-top:0; }
    .zg-name { padding:10px 12px; font-size:13.5px; font-weight:600; border-right:1px solid var(--line); background:#fff; position:sticky; left:0; z-index:2; }
    .zg-name small { display:block; color:var(--soft); font-weight:400; }
    .zg-lane { position:relative; }
    .zg-days { display:grid; }
    .zg-day { border-left:1px solid var(--line); font-size:12px; color:var(--soft); padding:6px 4px; text-align:center; }
    .zg-day.we { background:var(--wk); }
    .zg-grid { position:absolute; inset:0; display:grid; pointer-events:none; }
    .zg-grid span { border-left:1px solid #f0f1f5; } .zg-grid span.we { background:var(--wk); }
    .zg-b { position:absolute; top:7px; height:32px; border-radius:7px; color:#fff; font-size:12px; line-height:32px; padding:0 6px; overflow:hidden; white-space:nowrap;
            text-overflow:ellipsis; cursor:pointer; border:2px solid rgba(255,255,255,.9); box-sizing:border-box; }
    .zg-b.draft { background-image:repeating-linear-gradient(45deg, rgba(255,255,255,.18) 0 6px, transparent 6px 12px); }
    .zg-b.open { color:#1d2433; background:#fff !important; border:2px dashed #94a3b8; }
    .zg-b:focus-visible { outline:3px solid #2f4fb8; }
    .zg-pop { border:1px solid var(--line); border-radius:12px; padding:12px 14px; background:#fff; margin-top:12px; max-width:560px; }
    .zg-key { display:flex; gap:14px; flex-wrap:wrap; font-size:12.5px; color:var(--soft); margin-top:10px; }
    .zg-key i { display:inline-block; width:22px; height:12px; border-radius:3px; vertical-align:middle; margin-right:5px; }
  `],
  template: `
<div class="container"><div class="comapny_section zg">
  <div class="header_section"><div class="ex-head"><div><h1 class="page-title">Resource planning</h1>
    <p class="ex-desc">Who works when and on what – shifts from sales orders, project needs and production, by employee, role or project.</p></div></div></div>
  <div class="zg-bar">
    <button type="button" class="ex-btn" (click)="move(-7)" aria-label="Week before">‹</button>
    <input type="date" [(ngModel)]="from" (change)="load()" aria-label="From">
    <button type="button" class="ex-btn" (click)="move(7)" aria-label="Week after">›</button>
    <select [(ngModel)]="days" (change)="load()" aria-label="Days shown"><option [ngValue]="7">1 week</option><option [ngValue]="14">2 weeks</option><option [ngValue]="28">4 weeks</option></select>
    <select [(ngModel)]="group" (change)="load()" aria-label="Group by" data-zg-group><option value="resource">By employee / equipment</option><option value="role">By role</option><option value="project">By project / order</option></select>
    <ng-container *ngIf="data?.can_plan">
      <button type="button" class="ex-btn" (click)="post('assign')" data-zg-assign>Assign the open shifts</button>
      <button type="button" class="ex-btn" (click)="post('copy_week')">Copy the first week to the next</button>
      <button type="button" class="ex-btn primary" (click)="post('publish')" data-zg-publish>Publish</button>
      <a class="ex-btn" [routerLink]="mf + 'r/slot'">Shifts list</a>
    </ng-container>
  </div>
  <p class="hs-note err" *ngIf="err">{{ err }}</p><p class="hs-note ok" *ngIf="ok">{{ ok }}</p>
  <div class="zg-wrap" *ngIf="data">
    <div class="zg-t">
      <div class="zg-row" style="min-height:0"><div class="zg-name">{{ group === 'resource' ? 'Resource' : group === 'role' ? 'Role' : 'Project / order' }}</div>
        <div class="zg-days" [style.grid-template-columns]="'repeat(' + cols.length + ', 1fr)'">
          <div class="zg-day" *ngFor="let c of cols" [class.we]="c.we">{{ c.label }}</div></div></div>
      <div class="zg-row" *ngFor="let r of data.rows" [attr.data-zg-row]="r.key">
        <div class="zg-name">{{ r.name }}<small>{{ r.hours | number:'1.0-1' }} h</small></div>
        <div class="zg-lane">
          <div class="zg-grid" [style.grid-template-columns]="'repeat(' + cols.length + ', 1fr)'"><span *ngFor="let c of cols" [class.we]="c.we"></span></div>
          <div class="zg-b" *ngFor="let b of r.bars" tabindex="0" role="button" (click)="pick(b)" (keyup.enter)="pick(b)" [class.open]="b.open" [class.draft]="b.status === 'draft'"
               [style.left.%]="left(b)" [style.width.%]="width(b)" [style.background]="b.colour" [title]="tip(b)" [attr.data-zg-bar]="b.id">{{ b.label || b.role }}</div>
        </div>
      </div>
      <div class="zg-row" *ngIf="!data.rows.length"><div class="zg-name">–</div><div class="ex-desc" style="padding:12px">No shifts in these dates. Add roles and resources,
        then shifts (Resource planning › Shifts) – or they come from sales orders of services, project needs and production orders.</div></div>
    </div>
  </div>
  <div class="zg-key"><span><i style="background:#3b82f6"></i>Published (colour of the role)</span>
    <span><i style="background:#3b82f6;background-image:repeating-linear-gradient(45deg, rgba(255,255,255,.35) 0 4px, transparent 4px 8px)"></i>Draft</span>
    <span><i style="border:2px dashed #94a3b8;background:#fff"></i>Open – no one yet</span></div>
  <div class="zg-pop" *ngIf="sel">
    <b>{{ sel.label || sel.role }}</b>
    <p class="ex-desc" style="margin:4px 0 8px">{{ sel.start | date:'EEE dd/MM HH:mm' }} – {{ sel.end | date:'HH:mm' }} · {{ sel.hours }} h · {{ sel.role }} · {{ sel.status === 'draft' ? 'Draft' : 'Published' }}</p>
    <div class="ex-form" *ngIf="data?.can_plan">
      <label>Give it to<select [(ngModel)]="to" data-zg-to><option [ngValue]="null">No one (open)</option><option *ngFor="let x of data.resources" [ngValue]="x.id">{{ x.name }}</option></select></label></div>
    <div class="hs-acts" style="margin-top:8px">
      <button type="button" class="ex-btn primary" *ngIf="data?.can_plan" (click)="give()" data-zg-give>Save</button>
      <a class="ex-btn" [routerLink]="mf + 'r/slot/' + sel.id">Open the shift</a>
      <button type="button" class="ex-btn" (click)="sel = null">Close</button></div>
  </div>
</div></div>`,
})
export class ZfPlanningComponent implements OnInit {
  api!: ZaClient; mf = MF;
  data: any = null; from = ''; days = 14; group = 'resource'; cols: any[] = []; sel: any = null; to: number | null = null; err = ''; ok = '';
  constructor(private za: ZaApiService) {}
  async ngOnInit(): Promise<void> {
    this.api = this.za.for('zeo-manufacturing');
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    this.from = this.iso(d);
    await this.load();
  }
  private iso(d: Date): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  private start(): Date { const [y, m, dd] = this.from.split('-').map(Number); return new Date(y, m - 1, dd); }
  move(k: number): void { const d = this.start(); d.setDate(d.getDate() + k); this.from = this.iso(d); this.load(); }
  async load(): Promise<void> {
    const a = this.start(); const b = new Date(a); b.setDate(b.getDate() + this.days - 1);
    this.cols = Array.from({ length: this.days }, (_, i) => { const x = new Date(a); x.setDate(x.getDate() + i);
      return { label: x.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: '2-digit' }), we: x.getDay() === 0 || x.getDay() === 6 }; });
    try { this.data = await this.api.get('planning/', { from: this.iso(a), to: this.iso(b), group: this.group }); this.err = ''; }
    catch (e) { this.err = ZaApiService.error(e); }
  }
  private span(): number { return this.days * 24 * 3600 * 1000; }
  left(b: any): number { return Math.max(0, (new Date(b.start).getTime() - this.start().getTime()) / this.span() * 100); }
  width(b: any): number {
    const s = Math.max(new Date(b.start).getTime(), this.start().getTime());
    return Math.max(0.6, Math.min(100 - this.left(b), (new Date(b.end).getTime() - s) / this.span() * 100));
  }
  tip(b: any): string { return `${b.label || b.role} – ${b.resource || 'open'} – ${b.hours} h`; }
  pick(b: any): void { this.sel = b; this.to = b.resource_id || null; }
  async give(): Promise<void> {
    try { const r: any = await this.api.post('planning/', { do: 'move', slot: this.sel.id, resource: this.to }); this.ok = r.message; this.err = ''; this.sel = null; await this.load(); }
    catch (e) { this.err = ZaApiService.error(e); this.ok = ''; }
  }
  async post(what: string): Promise<void> {
    const a = this.start(); const b = new Date(a); b.setDate(b.getDate() + this.days - 1);
    try { const r: any = await this.api.post('planning/', { do: what, from: this.iso(a), to: this.iso(b) }); this.ok = r.message; this.err = ''; await this.load(); }
    catch (e) { this.err = ZaApiService.error(e); this.ok = ''; }
  }
}
