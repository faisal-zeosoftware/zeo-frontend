import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { AskZeoApi } from './ask-zeo.service';
import { renderAnswer } from '../shared-ui/z-ask.component';

interface Msg { id?: number; role: 'user' | 'assistant'; text: string; html?: SafeHtml; source?: string; source_label?: string; mode?: string;
  cards?: any[]; links?: { label: string; url: string }[]; follow?: string[]; uploads?: any[]; error?: boolean; badges?: string[]; }

const SAFE = /^\/main-sidebar\/[\w\-./?=&%|()+,:]*$/;
const SOURCE_LABEL: Record<string, string> = { data: 'Company data', document: 'Company document', general: 'General knowledge', help: 'ZEO help', check: 'ZEO check' };

/**
 * v1.71.0 – Ask ZEO: the chat page (/main-sidebar/ask-zeo). Questions in English or Arabic, files, answers with their source,
 * tables, explanations, checks, guides, guided payroll steps and changes shown as a preview to confirm (and undo).
 */
@Component({
  selector: 'app-ask-zeo',
  standalone: true,
  imports: [ZQuickCreateDirective, CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
<div class="az-page">
  <aside class="az-side" aria-label="Conversations">
    <button type="button" class="az-btn primary az-newc" (click)="newChat()">+ New conversation</button>
    <ul class="az-convs">
      <li *ngFor="let c of convs" [class.on]="c.id === convId">
        <button type="button" class="az-conv" (click)="open(c.id)" [title]="c.title">{{ c.title }}</button>
        <button type="button" class="az-del" (click)="remove(c.id)" aria-label="Delete the conversation" title="Delete">×</button>
      </li>
    </ul>
    <a class="az-setlink" *ngIf="home?.is_admin" href="/main-sidebar/settings/ask-zeo" (click)="go('/main-sidebar/settings/ask-zeo', $event)">Ask ZEO settings and history</a>
  </aside>

  <section class="az-main">
    <header class="az-head">
      <div>
        <h1 class="page-title">Ask ZEO</h1>
        <p class="az-sub" *ngIf="home">{{ home.mode === 'ai' ? 'Your company’s AI is switched on: free questions, documents and writing. Figures still come from ZEO.' : 'Answers from your company’s own data and the ZEO help – no AI key needed.' }}
          <span class="az-tag" [class.on]="home.may_change_setup" *ngIf="home.is_admin">{{ home.may_change_setup ? 'May change setup' : 'May not change setup' }}</span></p>
      </div>
    </header>

    <div class="az-body" #body (click)="linkClick($event)">
      <div class="az-empty" *ngIf="!msgs.length && home">
        <p class="az-lead">Ask about your data, your payslip and leave, where things are in ZEO, or let Ask ZEO check the setup and guide you through the payroll. You only see what your rights allow.</p>
        <div class="az-ex">
          <div><h3>Examples</h3><button type="button" class="az-chip" *ngFor="let x of home.examples?.en" (click)="send(x)">{{ x }}</button></div>
          <div dir="rtl" lang="ar" data-no-translate><h3>أمثلة</h3><button type="button" class="az-chip" *ngFor="let x of home.examples?.ar" (click)="send(x)">{{ x }}</button></div>
        </div>
        <!-- v1.80.3 (#214) what can be asked per app, without AI -->
        <details class="az-ask" data-az-questions (toggle)="loadQuestions()"><summary>What can I ask? – by app, answered without AI</summary>
          <div *ngFor="let a of questions" class="az-ex" style="margin-top:8px"><div><h3>{{ a.app }}</h3>
            <button type="button" class="az-chip" *ngFor="let x of a.questions" (click)="send(x)">{{ x }}</button></div></div>
        </details>
      </div>

      <div *ngFor="let m of msgs" class="az-msg" [class.user]="m.role === 'user'" [class.err]="m.error" dir="auto">
        <ng-container *ngIf="m.role === 'user'">
          <div class="az-q">{{ m.text }}</div>
          <div class="az-files" *ngIf="m.uploads?.length"><span *ngFor="let u of m.uploads">📎 {{ u.name }}</span></div>
        </ng-container>
        <ng-container *ngIf="m.role === 'assistant'">
          <div class="az-badges">
            <span class="az-badge" *ngIf="m.source" [attr.data-src]="m.source">{{ sourceLabel(m.source) }}</span>
            <span class="az-badge ai" *ngIf="m.mode === 'ai'">AI</span>
            <span class="az-badge" *ngFor="let b of m.badges">{{ b }}</span>
          </div>
          <div class="az-md" [innerHTML]="m.html"></div>

          <ng-container *ngFor="let c of m.cards">
            <!-- table -->
            <div class="az-card" *ngIf="c.type === 'table'">
              <h4 *ngIf="c.title">{{ c.title }}</h4>
              <div class="az-tw"><table><thead><tr><th *ngFor="let h of c.columns">{{ h }}</th></tr></thead>
                <tbody><tr *ngFor="let r of c.rows"><td *ngFor="let v of r; let i = index" [attr.data-label]="c.columns[i]">{{ v }}</td></tr></tbody></table></div>
            </div>
            <!-- explain (payslip) -->
            <div class="az-card" *ngIf="c.type === 'explain'">
              <h4>{{ c.title }}</h4>
              <div class="az-tw"><table><thead><tr><th>Line</th><th>Type</th><th class="n">Amount</th></tr></thead><tbody>
                <tr *ngFor="let l of c.lines"><td>{{ l.label }}</td><td>{{ l.kind === 'deduction' ? 'Deduction' : (l.kind === 'addition' ? 'Addition' : 'Other') }}</td><td class="n">{{ l.amount }}</td></tr>
                <tr class="tot"><td>Net pay</td><td></td><td class="n">{{ c.totals?.net }}</td></tr></tbody></table></div>
              <ng-container *ngIf="c.leave?.length"><h5>Leave in this payslip</h5><p class="az-small"><span *ngFor="let l of c.leave; let last = last">{{ l.label }}: {{ l.days }}{{ last ? '' : ' · ' }}</span></p></ng-container>
              <ng-container *ngIf="c.diff?.length"><h5>Difference from last month</h5>
                <div class="az-tw"><table><thead><tr><th>Line</th><th class="n">Last month</th><th class="n">This month</th><th>Why</th></tr></thead><tbody>
                  <tr *ngFor="let d of c.diff"><td>{{ d.label }}</td><td class="n">{{ d.before }}</td><td class="n">{{ d.now }}</td><td>{{ d.why }}</td></tr></tbody></table></div></ng-container>
            </div>
            <!-- checks (setup) -->
            <div class="az-card" *ngIf="c.type === 'checks'">
              <h4>{{ c.title }}</h4>
              <ul class="az-checks"><li *ngFor="let i of c.items" [class.block]="i.level === 'block'">
                <span class="az-lv" [class.info]="i.level === 'info'">{{ i.level === 'block' ? (c.block_label || 'Blocks go-live') : i.level === 'info' ? 'Note' : 'Warning' }}</span>
                <span>{{ i.text }}<ng-container *ngIf="i.step"> ({{ 'Step' }} {{ i.step }})</ng-container></span>
                <a *ngIf="i.link" [href]="i.link" (click)="go(i.link, $event)">Fix</a></li></ul>
            </div>
            <!-- findings (payroll pre-check) -->
            <div class="az-card" *ngIf="c.type === 'findings'">
              <h4>{{ c.title }}</h4>
              <p class="az-small" *ngIf="!c.items?.length">No critical findings and no warnings.</p>
              <ul class="az-checks"><li *ngFor="let f of c.items" [class.block]="f.severity === 'critical'">
                <span class="az-lv">{{ f.severity === 'critical' ? 'Critical' : 'Warning' }}</span>
                <span><b>{{ f.employee }}</b> {{ f.title }} – {{ f.text }}</span>
                <a *ngIf="f.link" [href]="f.link" (click)="go(f.link, $event)">Open</a></li></ul>
              <p class="az-small" *ngIf="c.more">…and {{ c.more }} more on the payroll run.</p>
            </div>
            <!-- data quality -->
            <div class="az-card" *ngIf="c.type === 'quality'">
              <details *ngFor="let g of c.groups" [open]="c.groups.length <= 2">
                <summary><b>{{ g.title }}</b> <span class="az-count">{{ g.count }}</span></summary>
                <ul class="az-checks"><li *ngFor="let i of g.items"><span><b>{{ i.employee }}</b> – {{ i.text }}</span>
                  <a [href]="i.link" (click)="go(i.link, $event)">Open</a></li></ul>
                <p class="az-small" *ngIf="g.more">…and {{ g.more }} more.</p>
              </details>
            </div>
            <!-- guide -->
            <div class="az-card" *ngIf="c.type === 'guide'">
              <h4>{{ c.title }}</h4>
              <ol class="az-steps"><li *ngFor="let s of c.steps">{{ s.text }} <a *ngIf="s.link" [href]="s.link" (click)="go(s.link, $event)">Open</a></li></ol>
            </div>
            <!-- file (1.72.0: a Word guide or another file Ask ZEO made) -->
            <div class="az-card" *ngIf="c.type === 'file'">
              <h4>📄 {{ c.title }}</h4>
              <button type="button" class="az-btn" (click)="download(c)">Download</button> <span class="az-err" *ngIf="c._msg">{{ c._msg }}</span>
            </div>
            <!-- v1.73.4 (A15) code written by the AI – read before confirming -->
            <div class="az-card" *ngIf="c.type === 'code'">
              <h4>{{ c.title }}</h4>
              <pre class="az-code" dir="ltr">{{ c.body }}</pre>
              <button type="button" class="az-btn" (click)="copy(c)">{{ c._copied ? 'Copied' : 'Copy' }}</button>
            </div>
            <!-- letter -->
            <div class="az-card" *ngIf="c.type === 'letter'">
              <h4>{{ c.title }}</h4>
              <pre class="az-letter" [attr.dir]="c.lang === 'ar' ? 'rtl' : 'ltr'">{{ c.body }}</pre>
              <button type="button" class="az-btn" (click)="copy(c)">{{ c._copied ? 'Copied' : 'Copy' }}</button>
            </div>
            <!-- form -->
            <div class="az-card" *ngIf="c.type === 'form'">
              <h4>{{ c.title }}</h4>
              <form class="az-form" (ngSubmit)="submitForm(c, m)">
                <label *ngFor="let f of c.fields">{{ f.label }}<span *ngIf="f.required" class="req">*</span>
                  <select *ngIf="f.type === 'select'" [(ngModel)]="formVals(c)[f.key]" [name]="f.key" [attr.aria-label]="f.label">
                    <option [ngValue]="null">–</option><option *ngFor="let o of f.options" [ngValue]="o.value">{{ o.label }}</option></select>
                  <input *ngIf="f.type === 'date'" type="date" [(ngModel)]="formVals(c)[f.key]" [name]="f.key" [attr.aria-label]="f.label">
                  <input *ngIf="f.type === 'text'" type="text" [(ngModel)]="formVals(c)[f.key]" [name]="f.key" [attr.maxlength]="f.max || 500" [attr.aria-label]="f.label">
                  <input *ngIf="f.type === 'file'" type="file" (change)="formFile($event, c, f.key)" [attr.aria-label]="f.label">
                  <small class="az-ferr" *ngIf="c._err?.[f.key]">{{ c._err[f.key] }}</small>
                </label>
                <div class="az-row"><button type="submit" class="az-btn primary" [disabled]="busy">Check</button><span class="az-ferr" *ngIf="c._msg">{{ c._msg }}</span></div>
              </form>
            </div>
            <!-- guided payroll -->
            <div class="az-card az-guided" *ngIf="c.type === 'guided'">
              <h4>Guided payroll – {{ c.month_name }}</h4>
              <ol class="az-flow"><li *ngFor="let s of c.steps" [attr.data-state]="s.state">
                <span class="az-dot" aria-hidden="true"></span>
                <div><b>{{ s.label }}</b> <span class="az-st">{{ stateLabel(s.state) }}</span><br><span class="az-small">{{ s.text }}</span>
                  <a *ngIf="s.link" [href]="s.link" (click)="go(s.link, $event)">Open</a></div></li></ol>
              <div class="az-row" *ngIf="c.next?.label"><button type="button" class="az-btn primary" (click)="guidedStep(c, m)" [disabled]="busy">{{ c.next.label }}</button></div>
              <p class="az-small" *ngIf="!c.next?.label && c.next?.reason">{{ c.next.reason }}</p>
              <p class="az-ferr" *ngIf="c._msg">{{ c._msg }}</p>
            </div>
            <!-- v1.81.1 (#220) a PDF the agent prepared -->
            <div class="az-card" *ngIf="c.type === 'download'" data-agent-download>
              <h4>{{ c.title }}</h4>
              <div class="az-row"><button type="button" class="az-btn primary" (click)="dl(c)" [disabled]="busy">Download PDF</button></div>
              <p [class.az-ok]="!c._bad" [class.az-ferr]="c._bad" *ngIf="c._msg" role="status">{{ c._msg }}</p>
            </div>
            <!-- change (preview → confirm → undo) -->
            <div class="az-card az-change" *ngIf="c.type === 'change'" [attr.data-state]="c.state">
              <h4>{{ c.title }} <span class="az-st">{{ changeState(c.state) }}</span></h4>
              <p class="az-small" *ngIf="c.summary">{{ c.summary }}</p>
              <!-- v1.81.0 (#220) the AI agent's draft: its lines, and what Confirm does -->
              <div class="az-tw" *ngIf="c.agent && c.rows?.length"><table><thead><tr><th>Step</th><th>Detail</th></tr></thead>
                <tbody><tr *ngFor="let r of c.rows"><td>{{ r.record }}</td><td>{{ r.after }}</td></tr></tbody></table></div>
              <ul class="az-notes" *ngIf="c.agent?.notes?.length"><li *ngFor="let n of c.agent.notes">{{ n }}</li></ul>
              <div class="az-tw" *ngIf="!c.agent && c.rows?.length"><table><thead><tr><th>Record</th><th>Field</th><th>Now</th><th>After</th></tr></thead>
                <tbody><tr *ngFor="let r of c.rows"><td>{{ r.record }}</td><td>{{ r.field }}</td><td>{{ r.before }}</td><td>{{ r.after }}</td></tr></tbody></table></div>
              <p class="az-small" *ngIf="c.more">…and {{ c.more }} more.</p>
              <p class="az-ferr" *ngIf="c.blocked && c.state === 'preview'">{{ c.blocked_text }}</p>
              <div class="az-row">
                <ng-container *ngIf="c.state === 'preview'">
                  <button type="button" class="az-btn primary" (click)="changeAct(c, 'confirm')" [disabled]="busy || c.blocked">Confirm</button>
                  <button type="button" class="az-btn" (click)="changeAct(c, 'cancel')" [disabled]="busy">Cancel</button></ng-container>
                <button type="button" class="az-btn" *ngIf="c.state === 'applied' && c.undoable" (click)="changeAct(c, 'undo')" [disabled]="busy">Undo</button>
              </div>
              <p [class.az-ok]="!c._bad" [class.az-ferr]="c._bad" *ngIf="c._msg" role="status">{{ c._msg }}</p>
            </div>
          </ng-container>

          <div class="az-links" *ngIf="m.links?.length"><a *ngFor="let l of m.links" [href]="l.url" (click)="go(l.url, $event)">↗ {{ l.label }}</a></div>
          <div class="az-follow" *ngIf="m.follow?.length"><button type="button" class="az-chip" *ngFor="let f of m.follow" (click)="send(f)">{{ f }}</button></div>
        </ng-container>
      </div>
      <div class="az-msg az-wait" *ngIf="busy" role="status"><span></span><span></span><span></span> Looking it up…</div>
    </div>

    <form class="az-in" (ngSubmit)="send()">
      <div class="az-pending" *ngIf="pending.length"><span *ngFor="let u of pending; let i = index">📎 {{ u.name }} <button type="button" (click)="pending.splice(i, 1)" aria-label="Remove the file">×</button></span></div>
      <div class="az-inrow">
        <label class="az-att" title="Attach a file (Excel, CSV, PDF, Word, text, picture, short video)">📎<input type="file" (change)="pick($event)" [attr.accept]="(home?.upload_types || []).join(',')" aria-label="Attach a file"></label>
        <textarea [(ngModel)]="q" name="q" rows="2" placeholder="Ask a question… / اكتب سؤالك…" dir="auto" (keydown)="key($event)" [disabled]="busy" aria-label="Your question" #box></textarea>
        <button type="submit" class="az-btn primary" [disabled]="busy || (!q.trim() && !pending.length)">Send</button>
      </div>
      <p class="az-foot">Ask ZEO uses only the data you may see. Changes are always shown first and need your confirmation; they can be undone. Check important figures in the linked report.</p>
      <p class="az-ferr" *ngIf="err">{{ err }}</p>
    </form>
  </section>
</div>`,
  styles: [`
:host{display:block}
.az-page{display:grid;grid-template-columns:240px 1fr;gap:16px;padding:80px 24px 12px 72px;height:100vh;box-sizing:border-box;overflow:hidden}
[dir=rtl] .az-page{padding:80px 72px 12px 24px}
.az-side{border-inline-end:1px solid var(--z-border,#e3e6ec);padding-inline-end:12px;display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0}
.az-convs{list-style:none;margin:0;padding:0;overflow:auto;flex:1}
.az-convs li{display:flex;align-items:center;border-radius:8px}.az-convs li.on{background:var(--z-soft,#eef3ff)}
.az-conv{flex:1;text-align:start;background:none;border:0;padding:8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:inherit;color:inherit}
.az-del{background:none;border:0;cursor:pointer;color:#888;font-size:16px;padding:4px 8px}
.az-setlink{font-size:13px}
.az-main{display:flex;flex-direction:column;min-width:0;min-height:0}
.az-head .page-title{margin:0}.az-sub{margin:4px 0 0;color:#5b6475;font-size:14px}
.az-tag{display:inline-block;margin-inline-start:8px;padding:1px 8px;border-radius:10px;background:#f3f4f6;font-size:12px}.az-tag.on{background:#fff4e5;color:#8a4b00}
.az-body{flex:1;min-height:0;overflow:auto;padding:12px 0;display:flex;flex-direction:column;gap:12px}
.az-lead{color:#4b5565}.az-ex{display:grid;grid-template-columns:1fr 1fr;gap:16px}.az-ex h3{font-size:14px;margin:8px 0}
.az-ask{margin-top:14px}.az-ask summary{cursor:pointer;font-weight:600;color:#5b4ce0}
.az-chip{display:inline-block;margin:0 6px 6px 0;padding:6px 10px;border:1px solid #d6dae3;border-radius:16px;background:#fff;cursor:pointer;font:inherit;font-size:13px;text-align:start}
.az-msg{max-width:900px;padding:10px 14px;border-radius:12px;background:#f7f8fb;border:1px solid #eceef3}
.az-msg.user{align-self:flex-end;background:#e9f1ff;border-color:#d4e3ff}.az-msg.err{border-color:#f1b7b7;background:#fff5f5}
.az-badges{display:flex;gap:6px;margin-bottom:4px}.az-badge{font-size:11px;padding:1px 8px;border-radius:10px;background:#e8ecf3;color:#3a4558}
.az-badge[data-src=data]{background:#e6f4ea;color:#1e5c33}.az-badge[data-src=document]{background:#efe8fb;color:#4c2a85}
.az-badge[data-src=general]{background:#fff2d9;color:#7a4a00}.az-badge[data-src=help]{background:#e5f0fb;color:#174a7c}.az-badge.ai{background:#222;color:#fff}
.az-md p{margin:4px 0}.az-md ul,.az-md ol{margin:4px 0;padding-inline-start:20px}
.az-card{margin-top:8px;padding:10px;border:1px solid #e3e6ec;border-radius:10px;background:#fff}.az-card h4{margin:0 0 6px;font-size:14px}.az-card h5{margin:8px 0 4px;font-size:13px}
.az-tw{overflow:auto;max-width:100%}.az-tw table{border-collapse:collapse;width:100%;font-size:13px}
.az-tw th,.az-tw td{border-bottom:1px solid #eef0f4;padding:4px 8px;text-align:start;white-space:nowrap}.az-tw .n{text-align:end}.az-tw tr.tot td{font-weight:600}
.az-checks{list-style:none;margin:0;padding:0}.az-checks li{display:flex;gap:8px;align-items:baseline;padding:4px 0;border-bottom:1px dashed #eef0f4;font-size:13px}
.az-checks li span:nth-child(2){flex:1}.az-lv{font-size:11px;padding:0 6px;border-radius:8px;background:#fff4e5;color:#8a4b00;white-space:nowrap}
.az-checks li.block .az-lv{background:#fde8e8;color:#9b1c1c}.az-count{font-size:12px;background:#eef0f4;border-radius:8px;padding:0 6px}
.az-steps{margin:0;padding-inline-start:20px;font-size:14px}.az-steps li{margin:4px 0}
.az-code{white-space:pre;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:12.5px;background:#0f172a;color:#e2e8f0;padding:10px;border-radius:6px;max-height:360px;overflow:auto;text-align:left}
.az-letter{white-space:pre-wrap;font-family:inherit;font-size:13px;background:#fafafa;padding:8px;border-radius:6px;max-height:320px;overflow:auto}
.az-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}.az-form label{display:flex;flex-direction:column;font-size:13px;gap:2px}
.az-form select,.az-form input{padding:6px;border:1px solid #cfd4dd;border-radius:6px;font:inherit}.req{color:#b42318}
.az-row{display:flex;gap:8px;align-items:center;margin-top:8px;grid-column:1/-1}
.az-btn{padding:6px 14px;border-radius:8px;border:1px solid #cfd4dd;background:#fff;cursor:pointer;font:inherit}.az-btn.primary{background:#1f5eff;border-color:#1f5eff;color:#fff}
.az-btn[disabled]{opacity:.5;cursor:default}.az-err{color:#c62828}.az-lv.info{background:#eef2ff;color:#3949ab}
.az-flow{list-style:none;margin:0;padding:0}.az-flow li{display:flex;gap:8px;padding:4px 0}
.az-dot{width:12px;height:12px;border-radius:50%;margin-top:4px;background:#d6dae3;flex:none}
.az-flow li[data-state=done] .az-dot{background:#1e9e5a}.az-flow li[data-state=current] .az-dot{background:#1f5eff;box-shadow:0 0 0 3px #d4e3ff}
.az-st{font-size:11px;color:#5b6475;font-weight:400}.az-small{font-size:12px;color:#5b6475}
.az-change[data-state=applied]{border-color:#9fd8b5}.az-change[data-state=approval]{border-color:#e7c27a}.az-notes{margin:6px 0 0;padding-left:18px;font-size:12.5px;color:#475467}.az-change[data-state=undone]{opacity:.75}
.az-ok{color:#1e5c33;font-size:13px}.az-ferr{color:#b42318;font-size:12px}
.az-links{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px;font-size:13px}.az-follow{margin-top:6px}
.az-wait span{display:inline-block;width:6px;height:6px;border-radius:50%;background:#9aa3b2;margin-right:3px;animation:azb 1s infinite alternate}
@keyframes azb{to{opacity:.2}}
.az-in{border-top:1px solid #e3e6ec;padding-top:8px}.az-inrow{display:flex;gap:8px;align-items:flex-end}
.az-inrow textarea{flex:1;resize:vertical;padding:8px;border:1px solid #cfd4dd;border-radius:8px;font:inherit;min-height:44px}
.az-att{cursor:pointer;font-size:20px;padding:6px}.az-att input{display:none}
.az-pending span{display:inline-block;margin:0 8px 6px 0;font-size:13px;background:#f3f4f6;border-radius:8px;padding:2px 8px}.az-pending button{border:0;background:none;cursor:pointer}
.az-files span{font-size:12px;margin-inline-end:8px}.az-foot{font-size:12px;color:#6b7280;margin:6px 0 0}
@media (max-width: 760px){.az-page,[dir=rtl] .az-page{grid-template-columns:1fr;grid-template-rows:auto 1fr;padding:72px 16px 8px 16px}.az-side{border-inline-end:0;border-bottom:1px solid #e3e6ec;padding:0 0 8px;max-height:120px}
  .az-ex{grid-template-columns:1fr}.az-tw td,.az-tw th{white-space:normal}}
`],
})
export class AskZeoComponent implements OnInit {
  questions: any[] = [];   // v1.80.3 (#214)
  async loadQuestions(): Promise<void> { if (this.questions.length) { return; } try { this.questions = (await this.api.get('questions/'))?.apps || []; } catch { this.questions = []; } this.cd.detectChanges(); }
  @ViewChild('body') body?: ElementRef<HTMLElement>;
  @ViewChild('box') box?: ElementRef<HTMLTextAreaElement>;
  home: any = null;
  convs: any[] = [];
  convId: number | null = null;
  msgs: Msg[] = [];
  q = '';
  busy = false;
  err = '';
  pending: { id: number; name: string }[] = [];
  private vals = new WeakMap<any, any>();

  constructor(private api: AskZeoApi, private san: DomSanitizer, private router: Router, private route: ActivatedRoute, private cd: ChangeDetectorRef) {}

  async ngOnInit(): Promise<void> {
    try {
      this.home = await this.api.home();
      this.convs = this.home.conversations || [];
    } catch (e) { this.err = AskZeoApi.error(e, 'Ask ZEO could not be opened.'); }
    const q = this.route.snapshot.queryParamMap.get('q');
    const c = Number(this.route.snapshot.queryParamMap.get('c') || 0);
    this.cd.markForCheck();
    if (c) { await this.open(c); }
    if (q) { this.send(q); }
  }

  sourceLabel(s: string): string { return SOURCE_LABEL[s] || s; }
  stateLabel(s: string): string { return ({ done: 'Done', current: 'Now', todo: 'To do', skipped: 'Skipped' } as any)[s] || s; }
  changeState(s: string): string { return ({ preview: 'Preview – not done yet', applied: 'Done via Ask ZEO', undone: 'Undone', failed: 'Failed', cancelled: 'Cancelled',
    approval: 'Waiting for approval' } as any)[s] || s; }
  formVals(c: any): any { let v = this.vals.get(c); if (!v) { v = {}; this.vals.set(c, v); } return v; }

  private toMsg(d: any): Msg {
    return { ...d, html: this.san.bypassSecurityTrustHtml(renderAnswer(d.text || '')) };
  }

  newChat(): void { this.convId = null; this.msgs = []; this.err = ''; setTimeout(() => this.box?.nativeElement.focus(), 30); }

  async open(id: number): Promise<void> {
    this.busy = true; this.err = '';
    try {
      const d: any = await this.api.conversation(id);
      this.convId = d.id;
      this.msgs = (d.messages || []).map((m: any) => m.role === 'user' ? { role: 'user', text: m.text, uploads: m.uploads } : this.toMsg(m));
    } catch (e) { this.err = AskZeoApi.error(e); }
    this.busy = false; this.cd.markForCheck(); this.scroll();
  }

  async remove(id: number): Promise<void> {
    try { await this.api.deleteConversation(id); } catch (e) { this.err = AskZeoApi.error(e); return; }
    this.convs = this.convs.filter(c => c.id !== id);
    if (this.convId === id) { this.newChat(); }
    this.cd.markForCheck();
  }

  key(e: KeyboardEvent): void { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); } }

  async pick(ev: Event): Promise<void> {
    const inp = ev.target as HTMLInputElement;
    const f = inp.files?.[0];
    inp.value = '';
    if (!f) { return; }
    this.err = '';
    try { const u = await this.api.upload(f); this.pending.push({ id: u.id, name: u.name }); }
    catch (e) { this.err = AskZeoApi.error(e, 'The file could not be uploaded.'); }
    this.cd.markForCheck();
  }

  async send(text?: string): Promise<void> {
    let q = (text ?? this.q).trim();
    if (!q && this.pending.length) { q = 'Check this file'; }
    if (!q || this.busy) { return; }
    const ups = this.pending.map(p => p.id);
    this.msgs.push({ role: 'user', text: q, uploads: [...this.pending] });
    this.q = ''; this.pending = []; this.busy = true; this.err = ''; this.scroll();
    let branch = '';
    try { branch = (JSON.parse(localStorage.getItem('selectedBranchIds') || '[]') as number[]).join(','); } catch { branch = ''; }
    try {
      const d: any = await this.api.ask(q, this.convId, ups, '', branch);
      if (!this.convId) { this.convs = [d.conversation, ...this.convs.filter(c => c.id !== d.conversation.id)]; }
      this.convId = d.conversation.id;
      this.msgs.push(this.toMsg(d.message));
    } catch (e) {
      const t = AskZeoApi.error(e, 'Ask ZEO could not answer just now. Try again.');
      this.msgs.push({ role: 'assistant', text: t, html: this.san.bypassSecurityTrustHtml(renderAnswer(t)), error: true });
    }
    this.busy = false; this.cd.markForCheck(); this.scroll();
    setTimeout(() => this.box?.nativeElement.focus(), 30);
  }

  /** v1.81.1 a PDF the agent prepared, fetched with the user's sign-in. */
  async dl(c: any): Promise<void> {
    if (!/^\/zeo-[a-z]+(?:-[a-z]+)*\/api\/r\/[a-z_]+\/\d+\/pdf\/$/.test(c.url || '')) { return; }
    c._msg = ''; c._bad = false;
    try {
      const b = await this.api.pdf(c.url);
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = c.name || 'document.pdf'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000); c._msg = 'Downloaded.';
    } catch { c._msg = 'The PDF could not be downloaded.'; c._bad = true; }
    this.cd.markForCheck();
  }

  /** A change card: confirm, cancel or undo; the card shows the new state. */
  async changeAct(c: any, action: 'confirm' | 'undo' | 'cancel'): Promise<void> {
    this.busy = true; c._msg = ''; c._bad = false;
    try {
      const d: any = await this.api.change(c.id, action);
      Object.assign(c, d.card || {});
      c._msg = action === 'confirm' ? (c.state === 'approval' ? 'Sent to approval – nothing is booked until it is approved.' : 'Done. It is recorded as changed via Ask ZEO.')
        : action === 'undo' ? (c.agent ? 'Undone – a reversing entry was made.' : 'Undone – the values before the change are back.') : 'Cancelled.';
      if (d.guided) { this.refreshGuided(d.guided); }
    } catch (e: any) {
      if (e?.error?.change) { c.state = e.error.change.state; }
      c._msg = AskZeoApi.error(e); c._bad = true;
    }
    this.busy = false; this.cd.markForCheck();
  }

  private refreshGuided(g: any): void {
    for (const m of this.msgs) { for (const c of m.cards || []) { if (c.type === 'guided' && c.year === g.year && c.month === g.month) { Object.assign(c, g, { _msg: '' }); } } }
  }

  async guidedStep(c: any, m: Msg): Promise<void> {
    this.busy = true; c._msg = '';
    try {
      const d: any = await this.api.guided({ year: c.year, month: c.month, step: c.next.key, conversation: this.convId });
      (m.cards = m.cards || []).push(d.card);
    } catch (e) { c._msg = AskZeoApi.error(e); }
    this.busy = false; this.cd.markForCheck(); this.scroll();
  }

  async formFile(ev: Event, c: any, key: string): Promise<void> {
    const inp = ev.target as HTMLInputElement; const f = inp.files?.[0];
    if (!f) { this.formVals(c)[key] = null; return; }
    try { const u = await this.api.upload(f); this.formVals(c)[key] = u.id; c._msg = ''; }
    catch (e) { c._msg = AskZeoApi.error(e, 'The file could not be uploaded.'); inp.value = ''; }
    this.cd.markForCheck();
  }

  async submitForm(c: any, m: Msg): Promise<void> {
    this.busy = true; c._msg = ''; c._err = {};
    try {
      const d: any = await this.api.form(c.form, this.formVals(c), this.convId);
      (m.cards = m.cards || []).push(d.card);
    } catch (e: any) { c._err = e?.error?.fields || {}; c._msg = AskZeoApi.error(e); }
    this.busy = false; this.cd.markForCheck(); this.scroll();
  }

  async download(c: any): Promise<void> {
    c._msg = '';
    try { await this.api.download(c.upload, c.title); } catch (e) { c._msg = AskZeoApi.error(e, 'The file could not be downloaded.'); }
    this.cd.markForCheck();
  }

  async copy(c: any): Promise<void> {
    try { await navigator.clipboard.writeText(c.body || ''); c._copied = true; setTimeout(() => { c._copied = false; this.cd.markForCheck(); }, 2000); } catch { c._copied = false; }
    this.cd.markForCheck();
  }

  linkClick(e: MouseEvent): void {
    const a = (e.target as HTMLElement).closest('a[data-go]') as HTMLElement | null;
    if (a) { this.go(a.dataset['go']!, e); }
  }

  go(url: string, e?: Event): void {
    if (!SAFE.test(url)) { return; }
    e?.preventDefault();
    this.router.navigateByUrl(url);
  }

  private scroll(): void { setTimeout(() => { const b = this.body?.nativeElement; if (b) { b.scrollTop = b.scrollHeight; } }, 40); }
}
