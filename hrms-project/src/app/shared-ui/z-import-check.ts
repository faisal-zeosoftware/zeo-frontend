import { Component, Input, OnChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { exportExcel, readSheet } from './z-export';
import { i18nT as T } from './i18n-core';

/**
 * v1.79.1 – one result for the Test (check) and the Import of every upload in ZEO, whatever the screen:
 *   * green  – "Test passed: all 1,250 rows are correct. Nothing was saved yet – press Import.";
 *   * red    – "Test found problems in 12 of 1,250 rows. Nothing was saved." with each line of the file and what to change
 *              ("Line 14 – Employee code: EMP0999 not found"), and **Download the rows to fix (Excel)**: the lines of the file with a
 *              first column "What to fix" – correct them in that file and Test again;
 *   * after the import: how many were saved and which lines were skipped (the same download).
 * The screens' own results have different shapes (rows / results / lines / errors …); normalizeImport() reads all of them.
 */
export interface ZCheckProblem { line: number; errors: string[]; label?: string; }
export interface ZCheck { total: number; ok: number; problems: ZCheckProblem[]; dry: boolean; saved: number | null; note: string; }

const LIST_KEYS = ['rows', 'results', 'lines', 'items', 'preview', 'problems', 'errors', 'error_rows', 'details'];

function errText(e: any): string[] {
  if (e === null || e === undefined || e === '' || e === false) { return []; }
  if (typeof e === 'string') { return [e]; }
  if (Array.isArray(e)) { return e.flatMap(errText); }
  if (typeof e === 'object') {
    if (e.message || e.error || e.detail) { return [[e.field || e.column, e.message || e.error || e.detail].filter(Boolean).join(': ')]; }
    return Object.entries(e).flatMap(([k, v]) => errText(v).map(x => (k && k !== 'non_field_errors' && k !== '__all__' ? `${k.replace(/_/g, ' ')}: ` : '') + x));
  }
  return [String(e)];
}

/**
 * res: the answer of the screen's check / import. rowIs: 'line' when the server numbers the rows as the lines of the Excel file
 * (the first row of data is line 2), 'data' when row 1 is the first row of data.
 */
export function normalizeImport(res: any, dryHint: boolean | null = null, rowIs: 'line' | 'data' = 'line'): ZCheck | null {
  if (!res || typeof res !== 'object') { return null; }
  const key = LIST_KEYS.find(k => Array.isArray(res[k]) && (res[k].length === 0 || typeof res[k][0] === 'object'));
  const list: any[] = key ? res[key] : [];
  const problems: ZCheckProblem[] = [];
  let okRows = 0;
  list.forEach((it, i) => {
    const errs = errText(it.errors ?? it.error ?? it.problems ?? it.messages ?? (it.ok === false || it.status === 'error' ? (it.message || it.detail || T('Not accepted')) : null));
    const bad = it.ok === false || it.valid === false || it.status === 'error' || errs.length > 0;
    if (!bad) { okRows++; return; }
    const n = Number(it.row ?? it.line ?? it.row_no ?? it.n ?? it.index ?? (i + 1));
    problems.push({ line: rowIs === 'data' ? n + 1 : n, errors: errs.length ? errs : [T('Not accepted')],
      label: String(it.employee_code || it.emp_code || it.code || it.employee || it.item || it.name || it.key || '') || undefined });
  });
  const onlyProblems = key === 'problems' || key === 'errors' || key === 'error_rows' || res.only_problems;
  const failed = problems.length || Number(typeof res.errors === 'number' ? res.errors : res.failed ?? 0);
  const fine = typeof res.checked === 'number' ? res.checked : typeof res.imported === 'number' ? res.imported : null;   // assets: lines fine + errors
  const total = Number(res.total ?? res.total_rows ?? res.count ?? (fine !== null && onlyProblems ? fine + failed : onlyProblems ? NaN : list.length));
  const dry = dryHint ?? (res.dry_run !== undefined ? !!res.dry_run : res.checked !== undefined ? true : res.committed !== undefined ? !res.committed
    : !(res.applied || res.imported || res.created || res.saved));
  const saved = dry ? null : Number(res.applied ?? res.imported ?? res.created ?? res.saved ?? res.ok ?? (isNaN(total) ? 0 : total - failed));
  const totalN = isNaN(total) ? okRows + failed : total;
  return { total: totalN, ok: Math.max(0, totalN - failed), problems, dry, saved, note: res.message || res.detail || '' };
}

/** the lines with a problem as an Excel file – with the columns of the file when it is given */
export async function downloadProblems(c: ZCheck, file?: File | null, title = 'Rows to fix'): Promise<void> {
  let headers: string[] = [];
  let rows: any[] = [];
  if (file) { try { const s = await readSheet(file); headers = s.headers; rows = s.rows; } catch { /* only the problems */ } }
  const body = c.problems.map(p => [String(p.line), p.errors.join(' · '), ...(headers.length ? headers.map(h => String(rows[p.line - 2]?.[h] ?? '')) : [p.label || ''])]);
  exportExcel(T(title), [T('Line in your file'), T('What to fix'), ...(headers.length ? headers : [T('Record')])], body,
    [{ name: T('How to fix'), rows: [[T('1. Correct each line as "What to fix" says (in your original file, or in this one without the first two columns).')],
      [T('2. Choose the corrected file and press Test again.')], [T('3. When the test is green, press Import.')]] }]);
}

@Component({
  selector: 'z-import-check',
  standalone: true,
  imports: [CommonModule],
  template: `
  <div class="zic" *ngIf="c" [attr.data-zic]="c.problems.length ? 'red' : 'green'" role="status" aria-live="polite">
    <div class="zic-head" [class.red]="c.problems.length" [class.green]="!c.problems.length">
      <span class="zic-ico" aria-hidden="true">{{ c.problems.length ? '✕' : '✓' }}</span>
      <div>
        <b>{{ headline() }}</b>
        <div class="zic-sub">{{ sub() }}</div>
      </div>
    </div>
    <ng-container *ngIf="c.problems.length">
      <div class="zic-acts" *ngIf="download">
        <button type="button" class="zic-btn" (click)="downloadFile()" data-zic-xlsx>{{ T('Download the rows to fix (Excel)') }}</button>
        <span class="zic-muted">{{ T('Each line of your file with what to change.') }}</span>
      </div>
      <table class="zic-tbl" *ngIf="table" zPlain>
        <thead><tr><th>{{ T('Line in your file') }}</th><th *ngIf="hasLabel">{{ T('Record') }}</th><th>{{ T('What to fix') }}</th></tr></thead>
        <tbody>
          <tr *ngFor="let p of c.problems.slice(0, 200)" [attr.data-zic-line]="p.line">
            <td class="zic-n">{{ p.line }}</td><td *ngIf="hasLabel">{{ p.label }}</td>
            <td><div *ngFor="let e of p.errors">{{ e }}</div></td>
          </tr>
        </tbody>
      </table>
      <p class="zic-muted" *ngIf="table && c.problems.length > 200">{{ T('The first 200 lines are shown – the Excel file has all {0}.', [c.problems.length.toLocaleString()]) }}</p>
    </ng-container>
  </div>`,
  styles: [`
  .zic{margin:10px 0 12px;font:14px/1.45 inherit}
  .zic-head{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border-radius:10px;border:1px solid}
  .zic-head.green{background:#E9F7EF;border-color:#9FD8B5;color:#14532D}
  .zic-head.red{background:#FDECEC;border-color:#F1A7A7;color:#7F1D1D}
  .zic-ico{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff}
  .green .zic-ico{background:#1E8A4C}.red .zic-ico{background:#C62828}
  .zic-sub{font-size:13px;opacity:.9;margin-top:2px}
  .zic-acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:10px 0 6px}
  .zic-btn{background:#C62828;color:#fff;border:0;border-radius:8px;padding:8px 14px;font:inherit;font-weight:600;cursor:pointer}
  .zic-btn:focus-visible{outline:3px solid #F1A7A7;outline-offset:2px}
  .zic-muted{color:#5F6B7A;font-size:13px}
  .zic-tbl{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}
  .zic-tbl th{background:#F7F7F9;text-align:start;padding:7px 9px;border-bottom:1px solid #E3E5EA;font-weight:600}
  .zic-tbl td{padding:7px 9px;border-bottom:1px solid #EEF0F3;vertical-align:top}
  .zic-tbl td div{color:#9B1C1C}
  .zic-n{font-variant-numeric:tabular-nums;white-space:nowrap;width:1%}
  @media (prefers-color-scheme: dark){:host-context(.dark) .zic-head.green{background:#12301F;color:#C7F0D6}:host-context(.dark) .zic-head.red{background:#3A1515;color:#F8D0D0}}
  `],
})
export class ZImportCheckComponent implements OnChanges {
  /** the screen's answer of the check / import */
  @Input() result: any;
  /** true: the answer of a Test (nothing saved); false: of the Import; null: read from the answer */
  @Input() dry: boolean | null = null;
  @Input() rowIs: 'line' | 'data' = 'line';
  /** the chosen file: its columns go into the rows-to-fix file */
  @Input() file: File | null = null;
  /** false when the screen lists the rows itself (only the green / red head and the download) */
  @Input() table = true;
  @Input() what = 'rows';
  /** false when the screen has its own download of the rows with errors */
  @Input() download = true;
  c: ZCheck | null = null;
  hasLabel = false;
  T = T;

  ngOnChanges(): void {
    this.c = normalizeImport(this.result, this.dry, this.rowIs);
    this.hasLabel = !!this.c?.problems.some(p => p.label);
  }

  headline(): string {
    const c = this.c!;
    const n = (x: number) => x.toLocaleString();
    if (c.dry) {
      return c.problems.length ? T('Test found problems in {0} of {1} {2}.', [n(c.problems.length), n(c.total), T(this.what)])
        : T('Test passed: all {0} {1} are correct.', [n(c.total), T(this.what)]);
    }
    return c.problems.length ? T('Imported {0} of {1} {2} – {3} not imported.', [n(c.saved ?? c.ok), n(c.total), T(this.what), n(c.problems.length)])
      : T('Imported: all {0} {1} saved.', [n(c.saved ?? c.total), T(this.what)]);
  }

  sub(): string {
    const c = this.c!;
    if (c.dry) {
      return c.problems.length ? T('Nothing was saved. Fix the lines below (or download them), then Test again. Import saves only the correct rows.')
        : T('Nothing was saved yet – press Import to save them.');
    }
    return c.problems.length ? T('The lines below were skipped – fix them and import only those lines again.') : (c.note || T('The records are saved.'));
  }

  downloadFile(): void { if (this.c) { downloadProblems(this.c, this.file); } }
}
