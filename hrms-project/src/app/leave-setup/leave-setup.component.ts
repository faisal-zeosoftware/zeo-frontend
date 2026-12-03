// v1.73.8: Leave › Setup › Leave setup – one page per leave type: Basics, Entitlement by policy, Who & when, Special rules.
// v1.87.0 (#201): this is Leave › Setup › Leave types – new / delete a type here, the category picked (or added) here, every
// duplicated setting kept once (below zero, document, minimum service, pay slabs on the policy line); the old screens redirect here.
/**
 * Each field keeps one home: the basics are the leave type (calendars/api/leave-type/<id>/), the type-wide rules are the leave
 * rules (leave-policy/api/leave-rules/<id>/) and the rest is the line of each leave policy (leave-policy/api/setup/<id>/).
 * One Save writes all three. "Check my setup" lists what looks wrong for every leave type (leave-policy/api/setup/).
 */
import { ZChangePreviewComponent, previewOf } from '../shared-ui/z-change-preview.component';   // v1.80.4 (#210)
import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ZRecordService } from '../shared-ui/z-record.service';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { TPipe, i18nT } from '../shared-ui/i18n.service';
import { LV_STYLES } from '../leavers/leavers.styles';

type Tab = 'basics' | 'entitlement' | 'who' | 'special';

