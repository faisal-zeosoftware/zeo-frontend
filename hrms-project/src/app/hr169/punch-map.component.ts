import { zLocalIso } from '../shared-ui/z-dates';   // v1.70.6 local calendar day (was the UTC day)
import { AfterViewInit, ChangeDetectorRef, Component, ElementRef, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterModule } from '@angular/router';
import * as L from 'leaflet';
import { ZApi } from '../shared-ui/z-api';

/** v1.69.0 – Attendance › Punch map: the geofences (circles) and the punches of a day (green inside, red outside, grey: no geofence
 *  applies), with the distance outside the nearest geofence; the list under the map shows the same punches. */
@Component({
  selector: 'z169-punch-map',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  styleUrls: ['../expense/expense.css', '../zeo-apps/za.css', '../hr26/z26.css'],
  styles: [`.pm-map { height: 460px; border-radius: 10px; border: 1px solid #dfe2ea; margin-bottom: 12px; z-index: 0; }
    .pm-kpis { display: flex; flex-wrap: wrap; gap: 10px; margin: 6px 0 12px; } .pm-kpis div { background: #f3f4f8; border-radius: 10px; padding: 8px 12px; min-width: 110px; }
    .pm-kpis b { display: block; font-size: 18px; } .pm-kpis small { color: #5b6178; }
    .in { color: #067647; font-weight: 600; } .out { color: #b42318; font-weight: 600; } .num { text-align: right; } .pm-bar { display: flex; flex-wrap: wrap; gap: 10px; align-items: flex-end; }
    .pm-check { display: flex !important; flex-direction: row !important; align-items: center; gap: 6px; margin-bottom: 10px; } .pm-check input { width: auto !important; }
    .pm-legend { display: flex; gap: 14px; font-size: 12px; color: #5b6178; margin-bottom: 6px; } .pm-dot { display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-inline-end: 4px; vertical-align: middle; }`],
  template: `
<div class="container"><div class="comapny_section">
  <div class="header_section"><div class="ex-head"><div>
    <h1 class="page-title">Punch map</h1>
    <p class="ex-desc">The geofences and the punches of a day on one map – who punched inside, who outside and how far.</p></div></div></div>
  <div class="com_list mt-4">
    <div class="z26-form pm-bar">
      <label>Date<input type="date" [(ngModel)]="day" (change)="load()" data-pm-date></label>
      <label class="pm-check"><input type="checkbox" [(ngModel)]="outsideOnly" (change)="load()" data-pm-outside> Only the punches outside</label>
    </div>
    <p class="hs-note err" *ngIf="err" data-pm-err>{{ err }}</p>
    <div class="pm-kpis" *ngIf="data" data-pm-kpis>
      <div><b data-pm-in>{{ data.summary.inside }}</b><small>Inside a geofence</small></div>
      <div><b data-pm-out>{{ data.summary.outside }}</b><small>Outside</small></div>
      <div><b>{{ data.summary.no_location }}</b><small>Without a location</small></div>
      <div><b>{{ data.summary.fences }}</b><small>Geofences</small></div>
    </div>
    <div class="pm-legend"><span><i class="pm-dot" style="background:#12b76a"></i>Inside</span><span><i class="pm-dot" style="background:#d92d20"></i>Outside</span>
      <span><i class="pm-dot" style="background:#98a2b3"></i>No geofence applies</span><span><i class="pm-dot" style="background:#3b33a8;opacity:.4"></i>Geofence</span></div>
    <div #mapEl class="pm-map" data-pm-map></div>
    <table class="hs-table z26-tbl" zPlain *ngIf="data?.punches?.length; else nopunch" data-pm-list>
      <tr><th>Employee</th><th>Time</th><th>In / out</th><th>From</th><th>Nearest geofence</th><th class="num">Metres outside</th><th>Result</th></tr>
      <tr *ngFor="let p of data.punches" [attr.data-pm-punch]="p.id" (click)="focus(p)" style="cursor:pointer">
        <td>{{ p.employee }} ({{ p.code }})</td><td>{{ p.time }}</td><td>{{ p.kind }}</td><td>{{ p.source }}</td><td>{{ p.fence || '–' }}</td>
        <td class="num">{{ p.metres_outside ?? '–' }}</td>
        <td [class.in]="p.inside === true" [class.out]="p.inside === false">{{ p.inside === true ? 'Inside' : p.inside === false ? 'Outside' : 'No geofence' }}</td></tr></table>
    <ng-template #nopunch><p class="hs-muted" *ngIf="data" data-pm-none>No punch with a location on this day.</p></ng-template>
  </div>
</div></div>`,
})
export class PunchMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapEl') mapEl!: ElementRef<HTMLDivElement>;
  api: ZApi; day = zLocalIso(); outsideOnly = false; data: any = null; err = '';
  private map: L.Map | null = null; private layer: L.LayerGroup | null = null; private marks = new Map<number, L.CircleMarker>();
  constructor(http: HttpClient, private cd: ChangeDetectorRef) { this.api = new ZApi(http); }
  ngAfterViewInit(): void {
    this.map = L.map(this.mapEl.nativeElement).setView([25.2048, 55.2708], 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 }).addTo(this.map);
    this.layer = L.layerGroup().addTo(this.map);
    this.load();
  }
  ngOnDestroy(): void { this.map?.remove(); this.map = null; }
  private branches(): string { try { return (JSON.parse(localStorage.getItem('selectedBranchIds') || '[]') as number[]).join(','); } catch { return ''; } }
  async load(): Promise<void> {
    this.err = '';
    try { this.data = await this.api.get('attendance-plus/api/punch-map/', { date: this.day, branch: this.branches(), outside: this.outsideOnly ? 1 : '' }); }
    catch (e) { this.data = null; this.err = ZApi.err(e); }
    this.draw(); this.cd.markForCheck();
  }
  private draw(): void {
    if (!this.map || !this.layer) { return; }
    this.layer.clearLayers(); this.marks.clear();
    if (!this.data) { return; }
    const pts: L.LatLngExpression[] = [];
    for (const f of this.data.fences) {
      L.circle([f.lat, f.lng], { radius: f.radius, color: '#3b33a8', weight: 1.5, fillOpacity: 0.12 })
        .bindTooltip(`${f.name}${f.type ? ' (' + f.type + ')' : ''} – ${f.radius} m`).addTo(this.layer);
      pts.push([f.lat, f.lng]);
    }
    for (const p of this.data.punches) {
      const col = p.inside === true ? '#12b76a' : p.inside === false ? '#d92d20' : '#98a2b3';
      const m = L.circleMarker([p.lat, p.lng], { radius: 7, color: '#fff', weight: 2, fillColor: col, fillOpacity: 0.95 })
        .bindPopup(`<b>${this.esc(p.employee)}</b> (${this.esc(p.code)})<br>${p.time} · ${this.esc(p.kind)} · ${this.esc(p.source)}<br>`
          + (p.fence ? `${this.esc(p.fence)}: ${p.inside ? 'inside' : p.metres_outside + ' m outside'}` : 'No geofence applies'))
        .addTo(this.layer);
      this.marks.set(p.id, m); pts.push([p.lat, p.lng]);
    }
    if (pts.length) { this.map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 17 }); }
    setTimeout(() => this.map?.invalidateSize(), 50);
  }
  focus(p: any): void { const m = this.marks.get(p.id); if (m && this.map) { this.map.setView(m.getLatLng(), 17); m.openPopup(); } }
  private esc(s: any): string { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' } as any)[c]); }
}
