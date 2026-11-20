/**
 * v1.75.1 – HR settings › HR features. A new company starts with the standard HR screens only; every advanced feature
 * (approval hierarchy, devices, shifts, advanced payroll …) is switched on here when the company needs it. The menu shows
 * the items of a feature only while it is on. A feature in use cannot be switched off.
 * API: zeo-apps/api/features/hrms/  GET · PATCH {key: bool} · POST {do: all | standard | preset, preset}
 */
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { TPipe } from '../shared-ui/i18n.service';
import { ZSuiteService } from '../shared-ui/z-suite.service';
import { apiUrl, errText } from '../payroll-plus/pay162';

@Component({
  selector: 'app-hr-features',
  standalone: true,
  imports: [CommonModule, TPipe],
  styleUrls: ['../leave-policy/leave-policy.css', '../payroll-plus/pay162.css'],
  styles: [`
    .hf-grp { margin: 18px 0 8px; font-size: 13px; font-weight: 600; color: #4b5064; }
    .hf-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 10px; }
    .hf { display: flex; gap: 12px; align-items: flex-start; border: 1px solid #e3e5ef; border-radius: 10px; padding: 12px 14px; background: #fff; }
    .hf.on { border-color: #cfc9ff; background: #fbfaff; }
    .hf b { display: block; font-size: 14px; color: #1d2033; }
    .hf p { margin: 3px 0 0; font-size: 12.5px; color: #6b7185; }
    .hf small { display: block; margin-top: 4px; font-size: 12px; color: #8a5a00; }
    .sw { flex: none; width: 40px; height: 22px; border-radius: 11px; border: 0; background: #d5d8e3; position: relative; cursor: pointer; margin-top: 2px; }
    .sw::after { content: ''; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: left .15s; }
    .sw.on { background: #5b4ff5; } .sw.on::after { left: 21px; }
    .sw:disabled { opacity: .5; cursor: default; }
    .sw:focus-visible { outline: 2px solid #3b30d9; outline-offset: 2px; }
    .hf-presets { display: flex; gap: 8px; flex-wrap: wrap; margin: 8px 0 4px; }
  `],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="py-wrap py-head"><div>
    <h1 class="page-title">{{ 'HR features' | t }}</h1>
    <p class="lp-desc">{{ 'The standard HR screens are always on. Switch on an advanced feature when your company needs it – its screens then appear in the menu. A feature in use cannot be switched off.' | t }}</p>
  </div></div></div>
  <div class="com_list mt-4">
    <p class="py-msg" *ngIf="msg" [class.err]="err" role="status">{{ msg }}</p>
    <p class="py-msg info" *ngIf="d && !on('approvals')" data-hf-noapproval>{{ 'No approval set-up: leave, loans, documents and the other requests are approved as soon as they are made. Switch on "Approval hierarchy" to send them to the reporting manager first.' | t }}</p>
    <div *ngIf="d?.can_change" class="hf-presets" data-hf-presets>
      <button type="button" class="py-btn sm" *ngFor="let p of d.presets" [disabled]="busy" (click)="preset(p.key)" [title]="p.features.join(', ')">{{ p.label | t }}</button>
      <button type="button" class="py-btn sm" [disabled]="busy" (click)="post('standard')">{{ 'Standard only' | t }}</button>
    </div>
    <ng-container *ngFor="let g of groups()">
      <div class="hf-grp">{{ g | t }}</div>
      <div class="hf-list">
        <div class="hf" *ngFor="let f of byGroup(g)" [class.on]="f.on" [attr.data-hf]="f.key">
          <button type="button" class="sw" [class.on]="f.on" role="switch" [attr.aria-checked]="f.on" [attr.aria-label]="f.label"
                  [disabled]="busy || !d.can_change || (f.on && f.used)" (click)="toggle(f)"></button>
          <div><b>{{ f.label | t }}</b><p>{{ f.help | t }}</p>
            <small *ngIf="f.on && f.used">{{ 'In use – cannot be switched off' | t }}</small>
            <small *ngIf="f.needs?.length && !f.on">{{ 'Also switches on' | t }}: {{ f.needs.join(', ') }}</small></div>
        </div>
      </div>
    </ng-container>
  </div>
</div></div>`,
})
export class HrFeaturesComponent implements OnInit {
  d: any = null; busy = false; msg = ''; err = false;
  constructor(private http: HttpClient, private cd: ChangeDetectorRef, private suite: ZSuiteService) {}
  ngOnInit(): void { this.load(); }
  private url(): string { return apiUrl('zeo-apps/api/features/hrms/'); }
  async load(): Promise<void> {
    try { this.d = await firstValueFrom(this.http.get(this.url())); } catch (e) { this.msg = errText(e); this.err = true; }
    this.cd.markForCheck();
  }
  on(k: string): boolean { return !!(this.d?.features || []).find((f: any) => f.key === k && f.on); }
  groups(): string[] { return Array.from(new Set((this.d?.features || []).map((f: any) => f.group))) as string[]; }
  byGroup(g: string): any[] { return (this.d?.features || []).filter((f: any) => f.group === g); }
  private async run(req: Promise<any>, ok: string): Promise<void> {
    this.busy = true; this.msg = '';
    try { this.d = await req; this.msg = ok; this.err = false; this.suite.loadActive(true); }
    catch (e) { this.msg = errText(e); this.err = true; }
    this.busy = false; this.cd.markForCheck();
  }
  toggle(f: any): void {
    this.run(firstValueFrom(this.http.patch(this.url(), { [f.key]: !f.on })), !f.on ? `${f.label} is on.` : `${f.label} is off.`);
  }
  preset(k: string): void { this.run(firstValueFrom(this.http.post(this.url(), { do: 'preset', preset: k })), 'The features of the preset are on.'); }
  post(doIt: string): void { this.run(firstValueFrom(this.http.post(this.url(), { do: doIt })), 'Saved.'); }
}
