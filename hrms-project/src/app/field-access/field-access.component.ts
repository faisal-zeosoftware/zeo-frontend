// v1.105.2 Settings › Field access: hide a field, or show it read only, for chosen users or roles – on any screen of any app
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { I18N_UI, i18nT } from '../shared-ui/i18n.service';
import { zConfirm } from '../shared-ui/z-confirm';

interface FaField { name: string; label: string; required: boolean; title: boolean; }
interface FaScreen { key: string; app: string; screen: string; model: string; fields: FaField[]; }
interface FaRule {
  id: string; model: string; field: string; mode: 'hide' | 'read'; users: number[]; groups: number[]; note: string; active: boolean;
  by?: string; at?: string; screen?: string; field_label?: string; user_names?: string[]; group_names?: string[];
}

/**
 * Settings › Field access (company administrators). A rule: a screen, one of its fields, Hide or Read only, the users and / or
 * roles it is for. Hidden: the value is not sent to them – record, list, export – and the field is not on their forms; read only:
 * they see it and cannot change it. Company administrators always see and change everything.
 * Route: /main-sidebar/settings/field-access
 */
@Component({
  selector: 'app-field-access',
  standalone: true,
  imports: [CommonModule, FormsModule, ...I18N_UI],
  styleUrls: ['../leave-policy/leave-policy.css'],
  styles: [`
    .fa-wrap { padding-bottom: 32px; }
    .fa-card { margin: 16px 24px 0; border: 1px solid #e3e5ef; border-radius: 12px; background: #fff; padding: 16px 18px; }
    .fa-card h2 { margin: 0 0 4px; font-size: 15px; font-weight: 600; color: #1b1640; }
    .fa-grid { display: grid; grid-template-columns: minmax(240px, 1.2fr) minmax(220px, 1fr) minmax(180px, .7fr); gap: 12px 18px; margin-top: 12px; }
    .fa-grid label, .fa-who > label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: #6b7185; }
    .fa-grid input, .fa-grid select, .fa-note input { height: 34px; border: 1px solid #dcdfea; border-radius: 8px; padding: 0 10px; font-size: 13.5px; color: #1d2033; font-weight: 400; background: #fff; }
    .fa-modes { display: flex; gap: 8px; }
    .fa-mode { flex: 1; display: flex; gap: 8px; align-items: flex-start; border: 1px solid #dcdfea; border-radius: 10px; padding: 8px 10px; cursor: pointer; font-weight: 400; color: #2b2f42; }
    .fa-mode.on { border-color: #5b4ff5; background: #efedff; }
    .fa-mode b { display: block; font-size: 13px; color: #1b1640; }
    .fa-mode small { display: block; font-size: 11.5px; color: #6b7185; font-weight: 400; }
    .fa-who { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 18px; margin-top: 14px; }
    .fa-pick { border: 1px solid #dcdfea; border-radius: 10px; max-height: 220px; overflow: auto; padding: 6px; background: #fafafd; }
    .fa-pick input[type=search] { width: 100%; height: 32px; border: 1px solid #dcdfea; border-radius: 8px; padding: 0 10px; margin-bottom: 6px; font-size: 13px; font-weight: 400; }
    .fa-pick label { display: flex; gap: 8px; align-items: center; padding: 4px 6px; border-radius: 6px; font-size: 13px; color: #2b2f42; font-weight: 400; cursor: pointer; }
    .fa-pick label:hover { background: #efedff; }
    .fa-pick small { color: #6b7185; }
    .fa-note { margin-top: 12px; }
    .fa-note input { width: 100%; }
    .fa-warn { margin: 8px 0 0; font-size: 12.5px; color: #9a5b00; background: #fff8eb; border: 1px solid #f4dcae; border-radius: 8px; padding: 6px 10px; }
    .fa-bar { display: flex; gap: 8px; justify-content: flex-end; margin-top: 14px; flex-wrap: wrap; }
    .fa-table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 10px; }
    .fa-table th { text-align: left; font-size: 12px; color: #6b7185; font-weight: 600; padding: 8px; border-bottom: 1px solid #e3e5ef; }
    .fa-table td { padding: 8px; border-bottom: 1px solid #f0f1f6; vertical-align: top; color: #2b2f42; }
    .fa-table tr.off td { opacity: .5; }
    .fa-pill { display: inline-block; font-size: 11.5px; font-weight: 600; border-radius: 10px; padding: 1px 8px; }
    .fa-pill.hide { background: #fde8e8; color: #9b1c1c; }
    .fa-pill.read { background: #e8f0fe; color: #1e40af; }
    .fa-chip { display: inline-block; font-size: 12px; border: 1px solid #e3e5ef; border-radius: 12px; padding: 1px 8px; margin: 0 4px 4px 0; background: #fafafd; }
    .fa-chip.user { border-color: #c7d2fe; background: #eef2ff; color: #3730a3; }
    .fa-chip.role { border-color: #fde68a; background: #fffbeb; color: #92400e; }
    .fa-row-acts { display: flex; gap: 6px; }
    .fa-filter { height: 32px; border: 1px solid #dcdfea; border-radius: 8px; padding: 0 10px; font-size: 13px; min-width: 240px; }
    @media (max-width: 900px) { .fa-grid, .fa-who { grid-template-columns: 1fr; } }
  `],
  template: `
<div class="container fa-wrap" data-no-help>
  <div class="lp-head">
    <div>
      <h1 class="page-title">{{ 'Field access' | t }}</h1>
      <p class="lp-desc">{{ 'Hide a field, or show it read only, for chosen users or roles – on any screen of any app. A hidden field is not sent to them at all: not on the record, the list, the export or the API. Company administrators always see and change everything.' | t }}</p>
    </div>
  </div>
  <div style="padding: 12px 24px 0" *ngIf="msg"><div class="lp-msg" [class.err]="err" role="status">{{ msg }}</div></div>
  <p class="lp-muted" style="padding: 0 24px" *ngIf="!loaded && !msg">{{ 'Loading…' | t }}</p>

  <!-- ============================================================ the rule being made or changed -->
  <section class="fa-card" *ngIf="loaded" data-fa-form>
    <h2>{{ (edit ? 'Change the rule' : 'New rule') | t }}</h2>
    <div class="fa-grid">
      <label>{{ 'Screen' | t }} *
        <input type="search" [(ngModel)]="screenFilter" [placeholder]="'Find a screen or app…' | t" data-fa-screen-find>
        <select (change)="pickScreen($any($event.target).value)" data-fa-screen>
          <option value="" [selected]="!form.model">{{ (screens.length ? '– choose –' : 'Loading the screens…') | t }}</option>
          <optgroup *ngFor="let g of screenGroups(); trackBy: byApp" [label]="g.app | t">
            <option *ngFor="let s of g.items; trackBy: byKey" [value]="s.key" [selected]="s.key === form.model">{{ s.screen | t }}</option>
          </optgroup>
        </select>
      </label>
      <label>{{ 'Field' | t }} *
        <select (change)="form.field = $any($event.target).value" [disabled]="!form.model" data-fa-field>
          <option value="" [selected]="!form.field">{{ '– choose –' | t }}</option>
          <option *ngFor="let f of fieldsOf(form.model); trackBy: byName" [value]="f.name" [selected]="f.name === form.field">{{ f.label | t }}{{ f.required ? ' *' : '' }}</option>
        </select>
      </label>
      <label>{{ 'Access' | t }} *
        <div class="fa-modes">
          <label class="fa-mode" [class.on]="form.mode === 'hide'" data-fa-mode="hide">
            <input type="radio" name="fa-mode" value="hide" [(ngModel)]="form.mode"><span><b>{{ 'Hide' | t }}</b><small>{{ 'Not shown, not sent' | t }}</small></span>
          </label>
          <label class="fa-mode" [class.on]="form.mode === 'read'" data-fa-mode="read">
            <input type="radio" name="fa-mode" value="read" [(ngModel)]="form.mode"><span><b>{{ 'Read only' | t }}</b><small>{{ 'Shown, not changed' | t }}</small></span>
          </label>
        </div>
      </label>
    </div>
    <p class="fa-warn" *ngIf="chosenField()?.required && form.mode === 'hide'" data-fa-warn-required>{{ 'This field must be filled on a new record: users who cannot see it cannot make new records on this screen unless the field has a default. Read only may suit better.' | t }}</p>
    <p class="fa-warn" *ngIf="chosenField()?.title" data-fa-warn-title>{{ 'This field names the record: the record title still shows it.' | t }}</p>
    <div class="fa-who">
      <label>{{ 'Users' | t }} ({{ form.users.length }})
        <div class="fa-pick" data-fa-users>
          <input type="search" [(ngModel)]="userFilter" [placeholder]="'Find a user…' | t">
          <label *ngFor="let u of filteredUsers()"><input type="checkbox" [checked]="form.users.includes(u.id)" (change)="toggle(form.users, u.id)">
            <span>{{ u.name }} <small>{{ u.email || u.username }}</small></span></label>
          <p class="lp-muted" *ngIf="!filteredUsers().length">{{ 'No user found.' | t }}</p>
        </div>
      </label>
      <label>{{ 'Roles' | t }} ({{ form.groups.length }})
        <div class="fa-pick" data-fa-groups>
          <input type="search" [(ngModel)]="groupFilter" [placeholder]="'Find a role…' | t">
          <label *ngFor="let g of filteredGroups()"><input type="checkbox" [checked]="form.groups.includes(g.id)" (change)="toggle(form.groups, g.id)">
            <span>{{ g.name | t }}</span></label>
          <p class="lp-muted" *ngIf="!filteredGroups().length">{{ 'No role found.' | t }}</p>
        </div>
      </label>
    </div>
    <div class="fa-note"><input [(ngModel)]="form.note" maxlength="200" [placeholder]="'Note (why, who asked) – optional' | t" data-fa-note></div>
    <div class="fa-bar">
      <button class="lp-btn" *ngIf="edit" (click)="reset()">{{ 'Cancel' | t }}</button>
      <button class="lp-btn primary" [disabled]="busy || !canSave()" (click)="save()" data-fa-save>
        {{ (edit ? 'Save the rule' : 'Add the rule') | t }}</button>
    </div>
  </section>

  <!-- ============================================================ the rules -->
  <section class="fa-card" *ngIf="loaded" data-fa-rules>
    <div style="display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap">
      <h2>{{ 'Rules' | t }} ({{ rules.length }})</h2>
      <input class="fa-filter" type="search" [(ngModel)]="ruleFilter" [placeholder]="'Find a rule by screen, field, user or role…' | t">
    </div>
    <p class="lp-muted" *ngIf="!rules.length">{{ 'No rule yet: every user sees every field their rights allow.' | t }}</p>
    <table class="fa-table" zPlain *ngIf="rules.length">
      <thead><tr><th>{{ 'Screen' | t }}</th><th>{{ 'Field' | t }}</th><th>{{ 'Access' | t }}</th><th>{{ 'For' | t }}</th><th>{{ 'Note' | t }}</th><th>{{ 'Active' | t }}</th><th></th></tr></thead>
      <tbody>
        <tr *ngFor="let r of filteredRules()" [class.off]="!r.active" [attr.data-fa-rule]="r.id">
          <td>{{ appOf(r.model) | t }} › {{ screenName(r.model) | t }}</td>
          <td><b>{{ r.field_label | t }}</b></td>
          <td><span class="fa-pill" [ngClass]="r.mode">{{ (r.mode === 'hide' ? 'Hidden' : 'Read only') | t }}</span></td>
          <td>
            <span class="fa-chip user" *ngFor="let n of r.user_names" [title]="'User' | t">{{ n }}</span>
            <span class="fa-chip role" *ngFor="let n of r.group_names" [title]="'Role' | t">{{ n | t }}</span>
          </td>
          <td>{{ r.note }}<div class="lp-muted" *ngIf="r.by">{{ r.by }} · {{ r.at | date:'dd/MM/yyyy HH:mm' }}</div></td>
          <td><input type="checkbox" [checked]="r.active" (change)="setActive(r, $any($event.target).checked)" [attr.aria-label]="'Active' | t"></td>
          <td><div class="fa-row-acts">
            <button class="lp-btn" (click)="startEdit(r)" data-fa-edit>{{ 'Edit' | t }}</button>
            <button class="lp-btn danger" (click)="remove(r)" data-fa-delete>{{ 'Delete' | t }}</button>
          </div></td>
        </tr>
      </tbody>
    </table>
  </section>

  <!-- ============================================================ who changed what -->
  <section class="fa-card" *ngIf="loaded && history.length" data-fa-history>
    <h2>{{ 'Changes' | t }}</h2>
    <table class="fa-table" zPlain>
      <thead><tr><th>{{ 'When' | t }}</th><th>{{ 'Who' | t }}</th><th>{{ 'What' | t }}</th></tr></thead>
      <tbody><tr *ngFor="let h of history.slice(0, 30)">
        <td>{{ h.at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ h.by }}</td>
        <td>{{ ('Rule ' + h.what) | t }}: {{ screenName(h.model) | t }} › {{ fieldName(h.model, h.field) | t }} – {{ (h.mode === 'hide' ? 'Hidden' : 'Read only') | t }}</td>
      </tr></tbody>
    </table>
  </section>
</div>
`,
})
export class FieldAccessComponent implements OnInit {
  readonly api = `${environment.apiBaseUrl}/zeo-apps/api/field-access/`;
  /** ?schema=<the company open> on every call (as the other settings screens) */
  q(): string { try { return `?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; } catch { return ''; } }
  loaded = false; busy = false; msg = ''; err = false;
  rules: FaRule[] = []; screens: FaScreen[] = []; users: any[] = []; groups: any[] = []; history: any[] = [];
  form: FaRule = this.blank(); edit = false;
  screenFilter = ''; userFilter = ''; groupFilter = ''; ruleFilter = '';

  constructor(private http: HttpClient, private cd: ChangeDetectorRef) {}

  ngOnInit(): void { this.load(); this.loadScreens(); }

  blank(): FaRule { return { id: '', model: '', field: '', mode: 'hide', users: [], groups: [], note: '', active: true }; }

  load(): void {
    this.http.get<any>(this.api + this.q()).subscribe({
      next: r => { this.rules = r.rules || []; this.users = r.users || []; this.groups = r.groups || []; this.history = r.history || []; this.loaded = true; this.cd.markForCheck(); },
      error: e => this.fail(e),
    });
  }
  loadScreens(): void {
    this.http.get<any>(this.api + 'screens/' + this.q()).subscribe({ next: r => { this.screens = r.screens || []; this.cd.markForCheck(); }, error: e => this.fail(e) });
  }

  screenGroups(): { app: string; items: FaScreen[] }[] {
    const q = this.screenFilter.trim().toLowerCase();
    const out: { app: string; items: FaScreen[] }[] = [];
    for (const s of this.screens) {
      if (q && !(`${s.app} ${s.screen} ${i18nT(s.app)} ${i18nT(s.screen)}`.toLowerCase().includes(q)) && s.key !== this.form.model) { continue; }
      let g = out.find(x => x.app === s.app);
      if (!g) { g = { app: s.app, items: [] }; out.push(g); }
      g.items.push(s);
    }
    return out;
  }
  pickScreen(key: string): void { this.form.model = key; this.form.field = ''; }
  byApp = (_: number, g: { app: string }) => g.app;
  byKey = (_: number, x: FaScreen) => x.key;
  byName = (_: number, x: FaField) => x.name;
  fieldsOf(model: string): FaField[] { return this.screens.find(s => s.key === model)?.fields || []; }
  chosenField(): FaField | undefined { return this.fieldsOf(this.form.model).find(f => f.name === this.form.field); }
  appOf(model: string): string { return this.screens.find(s => s.key === model)?.app || ''; }
  screenName(model: string): string { return this.screens.find(s => s.key === model)?.screen || this.rules.find(r => r.model === model)?.screen || model; }
  fieldName(model: string, field: string): string { return this.fieldsOf(model).find(f => f.name === field)?.label || field; }
  filteredUsers(): any[] {
    const q = this.userFilter.trim().toLowerCase();
    return this.users.filter(u => !q || `${u.name} ${u.email} ${u.username}`.toLowerCase().includes(q) || this.form.users.includes(u.id)).slice(0, 300);
  }
  filteredGroups(): any[] {
    const q = this.groupFilter.trim().toLowerCase();
    return this.groups.filter(g => !q || `${g.name} ${i18nT(g.name)}`.toLowerCase().includes(q) || this.form.groups.includes(g.id));
  }
  filteredRules(): FaRule[] {
    const q = this.ruleFilter.trim().toLowerCase();
    return this.rules.filter(r => !q || [this.appOf(r.model), r.screen, r.field_label, ...(r.user_names || []), ...(r.group_names || []), r.note]
      .join(' ').toLowerCase().includes(q));
  }
  toggle(list: number[], id: number): void { const i = list.indexOf(id); if (i >= 0) { list.splice(i, 1); } else { list.push(id); } }
  canSave(): boolean { return !!(this.form.model && this.form.field && (this.form.users.length || this.form.groups.length)); }

  save(): void {
    this.busy = true;
    const body = { ...this.form };
    const call = this.edit ? this.http.put<FaRule>(this.api + this.form.id + '/' + this.q(), body) : this.http.post<FaRule>(this.api + this.q(), body);
    call.subscribe({
      next: () => { this.ok(i18nT(this.edit ? 'The rule is saved.' : 'The rule is added – it applies from the next page the users open.')); this.reset(); this.load(); },
      error: e => this.fail(e),
    });
  }
  startEdit(r: FaRule): void {
    this.form = { ...r, users: [...(r.users || [])], groups: [...(r.groups || [])] };
    this.edit = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  reset(): void { this.form = this.blank(); this.edit = false; this.busy = false; }
  setActive(r: FaRule, on: boolean): void {
    this.http.put<FaRule>(this.api + r.id + '/' + this.q(), { ...r, active: on }).subscribe({ next: () => { this.ok(i18nT(on ? 'The rule applies again.' : 'The rule is switched off.')); this.load(); }, error: e => this.fail(e) });
  }
  async remove(r: FaRule): Promise<void> {
    if (!(await zConfirm(i18nT('Delete the rule for {0}? The users see the field again.', [i18nT(r.field_label || r.field)])))) { return; }
    this.http.delete(this.api + r.id + '/' + this.q()).subscribe({ next: () => { this.ok(i18nT('The rule is deleted.')); this.load(); }, error: e => this.fail(e) });
  }
  ok(t: string): void { this.msg = t; this.err = false; this.busy = false; this.cd.markForCheck(); }
  fail(e: any): void { this.msg = e?.error?.detail || i18nT('Something went wrong – please try again.'); this.err = true; this.busy = false; this.loaded = this.loaded || e?.status !== 403; this.cd.markForCheck(); }
}
