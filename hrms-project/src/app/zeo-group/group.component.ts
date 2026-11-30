import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { environment } from '../../environments/environment';
import { TPipe, ZDatePipe, i18nT } from '../shared-ui/i18n.service';
import { MODULE_LINKS } from '../hr-modules/dashboards/dashboard.service';
import { ZGroupCostComponent } from './group-cost.component';   // v1.53.0
import { ZGroupErpComponent } from './group-erp.component';   // v1.106.0

/**
 * v1.27.0 – Group view (Premium and Enterprise): one view across the companies of a group.
 * Tabs by the person's group rights: Dashboard, Approvals, Notifications, Reports, Copy settings, Transfers, Group roles.
 * Every figure is read company by company on the server; opening an item opens it in its own company.
 */
const API = `${environment.apiBaseUrl}/group/api`;
const T = (t: string, ...a: any[]) => i18nT(t, a.length ? a : null);
type Tab = 'dashboard' | 'cost' | 'inbox' | 'feed' | 'reports' | 'copy' | 'transfer' | 'roles' | 'finance' | 'documents' | 'masters' | 'ic' | 'assets' | 'gapprove' | 'access';   // v1.106.0
function errText(e: any, fb: string): string {
  const d = e?.error;
  if (d && typeof d === 'object' && d.detail) { return String(d.detail); }
  if (typeof d === 'string' && d.length < 300) { return d; }
  return T(fb);
}

