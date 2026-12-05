import { zLocalIso } from '../shared-ui/z-dates';   // v1.73.4
import { Component, Inject, Optional } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { HttpClient } from '@angular/common/http';
import { AuthenticationService } from '../login/authentication.service';
import { UserMasterComponent } from '../user-master/user-master.component';
import { UserService } from '../user.service';
import { UserMasterService } from '../user-master/user-master.service';
import { CountryService } from '../country.service';
import { SessionService } from '../login/session.service';
import { environment } from '../../environments/environment';
import { i18nT } from '../shared-ui/i18n-core';


@Component({
  selector: 'app-schema-creation',
  templateUrl: './schema-creation.component.html',
  styleUrl: './schema-creation.component.css'
})
export class SchemaCreationComponent {
  
  
  registerButtonClicked = false;
  schema_name : string = '';
  name : string = '';
  owner:any='';
  country:any='';
  currency:any='';

  industry_type : string = '';
  // v1.21.0: apps the company uses (Settings › Apps can change them later)
  appChoices = [   // v1.79.5 (ZEO Books): ERP first, then Operations, then HR and payroll
    { key: 'accounting', label: 'Accounting', hint: 'Ledger, invoices, bank, VAT, corporate tax', on: false },   // v1.76.0
    { key: 'sales', label: 'Sales', hint: 'Quotations, orders, deliveries, invoices', on: false },   // v1.77.0
    { key: 'purchase', label: 'Purchase', hint: 'Requests, purchase orders, receipts, supplier bills', on: false },   // v1.78.0
    { key: 'inventory', label: 'Inventory', hint: 'Warehouses, stock, costing', on: false },   // v1.75.0
    { key: 'manufacturing', label: 'Manufacturing', hint: 'Bills of materials, production orders, costs', on: false },   // v1.79.0
    { key: 'pos', label: 'POS', hint: 'Stores, registers, the till, shifts, receipts, restaurant, promotions, loyalty', on: false },   // v1.94.0
    { key: 'jobcosting', label: 'Job Costing', hint: 'Estimates, jobs, budgets, job cost, billing, retention, contracts', on: false },   // v1.94.0
    { key: 'projects', label: 'Projects', hint: 'Tickets, AMC, delivery', on: false },
    { key: 'crm', label: 'CRM', hint: 'Contacts, pipelines, deals', on: false },
    { key: 'maintenance', label: 'Maintenance', hint: 'Work orders, plans', on: false },
    { key: 'assets', label: 'Asset Management', hint: 'Asset register, labels, counts, depreciation', on: false },   // v1.33.0
    { key: 'documents', label: 'Documents', hint: 'Folders, versions, approvals, expiry, correspondence, e-signature', on: false },   // v1.105.0 an app of its own
    { key: 'property', label: 'Property', hint: 'Units, leases, sales', on: false },
    { key: 'garage', label: 'Garage', hint: 'Job cards, inspection, technicians, parts, insurance', on: false },   // v1.83.0
    { key: 'hse', label: 'HSE', hint: 'Risk, permits, incidents', on: false },
    { key: 'hrms', label: 'HR', hint: 'People, time, leave, documents, self service', on: false },   // v1.67.3 (apps) an app of its own; v1.105.4 not ticked by default
    { key: 'payroll', label: 'Payroll', hint: 'Salaries, payslips, WPS, gratuity', on: false },   // v1.23.0 own app; v1.105.4 not ticked by default
    { key: 'people', label: 'People', hint: 'Benefits, e-signature, forms, surveys, recognition, chat, 360°', on: false },   // v1.36.0
  ];
  /** v1.105.6: Business apps, Industry apps (Property, Garage, HSE), HR and payroll */
  grp(k: string): string { return ['property', 'garage', 'hse'].includes(k) ? 'Industry apps' : (['hrms', 'payroll', 'people'].includes(k) ? 'HR and payroll' : 'Business apps'); }
  // v1.67.3 (apps): apps work on their own – HR only when ticked or needed (Payroll and People need HR, as in Settings › Apps)
  // v1.102.0 the same as the server's DEPENDS (Manufacturing and POS need Inventory, Job Costing needs Projects)
  static NEEDS: Record<string, string[]> = { payroll: ['hrms'], people: ['hrms'], manufacturing: ['inventory'], pos: ['inventory'], jobcosting: ['projects'] };
  // v1.102.0 industry bundles: one click ticks the apps of a kind of business (ZeoApps.activation.BUNDLES) – the boxes can still be changed
  // v1.105.4 a kind of business is an industry type (ind): choosing one sets the other, and the new company starts with the very basic
  // features of that business (ZeoApps.starter on the server) – e.g. trading: returns, units of measure, post-dated cheques
  bundles = [
    { code: 'trading', label: 'Trading and distribution', ind: 'TRD', apps: ['sales', 'purchase', 'inventory', 'accounting', 'crm'] },
    { code: 'retail', label: 'Retail shop', ind: 'RET', apps: ['pos', 'inventory', 'purchase', 'accounting'] },
    { code: 'restaurant', label: 'Restaurant and café', ind: 'FNB', apps: ['pos', 'inventory', 'purchase', 'accounting'] },
    { code: 'manufacturing', label: 'Manufacturing', ind: 'MFG', apps: ['manufacturing', 'inventory', 'purchase', 'sales', 'accounting'] },
    { code: 'construction', label: 'Construction and contracting', ind: 'CON', apps: ['projects', 'jobcosting', 'purchase', 'inventory', 'accounting', 'hse'] },
    { code: 'property', label: 'Real estate', ind: 'PM', apps: ['property', 'maintenance', 'crm', 'accounting'] },
    { code: 'garage', label: 'Garage and workshop', ind: 'AUT', apps: ['garage', 'inventory', 'purchase', 'accounting'] },
    { code: 'services', label: 'Services and consulting', ind: 'SRV', apps: ['crm', 'sales', 'projects', 'accounting'] },
    { code: 'clinic', label: 'Clinic and healthcare', ind: 'HC', apps: ['pos', 'inventory', 'purchase', 'accounting', 'crm'] },
    { code: 'hr', label: 'HR and payroll only', ind: '', apps: ['hrms', 'payroll'] },
    { code: 'documents', label: 'Document management only', ind: '', apps: ['documents'] },   // v1.105.0
  ];
  bundle = '';
  // v1.105.4 the industry types of the kinds of business that had none (kept here too, for a build that predates the template's options)
  static NEW_INDUSTRIES: [string, string][] = [['TRD', 'Trading and distribution'], ['FNB', 'Restaurant and café'], ['AUT', 'Garage and workshop'],
                                               ['SRV', 'Services and consulting']];
  ensureIndustryOptions(): void {
    const sel = document.querySelector('option[value$="PM"]')?.parentElement;
    if (!sel) { return; }
    const general = Array.from(sel.querySelectorAll('option')).find(o => /OTH$/.test(o.value)) || null;
    for (const [code, label] of SchemaCreationComponent.NEW_INDUSTRIES) {
      if (Array.from(sel.querySelectorAll('option')).some(o => o.value === code || o.value.endsWith(': ' + code))) { continue; }
      const op = document.createElement('option'); op.value = code; op.textContent = label; sel.insertBefore(op, general);
    }
  }
  // v1.105.4 the type of business inside an industry (the same list as ZeoApps.starter.SUBS): each related app gets that sub-industry's
  // starting data and its very basic features (Construction › MEP, Manufacturing › Food and beverage, Retail › Pharmacy …)
  static SUBS: Record<string, [string, string][]> = {"TRD": [["general", "General trading"], ["food", "Food and FMCG trading"], ["medical", "Medical and pharmaceutical trading"], ["building", "Building materials trading"]], "RET": [["retail", "General retail"], ["supermarket", "Supermarket and grocery"], ["fashion", "Fashion and footwear"], ["pharmacy", "Pharmacy"], ["electronics", "Electronics and mobiles"]], "MFG": [["general", "General manufacturing"], ["assembly", "Assembly and fabrication"], ["process", "Process (chemicals)"], ["food", "Food and beverage"], ["cosmetics", "Perfume and cosmetics"], ["feed", "Feed and flour mills"], ["chocolate", "Chocolate and confectionery"], ["precast", "Building materials and precast"], ["steel", "Steel fabrication"], ["furniture", "Furniture and joinery"], ["printing", "Printing and packaging"], ["plastics", "Plastics"]], "CON": [["general", "General contracting"], ["fitout", "Fit-out and interiors"], ["mep", "MEP and specialist trades"], ["epc", "Infrastructure and EPC"], ["developer", "Developer"], ["smallworks", "Small works and maintenance"]], "PM": [["leasing", "Leasing and property management"], ["developer", "Developer (unit sales)"]], "AUT": [["general", "Car service and repair"], ["body", "Body and paint (accident repair)"]], "SRV": [["general", "General services and consulting"], ["IT", "IT and software services"], ["HVAC", "HVAC and air conditioning"], ["MEP", "MEP contractors"], ["FIRE", "Fire and safety"], ["CCTV", "CCTV and security systems"], ["LIFT", "Elevators and escalators"], ["MEDEQ", "Medical equipment"], ["INDM", "Industrial machinery"], ["SOLAR", "Solar energy"], ["FM", "Facility management"], ["CLEAN", "Cleaning services"], ["PEST", "Pest control"], ["TEL", "Telecom and networking"], ["KITCH", "Commercial kitchen equipment"], ["WATER", "Water treatment"], ["POOL", "Swimming pool and landscaping"], ["FITOUT", "Construction fit-out"]], "HC": [["clinic", "Clinic"], ["pharmacy", "Pharmacy"]]};
  sub_industry = '';
  coa = 'standard';   // v1.105.4 the chart of accounts: 'standard' (the country's) or 'minimal' (only what the settings need)
  private _coaT: any;
  ensureCoaChoice(): void {   // a build that predates the template's chart choice makes it here (the template's box wins)
    if (!document.querySelector('.sc-apps')) { clearInterval(this._coaT); return; }   // the form is closed
    if (document.getElementById('sc-coa')) { return; }
    const grid = document.querySelector('.sc-apps-grid');
    let box = document.getElementById('sc-coa-box');
    if (!this.chosenApps().includes('accounting')) { box?.remove(); return; }
    if (box || !grid) { return; }
    box = document.createElement('div'); box.id = 'sc-coa-box'; box.style.marginTop = '12px';
    box.innerHTML = '<b>Chart of accounts</b>'
      + '<label style="display:block;margin-top:6px"><input type="radio" name="sc-coa" value="standard"> Standard chart of the country and industry (recommended)</label>'
      + '<label style="display:block"><input type="radio" name="sc-coa" value="minimal"> Only the accounts the settings need – I will rename and add the rest myself</label>';
    grid.after(box);
    box.querySelectorAll('input').forEach(i => { (i as HTMLInputElement).checked = (i as HTMLInputElement).value === this.coa;
      i.addEventListener('change', ev => { this.coa = (ev.target as HTMLInputElement).value; }); });
  }
  subsOf(code: string): [string, string][] { return SchemaCreationComponent.SUBS[code] || []; }
  ensureSubSelect(): void {   // a build that predates the template's sub-industry box makes it here (the template's box wins)
    if (document.getElementById('sc-sub')) { return; }
    const ind = document.querySelector('option[value$="PM"]')?.parentElement as HTMLSelectElement | null;
    const host = ind?.closest('.custom-sel') || ind?.parentElement;
    if (!ind || !host) { return; }
    let box = document.getElementById('sc-sub-box');
    const subs = this.subsOf(this.industry_type);
    if (!subs.length) { box?.remove(); this.sub_industry = ''; return; }
    if (!box) {
      box = document.createElement('div'); box.id = 'sc-sub-box'; box.className = 'custom-sel'; box.style.marginTop = '12px';
      box.innerHTML = '<label>Type of business</label><select class="form-control" data-sub-industry></select>';
      host.after(box);
      box.querySelector('select')!.addEventListener('change', (ev) => { this.sub_industry = (ev.target as HTMLSelectElement).value; });
    }
    const sel = box.querySelector('select') as HTMLSelectElement;
    sel.innerHTML = subs.map(([c, l]) => `<option value="${c}">${l}</option>`).join('');
    if (!subs.some(([c]) => c === this.sub_industry)) { this.sub_industry = subs[0][0]; }
    sel.value = this.sub_industry;
  }
  onIndustry(code: string): void {   // v1.105.4 an industry type with a kind of business ticks its apps
    this.sub_industry = (this.subsOf(code)[0] || [''])[0];
    setTimeout(() => this.ensureSubSelect(), 0);
    const b = this.bundles.find(x => x.ind && x.ind === code);
    if (b && this.bundle !== b.code) { this.useBundle(b, false); }
  }
  useBundle(b: { code: string; apps: string[]; ind?: string }, setIndustry = true): void {
    if (setIndustry && b.ind) { this.ensureIndustryOptions(); this.industry_type = b.ind; this.sub_industry = (this.subsOf(b.ind)[0] || [''])[0]; setTimeout(() => this.ensureSubSelect(), 0); }
    this.bundle = b.code;
    const keepHr = b.code !== 'hr' && b.code !== 'documents' && this.appChoices.some(a => (a.key === 'hrms' || a.key === 'payroll') && a.on);
    for (const a of this.appChoices) { a.on = b.apps.includes(a.key) || (keepHr && (a.key === 'hrms' || a.key === 'payroll')); }
    this.untickBlocked();   // v1.106.16 an app not in the account's plan stays off
  }
  chosenApps(): string[] {
    const k = this.appChoices.filter(a => a.on).map(a => a.key);
    const out: string[] = [];
    for (const a of k) { for (const d of [...(SchemaCreationComponent.NEEDS[a] || []), a]) { if (!out.includes(d)) { out.push(d); } } }
    return out;
  }
  /** what an app brings with it (shown under the app and before Create) */
  needsOf(key: string): string[] { return (SchemaCreationComponent.NEEDS[key] || []).map(d => this.appChoices.find(x => x.key === d)?.label || d); }
  broughtIn(): string[] {   // ticked apps' needs that were not ticked themselves
    const on = this.appChoices.filter(a => a.on).map(a => a.key);
    return this.chosenApps().filter(k => !on.includes(k)).map(k => this.appChoices.find(x => x.key === k)?.label || k);
  }
  // v1.73.15 demo data: "Do you want demo data?" – none, simple (1 month) or heavy (6 months); all industries or one
  demoLevel: 'none' | 'simple' | 'heavy' = 'none';
  sampleLevel: 'none' | 'simple' | 'full' = 'none';   // v1.106.5 sample data in the new company itself
  demoScope: 'all' | 'one' = 'all';
  demoIndustry = '';
  demoCountry = 'AE';
  demo: any = null;            // GET /users/api/demo-data/ (null = this user may not make demo data – the question is hidden)
  demoJob = '';
  loadDemoChoices(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/users/api/demo-data/`).subscribe({
      next: r => { this.demo = r; if (!this.demoIndustry && r?.industries?.length) { this.demoIndustry = r.industries[0].key; }
                   if (r?.server_admin === false) { this.demoScope = 'one'; } },   // v1.106.9 all 14: system administrators only
      error: () => { this.demo = null; },
    });
  }
  demoMinutes(level: string, scope?: string): string {
    const l = (this.demo?.levels || []).find((x: any) => x.key === level);
    return l ? l.minutes[scope || this.demoScope] : '';
  }
  demoText(level: string): string { return (this.demo?.levels || []).find((x: any) => x.key === level)?.text || ''; }
  demoMissing(): boolean {
    return this.demoLevel !== 'none' && ((this.demoScope === 'one' && (!this.demoIndustry || !this.demoCountry))
      || (this.demoAppsMode === 'only' && !this.demoAppKeys().length));
  }
  // v1.105.0 "Only these apps": demo data of the ticked apps (and what they need) only
  demoAppsMode: 'all' | 'only' = 'all';
  demoApps: { [key: string]: boolean } = {};
  demoAppKeys(): string[] { return Object.keys(this.demoApps).filter(k => this.demoApps[k]); }
  demoNeeds(a: any): string {
    return (a.needs || []).map((k: string) => (this.demo?.apps || []).find((x: any) => x.key === k)?.title || k).join(', ');
  }
  // v1.62.1 (user request 2 Nov): "Starting setup" – standard defaults (as before) or the setup of a branch of another company
  setupMode: 'standard' | 'copy' = 'standard';
  copySources: { id: number; name: string; schema_name: string }[] = [];
  copyFrom: any = '';
  copyBranches: { id: number; name: string; code: string }[] = [];
  copyBranch: any = '';
  copyBranchName = '';
  copyBranchCode = '';
  copyLoading = false;
  private loadCopySources(): void {
    this.http.get<any>(`${environment.apiBaseUrl}/users/api/company-copy-sources/`).subscribe({
      next: r => { this.copySources = r?.companies || []; },
      error: () => { this.copySources = []; },
    });
  }
  onCopyFrom(): void {
    this.copyBranches = []; this.copyBranch = ''; this.copyBranchName = ''; this.copyBranchCode = '';
    const c = this.copySources.find(x => String(x.id) === String(this.copyFrom));
    if (!c) { return; }
    this.copyLoading = true;
    this.http.get<any>(`${environment.apiBaseUrl}/organisation/api/Branch/?schema=${encodeURIComponent(c.schema_name)}`).subscribe({
      next: r => {
        const list = Array.isArray(r) ? r : (r?.results || []);
        this.copyBranches = list.map((b: any) => ({ id: b.id, name: b.branch_name, code: b.branch_code || '' }));
        this.copyLoading = false;
        if (this.copyBranches.length === 1) { this.copyBranch = String(this.copyBranches[0].id); this.onCopyBranch(); }
      },
      error: () => { this.copyLoading = false; this.copyBranches = []; },
    });
  }
  onCopyBranch(): void {
    const b = this.copyBranches.find(x => String(x.id) === String(this.copyBranch));
    this.copyBranchName = b ? b.name : '';
    this.copyBranchCode = b ? (b.code || '').toUpperCase() : '';
  }
  copySourceName(): string { return this.copySources.find(x => String(x.id) === String(this.copyFrom))?.name || ''; }
  copyMissing(): boolean {
    return this.setupMode === 'copy' && (!this.copyFrom || !this.copyBranch || !this.copyBranchName.trim() || !this.copyBranchCode.trim());
  }
  /** "Setup copied from X – Head office: 12 leave types, 8 salary components …" of the ready card */
  copiedText(): string {
    const c = this.job?.copied;
    if (!c || !c.source) { return ''; }
    const parts = (c.items || []).map((i: any) => `${i.count} ${i18nT(i.label)}`);
    const sep = document.documentElement.dir === 'rtl' ? '، ' : ', ';   // Arabic comma in Arabic
    return i18nT('Setup copied from {0} – {1}', [c.source, c.branch || '']) + (parts.length ? ': ' + parts.join(sep) : '');
  }
  copiedFailed(): string {
    const f = Object.keys(this.job?.copied?.failed || {});
    return f.length ? i18nT('Not copied (standard defaults kept): {0}', [f.map(x => i18nT(x)).join(', ')]) : '';
  }
  address_line1 : string = '';
  address_line2 : string = '';
  financial_year_start_month : string = '';
  financial_year : any = '';

  financial_year_start_day : string = '';
  state: any | undefined;

  state_label: string = ''; // For dynamically storing state_label

  timezone: string = '';
  city: string = '';
  pincode: string = '';

  users:any[]=[];
  countries:any[]=[];
  states: any[] = [];
  Currencies:any[]=[];
  


  logo: File | null = null;


  schemas: string[] = []; // Array to store schema names

  
  userId: number | null | undefined;
  userDetails: any;
  userDetailss: any[] = [];
  username: any;

  isLoading: boolean = false;

  constructor(
   
    private http: HttpClient,
    private authService: AuthenticationService,
    private userService: UserMasterService,
    private countryService:CountryService,
    private sessionService: SessionService,

   private ref:MatDialogRef<SchemaCreationComponent>,
   @Optional() @Inject(MAT_DIALOG_DATA) public data: any) {}

  // v1.106.16: an account owner of ZEO Cloud gets this full form too – the company is made for the account (plan, licences)
  get acc(): any { return this.data?.account || null; }
  dbKey = '';   // v1.106.16 the account's database the company is made in (shown when it has more than one)
  get accDbs(): any[] {
    const own = (this.acc?.databases || []).filter((d: any) => !d.state || d.state === 'ready');
    // v1.106.16 a shared plan trying own databases in its trial: the main database stays the default and is one of the choices
    return own.length && !own.some((d: any) => d.default) ? [{ key: '', label: i18nT('Main database'), default: true }, ...own] : own;
  }
  blocked: Record<string, string> = {};   // app key → why it cannot be ticked (not in the plan, licence ended, all places used)
  accNote = '';
  private loadAccountApps(): void {
    if (!this.acc) { return; }
    this.dbKey = this.data?.db || (this.accDbs.find((d: any) => d.default)?.key) || '';   // '' = the main database
    this.http.get<any>(`${environment.apiBaseUrl}/cloud/api/accounts/${this.acc.id}/subscription/`).subscribe({
      next: r => {
        this.blocked = {};
        for (const a of this.appChoices) {
          if (a.key === 'hrms' || a.key === 'documents' || a.key === 'people') { continue; }
          const l = r.apps?.[a.key];
          if (!l) { continue; }
          const full = l.companies && (l.used ?? 0) >= l.companies;
          if (l.state === 'none') { this.blocked[a.key] = 'not in plan'; }
          else if (l.state === 'expired') { this.blocked[a.key] = 'licence ended'; }
          else if (full) { this.blocked[a.key] = 'all places used'; }
        }
        this.untickBlocked();
      },
      error: () => { /* the server checks again on Create */ },
    });
  }
  untickBlocked(): void { for (const a of this.appChoices) { if (this.blocked[a.key]) { a.on = false; } } }


   ngOnInit(): void {
    this.loadAccountApps();   // v1.106.16
    setTimeout(() => this.ensureIndustryOptions(), 300);   // v1.105.4
    this._coaT = setInterval(() => this.ensureCoaChoice(), 500);   // v1.105.4 shown while Accounting is ticked
    this.loadDemoChoices();   // v1.73.15
    
    this.userId = this.sessionService.getUserId();
  
    if (this.userId !== null) {
      this.authService.getUserData(this.userId).subscribe(
        (userData: any) => {
          this.userDetails = userData;
          this.owner = this.userId; // Automatically set the owner to logged-in user ID

        },
        (error) => {
          console.error('Failed to fetch user details:', error);
        }
      );

      this.authService.getUserSchema(this.userId).subscribe(
        (userData: any) => {
          this.userDetailss = userData; // Store user schemas in userDetailss

          this.schemas = userData.map((schema: any) => schema.schema_name);
        },
        (error) => {
          console.error('Failed to fetch user schemas:', error);
        }
      );
    } else {
      console.error('User ID is null.');
    }

    this.loadUsers();
    this.loadCopySources();   // v1.62.1
  this.loadCountries();
  this.loadCurrencies();
   }

  //  onFileSelected(event: Event): void {
  //   const input = event.target as HTMLInputElement;
  //   if (input.files && input.files.length > 0) {
  //     this.logo = input.files[0];
  //   } else {
  //     this.logo = null;
  //   }
  // }

  selectedFiles!: File;

    selectedFile!: File | null;

   

    onlyFirstDayFilter = (d: Date | null): boolean => {

      const date = d || new Date();
    
      // Enable ONLY 1st day
      return date.getDate() === 1;
    };

  
  onFileSelected(event: any): void {
    this.selectedFile = event.target.files.length > 0 ? event.target.files[0] : null;
  }


  registerCatogary(): void {
    this.registerButtonClicked = true;


    // Financial year validation
if (this.financial_year) {

  const selectedDate = new Date(this.financial_year);

  if (selectedDate.getDate() !== 1) {

    alert('Financial year date must be the 1st day of a month.');

    return;
  }
}
  
    if ( !this.name || !this.country) {
      let errorMessage = '';
      // if (!this.schema_name) errorMessage += 'Location Name field is blank. ';
      if (!this.name) errorMessage += 'Name field is blank. ';
      alert(errorMessage.trim());
      return; // Exit the function if validation fails
    }
    if (this.copyMissing()) { return; }   // v1.62.1: the copy fields are shown in red under the "Starting setup" choice
    if (this.demoMissing()) { return; }   // v1.73.15: the industry / country of "One industry" are shown in red
  
    // Validation for spaces in the schema_name field


    // const schemaNameHasSpaces = /\s/.test(this.schema_name);
    // if (schemaNameHasSpaces) {
    //   alert('Schema name should not contain spaces.');
    //   return; // Exit the function if validation fails
    // }
  
    // Prepare FormData
   
    const companyData = new FormData();
    // companyData.append('schema_name', this.schema_name);
    companyData.append('name', this.name);
    companyData.append('owner', this.owner);
    
    companyData.append('country', this.country);
    companyData.append('currency', this.currency);
    companyData.append('timezone', this.timezone);

    companyData.append('industry_type', this.industry_type);
    if (this.sub_industry && this.subsOf(this.industry_type).length) { companyData.append('sub_industry', this.sub_industry); }   // v1.105.4
    if (this.chosenApps().includes('accounting')) { companyData.append('coa', this.coa); }   // v1.105.4 the chart of accounts choice
    if (!this.chosenApps().length) { return; }   // v1.21.0: at least one app
    companyData.append('apps', this.chosenApps().join(','));
    if (this.setupMode === 'copy' && this.copySources.length) {   // v1.62.1 (user request 2 Nov)
      companyData.append('setup_mode', 'copy');
      companyData.append('copy_from', String(this.copyFrom));
      companyData.append('copy_branch', String(this.copyBranch));
      companyData.append('copy_branch_name', this.copyBranchName.trim());
      companyData.append('copy_branch_code', this.copyBranchCode.trim().toUpperCase());
    }

    if (this.sampleLevel !== 'none') { companyData.append('sample_data', this.sampleLevel); }   // v1.106.5
    if (this.demo && this.demoLevel !== 'none') {   // v1.73.15 demo data – made in the background next to the new company
      companyData.append('demo_level', this.demoLevel);
      companyData.append('demo_scope', this.demoScope);
      if (this.demoScope === 'one') { companyData.append('demo_industry', this.demoIndustry); companyData.append('demo_country', this.demoCountry); }
      if (this.demoAppsMode === 'only' && this.demoAppKeys().length) { companyData.append('demo_apps', this.demoAppKeys().join(',')); }
    }

    companyData.append('address_line1', this.address_line1);

    companyData.append('address_line2', this.address_line2);
   // Financial Year
if (this.financial_year) {

  // v1.73.4: the local calendar day – toISOString() gave the UTC day, so 01/01/2026 was saved as 31/12/2025 in the UAE
  const formattedDate = zLocalIso(new Date(this.financial_year));

  companyData.append('financial_year', formattedDate);

}

    companyData.append('city', this.city);
    companyData.append('pincode',this.pincode);

  

  // ✅ Only append state if selected
  if (this.state) {
    companyData.append('state', this.state.toString());
  } else {
    companyData.append('state', '');  // backend will save null
  }
    if (this.selectedFile) {
      companyData.append('logo', this.selectedFile);
    }
    if (this.acc) {   // v1.106.16 made for the ZEO Cloud account (its plan, licences and users)
      companyData.append('account', String(this.acc.id));
      if (this.dbKey) { companyData.append('db', this.dbKey); }
    }

   
    this.isLoading = true;

    // Make API call – v1.26.0: answered at once with a job; the company is created in the background
    this.jobStep = 'Sending…';
    this.job = { state: 'running', percent: 0, step: 'Sending the form', detail: '', stages: [] };   // v1.62.1
    this.userService.getSchema(companyData).subscribe(
      (response: any) => {
        if (response && response.pending) {   // v1.106.16 the console approves new companies first
          this.isLoading = false; this.jobStep = ''; this.job = null;
          this.accNote = response.message || i18nT('Your request is sent to Adept for approval. You will get an e-mail when the company is ready.');
          return;
        }
        if (response && response.job) {
          this.demoJob = response.demo_job || '';   // v1.73.15
          if (response.demo_error) { this.jobNote = i18nT('Demo data was not started: {0}', [response.demo_error]); }
          this.watchJob(response.job);
          return;
        }
        this.isLoading = false;
        this.finishCreated(response?.name || this.name);
      },
      (error) => {
        this.isLoading = false;
        this.jobStep = '';
        this.job = null;
        const e = error?.error || {};
        const msgs: string[] = [];
        if (typeof e === 'string') msgs.push(e);
        else if (e.detail && String(e.detail).includes('copy the setup')) msgs.push(i18nT(e.detail));   // v1.62.1 copy refused (403)
        else Object.keys(e).forEach(k => msgs.push(`${k === 'detail' || k === 'error' ? '' : k + ': '}${Array.isArray(e[k]) ? e[k].join(' ') : e[k]}`));
        alert(msgs.join('\n') || 'The company could not be created. Please try again.');
      }
    );
  }

  jobStep = '';
  jobStepNo = 0;
  jobSteps = 5;
  /** v1.62.1: the job status shown by <z-job-progress> (%, what is being done, steps, time) */
  job: any = null;
  private created = '';
  private watchJob(job: string, tries = 0): void {
    this.userService.getCompanyJob(job).subscribe({
      next: (st: any) => {
        this.job = st;
        this.jobStep = st?.step || '';
        this.jobStepNo = st?.step_no || 0;
        this.jobSteps = st?.steps || 5;
        if (st?.state === 'done') {
          this.isLoading = false;
          const failed = Object.keys(st.failed || {});
          // v1.62.1: no pop-up – the progress card shows "ready" (and what could not be set up) with an Open button
          this.created = st.name || this.name;
          if (failed.length) { this.job = { ...st, detail: '' }; this.jobNote = `Not set up: ${failed.join(', ')} – activate them in Settings → Apps.`; }
          if (this.demoJob) {   // v1.73.15
            const n = this.demoScope === 'one' ? 1 : 14;   // v1.105.4 trading and services
            this.jobNote = [this.jobNote, i18nT('The demo data is being made in the background (about {0} minutes) – {1} demo companies appear in Choose a company, marked "Demo", as soon as each one is ready.',
              [this.demoMinutes(this.demoLevel), n])].filter(Boolean).join(' ');
          }
        } else if (st?.state === 'failed') {
          this.isLoading = false;
          this.jobStep = '';
        } else {
          setTimeout(() => this.watchJob(job, tries + 1), 1500);
        }
      },
      error: () => {
        if (tries < 240) setTimeout(() => this.watchJob(job, tries + 1), 4000);
        else { this.isLoading = false; this.job = { ...(this.job || {}), state: 'failed', error: 'The company is still being created. Refresh the company list in a few minutes.' }; }
      }
    });
  }

  jobNote = '';
  /** v1.62.1 (user request 2 Nov): switch to the new company (the same keys as Choose a company) and open its Get started page */
  startSetup(): void {
    const sc = this.job?.schema; if (!sc) { this.openCreated(); return; }
    try {
      localStorage.setItem('selectedSchema', sc);
      if (this.job?.company_id) { localStorage.setItem('selectedSchemaId', String(this.job.company_id)); }
      localStorage.setItem('selectedSchemaStateLabel', '');
      localStorage.setItem('zeo:lastCompany', sc);
      const r = JSON.parse(localStorage.getItem('zeoRecentCompanies') || '[]');
      localStorage.setItem('zeoRecentCompanies', JSON.stringify([sc, ...r.filter((x: string) => x !== sc)].slice(0, 8)));
    } catch { /* storage blocked */ }
    this.ref.close('created');
    window.location.href = '/main-sidebar/settings/app-setup';   // v1.102.0 the setup of every app, in order (a full load, so every service starts with the new company)
  }
  openCreated(): void {
    this.ref.close('created');
    window.location.reload();
  }

  private finishCreated(name: string, note = ''): void {
    this.jobStep = '';
    alert(`Company "${name}" is ready.${note ? '\n' + note : ''}`);
    this.ref.close('created');
    window.location.reload();
  }
  

  
// onCountryChange(): void {
//   if (this.country !== undefined) {
//     this.loadStatesByCountry();
//   }
// }

// onCountryChange(): void {

//   if (this.country !== undefined) {

//     // Load states
//     this.loadStatesByCountry();

//     // Find selected country object
//     const selectedCountry = this.countries.find(
//       (c: any) => c.id == this.country
//     );

//     // Set timezone automatically
//     if (selectedCountry) {
//       this.timezone = selectedCountry.timezone;
//     } else {
//       this.timezone = '';
//     }
//   }
// }

onCountryChange(): void {

  if (this.country !== undefined) {

    // Load states
    this.loadStatesByCountry();

    // Find selected country object
    const selectedCountry = this.countries.find(
      (c: any) => c.id == this.country
    );

    if (selectedCountry) {

      // Set timezone
      this.timezone = selectedCountry.timezone;

      // Set currencies
      this.Currencies = selectedCountry.currency || [];

      // Auto select first currency
      if (this.Currencies.length > 0) {

        this.currency = this.Currencies[0].id;

      } else {

        this.currency = '';

      }

    } else {

      this.timezone = '';
      this.Currencies = [];
      this.currency = '';

    }
  }
}

loadStatesByCountry(): void {
  this.countryService.getStatesByCountryId(this.country!).subscribe(
    (result: any) => {
      console.log('State Response:', result);
      this.states = result.states; // Accessing the 'states' array
      this.state_label = result.state_label; // Accessing the dynamic state label
    },
    (error) => {
      console.error('Error fetching states:', error);
    }
  );
}

  
  

  loadCountries(): void {
    this.countryService.getCountries().subscribe(
      (result: any) => {
        this.countries = result;
      },
      (error) => {
        console.error('Error fetching countries:', error);
      }
    );
  }


  loadCurrencies(): void {
    this.countryService.getCurrencies().subscribe(
      (result: any) => {
        this.Currencies = result;
      },
      (error) => {
        console.error('Error fetching Currencies:', error);
      }
    );
  }
  loadUsers(): void {
    this.userService.getUsers().subscribe(
      (result: any) => {
        this.users = result;
      },
      (error) => {
        console.error('Error fetching countries:', error);
      }
    );
  }


  ClosePopup(){
    this.ref.close('Closed using function')
  }


}
