/** v1.79.5 – Settings › E-mail configuration: "Send e-mails from this company" (on / off).
 *  Off: no notification, approval, report or message e-mails leave the company; sign-in, password, invitation and security
 *  e-mails still go. A new company starts with it off; a company made before 1.79.5 keeps sending (on). */
import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ZRecordService } from './z-record.service';
import { TPipe } from './i18n.service';
import { ZAdminBase } from './z-admin-pages.component';

@Component({
  selector: 'z-company-email',
  standalone: true,
  imports: [CommonModule, TPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
  <section class="zce" *ngIf="s" data-company-email [class.on]="s.on">
    <div class="zce-text">
      <b>{{ 'Send e-mails from this company' | t }}</b>
      <span *ngIf="s.on">{{ 'On – notifications, approvals, reports and messages are e-mailed.' | t }}</span>
      <span *ngIf="!s.on">{{ 'Off – no notification e-mails leave this company. Sign-in, password and invitation e-mails still go. Switch it on when the e-mail configuration is ready.' | t }}</span>
      <em *ngIf="msg" [class.bad]="err" role="status">{{ msg }}</em>
    </div>
    <button type="button" class="zce-sw" role="switch" [attr.aria-checked]="s.on" [disabled]="busy || !s.can_edit"
            (click)="toggle()" data-company-email-switch [attr.aria-label]="'Send e-mails from this company' | t">
      <span class="zce-knob"></span>
    </button>
  </section>`,
  styles: [`
  .zce { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin: 0 0 16px; padding: 14px 18px;
    border-radius: 12px; border: 1px solid #e3e0f1; background: #f8f7fd; }
  .zce.on { background: #f0faf4; border-color: #cfe9d9; }
  .zce-text { display: flex; flex-direction: column; gap: 3px; font-size: 13.5px; color: #4b4560; }
  .zce-text b { font-size: 15px; color: #1d1838; }
  .zce-text em { font-style: normal; color: #1d6b3f; } .zce-text em.bad { color: #b3261e; }
  .zce-sw { flex: none; width: 50px; height: 28px; border-radius: 999px; border: 0; background: #c9c5da; position: relative; cursor: pointer; transition: background .15s; }
  .zce.on .zce-sw { background: #5b4fe0; }
  .zce-sw[disabled] { opacity: .6; cursor: not-allowed; }
  .zce-knob { position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.25); transition: transform .15s; }
  .zce.on .zce-knob { transform: translateX(22px); }
  :host-context([dir='rtl']) .zce-knob { left: auto; right: 3px; } :host-context([dir='rtl']) .zce.on .zce-knob { transform: translateX(-22px); }
  .zce-sw:focus-visible { outline: 2px solid #5b4fe0; outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .zce-sw, .zce-knob { transition: none; } }`],
})
export class ZCompanyEmailComponent extends ZAdminBase implements OnInit {
  s: { on: boolean; can_edit: boolean } | null = null;
  constructor(http: HttpClient, rec: ZRecordService, cd: ChangeDetectorRef) { super(http, rec, cd); }
  async ngOnInit(): Promise<void> {
    try { this.s = await this.get('/zeo-admin/api/company-email/'); } catch { this.s = null; }
    this.cd.markForCheck();
  }
  async toggle(): Promise<void> {
    if (!this.s) { return; }
    const want = !this.s.on;
    await this.act(async () => { this.s = await this.put('/zeo-admin/api/company-email/', { on: want }); },
      want ? 'E-mails switched on.' : 'E-mails switched off.');
  }
}