@Component({
  selector: 'z-group',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule, TPipe, ZDatePipe, ZGroupCostComponent, ZGroupErpComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['./group.component.css'],
  templateUrl: './group.component.html',
})
export class GroupComponent implements OnInit {
  key = '';
  group: any = null;
  tab: Tab = 'dashboard';
  error = '';
  busy = false;
  tabs: { key: Tab; label: string; right: string }[] = [
    { key: 'dashboard', label: 'Dashboard', right: 'dashboard' },
    { key: 'finance', label: 'Finance', right: 'finance' },   // v1.106.0 multi-company ERP
    { key: 'documents', label: 'Documents', right: 'documents' },
    { key: 'cost', label: 'Payroll in one currency', right: 'dashboard' },   // v1.53.0
    { key: 'inbox', label: 'Approvals', right: 'inbox' },
    { key: 'feed', label: 'Notifications', right: 'inbox' },
    { key: 'reports', label: 'Reports', right: 'reports' },
    { key: 'copy', label: 'Copy settings', right: 'copy' },
    { key: 'transfer', label: 'Transfers', right: 'transfer' },
    { key: 'masters', label: 'Master data', right: 'masters' },   // v1.106.0
    { key: 'ic', label: 'Inter-company', right: 'ic' },
    { key: 'assets', label: 'Assets and recharges', right: 'assets' },
    { key: 'gapprove', label: 'Group approvals', right: 'approve' },
    { key: 'access', label: 'Access', right: 'users' },
    { key: 'roles', label: 'Group roles', right: 'roles' },
  ];
  erpTabs: string[] = ['finance', 'documents', 'masters', 'ic', 'assets', 'gapprove', 'access'];
  openFn = (schema: string) => this.openCompany(schema);
  // v1.106.1 drill-down on every figure
  dr: any = null;
  drillFn = (metric: string, schema = '') => this.drill(metric, schema);
  // dashboard
  dash: any = null;
  // inbox / feed
  inbox: any = null; feed: any = null;
  // reports
  reports: any[] = []; rkey = 'headcount'; rfrom = ''; rto = ''; rep: any = null; rbusy = false;
  // copy
  kinds: any[] = []; cpSource = ''; cpTargets: Record<string, boolean> = {}; cpKinds: Record<string, boolean> = {}; cpOverwrite = false;
  cpResult: any = null; cpHistory: any[] = [];
  // transfer
  trSource = ''; trTarget = ''; trQuery = ''; trEmps: any[] = []; trEmp: any = null; trForm: any = null; trOpts: any = {};
  trResult = ''; trHistory: any[] = [];
  // roles
  roles: any[] = []; members: any[] = []; roleUser: any = ''; roleKind = 'hr_head'; roleMsg = '';

  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) {}

  ngOnInit(): void {
    const d = new Date();
    const ymd = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;   // local date (toISOString shifts a day east of UTC)
    this.rfrom = ymd(new Date(d.getFullYear(), d.getMonth(), 1));
    this.rto = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0));
    this.route.paramMap.subscribe(p => { this.key = p.get('key') || ''; this.start(); });
  }

  private start(): void {
    this.http.get<any>(`${API}/`).subscribe({
      next: r => {
        const gs: any[] = r.groups || [];
        this.group = gs.find(g => g.key === this.key) || (this.key ? null : gs.find(g => g.features));
        if (!this.group) { this.error = T('You have no access to this group.'); this.cd.markForCheck(); return; }
        if (!this.key) { this.router.navigate(['/group', this.group.key], { replaceUrl: true }); return; }
        if (!this.group.features) { this.error = this.group.locked || T('Group features are part of Premium and Enterprise.'); this.cd.markForCheck(); return; }
        this.restoreFilters();   // v1.106.2
        const want = (this.route.snapshot.queryParamMap.get('tab') || 'dashboard') as Tab;
        this.open(this.can(want) ? want : 'dashboard');
      },
      error: e => { this.error = errText(e, 'The group could not be loaded.'); this.cd.markForCheck(); },
    });
  }

  can(t: Tab | string): boolean {
    const tab = this.tabs.find(x => x.key === t);
    return !!tab && (this.group?.rights || []).includes(tab.right);
  }
  shownTabs() { return this.tabs.filter(t => this.can(t.key)); }
  roleLabel(r: string): string {
    return T(({ owner: 'Owner', admin: 'Server administrator', hr_head: 'Group HR head', viewer: 'Group viewer', finance: 'Group finance head' } as any)[r] || r);
  }

  open(t: Tab): void {
    this.tab = t; this.error = '';
    this.router.navigate([], { relativeTo: this.route, queryParams: { tab: t }, replaceUrl: true });
    if (t === 'dashboard' && !this.dash) { this.loadDash(false); }
    if (t === 'inbox') { this.loadInbox(); }
    if (t === 'feed') { this.loadFeed(); }
    if (t === 'reports' && !this.reports.length) { this.http.get<any>(`${API}/${this.key}/reports/`).subscribe({ next: r => { this.reports = r.reports || []; this.cd.markForCheck(); } }); }
    if (t === 'copy') { this.loadCopy(); }
    if (t === 'transfer') { this.loadTransfers(); }
    if (t === 'roles') { this.loadRoles(); }
    this.cd.markForCheck();
  }

  private get<T>(path: string, done: (r: T) => void, fb = 'That could not be loaded.'): void {
    this.busy = true;
    this.http.get<T>(`${API}/${this.key}/${path}`).subscribe({
      next: r => { this.busy = false; done(r); this.cd.markForCheck(); },
      error: e => { this.busy = false; this.error = errText(e, fb); this.cd.markForCheck(); },
    });
  }

  // ---------------- dashboard
  loadDash(fresh: boolean): void {
    const q = [fresh ? 'fresh=1' : '', this.filterQs()].filter(x => x).join('&');
    this.get<any>(`dashboard/${q ? '?' + q : ''}`, r => {
      this.dash = r;
      if (r?.options) { this.flOpts = { branches: r.options.branches || [], departments: r.options.departments || [] }; }
    });
  }

  // ---------------- v1.106.2 filters of the Dashboard and Finance tabs (kept in this browser, per group)
  periods = [
    { key: 'this_month', label: 'This month' }, { key: 'last_month', label: 'Last month' }, { key: 'this_quarter', label: 'This quarter' },
    { key: 'last_quarter', label: 'Last quarter' }, { key: 'this_year', label: 'This year' }, { key: 'last_year', label: 'Last year' },
    { key: 'custom', label: 'Custom dates' },
  ];
  currencies = ['AED', 'USD', 'EUR', 'GBP', 'SAR', 'QAR', 'OMR', 'KWD', 'BHD', 'INR'];
  expiryDays = [7, 30, 60, 90];
  overdueDays = [30, 60, 90];
  flt: any = this.emptyFilters();
  flOpts: any = { branches: [], departments: [] };
  flCoOpen = false;
  finQs = '';
  emptyFilters(): any { return { companies: [], period: 'this_month', from: '', to: '', branch: '', department: '', currency: '', expiry_days: 30, overdue_days: 0 }; }
  filterQs(): string {
    const f = this.flt, q: string[] = [];
    const add = (k: string, v: any) => q.push(`${k}=${encodeURIComponent(v)}`);
    if (f.companies.length) { add('companies', f.companies.join('|')); }
    if (f.period !== 'this_month' && (f.period !== 'custom' || (f.from && f.to))) { add('period', f.period); }
    if (f.period === 'custom' && f.from && f.to) { add('from', f.from); add('to', f.to); }
    if (f.branch) { add('branches', f.branch); }
    if (f.department) { add('departments', f.department); }
    if (f.currency) { add('currency', f.currency); }
    if (Number(f.expiry_days) !== 30) { add('expiry_days', f.expiry_days); }
    if (Number(f.overdue_days)) { add('overdue_days', f.overdue_days); }
    return q.join('&');
  }
  filtered(): boolean { return this.filterQs() !== ''; }
  onPeriod(): void { if (this.flt.period !== 'custom') { this.applyFilters(); } }
  toggleCo(schema: string): void {
    const i = this.flt.companies.indexOf(schema);
    if (i >= 0) { this.flt.companies.splice(i, 1); } else { this.flt.companies.push(schema); }
    if (this.flt.companies.length === (this.group?.companies?.length || 0)) { this.flt.companies = []; }
  }
  applyFilters(): void {
    try { localStorage.setItem(`zeo_group_filters_${this.key}`, JSON.stringify(this.flt)); } catch { /* storage not available */ }
    this.finQs = this.filterQs();
    if (this.tab === 'dashboard') { this.loadDash(false); } else { this.dash = null; }
  }
  resetFilters(): void { this.flt = this.emptyFilters(); this.applyFilters(); }
  restoreFilters(): void {
    try {
      const raw = localStorage.getItem(`zeo_group_filters_${this.key}`);
      this.flt = raw ? { ...this.emptyFilters(), ...JSON.parse(raw) } : this.emptyFilters();
    } catch { this.flt = this.emptyFilters(); }
    const known = new Set((this.group?.companies || []).map((c: any) => c.schema_name));
    this.flt.companies = (this.flt.companies || []).filter((x: string) => known.has(x));
    this.finQs = this.filterQs();
  }
  money(v: any): string { const n = Number(v || 0); return n.toLocaleString('en-US', { maximumFractionDigits: 0 }); }

  /** Open a company of the group (as the company list does), optionally on a page. */
  openCompany(schema: string, route = '/main-sidebar/home'): void {
    const c = (this.group?.companies || []).find((x: any) => x.schema_name === schema);
    if (!c) { return; }
    try {
      localStorage.setItem('selectedSchema', c.schema_name);
      localStorage.setItem('selectedSchemaId', String(c.id));
      localStorage.setItem('zeo:lastCompany', c.schema_name);
    } catch { /* storage blocked */ }
    window.location.href = route;
  }

  // ---------------- approvals and notifications
  loadInbox(): void { this.get<any>('inbox/', r => this.inbox = r); }
  age(d: string): string {
    if (!d) { return ''; }
    const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
    return days <= 0 ? T('today') : days === 1 ? T('1 day') : T('{0} days', days);
  }
  hasErp(): boolean { return !!(this.dash?.companies || []).some((c: any) => c.erp_approvals !== undefined); }
  drill(metric: string, schema = ''): void {
    const co = schema ? ((this.dash?.companies || []).find((c: any) => c.schema_name === schema)?.company || '') : '';
    this.dr = { busy: true, title: '', company: co, rows: [], columns: [], errors: [] };
    const fq = this.filterQs();
    const q = `?metric=${encodeURIComponent(metric)}` + (schema ? `&company=${encodeURIComponent(schema)}` : '') + (fq ? '&' + fq : '');
    this.http.get<any>(`${API}/${this.key}/drill/${q}`).subscribe({
      next: r => { this.dr = { ...r, company: co, busy: false, _tot: undefined }; this.cd.markForCheck(); },
      error: e => { this.dr = null; this.error = errText(e, 'The details could not be read.'); this.cd.markForCheck(); },
    });
  }
  drillCell(r: any, c: any): string {
    const v = r[c.key];
    if (c.type !== 'number' || v === null || v === undefined || v === '') { return this.cell(r, c); }
    return /qty|on_hand|min|days/.test(c.key) ? Number(v).toLocaleString('en-US', { maximumFractionDigits: 3 }) : this.money2(v);
  }
  drillRows(): any[] { return (this.dr?.rows || []).slice(0, 1000); }
  drillTotals(): any {
    if (!this.dr || !this.dr.rows?.length || this.dr.mixed) { return null; }
    if (this.dr._tot === undefined) {
      const t: any = {}; let any = false;
      for (const c of this.dr.columns) {
        if (c.type === 'number' && !['days'].includes(c.key) && !/qty|on_hand|min|days/.test(c.key)) {
          t[c.key] = this.dr.rows.reduce((s: number, r: any) => s + (Number(r[c.key]) || 0), 0); any = true;
        }
      }
      this.dr._tot = any ? t : null;
    }
    return this.dr._tot;
  }
  money2(v: any): string { return Number(v || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  drillExcel(): void {
    if (!this.dr?.rows?.length) { return; }
    const esc = (v: any) => { const s = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = this.dr.columns.map((c: any) => esc(c.label)).join(',');
    const body = this.dr.rows.map((r: any) => this.dr.columns.map((c: any) => esc(r[c.key])).join(',')).join('\n');
    const blob = new Blob(['\ufeff' + head + '\n' + body], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (this.dr.metric || 'details') + '.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  readOne(n: any): void {
    if (!n || n.is_read) { return; }
    n.is_read = true; if (this.feed?.unread) { this.feed.unread--; }
    this.http.post<any>(`${API}/${this.key}/feed/`, { ids: [n.id] }).subscribe({ next: () => {}, error: () => {} });
  }
  openApproval(i: any): void {
    const l = (MODULE_LINKS as any)[i.module] || {};
    this.openCompany(i.schema_name, l.adminApproval || l.admin || '/main-sidebar/home?tab=team');
  }
  loadFeed(): void { this.get<any>('feed/', r => this.feed = r); }
  readAll(): void {
    this.http.post<any>(`${API}/${this.key}/feed/`, {}).subscribe({ next: () => this.loadFeed() });
  }

  // ---------------- reports
  runReport(): void {
    this.rbusy = true; this.rep = null; this.error = '';
    const q = `?from=${this.rfrom}&to=${this.rto}`;
    this.http.get<any>(`${API}/${this.key}/reports/${this.rkey}/${q}`).subscribe({
      next: r => { this.rbusy = false; this.rep = r; this.cd.markForCheck(); },
      error: e => { this.rbusy = false; this.error = errText(e, 'The report could not be run.'); this.cd.markForCheck(); },
    });
  }
  cell(row: any, c: any): string {
    const v = row[c.key];
    if (v === null || v === undefined) { return ''; }
    if (typeof v === 'number') { return Number.isInteger(v) ? String(v) : v.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
    if (typeof v === 'object') { return JSON.stringify(v); }
    return String(v);
  }
  isNum(c: any): boolean { return ['number', 'money', 'int', 'float', 'amount', 'days'].includes(c.type); }
  excel(): void {
    const q = `?from=${this.rfrom}&to=${this.rto}&download=xlsx`;
    this.http.get(`${API}/${this.key}/reports/${this.rkey}/${q}`, { responseType: 'blob' }).subscribe({
      next: b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `group_${this.rkey}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); },
      error: e => { this.error = errText(e, 'The file could not be made.'); this.cd.markForCheck(); },
    });
  }

  // ---------------- copy settings
  loadCopy(): void {
    this.get<any>('copy/', r => {
      this.kinds = r.kinds || []; this.cpHistory = r.history || [];
      if (!Object.keys(this.cpKinds).length) { this.kinds.forEach(k => this.cpKinds[k.key] = ['leave_types', 'leave_policies'].includes(k.key)); }
      if (!this.cpSource && this.group.companies.length) { this.cpSource = this.group.companies[0].schema_name; }
    });
  }
  others(schema: string): any[] { return (this.group?.companies || []).filter((c: any) => c.schema_name !== schema); }
  copy(): void {
    const targets = Object.keys(this.cpTargets).filter(k => this.cpTargets[k] && k !== this.cpSource);
    const kinds = Object.keys(this.cpKinds).filter(k => this.cpKinds[k]);
    if (!targets.length || !kinds.length) { this.error = T('Choose what to copy and the companies to copy to.'); return; }
    this.busy = true; this.cpResult = null; this.error = '';
    this.http.post<any>(`${API}/${this.key}/copy/`, { source: this.cpSource, targets, kinds, overwrite: this.cpOverwrite }).subscribe({
      next: r => { this.busy = false; this.cpResult = r; this.loadCopy(); },
      error: e => { this.busy = false; this.error = errText(e, 'The settings could not be copied.'); this.cd.markForCheck(); },
    });
  }
  resultRows(res: any): { company: string; kind: string; r: any }[] {
    const out: any[] = [];
    Object.keys(res || {}).forEach(company => {
      const v = res[company];
      if (v?.error) { out.push({ company, kind: '', r: { error: v.error } }); return; }
      Object.keys(v || {}).forEach(kind => out.push({ company, kind, r: v[kind] }));
    });
    return out;
  }
  kindLabel(k: string): string { return (this.kinds.find(x => x.key === k) || {}).label || k; }
  kindsText(ks: string[]): string { return (ks || []).map(k => this.kindLabel(k)).join(', '); }

  // ---------------- transfers
  loadTransfers(): void {
    this.get<any>('transfer/', r => this.trHistory = r.history || []);
    if (!this.trSource && this.group.companies.length) { this.trSource = this.group.companies[0].schema_name; this.searchEmps(); }
  }
  searchEmps(): void {
    if (!this.trSource) { return; }
    this.http.get<any>(`${API}/${this.key}/transfer/employees/?schema=${encodeURIComponent(this.trSource)}&q=${encodeURIComponent(this.trQuery)}`)
      .subscribe({ next: r => { this.trEmps = r.employees || []; this.cd.markForCheck(); } });
  }
  pickEmp(e: any): void { this.trEmp = e; this.trForm = null; this.trResult = ''; this.loadForm(); }
  loadForm(): void {
    if (!this.trEmp || !this.trTarget) { return; }
    this.get<any>(`transfer/form/?source=${encodeURIComponent(this.trSource)}&employee=${this.trEmp.id}&target=${encodeURIComponent(this.trTarget)}`, r => {
      this.trForm = r; this.trOpts = { ...r.proposed, copy_salary: true };
    });
  }
  doTransfer(): void {
    if (!this.trOpts.branch) { this.error = T('Choose the branch in the target company.'); return; }
    this.busy = true; this.error = ''; this.trResult = '';
    const body = { ...this.trOpts, source: this.trSource, employee: this.trEmp.id, target: this.trTarget };
    this.http.post<any>(`${API}/${this.key}/transfer/`, body).subscribe({
      next: r => { this.busy = false; this.trResult = r.detail; this.trForm = null; this.trEmp = null; this.searchEmps(); this.loadTransfers(); this.dash = null; },
      error: e => { this.busy = false; this.error = errText(e, 'The transfer could not be made.'); this.cd.markForCheck(); },
    });
  }

  // ---------------- roles
  loadRoles(): void { this.get<any>('roles/', r => { this.roles = r.roles || []; this.members = r.members || []; }); }
  addRole(): void {
    if (!this.roleUser) { return; }
    this.busy = true; this.roleMsg = ''; this.error = '';
    this.http.post<any>(`${API}/${this.key}/roles/`, { user_id: this.roleUser, role: this.roleKind }).subscribe({
      next: r => { this.busy = false; this.roles = r.roles || []; this.roleUser = ''; this.roleMsg = T('Saved.'); this.cd.markForCheck(); },
      error: e => { this.busy = false; this.error = errText(e, 'The role could not be saved.'); this.cd.markForCheck(); },
    });
  }
  removeRole(r: any): void {
    this.busy = true; this.error = '';
    this.http.delete<any>(`${API}/${this.key}/roles/${r.id}/`).subscribe({
      next: x => { this.busy = false; this.roles = x.roles || []; this.cd.markForCheck(); },
      error: e => { this.busy = false; this.error = errText(e, 'The role could not be removed.'); this.cd.markForCheck(); },
    });
  }
}
