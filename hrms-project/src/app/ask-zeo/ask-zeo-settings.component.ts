import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AskZeoApi } from './ask-zeo.service';

/**
 * v1.71.0 / v1.72.0 – Settings › Ask ZEO (company administrator): the company switches, company documents, the monthly summary, the use of Ask ZEO this month (questions, AI
 * calls, tokens and cost), who asked what and every change made via Ask ZEO (with Undo).
 */
@Component({
  selector: 'app-ask-zeo-settings',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  styleUrls: ['../leave-policy/leave-policy.css', '../org-structure/org-structure.css'],
  styles: ['.az-wait{margin-bottom:12px}.az-req{font-style:italic;margin:6px 0}', '.az-pre{white-space:pre-wrap;font:13px/1.5 inherit;background:#f7f8fa;padding:10px;border-radius:8px;max-height:360px;overflow:auto}'],
  template: `
<div class="container os-wrap">
  <div class="comapny_section">
    <div class="header_section"><div class="lp-head">
      <div><h1 class="page-title">Ask ZEO</h1>
        <p class="lp-desc">What Ask ZEO may do in this company, how much it was used and what it changed.</p></div>
      <div class="lp-actions" *ngIf="f"><button type="button" class="lp-btn primary" (click)="save()" [disabled]="busy">{{ busy ? 'Saving…' : 'Save changes' }}</button></div>
    </div></div>
    <div class="com_list mt-4">
      <div class="lp-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</div>
      <ng-container *ngIf="f">
        <div class="os-facts" *ngIf="u">
          <div><span>Questions this month</span><b>{{ u.questions }}</b><small>{{ u.ai_questions }} <span>answered with the AI</span></small></div>
          <div><span>AI calls this month</span><b>{{ u.ai_calls }}</b><small>Every step of an answer counts</small></div>
          <div><span>Tokens</span><b>{{ u.tokens_in | number }} / {{ u.tokens_out | number }}</b><small>in / out</small></div>
          <div><span>Estimated AI cost</span><b>USD {{ u.cost_usd }}</b><small><ng-container *ngIf="+u.budget_usd > 0"><span>Budget</span> USD {{ u.budget_usd }}</ng-container><span *ngIf="!(+u.budget_usd > 0)">No budget set</span></small><!-- v1.73.3: texts the page translator finds --></div>
        </div>

        <div class="os-sec">Switches</div>
        <div class="os-grid">
          <div class="os-card" [class.on]="f.enabled"><h3>Ask ZEO
            <label class="os-switch"><input type="checkbox" [(ngModel)]="f.enabled" aria-label="Ask ZEO on"><span class="tr"></span>{{ f.enabled ? 'On' : 'Off' }}</label></h3>
            <p>Users of this company can ask questions (always with their own rights).</p></div>
          <div class="os-card" [class.on]="f.may_change_setup"><h3>Ask ZEO may change setup
            <label class="os-switch"><input type="checkbox" [(ngModel)]="f.may_change_setup" aria-label="Ask ZEO may change setup"><span class="tr"></span>{{ f.may_change_setup ? 'On' : 'Off' }}</label></h3>
            <p>Off: Ask ZEO only proposes setup and data changes. On: a user with the right can confirm them; each is recorded "via Ask ZEO" and can be undone.</p></div>
          <div class="os-card" [class.on]="f.employees_may_ask"><h3>Employees may ask
            <label class="os-switch"><input type="checkbox" [(ngModel)]="f.employees_may_ask" aria-label="Employees may ask"><span class="tr"></span>{{ f.employees_may_ask ? 'On' : 'Off' }}</label></h3>
            <p>Self-service users ask about their own leave, payslips and documents.</p></div>
          <div class="os-card" [class.on]="f.hide_salary"><h3>Keep salaries from the AI
            <label class="os-switch"><input type="checkbox" [(ngModel)]="f.hide_salary" aria-label="Keep salaries from the AI"><span class="tr"></span>{{ f.hide_salary ? 'On' : 'Off' }}</label></h3>
            <p>Salary amounts are never sent to the AI; totals are worked out on the server.</p></div>
          <div class="os-card" [class.on]="f.mask_names"><h3>Mask employee names
            <label class="os-switch"><input type="checkbox" [(ngModel)]="f.mask_names" aria-label="Mask employee names"><span class="tr"></span>{{ f.mask_names ? 'On' : 'Off' }}</label></h3>
            <p>Names are replaced by employee codes before anything is sent to the AI.</p></div>
          <div class="os-card" [class.on]="f.summary_email"><h3>Monthly AI summary e-mail
            <label class="os-switch"><input type="checkbox" [(ngModel)]="f.summary_email" aria-label="Monthly AI summary e-mail"><span class="tr"></span>{{ f.summary_email ? 'On' : 'Off' }}</label></h3>
            <p>Payroll changes and why, expiring documents, absence and overtime outliers – on the 1st of the month.</p></div>
        </div>

        <div class="os-sec">AI cost controls</div>
        <div class="lp-form">
          <label>Monthly budget (USD)<input type="number" min="0" max="99999" step="1" [(ngModel)]="f.monthly_budget_usd" aria-label="Monthly budget in USD">
            <small class="ai-hint">0 = no budget. When the budget is used up, Ask ZEO answers without the AI until the next month.</small></label>
          <label>Model for Ask ZEO<input type="text" maxlength="120" [(ngModel)]="f.model_ask" placeholder="as in AI settings" aria-label="Model for Ask ZEO"></label>
          <label>Smaller model (documents, mapping)<input type="text" maxlength="120" [(ngModel)]="f.model_small" placeholder="as in AI settings" aria-label="Smaller model"></label>
          <label>Price per million input tokens (USD)<input type="number" min="0" step="0.01" [(ngModel)]="f.price_in_per_mtok" aria-label="Price per million input tokens"></label>
          <label>Price per million output tokens (USD)<input type="number" min="0" step="0.01" [(ngModel)]="f.price_out_per_mtok" aria-label="Price per million output tokens"></label>
          <label class="wide">Summary e-mail to<input type="text" maxlength="2000" [(ngModel)]="f.summary_to" placeholder="empty = the company administrators" aria-label="Summary e-mail to"></label>
        </div>

        <div class="os-sec">Company documents</div>
        <p class="lp-muted">Policies, the employee handbook and SOPs Ask ZEO answers from (PDF, Word, text). Each answer names the document and the section.</p>
        <div class="lp-form">
          <label>File<input #docIn type="file" accept=".pdf,.docx,.txt,.md" (change)="docFile = $any($event.target).files?.[0] || null" aria-label="Document file"></label>
          <label>Title<input type="text" maxlength="200" [(ngModel)]="doc.title" placeholder="from the file name" aria-label="Document title"></label>
          <label>Kind<select [(ngModel)]="doc.kind" aria-label="Document kind"><option value="policy">Policy</option><option value="handbook">Employee handbook</option>
            <option value="sop">SOP / procedure</option><option value="other">Other</option></select></label>
          <label>Who may read it<select [(ngModel)]="doc.access" aria-label="Who may read it"><option value="all">Everybody in the company</option>
            <option value="backoffice">HR and managers</option><option value="admin">Administrators only</option></select></label>
          <label>Only branches (numbers, optional)<input type="text" maxlength="200" [(ngModel)]="doc.branches" placeholder="every branch" aria-label="Only branches"></label>
          <label><span>&nbsp;</span><button type="button" class="lp-btn primary" (click)="addDoc(docIn)" [disabled]="busy || !docFile">Add document</button></label>
        </div>
        <div class="table-responsive" *ngIf="docs?.length"><table class="table">
          <thead><tr><th>Document</th><th>Kind</th><th>Who may read it</th><th>Sections</th><th>Added by</th><th></th></tr></thead>
          <tbody><tr *ngFor="let d of docs"><td dir="auto">{{ d.title }}<br><small class="lp-muted">{{ d.file_name }}</small></td><td>{{ d.kind_label }}</td>
            <td>{{ d.access_label }}<span *ngIf="d.branches.length"> · {{ branchNames(d) }}</span></td><td>{{ d.sections }}</td><td>{{ d.uploaded_by }}</td>
            <td><button type="button" class="lp-btn" (click)="toggleDoc(d)" [disabled]="busy">{{ d.active ? 'Switch off' : 'Switch on' }}</button>
              <button type="button" class="lp-btn" (click)="delDoc(d)" [disabled]="busy">Remove</button></td></tr></tbody></table></div>

        <div class="os-sec">Monthly summary e-mail</div>
        <p class="lp-muted">See the summary of last month now. It is sent on the 1st of each month when the switch above is on.</p>
        <div class="lp-actions"><button type="button" class="lp-btn" (click)="preview()" [disabled]="busy">Show the summary now</button>
          <button type="button" class="lp-btn" *ngIf="sum" (click)="preview(true)" [disabled]="busy">Send it now</button></div>
        <div class="os-card" *ngIf="sum"><h3 dir="auto">{{ sum.subject }}</h3><p class="lp-muted">To: {{ sum.to.join(', ') || '–' }} · {{ sum.mode === 'ai' ? 'written by the AI' : 'plain list' }}</p>
          <pre class="az-pre" dir="auto">{{ sum.text }}</pre></div>

        <ng-container *ngIf="h?.waiting?.length">   <!-- v1.73.17 drafts of AI tools (API keys) -->
        <div class="os-sec" data-ai-waiting>Waiting for approval</div>
        <p class="lp-muted">Changes proposed by AI tools with an API key (Settings › API keys). Nothing is changed before you approve.</p>
        <div class="os-card az-wait" *ngFor="let c of h.waiting" [attr.data-ai-change]="c.id">
          <h3 dir="auto">{{ c.title }}</h3>
          <p class="lp-muted">API key <b>{{ c.api_key }}</b> · {{ c.scope }} · {{ c.created_at | date:'dd/MM/yyyy HH:mm' }} · for {{ c.user }}</p>
          <p dir="auto" class="az-req">“{{ c.request }}”</p>
          <p *ngIf="c.summary" class="lp-muted" dir="auto">{{ c.summary }}</p>
          <div class="table-responsive" *ngIf="c.rows?.length"><table class="table">
            <thead><tr><th>Record</th><th>Field</th><th>Before</th><th>After</th></tr></thead>
            <tbody><tr *ngFor="let r of c.rows.slice(0, 30)"><td dir="auto">{{ r.record }}</td><td>{{ r.field }}</td><td dir="auto">{{ show(r.before) }}</td><td dir="auto">{{ show(r.after) }}</td></tr></tbody></table></div>
          <div class="lp-actions"><button type="button" class="lp-btn primary" (click)="decide(c, 'confirm')" [disabled]="busy" data-ai-approve>Approve</button>
            <button type="button" class="lp-btn" (click)="decide(c, 'reject')" [disabled]="busy" data-ai-reject>Reject</button></div>
        </div>
        </ng-container>

        <div class="os-sec">Changes made via Ask ZEO</div>
        <p class="lp-muted" *ngIf="!h?.changes?.length">No changes yet.</p>
        <div class="table-responsive" *ngIf="h?.changes?.length"><table class="table">
          <thead><tr><th>When</th><th>Who</th><th>Change</th><th>State</th><th></th></tr></thead>
          <tbody><tr *ngFor="let c of h.changes">
            <td>{{ c.applied_at || c.created_at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ c.user }}<small class="lp-muted d-block" *ngIf="c.api_key" data-ai-via>API key {{ c.api_key }}</small></td><td>{{ c.title }}</td>
            <td>{{ c.state_label }}<span *ngIf="c.undone_by"> ({{ c.undone_by }})</span><small class="lp-muted d-block" *ngIf="c.approved_by">approved by {{ c.approved_by }}</small><small class="lp-muted d-block" *ngIf="c.rejected_by">rejected by {{ c.rejected_by }}</small></td>
            <td><button type="button" class="lp-btn" *ngIf="c.undoable" (click)="undo(c)" [disabled]="busy">Undo</button></td></tr></tbody></table></div>

        <div class="os-sec">Who asked what</div>
        <p class="lp-muted" *ngIf="!h?.questions?.length">No questions yet.</p>
        <div class="table-responsive" *ngIf="h?.questions?.length"><table class="table">
          <thead><tr><th>When</th><th>Who</th><th>Question</th><th>Answered from</th></tr></thead>
          <tbody><tr *ngFor="let r of h.questions"><td>{{ r.at | date:'dd/MM/yyyy HH:mm' }}</td><td>{{ r.user }}</td><td dir="auto">{{ r.question }}</td>
            <td>{{ src(r.source) }}{{ r.mode === 'ai' ? ' · AI' : '' }}</td></tr></tbody></table></div>
      </ng-container>
    </div>
  </div>
</div>`,
})
export class AskZeoSettingsComponent implements OnInit {
  f: any = null; u: any = null; h: any = null;
  docs: any[] = []; docFile: File | null = null; doc: any = { title: '', kind: 'policy', access: 'all', branches: '' }; sum: any = null;
  busy = false; msg = ''; err = false;
  constructor(private api: AskZeoApi, private cd: ChangeDetectorRef) {}

