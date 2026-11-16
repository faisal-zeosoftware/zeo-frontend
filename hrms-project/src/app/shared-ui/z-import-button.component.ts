import { Component, ElementRef, HostListener, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ZListService } from './z-list.service';
import { zOpenImport } from './z-list.directive';
import { TPipe } from './i18n.service';   // v1.67.20: Arabic

/**
 * v1.67.17 – Import for screens whose records are shown as cards or grouped tables (no list toolbar): the same window as the
 * lists' Import menu – "Download template (Excel / CSV)" with the screen's columns and a "How to fill" sheet, then
 * "Import a file…" (check every row, then import; files for file columns with "Attach files").
 *   <z-import-button endpoint="/payroll/api/salarycomponent/" title="Salary components"></z-import-button>
 */
@Component({
  selector: 'z-import-button',
  standalone: true,
  imports: [CommonModule, TPipe],
  template: `
    <span class="zib">
      <button type="button" class="zl-btn zib-btn" (click)="toggle()" [attr.aria-expanded]="open" data-zib>
        <span aria-hidden="true">⇪</span> {{ 'Import' | t }} <span aria-hidden="true">▾</span>
      </button>
      <div class="zib-menu" *ngIf="open" role="menu" [class.zib-left]="alignLeft">
        <ng-container *ngFor="let l of lists(); let i = index; trackBy: byEndpoint">
          <div class="zib-h" *ngIf="lists().length > 1">{{ l.title | t }}</div>
          <button type="button" role="menuitem" (click)="go('tpl-xlsx', l)"><b>{{ 'Download template (Excel)' | t }}</b><span>{{ 'Columns of this screen, with a "How to fill" sheet' | t }}</span></button>
          <button type="button" role="menuitem" *ngIf="lists().length === 1" (click)="go('tpl-csv', l)"><b>{{ 'Download template (CSV)' | t }}</b><span>{{ 'Same columns as plain CSV' | t }}</span></button>
          <button type="button" role="menuitem" (click)="go('upload', l)" [attr.data-zib-upload]="i"><b>{{ 'Import a file…' | t }}</b><span>{{ 'Excel or CSV – rows are checked before anything is saved' | t }}</span></button>
        </ng-container>
      </div>
    </span>`,
  styles: [`
    .zib { position: relative; display: inline-block; }
    .zib-btn { display: inline-flex; align-items: center; gap: 6px; }
    .zib-menu { position: absolute; right: 0; top: calc(100% + 6px); z-index: 1050; min-width: 300px; background: #fff;
      border: 1px solid #e3e1ef; border-radius: 10px; box-shadow: 0 12px 32px rgba(20, 16, 60, .16); padding: 6px; }
    .zib-menu button { display: flex; flex-direction: column; align-items: flex-start; width: 100%; text-align: left; border: 0;
      background: none; padding: 9px 10px; border-radius: 8px; cursor: pointer; font: inherit; }
    .zib-menu button:hover, .zib-menu button:focus-visible { background: #f2f0fb; }
    .zib-menu.zib-left { right: auto; left: 0; }
    .zib-h { font-size: 11px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; color: #6b6880; padding: 8px 10px 2px; }
    .zib-menu { max-height: 70vh; overflow: auto; }
    .zib-menu b { font-size: 13.5px; color: #1d1a33; }
    .zib-menu span { font-size: 12px; color: #6b6880; }
  `],
})
export class ZImportButtonComponent {
  @Input() endpoint = '';
  @Input() title = 'Import';
  /** more lists imported from the same screen (e.g. the employees' bank details, documents, qualifications) */
  @Input() more: { endpoint: string; title: string }[] = [];
  open = false;
  alignLeft = false;

  toggle(): void {
    const r = this.el.nativeElement.getBoundingClientRect();
    this.alignLeft = r.right < 420;   // near the left edge (beside the side menu): the menu opens to the right
    this.open = !this.open;
  }

  private cache: { key: string; list: { endpoint: string; title: string }[] } = { key: '', list: [] };

  /** the same array between change detections – a new one each time re-drew the menu under the click */
  lists(): { endpoint: string; title: string }[] {
    const all = [{ endpoint: this.endpoint, title: this.title }, ...(this.more || [])];
    const key = all.map(l => l.endpoint + '|' + l.title).join(';');
    if (key !== this.cache.key) { this.cache = { key, list: all }; }
    return this.cache.list;
  }

  byEndpoint(_i: number, l: { endpoint: string }): string { return l.endpoint; }

  constructor(private z: ZListService, private el: ElementRef<HTMLElement>) {}

  go(what: 'upload' | 'tpl-xlsx' | 'tpl-csv', l?: { endpoint: string; title: string }): void {
    this.open = false;
    zOpenImport(this.z, (l || this).endpoint, (l || this).title, what);
  }

  @HostListener('document:click', ['$event'])
  outside(e: Event): void {
    if (this.open && !this.el.nativeElement.contains(e.target as Node)) { this.open = false; }
  }
}
