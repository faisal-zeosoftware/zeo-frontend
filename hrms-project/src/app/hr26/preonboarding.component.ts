import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { ZApi } from '../shared-ui/z-api';
import { zConfirm } from '../shared-ui/z-confirm';
import { I18N_UI } from '../shared-ui/i18n.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';

/** v1.67.26 (pending item 1.62.12, item 233) – HR side of the pre-onboarding portal: send the private link to the candidate of an
 *  accepted offer, follow what they filled and uploaded, accept or return it. */
@Component({
  selector: 'z26-preonboarding',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule, RouterModule],
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', './z26.css'],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title"><button type="button" class="ex-btn sm" (click)="back()" aria-label="Back">‹</button> Pre-onboarding {{ offer?.candidate_name ? '– ' + offer.candidate_name : '' }}</h1>
    <p class="ex-desc">The new joiner's own page before the first day: a private link (no login) to fill the details HR needs and upload the documents. The accepted answers go to the employee record when the employee is created.</p></div></div></div>
  <div class="com_list mt-4">
    <p class="hs-note err" *ngIf="err" data-pre-err>{{ err }}</p>
    <p class="hs-note ok" *ngIf="ok" data-pre-ok>{{ ok }}</p>
    <div class="hs-card" *ngIf="offer">
      <div class="z26-row"><b>{{ offer.position_title }}</b><span class="hs-muted">· joins {{ offer.joining_date | date:'dd/MM/yyyy' }} · offer {{ offer.document_number }}</span>
        <span class="z26-pill" [ngClass]="cls(d?.status)" data-pre-status>{{ d?.status_label || 'Not sent yet' }}</span></div>
    </div>
    <div class="hs-card" *ngIf="d && d.status !== 'accepted'">
      <h3>{{ d.status ? 'Send the link again' : 'Send the link' }}</h3>
      <div class="z26-form">
        <label class="wide">Welcome message (optional)<textarea [(ngModel)]="msg" data-pre-msg placeholder="Welcome! Please send your details before your first day."></textarea></label>
        <label>The link stays open (days)<input type="number" min="3" max="90" [(ngModel)]="days" data-pre-days></label>
      </div>
      <h4 style="margin:8px 0 4px">Documents to upload</h4>
      <div class="hs-scroll"><table class="hs-table z26-tbl" zPlain><tr><th>Document</th><th>Required</th><th></th></tr>
        <tr *ngFor="let x of docs; let i = index"><td><input [(ngModel)]="x.label" [attr.data-pre-doc]="i"></td><td style="text-align:center"><input type="checkbox" [(ngModel)]="x.required"></td>
          <td><button type="button" class="ex-btn sm" (click)="docs.splice(i, 1)" aria-label="Remove">×</button></td></tr></table></div>
      <button type="button" class="hs-rlink" (click)="docs.push({ label: '', required: false })">+ Add document</button>
      <div class="z26-row" style="margin-top:10px"><button type="button" class="ex-btn primary" (click)="send()" [disabled]="busy" data-pre-send>{{ d.status ? 'Send a new link' : 'Send the link' }}</button>
        <span class="hs-muted" *ngIf="d.status">A new link stops the old one.</span></div>
    </div>
    <div class="hs-card" *ngIf="d?.status">
      <h3>The candidate's answers</h3>
      <p class="hs-muted">Link: <span class="z26-mono" data-pre-link>{{ d.link }}</span> · open until {{ d.expires_on | date:'dd/MM/yyyy' }}</p>
      <p class="hs-note info" *ngIf="d.missing?.length && d.status !== 'accepted'">Still missing: {{ missingLabels() }}</p>
      <div class="hs-scroll"><table class="hs-table" zPlain><tr><th>Field</th><th>Answer</th></tr>
        <tr *ngFor="let f of d.fields" [attr.data-pre-field]="f.key"><td>{{ f.label }}{{ f.required ? ' *' : '' }}</td><td>{{ d.details?.[f.key] || '–' }}</td></tr></table></div>
      <h4 style="margin:12px 0 4px">Documents</h4>
      <div class="hs-ev" *ngFor="let x of d.documents"><div class="t"><b>{{ x.label }}</b>{{ x.required ? ' *' : '' }}
        <span *ngFor="let f of x.files"> · <a class="za-a" (click)="file(f)" [attr.data-pre-file]="f.id">{{ f.name }}</a></span>
        <span class="hs-muted" *ngIf="!x.files.length"> · not uploaded</span></div></div>
      <p class="hs-note warn" *ngFor="let w of d.warnings || []" data-pre-warn>{{ w }}</p>
      <div class="z26-row" style="margin-top:12px" *ngIf="d.status === 'submitted'">
        <button type="button" class="ex-btn primary" (click)="review('accept')" [disabled]="busy" data-pre-accept>Accept</button>
        <input [(ngModel)]="note" placeholder="What should the candidate correct?" style="flex:1;min-width:220px" data-pre-note>
        <button type="button" class="ex-btn" (click)="review('return')" [disabled]="busy" data-pre-return>Return to the candidate</button></div>
      <p class="hs-note ok" *ngIf="d.status === 'accepted'">Accepted {{ d.reviewed_at | date:'dd/MM/yyyy HH:mm' }}{{ d.applied_at ? ' – copied to the employee record ' + (d.applied_at | date:'dd/MM/yyyy') : ' – copied to the employee record when the employee is created' }}.</p>
    </div>
  </div>
</div></div>`,
})
export class PreOnboardingComponent implements OnInit {
  api: ZApi; id = 0; offer: any = null; d: any = null; err = ''; ok = ''; busy = false;
  msg = ''; days = 21; note = ''; docs: any[] = [];
  constructor(private http: HttpClient, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }

  async ngOnInit(): Promise<void> { this.id = +(this.route.snapshot.paramMap.get('id') || 0); await this.load(); }
  async load(): Promise<void> {
    try {
      this.offer = await this.api.get(`recruitment/api/offers/${this.id}/`);
      this.d = await this.api.get(`recruitment/api/offers/${this.id}/preonboarding/`);
      this.docs = (this.d.documents?.length ? this.d.documents : [
        { key: 'passport', label: 'Passport (photo page)', required: true }, { key: 'photo', label: 'Passport-size photo (white background)', required: true },
        { key: 'education', label: 'Highest education certificate', required: true }, { key: 'visa', label: 'Current UAE visa (if you are in the UAE)', required: false },
        { key: 'emirates_id', label: 'Emirates ID (front and back, if you have one)', required: false }, { key: 'experience', label: 'Experience letters of previous employers', required: false },
      ]).map((x: any) => ({ key: x.key, label: x.label, required: x.required }));
      this.msg = this.d.message || this.msg;
    } catch (e) { this.err = ZApi.err(e); }
    this.cd.markForCheck();
  }
  cls(s: string): string { return s === 'accepted' ? 'ok' : s === 'submitted' ? 'info' : s === 'returned' ? 'warn' : ''; }
  missingLabels(): string {
    const lb: any = {}; (this.d.fields || []).forEach((f: any) => lb[f.key] = f.label); (this.d.documents || []).forEach((x: any) => lb[x.key] = x.label);
    return (this.d.missing || []).map((k: string) => lb[k] || k).join(', ');
  }
  async send(): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try {
      const r: any = await this.api.post(`recruitment/api/offers/${this.id}/preonboarding/`, { message: this.msg, days: this.days, documents: this.docs.filter(x => (x.label || '').trim()) });
      this.d = r; this.ok = r.mailed ? 'Sent – the candidate has the link by e-mail.' : 'The link is ready – the e-mail could not be sent (no mail server); copy the link to the candidate.';
    } catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async review(decision: string): Promise<void> {
    if (decision === 'accept' && !(await zConfirm('Accept the details? They go to the employee record when the employee is created.'))) { return; }
    this.busy = true; this.err = ''; this.ok = '';
    try { this.d = await this.api.post(`recruitment/api/offers/${this.id}/preonboarding/review/`, { decision, note: this.note }); this.ok = decision === 'accept' ? 'Accepted.' : 'Returned – the candidate is asked to correct it.'; }
    catch (e) { this.err = ZApi.err(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async file(f: any): Promise<void> { try { await this.api.download(`recruitment/api/preonboarding-files/${f.id}/`, {}, f.name); } catch (e) { this.err = ZApi.err(e); this.cd.markForCheck(); } }
  back(): void { this.router.navigate(['/main-sidebar/recruitment-options/onboarding']); }
}

/** v1.67.26 – the candidate's own page (no login): /welcome/<company>/<token>. */
@Component({
  selector: 'z26-welcome',
  standalone: true,
  imports: [CommonModule, FormsModule, ...I18N_UI],
  styleUrls: ['./z26.css'],
  styles: [`:host { display: block; min-height: 100vh; background: #f6f7f9; color: #1d2330; font-size: 15px; }
    .wl-top { background: #2f3a8f; color: #fff; } .wl-in { max-width: 860px; margin: 0 auto; padding: 22px 20px; }
    .wl-top h1 { margin: 6px 0 4px; font-size: 26px; } .wl-card { background: #fff; border: 1px solid #e3e6ea; border-radius: 12px; padding: 18px; margin: 16px 0; }
    .wl-card h2 { font-size: 17px; margin: 0 0 8px; } .wl-note { padding: 10px 12px; border-radius: 8px; background: #eef0ff; margin: 10px 0; }
    .wl-note.err { background: #fde2e1; color: #8f1d14; } .wl-note.ok { background: #e3f6ea; color: #14532d; } .wl-note.warn { background: #fff3dd; color: #6b4600; }
    .wl-doc { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; padding: 8px 0; border-bottom: 1px solid #f0f1f5; }
    .wl-doc b { min-width: 260px; font-weight: 600; } .wl-btn { font: inherit; padding: 9px 16px; border-radius: 8px; border: 1px solid #c9cdda; background: #fff; cursor: pointer; }
    .wl-btn.primary { background: #2f3a8f; color: #fff; border-color: #2f3a8f; } .wl-btn:disabled { opacity: .55; cursor: default; }
    .wl-x { border: 0; background: none; color: #b42318; cursor: pointer; font: inherit; }`],
  template: `
<div class="wl-top"><div class="wl-in"><div>{{ d?.company }}</div><h1>Welcome{{ d ? ', ' + d.candidate : '' }}</h1>
  <div *ngIf="d">{{ d.position }}{{ d.branch ? ' · ' + d.branch : '' }} · first day {{ d.joining_date | date:'dd/MM/yyyy' }}</div></div></div>
<div class="wl-in">
  <div class="wl-note err" *ngIf="fatal" data-wl-fatal>{{ fatal }}</div>
  <ng-container *ngIf="d">
    <div class="wl-note" *ngIf="d.message" style="white-space:pre-line">{{ d.message }}</div>
    <div class="wl-note warn" *ngIf="d.hr_note" data-wl-hrnote>HR asks you to correct: {{ d.hr_note }}</div>
    <div class="wl-note ok" *ngIf="!d.editable" data-wl-done>Thank you – HR has your details{{ d.status === 'accepted' ? ' and accepted them' : ' and will check them' }}. See you on your first day.</div>
    <div class="wl-card"><h2>Your details</h2>
      <div class="z26-form">
        <label *ngFor="let f of d.fields" [class.wide]="f.kind === 'text' && f.key.includes('address')">{{ f.label }}{{ f.required ? ' *' : '' }}
          <select *ngIf="f.kind.startsWith('choice:')" [(ngModel)]="v[f.key]" [disabled]="!d.editable" [attr.data-wl]="f.key"><option value=""></option><option *ngFor="let o of opts(f.kind)" [value]="o[0]">{{ o[1] }}</option></select>
          <input *ngIf="!f.kind.startsWith('choice:')" [type]="f.kind === 'date' ? 'date' : f.kind === 'email' ? 'email' : 'text'" [(ngModel)]="v[f.key]" [disabled]="!d.editable" [attr.data-wl]="f.key">
        </label>
      </div>
      <button type="button" class="wl-btn" *ngIf="d.editable" (click)="save(false)" [disabled]="busy" data-wl-save>Save</button>
    </div>
    <div class="wl-card"><h2>Documents</h2><p style="margin:0 0 6px;color:#6b7185;font-size:13px">PDF, JPG or PNG, up to 8 MB each.</p>
      <div class="wl-doc" *ngFor="let x of d.documents" [attr.data-wl-doc]="x.key"><b>{{ x.label }}{{ x.required ? ' *' : '' }}</b>
        <span *ngFor="let f of x.files">{{ f.name }} <button type="button" class="wl-x" *ngIf="d.editable" (click)="remove(f)" aria-label="Remove">×</button></span>
        <input type="file" *ngIf="d.editable" accept=".pdf,.jpg,.jpeg,.png" (change)="upload(x.key, $any($event.target).files?.[0]); $any($event.target).value = ''" [attr.data-wl-file]="x.key"></div>
    </div>
    <div class="wl-note err" *ngIf="err" data-wl-err>{{ err }}</div>
    <div class="wl-note ok" *ngIf="ok" data-wl-ok>{{ ok }}</div>
    <button type="button" class="wl-btn primary" *ngIf="d.editable" (click)="save(true)" [disabled]="busy" data-wl-submit>Send to HR</button>
  </ng-container>
</div>`,
})
export class WelcomePublicComponent implements OnInit {
  company = ''; token = ''; d: any = null; v: any = {}; err = ''; ok = ''; fatal = ''; busy = false;
  private base = `${environment.apiBaseUrl}/recruitment/api/welcome`;
  constructor(private http: HttpClient, private route: ActivatedRoute, private cd: ChangeDetectorRef) {}
  async ngOnInit(): Promise<void> {
    this.company = this.route.snapshot.paramMap.get('company') || ''; this.token = this.route.snapshot.paramMap.get('token') || '';
    try { this.set(await firstValueFrom(this.http.get<any>(`${this.base}/${this.token}/`, { params: { schema: this.company } }))); }
    catch (e) { this.fatal = httpErrorText(e) || 'This link is not valid.'; }
    this.cd.markForCheck();
  }
  set(d: any): void { this.d = d; this.v = { ...(d.details || {}) }; }
  opts(kind: string): string[][] { return kind.slice(7).split('|').map(x => x.split('=')); }
  async save(submit: boolean): Promise<void> {
    this.busy = true; this.err = ''; this.ok = '';
    try { this.set(await firstValueFrom(this.http.post<any>(`${this.base}/${this.token}/`, { details: this.v, submit }, { params: { schema: this.company } })));
      this.ok = submit ? 'Sent to HR.' : 'Saved.'; }
    catch (e) { this.err = httpErrorText(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async upload(key: string, f: File | undefined): Promise<void> {
    if (!f) { return; }
    const fd = new FormData(); fd.append('key', key); fd.append('file', f);
    this.busy = true; this.err = '';
    try { const r = await firstValueFrom(this.http.post<any>(`${this.base}/${this.token}/upload/`, fd, { params: { schema: this.company } })); this.d.documents = r.documents; this.d.missing = r.missing; this.ok = 'Uploaded.'; }
    catch (e) { this.err = httpErrorText(e); }
    this.busy = false; this.cd.markForCheck();
  }
  async remove(f: any): Promise<void> {
    try { const r = await firstValueFrom(this.http.delete<any>(`${this.base}/${this.token}/upload/`, { params: { schema: this.company, file: f.id } })); this.d.documents = r.documents; }
    catch (e) { this.err = httpErrorText(e); }
    this.cd.markForCheck();
  }
}