@Component({
  selector: 'app-leave-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, TPipe, ZChangePreviewComponent],
  styles: [LV_STYLES + `
.lv .ls{display:grid;grid-template-columns:280px 1fr;gap:16px;margin-top:16px;align-items:start}
@media(max-width:900px){.lv .ls{grid-template-columns:1fr}}
.lv .ls-list{padding:6px}
.lv .ls-item{display:block;width:100%;text-align:start;border:0;background:none;padding:10px 12px;border-radius:10px;cursor:pointer;color:var(--ink2)}
.lv .ls-item:hover{background:var(--soft)}
.lv .ls-item.on{background:var(--acc2);color:var(--ink)}
.lv .ls-item b{display:block;font-size:13.5px;color:var(--ink)}
.lv .ls-item small{display:block;color:var(--mut);font-size:11.5px;margin-top:2px;line-height:1.35}
.lv .ls-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line);padding:0 16px;flex-wrap:wrap}
.lv .ls-tabs button{border:0;background:none;padding:12px 12px 10px;font-weight:600;color:var(--mut);cursor:pointer;border-bottom:2px solid transparent;font-size:13px}
.lv .ls-tabs button.on{color:var(--acc);border-bottom-color:var(--acc)}
.lv .ls-body{padding:16px 18px}
.lv .ls-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px 16px}
.lv .ls-chk{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--ink2)}
.lv .ls-pol{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;align-items:center}
.lv .ls-pol .chip{cursor:pointer;border:1px solid transparent}
.lv .ls-pol .chip.sel{border-color:var(--acc)}
.lv .ls-help{font-size:12px;color:var(--mut);margin:4px 0 14px;line-height:1.5}
.lv .ls-sec{margin:18px 0 8px}
.lv .ls-prob{margin:12px 0 0;padding:10px 14px;border-radius:10px;background:var(--warnbg);color:var(--warn);font-size:12.5px}
.lv .ls-prob li{margin:2px 0}
.lv select[multiple].f{height:96px;padding:4px}
.lv .ls-an{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap;margin-bottom:8px}
.lv .ls-an input.f,.lv .ls-an select.f{width:110px}
.lv .ls-foot{display:flex;gap:10px;justify-content:flex-end;padding:12px 18px;border-top:1px solid var(--line)}
.lv .ls-tbl{width:100%;border-collapse:collapse;font-size:13px}
.lv .ls-tbl th{text-align:start;font-size:12px;color:var(--mut);padding:6px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
.lv .ls-tbl td{padding:6px 8px;border-bottom:1px solid #f0f1f5}
.lv .ls-tbl input.f{width:90px}
`],
  template: `
<div class="lv" data-ls>
  <div class="card lv-head">
    <div>
      <h1>{{ 'Leave types' | t }}</h1>
      <p>{{ 'Everything about one leave type on one page: what it is, how many days each policy gives, who may take it and when, and the special rules. Each setting has one home – the Leave policies screen shows the same policy lines.' | t }}</p>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="lv-btn primary" (click)="startNew()" data-ls-new><span class="material-icons">add</span>{{ 'New leave type' | t }}</button>
      <button type="button" class="lv-btn" (click)="checkAll()" data-ls-check><span class="material-icons">fact_check</span>{{ 'Check my setup' | t }}</button>
      <a class="lv-btn" routerLink="/main-sidebar/leave-options/leave-grants"><span class="material-icons">card_giftcard</span>{{ 'Leave grants' | t }}</a>
    </div>
  </div>
  <p class="msg" *ngIf="msg" [class.err]="bad" role="status" data-ls-msg>{{ msg }}</p>
  <!-- v1.87.0 (#201): the old settings of the leave types moved to the policy lines, once, with the list of what to check -->
  <div class="ls-prob" *ngIf="merge?.needed" data-ls-merge style="background:var(--infobg);color:var(--info)">
    <b>{{ 'Some leave settings are still kept in the old places ({0}).' | t:[merge.count] }}</b>
    {{ 'Move them to the policy lines so each setting has one home – see first what moves and what to check.' | t }}
    <button type="button" class="lv-btn sm" style="margin-inline-start:8px" (click)="mergePreview()" data-ls-merge-see>{{ 'See what moves' | t }}</button>
    <ng-container *ngIf="mergeShown">
      <ul style="margin:8px 0 0;padding-inline-start:18px" data-ls-merge-list><li *ngFor="let x of mergeShown.moves">{{ x }}</li></ul>
      <p *ngIf="mergeShown.check?.length" style="margin:8px 0 0"><b>{{ 'HR to check afterwards' | t }}:</b></p>
      <ul *ngIf="mergeShown.check?.length" style="margin:4px 0 0;padding-inline-start:18px" data-ls-merge-check><li *ngFor="let x of mergeShown.check">{{ x }}</li></ul>
      <div style="margin-top:8px;display:flex;gap:8px"><button type="button" class="lv-btn primary sm" (click)="mergeApply()" [disabled]="busy" data-ls-merge-go>{{ 'Move them' | t }}</button>
        <button type="button" class="lv-btn sm" (click)="mergeShown = null">{{ 'Not now' | t }}</button></div>
    </ng-container>
  </div>
  <div class="ls-prob" *ngIf="merge?.done && merge?.check?.length" data-ls-merge-done>
    <b>{{ 'Moved on {0}. To check:' | t:[merge.done] }}</b>
    <ul style="margin:6px 0 0;padding-inline-start:18px"><li *ngFor="let x of merge.check">{{ x }}</li></ul>
  </div>
  <div class="ls-prob" *ngIf="noPolicy?.count" data-ls-nopolicy>
    <b>{{ '{0} employee(s) have no leave policy (their category has none and there is no default policy) – they get no leave balance:' | t:[noPolicy.count] }}</b>
    {{ noPolicy.names.join(', ') }}<span *ngIf="noPolicy.count > noPolicy.names.length"> …</span> –
    <a class="lv-link" routerLink="/main-sidebar/leave-options/leave-policies">{{ 'Leave policies' | t }}</a>
  </div>
  <!-- v1.87.0 (#201) a new leave type -->
  <div class="card" *ngIf="nw" style="padding:14px 18px;margin-top:12px" data-ls-newform>
    <h3 style="margin:0 0 10px;font-size:15px">{{ 'New leave type' | t }}</h3>
    <div class="ls-grid">
      <label class="fl">{{ 'Name' | t }}<input class="f" [(ngModel)]="nw.name" data-ls-n="name"></label>
      <label class="fl">{{ 'Code' | t }}<input class="f" [(ngModel)]="nw.code" data-ls-n="code"></label>
      <label class="fl">{{ 'Leave category' | t }}<select class="f" [(ngModel)]="nw.leave_category" data-ls-n="leave_category"><option *ngFor="let c of cats" [value]="c.key">{{ c.name }}</option></select></label>
      <label class="fl">{{ 'Pay' | t }}<select class="f" [(ngModel)]="nw.type"><option value="paid">{{ 'Paid' | t }}</option><option value="unpaid">{{ 'Unpaid' | t }}</option></select></label>
      <label class="fl">{{ 'Counted in' | t }}<select class="f" [(ngModel)]="nw.unit"><option value="days">{{ 'Days' | t }}</option><option value="hours">{{ 'Hours (short leave, quarter days)' | t }}</option></select></label>
    </div>
    <p class="ls-help">{{ 'Then switch it on in the policies that give it (Entitlement by policy) – a type no policy has gives nobody a balance.' | t }}</p>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="lv-btn" (click)="nw = null">{{ 'Cancel' | t }}</button>
      <button type="button" class="lv-btn primary" (click)="createType()" [disabled]="busy" data-ls-n-save>{{ 'Add the leave type' | t }}</button></div>
  </div>
  <div class="ls-prob" *ngIf="checked" data-ls-allprob>
    <b *ngIf="!allProblems.length">{{ 'No problems found in the leave setup.' | t }}</b>
    <ng-container *ngIf="allProblems.length"><b>{{ 'Found {0} thing(s) to look at:' | t:[allProblems.length] }}</b>
      <ul style="margin:6px 0 0;padding-inline-start:18px"><li *ngFor="let p of allProblems"><button type="button" class="lv-link" (click)="open(p.id)">{{ p.name }}</button>: {{ p.text }}</li></ul></ng-container>
  </div>

  <div class="ls">
    <div class="card ls-list" data-ls-types>
      <button type="button" *ngFor="let t of types" class="ls-item" [class.on]="t.id === cur?.type?.id" (click)="open(t.id)" [attr.data-ls-type]="t.id">
        <b>{{ t.name }} <span class="chip warn" *ngIf="t.problems.length">{{ t.problems.length }}</span></b>
        <small>{{ t.summary }}</small>
      </button>
      <p class="mut" *ngIf="!types.length" style="padding:12px">{{ 'No leave types yet.' | t }}</p>
    </div>

    <div class="card" *ngIf="cur" data-ls-page>
      <div class="ls-tabs" role="tablist">
        <button type="button" *ngFor="let x of tabs" [class.on]="tab === x.k" (click)="tab = x.k" [attr.data-ls-tab]="x.k" role="tab">{{ x.l | t }}</button>
      </div>
      <div class="ls-body">
        <!-- BASICS -->
        <ng-container *ngIf="tab === 'basics'">
          <div class="ls-grid">
            <label class="fl">{{ 'Name' | t }}<input class="f" [(ngModel)]="cur.type.name" data-ls-f="name"></label>
            <label class="fl">{{ 'Code' | t }}<input class="f" [(ngModel)]="cur.type.code" data-ls-f="code"></label>
            <label class="fl">{{ 'Leave category' | t }}<select class="f" [ngModel]="cur.type.leave_category" (ngModelChange)="catPicked($event)" data-ls-f="leave_category">
              <option *ngFor="let c of cats" [value]="c.key">{{ c.name }}</option><option value="__new">+ {{ 'New category…' | t }}</option></select></label>
            <label class="fl">{{ 'Pay' | t }}<select class="f" [(ngModel)]="cur.type.type" data-ls-f="type"><option value="paid">{{ 'Paid' | t }}</option><option value="unpaid">{{ 'Unpaid' | t }}</option></select></label>
            <label class="fl">{{ 'Counted in' | t }}<select class="f" [(ngModel)]="cur.type.unit"><option value="days">{{ 'Days' | t }}</option><option value="hours">{{ 'Hours (short leave, quarter days)' | t }}</option></select></label>
            <label class="fl">{{ 'Description' | t }}<input class="f" [(ngModel)]="cur.type.description"></label>
            <label class="fl">{{ 'Branch' | t }}<select class="f" [(ngModel)]="cur.type.branch" data-ls-f="branch"><option [ngValue]="null">{{ 'Every branch' | t }}</option>
              <option *ngFor="let b of cur.options.branches || []" [ngValue]="b.id">{{ b.name }}</option></select></label>
            <label class="fl">{{ 'Valid from' | t }}<input class="f" type="date" [(ngModel)]="cur.type.valid_from"></label>
            <label class="fl">{{ 'Valid to' | t }}<input class="f" type="date" [(ngModel)]="cur.type.valid_to"></label>
          </div>
          <div class="ls-grid" *ngIf="newCat" style="margin-top:12px;padding:10px;border:1px dashed var(--line);border-radius:10px" data-ls-newcat>
            <label class="fl">{{ 'New category' | t }}<input class="f" [(ngModel)]="newCat.name" data-ls-nc="name"></label>
            <label class="fl">{{ 'Behaves like' | t }}<select class="f" [(ngModel)]="newCat.like" data-ls-nc="like"><option *ngFor="let c of sysCats()" [value]="c.key">{{ c.name }}</option></select></label>
            <div style="display:flex;gap:6px;align-items:flex-end"><button type="button" class="lv-btn sm primary" (click)="addCat()" data-ls-nc-save>{{ 'Add' | t }}</button>
              <button type="button" class="lv-btn sm" (click)="newCat = null">{{ 'Cancel' | t }}</button></div>
          </div>
          <div class="ls-grid" style="margin-top:14px">
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.type.allow_half_day"> {{ 'Half days allowed' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.type.include_weekend"> {{ 'Weekends inside the leave count' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.type.include_holiday"> {{ 'Public holidays inside the leave count' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.type.include_dashboard"> {{ 'Shown on the dashboard' | t }}</label>
          </div>
          <p class="ls-help">{{ 'A quarter day is 2 hours of an 8-hour day: count the type in hours.' | t }}
            <a class="lv-link" routerLink="/main-sidebar/leave-options/leave-categories-list" data-ls-cats>{{ 'Rename or switch off leave categories' | t }}</a></p>
        </ng-container>

        <p class="ls-help" *ngIf="cur.copy_of" data-ls-copyof style="background:var(--infobg);color:var(--info);padding:8px 12px;border-radius:8px">
          {{ 'This is a branch copy: the policy lines of {0} apply to it. Change the days and rules there – or switch a policy on here to give this copy lines of its own.' | t:[cur.copy_of.name + (cur.copy_of.branch ? ' (' + cur.copy_of.branch + ')' : '')] }}
          <button type="button" class="lv-link" (click)="open(cur.copy_of.id)">{{ 'Open it' | t }}</button></p>
        <!-- policy chips for the per-policy tabs -->
        <div class="ls-pol" *ngIf="tab !== 'basics'" data-ls-pols>
          <span class="mut">{{ 'Policy' | t }}:</span>
          <span *ngFor="let l of cur.lines" class="chip" [class.acc]="l.on" [class.sel]="l === line" (click)="pickLine(l)" [attr.data-ls-pol]="l.policy_id">{{ l.policy }}<span *ngIf="!l.on"> · {{ 'off' | t }}</span></span>
        </div>

        <!-- ENTITLEMENT -->
        <ng-container *ngIf="tab === 'entitlement' && line">
          <label class="ls-chk" style="margin-bottom:12px"><input type="checkbox" [(ngModel)]="line.on" data-ls-on> {{ 'Employees of the policy {0} get this leave' | t:[line.policy] }}</label>
          <ng-container *ngIf="line.on">
            <div class="ls-grid">
              <label class="fl">{{ 'Days a year' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.days_per_year" data-ls-l="days_per_year"></label>
              <label class="fl">{{ 'How it is earned' | t }}<select class="f" [(ngModel)]="line.accrual" data-ls-l="accrual">
                <option value="monthly">{{ 'Monthly' | t }}</option><option value="yearly">{{ 'Yearly (all at the start)' | t }}</option>
                <option value="per_event">{{ 'Per event (no balance)' | t }}</option><option value="none">{{ 'No balance' | t }}</option><option value="earned">{{ 'Earned by work' | t }}</option></select></label>
              <label class="fl">{{ 'Days counted' | t }}<select class="f" [(ngModel)]="line.count_days">
                <option value="calendar">{{ 'Calendar days' | t }}</option><option value="working">{{ 'Working days' | t }}</option><option value="cal_nohol">{{ 'Calendar days except public holidays' | t }}</option></select></label>
              <label class="fl">{{ 'Leave year' | t }}<select class="f" [(ngModel)]="line.year_basis" data-ls-l="year_basis">
                <option value="month">{{ 'Same month for everyone' | t }}</option><option value="joining">{{ "Each employee's joining date" | t }}</option></select></label>
              <label class="fl">{{ 'Balance cap (days)' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.balance_cap" [placeholder]="'No cap' | t" data-ls-m="balance_cap"></label>
              <label class="fl">{{ 'Carry forward at most' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.carry_forward_max" [placeholder]="'All' | t"></label>
              <label class="fl">{{ 'Carried days lapse after (months)' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.carry_forward_expiry_months"></label>
              <label class="fl">{{ 'Encash at most a year' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.encash_max_per_year"></label>
            </div>
            <div class="ls-grid" style="margin-top:12px">
              <label class="ls-chk"><input type="checkbox" [(ngModel)]="line.first_year_uae"> {{ 'UAE first year (after 6 months, 2 days a month)' | t }}</label>
              <label class="ls-chk"><input type="checkbox" [(ngModel)]="line.encashable"> {{ 'Can be encashed' | t }}</label>
            </div>
            <h3 class="ls-sec">{{ 'Service anniversary credit' | t }}</h3>
            <p class="ls-help">{{ 'Extra days on the service anniversary, e.g. after 1 year 10 days once, or every 5 years 2 days. Credited by the monthly accrual in the month of the anniversary.' | t }}</p>
            <div class="ls-an" *ngFor="let a of line.more.anniversary; let i = index" [attr.data-ls-an]="i">
              <label class="fl">{{ 'After (years)' | t }}<input class="f" type="number" min="1" [(ngModel)]="a.after_years"></label>
              <label class="fl">{{ 'Days' | t }}<input class="f" type="number" min="0" [(ngModel)]="a.days"></label>
              <label class="fl">{{ 'Repeat' | t }}<select class="f" [(ngModel)]="a.repeat"><option value="once">{{ 'Once' | t }}</option><option value="every">{{ 'Every …' | t }}</option></select></label>
              <label class="fl" *ngIf="a.repeat === 'every'">{{ 'Every (years)' | t }}<input class="f" type="number" min="1" [(ngModel)]="a.every_years"></label>
              <button type="button" class="lv-btn sm danger" (click)="line.more.anniversary.splice(i, 1)">{{ 'Remove' | t }}</button>
            </div>
            <button type="button" class="lv-btn sm" (click)="addAnniv()" data-ls-addan>+ {{ 'Add an anniversary credit' | t }}</button>
            <h3 class="ls-sec">{{ 'Days by length of service' | t }}</h3>
            <p class="ls-help">{{ 'Instead of the days a year: from service year N the employee earns more days a year (e.g. from year 3: 26 days).' | t }}</p>
            <table class="ls-tbl" zPlain><tr><th>{{ 'From service year' | t }}</th><th>{{ 'Days a year' | t }}</th><th></th></tr>
              <tr *ngFor="let s of line.service_steps; let i = index"><td><input class="f" type="number" min="2" [(ngModel)]="s.from_year"></td><td><input class="f" type="number" min="0" [(ngModel)]="s.days"></td>
                <td><button type="button" class="lv-btn sm danger" (click)="line.service_steps.splice(i, 1)">{{ 'Remove' | t }}</button></td></tr></table>
            <button type="button" class="lv-btn sm" style="margin-top:8px" (click)="line.service_steps.push({ from_year: 3, days: line.days_per_year, carry_forward_max: null })">+ {{ 'Add a step' | t }}</button>
          </ng-container>
        </ng-container>

        <!-- WHO & WHEN -->
        <ng-container *ngIf="tab === 'who' && line">
          <p class="mut" *ngIf="!line.on">{{ 'This policy does not give this leave – switch it on in Entitlement.' | t }}</p>
          <ng-container *ngIf="line.on">
            <div class="ls-grid">
              <label class="fl">{{ 'Gender' | t }}<select class="f" [(ngModel)]="line.gender"><option value="B">{{ 'Both' | t }}</option><option value="F">{{ 'Female' | t }}</option><option value="M">{{ 'Male' | t }}</option></select></label>
              <label class="fl">{{ 'Marital status' | t }}<select class="f" [(ngModel)]="line.more.marital" data-ls-m="marital"><option value="">{{ 'Any' | t }}</option><option value="married">{{ 'Married' | t }}</option><option value="single">{{ 'Not married' | t }}</option></select></label>
              <label class="fl">{{ 'Months of service first' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.min_service_months"></label>
              <label class="fl">{{ 'Ask days in advance' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.notice_days"></label>
              <label class="fl">{{ 'Can be asked up to (days after it started)' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.past_days" [placeholder]="'No limit' | t" data-ls-m="past_days"></label>
              <label class="fl">{{ 'Can be asked at most (days ahead)' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.future_days" [placeholder]="'No limit' | t" data-ls-m="future_days"></label>
            </div>
            <label class="ls-chk" style="margin-top:12px"><input type="checkbox" [(ngModel)]="line.after_probation"> {{ 'Only after probation' | t }}</label>
            <h3 class="ls-sec">{{ 'Only for' | t }}</h3>
            <div class="ls-grid">
              <label class="fl">{{ 'Designations (empty = all)' | t }}<select multiple class="f" [(ngModel)]="line.more.designations" data-ls-m="designations"><option *ngFor="let o of cur.options.designations" [ngValue]="o.id">{{ o.name }}</option></select></label>
            </div>
            <h3 class="ls-sec">{{ 'Everyone except' | t }}</h3>
            <div class="ls-grid">
              <label class="fl">{{ 'Departments' | t }}<select multiple class="f" [(ngModel)]="line.more.except_departments" data-ls-m="except_departments"><option *ngFor="let o of cur.options.departments" [ngValue]="o.id">{{ o.name }}</option></select></label>
              <label class="fl">{{ 'Designations' | t }}<select multiple class="f" [(ngModel)]="line.more.except_designations"><option *ngFor="let o of cur.options.designations" [ngValue]="o.id">{{ o.name }}</option></select></label>
              <label class="fl" *ngIf="cur.options.locations.length">{{ 'Locations' | t }}<select multiple class="f" [(ngModel)]="line.more.except_locations"><option *ngFor="let o of cur.options.locations" [ngValue]="o.id">{{ o.name }}</option></select></label>
            </div>
            <p class="ls-help">{{ 'Ctrl / Cmd + click picks more than one.' | t }}</p>
          </ng-container>
        </ng-container>

        <!-- SPECIAL RULES -->
        <ng-container *ngIf="tab === 'special'">
          <ng-container *ngIf="line?.on">
            <h3 class="ls-sec" style="margin-top:0">{{ 'Limits for the policy {0}' | t:[line.policy] }}</h3>
            <div class="ls-grid">
              <label class="fl">{{ 'Days per request at most' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.max_per_request"></label>
              <label class="fl">{{ 'Days in a row at most' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.max_consecutive" [placeholder]="'No limit' | t" data-ls-m="max_consecutive"></label>
              <label class="fl">{{ 'Days between two requests at least' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.min_gap_days" data-ls-m="min_gap_days"></label>
              <label class="fl">{{ 'Days a leave year at most' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.max_per_year"></label>
              <label class="fl">{{ 'Requests at most' | t }}<div style="display:flex;gap:6px"><input class="f" type="number" min="0" style="width:80px" [(ngModel)]="line.more.times" data-ls-m="times">
                <select class="f" [(ngModel)]="line.more.per" data-ls-m="per"><option value="month">{{ 'a month' | t }}</option><option value="year">{{ 'a leave year' | t }}</option></select></div></label>
              <label class="fl">{{ 'Times in service at most' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.max_times_in_service"></label>
              <label class="fl">{{ 'Not next to' | t }}<select multiple class="f" [(ngModel)]="line.more.no_combine" data-ls-m="no_combine"><option *ngFor="let o of cur.options.types" [ngValue]="o.id">{{ o.name }}</option></select></label>
              <label class="fl">{{ 'Restricted holidays (dates, comma between)' | t }}<input class="f" [(ngModel)]="rhText" [placeholder]="'2026-12-25, 2027-01-07'" data-ls-m="rh_dates"></label>
            </div>
            <div class="ls-grid" style="margin-top:12px">
              <label class="ls-chk"><input type="checkbox" [ngModel]="line.more.exceed === 'lop'" (ngModelChange)="line.more.exceed = $event ? 'lop' : ''" data-ls-m="exceed"> {{ 'More days than the balance: the rest is unpaid (loss of pay)' | t }}</label>
              <label class="ls-chk"><input type="checkbox" [(ngModel)]="line.requires_document" data-ls-l="requires_document"> {{ 'Needs a document' | t }}</label>
              <label class="fl" *ngIf="line.requires_document">{{ 'Only above (days)' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.document_above_days" [placeholder]="'Always' | t" data-ls-m="document_above_days"></label>
              <label class="ls-chk"><input type="checkbox" [(ngModel)]="line.allow_negative" data-ls-l="allow_negative"> {{ 'Balance may go below zero' | t }}</label>
              <label class="fl" *ngIf="line.allow_negative">{{ 'At most below zero (days)' | t }}<input class="f" type="number" min="0" [(ngModel)]="line.more.negative_limit" [placeholder]="'No limit' | t" data-ls-m="negative_limit"></label>
            </div>
            <h3 class="ls-sec">{{ 'Pay during the leave' | t }}</h3>
            <p class="ls-help">{{ 'Days at pay %, counted from the start of the leave year, e.g. 15@100, 30@50, 45@0. Empty = full pay (paid leave).' | t }}</p>
            <label class="fl" style="max-width:340px">{{ 'Pay slabs' | t }}<input class="f" [(ngModel)]="slabText" [placeholder]="'Full pay' | t" data-ls-l="pay_slabs"></label>
          </ng-container>
          <h3 class="ls-sec">{{ 'Rules of the leave type (every policy)' | t }}</h3>
          <div class="ls-grid">
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.sandwich"> {{ 'Sandwich rule (weekends between leave days count)' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.allow_projected"> {{ 'Projected balance (days earned by the start date count)' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.notice_exempt"> {{ 'Allowed in the notice period' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.hr_eligibility"> {{ 'HR confirms who may take it' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.nationals_only"> {{ 'Nationals only' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.advance_salary"> {{ 'Leave salary paid before the leave' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.nursing_breaks"> {{ 'Nursing breaks after this leave' | t }}</label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.birth_required" data-ls-r="birth_required"> {{ 'Birth date asked (maternity / parental)' | t }}</label>
          </div>
          <div class="ls-grid" *ngIf="cur.rule.birth_required" style="margin-top:12px">
            <label class="fl">{{ 'Taken within (months)' | t }}<input class="f" type="number" min="1" max="24" [(ngModel)]="cur.rule.birth_window_months"></label>
            <label class="fl">{{ 'Counted from' | t }}<select class="f" [(ngModel)]="cur.rule.birth_window_from"><option value="birth">{{ 'From the birth' | t }}</option><option value="before">{{ 'Up to 30 days before the birth' | t }}</option></select></label>
            <label class="ls-chk"><input type="checkbox" [(ngModel)]="cur.rule.one_per_birth"> {{ 'Once per birth' | t }}</label>
          </div>
          <p class="ls-help">{{ 'Company rules (notice period, accrual catch-up, leave salary in advance, nursing breaks) and HR-confirmed eligibility are on Leave policies › Leave rules.' | t }}</p>
        </ng-container>

        <div class="ls-prob" *ngIf="cur.problems?.length" data-ls-prob><b>{{ 'To look at' | t }}:</b>
          <ul style="margin:6px 0 0;padding-inline-start:18px"><li *ngFor="let p of cur.problems">{{ p }}</li></ul></div>
      </div>
      <div class="ls-foot">
        <button type="button" class="lv-btn danger" style="margin-inline-end:auto" (click)="remove()" [disabled]="busy" data-ls-delete>{{ 'Delete' | t }}</button>
        <button type="button" class="lv-btn" (click)="open(cur.type.id)">{{ 'Undo changes' | t }}</button>
        <button type="button" class="lv-btn primary" (click)="save()" [disabled]="busy" data-ls-save>{{ 'Save' | t }}</button>
        <z-change-preview *ngIf="cp" [p]="cp.preview" [detail]="cp.detail" (answer)="cp = null; save($event)" (close)="cancelCp()"></z-change-preview>
      </div>
    </div>
  </div>
</div>`,
})
export class LeaveSetupComponent implements OnInit, OnDestroy {
  // v1.106.9 the page was left while a leave type was still loading: its address change took the user back to Leave types
  private gone = false;
  ngOnDestroy(): void { this.gone = true; }
  types: any[] = []; cats: any[] = []; cur: any = null; line: any = null; tab: Tab = 'basics';
  tabs: { k: Tab; l: string }[] = [{ k: 'basics', l: 'Basics' }, { k: 'entitlement', l: 'Entitlement by policy' }, { k: 'who', l: 'Who & when' }, { k: 'special', l: 'Special rules' }];
  msg = ''; bad = false; busy = false; checked = false; allProblems: { id: number; name: string; text: string }[] = [];
  rhText = ''; slabText = '';
  merge: any = null; mergeShown: any = null; noPolicy: any = null; nw: any = null; newCat: any = null;