  async ngOnInit(): Promise<void> { await this.load(); }

  src(s: string): string { return ({ data: 'Company data', document: 'Company document', general: 'General knowledge', help: 'ZEO help', check: 'ZEO check' } as any)[s] || s || '–'; }

  async load(): Promise<void> {
    try {
      [this.f, this.u, this.h, this.docs] = await Promise.all([this.api.settings(), this.api.usage(), this.api.history(), this.api.documents()]);
    } catch (e) { this.msg = AskZeoApi.error(e, 'The Ask ZEO settings could not be loaded.'); this.err = true; }
    this.cd.markForCheck();
  }

  async save(): Promise<void> {
    this.busy = true; this.msg = '';
    const keys = ['enabled', 'may_change_setup', 'employees_may_ask', 'hide_salary', 'mask_names', 'monthly_budget_usd', 'model_ask', 'model_small',
      'price_in_per_mtok', 'price_out_per_mtok', 'summary_email', 'summary_to'];
    const body: any = {}; keys.forEach(k => body[k] = this.f[k]);
    try { this.f = await this.api.saveSettings(body); this.msg = 'Saved.'; this.err = false; }
    catch (e) { this.msg = AskZeoApi.error(e, 'The settings could not be saved.'); this.err = true; }
    this.busy = false; this.cd.markForCheck();
  }

