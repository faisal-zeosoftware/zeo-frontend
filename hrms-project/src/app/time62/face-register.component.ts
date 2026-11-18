// v1.62.10 (item 171)
/**
 * v1.62.10 (item 171) – Attendance › Setup › Face register in the new design. Before: an employee box and two big tiles
 * (Face / Barcode) with browser messages. Now: every employee with "Face registered" Yes / No and the badge number (shared list
 * tools: search, filters, export), "+ New registration" and the row buttons Face / Badge open one dialog in the look of the
 * shared form: employee (error next to the field), Face (camera, capture, register) or Badge (generate, download, register).
 * v1.67.16: the face is saved where self service keeps it (/attendance-plus/api/ess-punch/face/ – three descriptors, consent);
 * the badge by /calendars/api/attendance/register_barcode/. List: /calendars/api/face-register/.
 */
import { ZQuickCreateDirective } from '../shared-ui/z-quick-create';   // v1.73.5 "+ Create new …" in master drop-downs
import { ChangeDetectionStrategy, Component, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ZPortalDirective } from '../shared-ui/z-portal.directive';   // v1.67.8 (fixes) item 13
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { firstValueFrom } from 'rxjs';
import JsBarcode from 'jsbarcode';
import { ZListDirective } from '../shared-ui/z-list.directive';
import { httpErrorText } from '../shared-ui/z-http-error.interceptor';
import { zToast } from '../shared-ui/z-toast';
import { T, T62Base } from './t62';
import { loadFace, faceDescriptor } from '../shared-ui/face-lib';
import { zConfirm } from '../shared-ui/z-confirm';