  constructor(private http: HttpClient, private rec: ZRecordService, private route: ActivatedRoute, private router: Router, private cd: ChangeDetectorRef) {}

  private u(path: string): string { return `${this.rec.api}/${path}?schema=${encodeURIComponent(localStorage.getItem('selectedSchema') || '')}`; }

  async ngOnInit(): Promise<void> {
    await this.loadList();
    try { const c = await firstValueFrom(this.http.get<any>(this.u('leave-policy/api/categories/'))); this.cats = (c.categories || []).filter((x: any) => x.active !== false); } catch { this.cats = []; }
    const id = Number(this.route.snapshot.queryParamMap.get('type')) || this.types[0]?.id;
    if (id) { await this.open(id); }
  }
  async loadList(): Promise<void> {
    try { const d = await firstValueFrom(this.http.get<any>(this.u('leave-policy/api/setup/'))); this.types = d.types || []; this.merge = d.merge || null; this.noPolicy = d.no_policy || null; }
    catch (e) { this.msg = httpErrorText(e); this.bad = true; }
    this.cd.markForCheck();
  }
  checkAll(): void {
    this.allProblems = [];
    for (const t of this.types) { for (const p of t.problems || []) { this.allProblems.push({ id: t.id, name: t.name, text: p }); } }
    this.checked = true; this.cd.markForCheck();
  }
  private prep(l: any): void {
    const m = l.more = { ...(l.more || {}) };
    for (const k of ['designations', 'except_departments', 'except_designations', 'except_locations', 'no_combine', 'anniversary']) { m[k] = [...(m[k] || [])]; }
    m.anniversary = m.anniversary.map((a: any) => ({ ...a }));
    if (!m.per) { m.per = 'year'; }
    if (m.marital === undefined) { m.marital = ''; }
    l.service_steps = (l.service_steps || []).map((s: any) => ({ ...s }));
  }
  async open(id: number): Promise<void> {
    this.msg = '';
    try {
      const d = await firstValueFrom(this.http.get<any>(this.u(`leave-policy/api/setup/${id}/`)));
      d.lines.forEach((l: any) => this.prep(l));
      const keep = this.line?.policy_id;
      this.cur = d;
      this.line = d.lines.find((l: any) => l.policy_id === keep) || d.lines.find((l: any) => l.on) || d.lines[0] || null;
      this.rhText = (this.line?.more?.rh_dates || []).join(', ');
      this.slabText = this.slabsToText(this.line?.pay_slabs);
      if (!this.gone) { this.router.navigate([], { relativeTo: this.route, queryParams: { type: id }, replaceUrl: true }); }
    } catch (e) { this.msg = httpErrorText(e); this.bad = true; }
    this.cd.markForCheck();
  }
  // v1.87.0 (#201) pay slabs on the line: "15@100, 30@50" ⇄ [[15,100],[30,50]]
  slabsToText(v: any): string { return (v || []).map((x: any) => `${x[0]}@${x[1]}`).join(', '); }
  private textToSlabs(t: string): any[] {
    const out: any[] = [];
    for (const part of (t || '').split(/[,;]+/).map(s => s.trim()).filter(s => s)) {
      const m = part.match(/^(\d+(?:\.\d+)?)\s*[@x]\s*(\d+(?:\.\d+)?)\s*%?$/i);
      if (!m) { throw new Error(i18nT('Pay slabs: write days@pay %, e.g. 15@100, 30@50.')); }
      out.push([Number(m[1]), Number(m[2])]);
    }
    return out;
  }
  pickLine(l: any): void {   // v1.87.0 (#201) the texts typed for the line shown are kept on it before another policy is shown
    if (this.line && this.line !== l) {
      try { this.line.pay_slabs = this.textToSlabs(this.slabText); } catch { /* kept as typed until saved */ }
      this.line.more.rh_dates = this.rhText.split(/[,\s]+/).map((x: string) => x.trim()).filter((x: string) => x);
    }
    this.line = l; this.slabText = this.slabsToText(l.pay_slabs); this.rhText = (l.more?.rh_dates || []).join(', ');
  }
  sysCats(): any[] { return this.cats.filter((c: any) => c.system); }
  catPicked(v: string): void {
    if (v === '__new') { this.newCat = { name: '', like: this.cur.type.leave_category || 'annual' }; const k = this.cur.type.leave_category; this.cur.type.leave_category = ''; setTimeout(() => { this.cur.type.leave_category = k; this.cd.markForCheck(); }); return; }
    this.cur.type.leave_category = v;
  }
  async addCat(): Promise<void> {
    try {
      const c = await firstValueFrom(this.http.post<any>(this.u('leave-policy/api/categories/'), { name: this.newCat.name, like: this.newCat.like }));
      const d = await firstValueFrom(this.http.get<any>(this.u('leave-policy/api/categories/'))); this.cats = (d.categories || []).filter((x: any) => x.active !== false);
      this.cur.type.leave_category = c.key; this.newCat = null; this.msg = i18nT('Category added – save the leave type to keep it.'); this.bad = false;
    } catch (e: any) { this.msg = this.errText(e); this.bad = true; }
    this.cd.markForCheck();
  }
  startNew(): void { this.nw = { name: '', code: '', leave_category: 'annual', type: 'paid', unit: 'days' }; this.cd.markForCheck(); }
  async createType(): Promise<void> {
    this.busy = true; this.msg = '';
    try {
      const n = this.nw;
      const r = await firstValueFrom(this.http.post<any>(this.u('calendars/api/leave-type/'), { ...n, description: n.name, negative: false }));
      this.nw = null; await this.loadList(); await this.open(r.id); this.tab = 'entitlement'; this.msg = i18nT('Leave type added – switch it on in the policies that give it.'); this.bad = false;
    } catch (e: any) { this.msg = this.errText(e); this.bad = true; }
    this.busy = false; this.cd.markForCheck();
  }
  async remove(): Promise<void> {
    if (!this.cur || !confirm(i18nT('Delete the leave type {0}? A type with leave requests or balances cannot be deleted.', [this.cur.type.name]))) { return; }
    this.busy = true;
    try {
      await firstValueFrom(this.http.delete<any>(this.u(`calendars/api/leave-type/${this.cur.type.id}/`)));
      this.cur = null; this.line = null; await this.loadList(); if (this.types[0]) { await this.open(this.types[0].id); }
      this.msg = i18nT('Deleted.'); this.bad = false;
    } catch (e: any) { this.msg = this.errText(e); this.bad = true; }
    this.busy = false; this.cd.markForCheck();
  }
  async mergePreview(): Promise<void> {
    try { this.mergeShown = await firstValueFrom(this.http.get<any>(this.u('leave-policy/api/setup/merge/'))); }
    catch (e: any) { this.msg = this.errText(e); this.bad = true; }
    this.cd.markForCheck();
  }
  async mergeApply(): Promise<void> {
    this.busy = true;
    try {
      const r = await firstValueFrom(this.http.post<any>(this.u('leave-policy/api/setup/merge/'), {}));
      this.mergeShown = null; await this.loadList(); if (this.cur) { await this.open(this.cur.type.id); }
      this.msg = i18nT('{0} setting(s) moved to the policy lines.', [r.moved]); this.bad = false;
    } catch (e: any) { this.msg = this.errText(e); this.bad = true; }
    this.busy = false; this.cd.markForCheck();
  }
  private errText(e: any): string {
    const er = e?.error;
    return er?.detail || (er && typeof er === 'object' ? Object.entries(er).map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(' ') : typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ') : '') || httpErrorText(e);
  }
  addAnniv(): void { this.line.more.anniversary.push({ after_years: 1, days: 10, repeat: 'once', every_years: 1 }); }
  private clean(l: any): any {
    const m = { ...l.more };
    if (l === this.line) { m.rh_dates = this.rhText.split(/[,\s]+/).map((s: string) => s.trim()).filter((s: string) => s); }
    for (const k of Object.keys(m)) { if (m[k] === '' || m[k] === null || (Array.isArray(m[k]) && !m[k].length)) { delete m[k]; } }
    if (!m.times) { delete m.per; }
    const out: any = { ...l, more: m };
    if (l === this.line) { out.pay_slabs = this.textToSlabs(this.slabText); }
    for (const k of ['max_per_request', 'max_per_year', 'max_times_in_service', 'carry_forward_max', 'carry_forward_expiry_months', 'encash_max_per_year']) {
      if (out[k] === '') { out[k] = null; }
    }
    return out;
  }
  cp: { preview: any; detail: string } | null = null;   // v1.80.4 (#210) the change preview
  cancelCp(): void { this.cp = null; this.msg = i18nT('Not saved – nothing was changed.'); this.bad = true; this.cd.markForCheck(); }
  async save(change: any = null): Promise<void> {
    if (!this.cur) { return; }
    this.busy = true; this.msg = ''; this.bad = false;
    const t = this.cur.type, id = t.id;
    try {
      await firstValueFrom(this.http.patch<any>(this.u(`calendars/api/leave-type/${id}/`), {
        name: t.name, code: t.code, leave_category: t.leave_category, type: t.type, unit: t.unit, description: t.description || t.name,
        allow_half_day: t.allow_half_day, include_weekend: t.include_weekend, include_holiday: t.include_holiday, include_dashboard: !!t.include_dashboard,
        branch: t.branch || null, valid_from: t.valid_from || null, valid_to: t.valid_to || null }));
      const r = this.cur.rule;
      await firstValueFrom(this.http.post<any>(this.u(`leave-policy/api/leave-rules/${id}/`), {
        sandwich: r.sandwich, allow_projected: r.allow_projected, notice_exempt: r.notice_exempt, hr_eligibility: r.hr_eligibility,
        nationals_only: r.nationals_only, advance_salary: r.advance_salary, nursing_breaks: r.nursing_breaks, birth_required: r.birth_required,
        birth_window_months: r.birth_window_months || 6, birth_window_from: r.birth_window_from || 'birth', one_per_birth: r.one_per_birth }));
      if (this.line) { this.textToSlabs(this.slabText); }   // a typing error stops the save before anything is written
      const pols = this.cur.lines.map((l: any) => ({ id: l.policy_id, year_basis: l.year_basis }));
      await firstValueFrom(this.http.put<any>(this.u(`leave-policy/api/setup/${id}/`), { policies: pols, lines: this.cur.lines.map((l: any) => this.clean(l)), ...(change ? { change } : {}) }));
      await this.loadList(); await this.open(id); this.msg = i18nT('Saved.'); this.bad = false;
    } catch (e: any) {
      const pv = previewOf(e);
      if (pv) { this.cp = pv; this.busy = false; this.cd.markForCheck(); return; }
      const er = e?.error;
      this.msg = er?.detail || (er && typeof er === 'object' ? Object.entries(er).map(([k, v]) => `${k}: ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(' · ') : '') || httpErrorText(e);
      this.bad = true;
    }
    this.busy = false; this.cd.markForCheck();
  }
}