  async undo(c: any): Promise<void> {
    this.busy = true; this.msg = '';
    try { await this.api.change(c.id, 'undo'); this.msg = 'Undone.'; this.err = false; this.h = await this.api.history(); }
    catch (e) { this.msg = AskZeoApi.error(e); this.err = true; }
    this.busy = false; this.cd.markForCheck();
  }

  // v1.73.17 an AI tool's draft: Approve makes it as this administrator, Reject keeps it in the log
  async decide(c: any, action: 'confirm' | 'reject'): Promise<void> {
    this.busy = true; this.msg = '';
    try { await this.api.change(c.id, action); this.msg = action === 'confirm' ? 'Approved – the change is made.' : 'Rejected.'; this.err = false; }
    catch (e) { this.msg = AskZeoApi.error(e); this.err = true; }
    try { this.h = await this.api.history(); } catch { /* shown on the next load */ }
    this.busy = false; this.cd.markForCheck();
  }
  show(v: any): string { return v === null || v === undefined || v === '' ? '–' : (typeof v === 'object' ? JSON.stringify(v).slice(0, 120) : String(v)); }

  branchNames(d: any): string { return d.branches.map((b: any) => b.name).join(', '); }

  private async run(fn: () => Promise<any>, ok: string): Promise<void> {
    this.busy = true; this.msg = '';
    try { await fn(); this.msg = ok; this.err = false; } catch (e) { this.msg = AskZeoApi.error(e); this.err = true; }
    this.busy = false; this.cd.markForCheck();
  }

  addDoc(input?: HTMLInputElement): Promise<void> {
    return this.run(async () => {
      await this.api.addDocument(this.docFile as File, this.doc.title, this.doc.kind, this.doc.access, this.doc.branches);
      this.docs = await this.api.documents(); this.docFile = null; if (input) { input.value = ''; } this.doc = { title: '', kind: 'policy', access: 'all', branches: '' };
    }, 'Document added – Ask ZEO answers from it now.');
  }
  toggleDoc(d: any): Promise<void> {
    return this.run(async () => { await this.api.saveDocument(d.id, { active: !d.active }); this.docs = await this.api.documents(); }, 'Saved.');
  }
  delDoc(d: any): Promise<void> {
    return this.run(async () => { await this.api.deleteDocument(d.id); this.docs = await this.api.documents(); }, 'Removed.');
  }
  preview(send = false): Promise<void> {
    return this.run(async () => { this.sum = await this.api.summary(send); }, send ? 'Sent.' : '');
  }
}