@Component({
  selector: 'app-t62-face-register',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [ZQuickCreateDirective, CommonModule, ZPortalDirective, FormsModule, MatIconModule, ZListDirective],
  styleUrls: ['../hr-modules/hr-shared.css', './t62.css'],
  template: `
<div class="container hr-page" data-t62="face">
  <div class="comapny_section">
    <div class="header_section">
      <div class="hr-head">
        <div class="hr-head-t"><h1>Face and badge register</h1>
          <p class="hr-head-d">Register an employee's face for face punching, or give them a badge (barcode) to scan. The list shows who has a face or a badge registered.</p></div>
        <div class="hr-head-a hr-head-b">
          <button type="button" class="hr-tbtn primary z-new-btn" *ngIf="can.add" (click)="open(null, 'face')" data-z-new data-t62-new>+ New registration</button>
        </div>
      </div>
    </div>
    <p class="t62-msg" *ngIf="failed">{{ failed }}</p>
    <div class="t62-body" *ngIf="ready">
      <div class="table-responsive">
        <table class="table hr-table" data-t62-list>
          <thead><tr><th>Code</th><th>Employee</th><th>Branch</th><th>Department</th><th>Face registered</th><th>Badge</th><th class="hr-col-actions" *ngIf="can.add">Actions</th></tr></thead>
          <tbody>
            <tr *ngIf="loading"><td colspan="7" class="hr-empty">Loading…</td></tr>
            <tr *ngIf="!loading && !rows.length"><td colspan="7" class="hr-empty">No employees.</td></tr>
            <tr *ngFor="let r of rows" [attr.data-t62-emp]="r.id" [attr.data-z-id]="r.id">
              <td>{{ r.emp_code }}</td><td>{{ r.name }}</td><td>{{ r.branch || '–' }}</td><td>{{ r.department || '–' }}</td>
              <td><span class="tag" [ngClass]="r.face ? 'tag-green' : 'tag-grey'" [attr.data-t62-face-state]="r.face ? 'yes' : 'no'">{{ r.face ? 'Yes' : 'No' }}</span>
                <small class="t62-hint" *ngIf="r.face && r.face_how" style="display:block">{{ r.face_how === 'self service' ? 'By the employee' : (r.face_how === 'HR' ? 'By HR' : 'Photo') }}<span *ngIf="r.face_at"> · {{ r.face_at | date:'dd/MM/yyyy' }}</span></small></td>
              <td>{{ r.barcode || '–' }}</td>
              <td class="t62-actions" *ngIf="can.add">
                <button type="button" class="t62-link" (click)="open(r, 'face')" data-t62-face>Face</button>
                <button type="button" class="t62-link" (click)="open(r, 'badge')" data-t62-badge>Badge</button>
                <button type="button" class="t62-link" *ngIf="r.face && r.face_how !== 'photo'" (click)="removeFace(r)" data-t62-face-remove>Remove face</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>

<div class="t62-dlg" zPortal *ngIf="dlg" data-t62-dialog data-zr-off>
  <div class="t62-veil" (click)="close()"></div>
  <div class="t62-box" role="dialog" aria-modal="true" (keydown.escape)="close()">
    <div class="t62-head">
      <div><h2 class="t62-title">{{ dlg.emp ? 'Register a face or badge' : 'New registration' }}</h2>
        <p class="t62-sub">The face is used by face punching; the badge is scanned at the punching screen.</p></div>
      <button type="button" class="t62-x" (click)="close()" aria-label="Close">×</button>
    </div>
    <div class="t62-dbody">
      <p class="t62-top" *ngIf="err['_']" role="alert">{{ err['_'] }}</p>
      <section class="t62-sec"><h3>Employee</h3>
        <div class="t62-fgrid">
          <label class="t62-f full" data-zf-field="employee"><span class="t62-l">Employee <span class="t62-req">*</span></span>
            <input type="search" class="t62-in" [(ngModel)]="q" placeholder="Search" autocomplete="off" *ngIf="!dlg.emp">
            <select [(ngModel)]="dlg.employee" [class.bad]="err['employee']" [disabled]="!!dlg.emp" data-t62-emp-select>
              <option [ngValue]="null">–</option>
              <option *ngFor="let e of shown()" [ngValue]="e.id">{{ e.name }} ({{ e.emp_code }})</option>
            </select>
            <small class="t62-err" *ngIf="err['employee']" data-zf-field-error>{{ err['employee'] }}</small>
          </label>
        </div>
      </section>
      <section class="t62-sec"><h3>What to register</h3>
        <div class="t62-seg"><button type="button" [class.on]="dlg.mode === 'face'" (click)="mode('face')" data-t62-mode-face>Face</button>
          <button type="button" [class.on]="dlg.mode === 'badge'" (click)="mode('badge')" data-t62-mode-badge>Badge (barcode)</button></div>
      </section>
      <section class="t62-sec" *ngIf="dlg.mode === 'face'">
        <h3>Face</h3>
        <p class="t62-hint">The employee sits in front of the camera. Three pictures are taken; only a numeric description of the face is
          kept, no photo – the same face the employee can register in My profile › Face punch.</p>
        <label class="t62-hint" style="display:flex;gap:8px;align-items:flex-start;margin:8px 0" data-t62-consent>
          <input type="checkbox" [(ngModel)]="consent"> <span>The employee is present, has read the consent text and agrees to face punching.</span></label>
        <div class="t62-fgrid" *ngIf="camera">
          <div><video #video autoplay playsinline style="width:100%;border-radius:10px;background:#1d2033"></video></div>
          <div style="display:grid;place-items:center;border:1px dashed #dfe1ea;border-radius:10px;min-height:180px">
            <span class="t62-hint" data-t62-samples>{{ loadingLib ? 'Loading the face model…' : 'Pictures taken: ' + samples.length + ' / 3' }}</span></div>
        </div>
        <small class="t62-err" *ngIf="err['photo']">{{ err['photo'] }}</small>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" class="t62-btn" *ngIf="!camera" (click)="startCamera()" data-t62-camera><mat-icon>photo_camera</mat-icon> Start the camera</button>
          <button type="button" class="t62-btn" *ngIf="camera" (click)="capture()" [disabled]="loadingLib || samples.length >= 3"><mat-icon>camera_alt</mat-icon> Take picture</button>
        </div>
      </section>
      <section class="t62-sec" *ngIf="dlg.mode === 'badge'">
        <h3>Badge</h3>
        <p class="t62-hint">Badge now: <b>{{ current()?.barcode || '–' }}</b></p>
        <p class="t62-hint">Generate a new number, download it for the ID card and register it.</p>
        <div style="margin-top:8px" [hidden]="!badge"><svg #bar></svg></div>
        <div style="display:flex;gap:8px;margin-top:10px">
          <button type="button" class="t62-btn" (click)="generate()" data-t62-generate><mat-icon>qr_code</mat-icon> Generate a number</button>
          <button type="button" class="t62-btn" (click)="download()" [disabled]="!badge"><mat-icon>download</mat-icon> Download</button>
        </div>
        <small class="t62-err" *ngIf="err['badge']">{{ err['badge'] }}</small>
      </section>
    </div>
    <div class="t62-foot">
      <button type="button" class="t62-btn" (click)="close()" [disabled]="busy">Cancel</button>
      <span class="t62-grow"></span>
      <button type="button" class="t62-btn primary" (click)="save()" [disabled]="busy" data-zf-save>{{ busy ? 'Saving…' : (dlg.mode === 'face' ? 'Register the face' : 'Register the badge') }}</button>
    </div>
  </div>
</div>`,
})
export class T62FaceRegisterComponent extends T62Base {
  model = 'attendance_faceregister';
  endpoint = '/calendars/api/face-register/';
  @ViewChild('video') video?: ElementRef<HTMLVideoElement>;
  @ViewChild('bar') bar?: ElementRef<SVGElement>;
  dlg: { emp: any; employee: number | null; mode: 'face' | 'badge' } | null = null;
  err: Record<string, string> = {};
  q = ''; camera = false; badge = ''; busy = false;
  samples: number[][] = []; consent = false; loadingLib = false;   // v1.67.16 (bug list item 1)
  private stream: MediaStream | null = null;

  shown(): any[] {
    const s = this.q.trim().toLowerCase();
    return s ? this.rows.filter(e => `${e.name} ${e.emp_code}`.toLowerCase().includes(s) || e.id === this.dlg?.employee) : this.rows;
  }
  current(): any { return this.rows.find(e => e.id === this.dlg?.employee) || null; }
  open(emp: any, mode: 'face' | 'badge'): void {
    this.dlg = { emp, employee: emp?.id ?? null, mode }; this.err = {}; this.samples = []; this.consent = false; this.badge = ''; this.q = '';
  }
  mode(m: 'face' | 'badge'): void { if (this.dlg) { this.dlg.mode = m; this.err = {}; } if (m === 'badge') { this.stop(); } }
  close(): void { if (this.busy) { return; } this.stop(); this.dlg = null; }
  override ngOnDestroy(): void { this.stop(); }

  async startCamera(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) { this.err = { photo: T('The camera can only be used on a secure (https) address.') }; return; }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 400, height: 300 } });
      this.camera = true; this.cd.detectChanges();
      if (this.video) { this.video.nativeElement.srcObject = this.stream; }
    } catch { this.err = { photo: T('The camera could not be opened – allow the camera for this site.') }; return; }
    this.loadingLib = true; this.cd.detectChanges();
    try { await loadFace(); } catch { this.err = { photo: T('The face model could not be loaded. Check the connection and try again.') }; }
    this.loadingLib = false; this.cd.detectChanges();
  }
  async capture(): Promise<void> {
    this.err = {};
    try {
      const d = await faceDescriptor(this.video?.nativeElement);
      if (!d) { this.err = { photo: T('No face was found. Look straight at the camera in good light.') }; }
      else { this.samples = [...this.samples, d]; }
    } catch { this.err = { photo: T('The face could not be read. Try again.') }; }
    this.cd.detectChanges();
  }
  async removeFace(r: any): Promise<void> {
    if (!(await zConfirm(T('Remove the registered face of {0}? The employee can no longer punch with the face until it is registered again.', [r.name])))) { return; }
    try {
      await firstValueFrom(this.http.delete(this.url('/attendance-plus/api/ess-punch/face/?employee=' + r.id)));
      zToast(T('Face data removed.'), 'ok'); await this.load();
    } catch (e) { zToast(httpErrorText(e), 'err'); }
  }
  private stop(): void { this.stream?.getTracks().forEach(t => t.stop()); this.stream = null; this.camera = false; }

  generate(): void {
    this.badge = 'EMP-' + Math.random().toString(36).substring(2, 10).toUpperCase(); this.err = {};
    this.cd.detectChanges();
    if (this.bar) { JsBarcode(this.bar.nativeElement, this.badge, { format: 'CODE128', width: 2, height: 80, displayValue: true }); }
  }
  download(): void {
    if (!this.bar || !this.badge) { return; }
    const blob = new Blob([new XMLSerializer().serializeToString(this.bar.nativeElement)], { type: 'image/svg+xml;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${this.badge}.svg`; a.click(); URL.revokeObjectURL(a.href);
  }

  async save(): Promise<void> {
    const d = this.dlg; if (!d) { return; }
    this.err = {};
    if (!d.employee) { this.err['employee'] = T('{0} is required.', [T('Employee')]); }
    if (d.mode === 'face' && !this.consent) { this.err['photo'] = T('Tick that the employee agrees to face punching.'); }
    else if (d.mode === 'face' && this.samples.length < 3) { this.err['photo'] = T('Take three pictures of the face first.'); }
    if (d.mode === 'badge' && !this.badge) { this.err['badge'] = T('Generate a badge number first.'); }
    if (Object.keys(this.err).length) { return; }
    this.busy = true;
    try {
      // v1.67.16 (bug list item 1): the face goes where self service keeps it (AttendancePlus face profile) – the old photo enrolment
      // needed the DeepFace library on the server and was not the face the self-service punch checks
      const path = d.mode === 'face' ? '/attendance-plus/api/ess-punch/face/' : '/calendars/api/attendance/register_barcode/';
      const body = d.mode === 'face' ? { employee: d.employee, descriptors: this.samples, consent: this.consent } : { employee: d.employee, barcode: this.badge };
      await firstValueFrom(this.http.post(this.url(path), body));
      zToast(T(d.mode === 'face' ? 'Face registered.' : 'Badge registered.'), 'ok');
      this.busy = false; this.close(); await this.load();
    } catch (e) { this.busy = false; this.err['_'] = httpErrorText(e); }
  }
}
