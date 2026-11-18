import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild } from '@angular/core';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

/**
 * Small single-series chart (bar or line) in the dashboard style:
 * thin bars (<=24px) with 4px rounded ends, hairline solid grid, values on hover, click = drill.
 */
@Component({
  selector: 'z-chart',
  standalone: true,
  template: `<div class="zc" [style.height.px]="height"><canvas #cv [attr.aria-label]="ariaLabel" role="img"></canvas></div>`,
  styles: [`.zc { position: relative; width: 100%; } canvas { cursor: pointer; }`],
})
export class ZChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('cv') cv!: ElementRef<HTMLCanvasElement>;
  @Input() type: 'bar' | 'line' | 'doughnut' = 'bar';
  @Input() palette: string[] | null = null;     // v1.73.4: one colour per bar / slice
  @Input() gradient = false;                    // v1.73.4: soft gradient fill (bars and areas)
  @Input() centerText = '';                     // v1.73.4: big figure in the middle of a donut
  @Input() centerSub = '';
  @Input() labels: string[] = [];
  @Input() values: number[] = [];
  @Input() colors: string[] | null = null;      // per-bar colour (status / emphasis); default = primary
  @Input() color = '#5B4FE0';
  @Input() horizontal = false;
  @Input() height = 220;
  @Input() max: number | null = null;
  @Input() suffix = '';
  @Input() tooltipExtra: string[] | null = null; // extra line per point
  @Input() ariaLabel = 'chart';
  @Output() pick = new EventEmitter<number>();
  private chart?: Chart;
  private sig = '';

  ngAfterViewInit(): void { this.draw(); }
  // parents pass getter arrays (new instances every change detection) – redraw only when the data really changed
  ngOnChanges(): void { if (this.cv) { this.draw(); } }
  ngOnDestroy(): void { this.chart?.destroy(); }

  private draw(): void {
    const sig = JSON.stringify([this.type, this.labels, this.values, this.colors, this.horizontal, this.max, this.tooltipExtra, this.palette, this.gradient, this.centerText, this.color]);
    if (this.chart && sig === this.sig) { return; }
    this.sig = sig;
    this.chart?.destroy();
    if (this.type === 'doughnut') { this.drawDonut(); return; }
    const ink = '#6B7185', grid = '#E9EBF2';
    const base = this.color, horiz = this.horizontal, pal = this.palette, grad = this.gradient;
    // v1.73.4: gradient bars / area – from the colour to a lighter tint along the bar
    const paint = (ctx: any, col: string, area: boolean) => {
      const ca = ctx.chart?.chartArea; if (!ca) { return area ? col + '22' : col; }
      const g = horiz && !area ? ctx.chart.ctx.createLinearGradient(ca.left, 0, ca.right, 0) : ctx.chart.ctx.createLinearGradient(0, ca.bottom, 0, ca.top);
      if (area) { g.addColorStop(0, col + '05'); g.addColorStop(1, col + '55'); } else { g.addColorStop(0, col + 'B3'); g.addColorStop(1, col); }
      return g;
    };
    const isBar = this.type === 'bar';
    const suffix = this.suffix;
    const extra = this.tooltipExtra;
    this.chart = new Chart(this.cv.nativeElement, {
      type: this.type,
      data: {
        labels: this.labels,
        datasets: [{
          data: this.values,
          backgroundColor: grad ? ((ctx: any) => paint(ctx, pal ? pal[ctx.dataIndex % pal.length] : base, !isBar))
                                : (isBar ? (this.colors || pal || this.color) : this.color + '1A'),
          borderColor: this.color,
          borderWidth: isBar ? 0 : 2,
          borderRadius: isBar ? (grad ? 8 : 4) : 0,
          borderSkipped: 'start',
          maxBarThickness: grad && !horiz ? 46 : 24,
          barPercentage: 0.7,
          pointRadius: isBar ? 0 : 4,
          pointHoverRadius: 6,
          pointBackgroundColor: this.color,
          pointBorderColor: '#FFFFFF',
          pointBorderWidth: 2,
          fill: !isBar,
          tension: grad ? 0.35 : 0.25,
          cubicInterpolationMode: grad ? 'monotone' : 'default',   // v1.73.4: smooth without dipping below zero
        } as any],
      },
      options: {
        indexAxis: this.horizontal ? 'y' : 'x',
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: grad ? 700 : 250 },
        interaction: { mode: 'index', intersect: false },
        onHover: (e: any, els: any[]) => { (e.native?.target as HTMLElement).style.cursor = els.length ? 'pointer' : 'default'; },
        onClick: (_e: any, els: any[]) => { if (els.length) { this.pick.emit(els[0].index); } },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1B1640', padding: 10, displayColors: false,
            titleFont: { weight: 'normal', size: 11 }, bodyFont: { weight: 'bold', size: 13 },
            callbacks: {
              label: (c: any) => `${c.formattedValue}${suffix}`,
              afterLabel: (c: any) => (extra && extra[c.dataIndex]) || '',
            },
          },
        },
        scales: {
          x: { grid: { display: this.horizontal, color: grid, drawTicks: false }, border: { color: this.horizontal ? grid : '#C9CCD8' },
               ticks: grad && isBar && !horiz
                 // v1.73.5: column labels tilt and shorten instead of disappearing ("Wholesale and corporate › Quotation")
                 ? { color: ink, font: { size: 10.5 }, maxRotation: 35, minRotation: 0, autoSkip: false, padding: 4,
                     callback: function (this: any, v: any) { const l = String(this.getLabelForValue(v) ?? ''); const t = l.includes('›') ? l.split('›').pop()!.trim() : l; return t.length > 16 ? t.slice(0, 15) + '…' : t; } }
                 : { color: ink, font: { size: 11 }, maxRotation: 0, autoSkip: true, padding: 6, precision: 0 },
               max: this.horizontal ? (this.max ?? undefined) : undefined, beginAtZero: true },
          y: { grid: { display: !this.horizontal, color: grid, drawTicks: false }, border: { display: false },
               ticks: { color: ink, font: { size: 11 }, padding: 6, precision: 0 }, max: this.horizontal ? undefined : (this.max ?? undefined), beginAtZero: true },
        },
      } as any,
    });
  }

  /** v1.73.4: a donut with a thick ring, white gaps, the total in the middle; the legend is drawn by the card. */
  private drawDonut(): void {
    const pal = this.palette || ['#6D4AFF', '#2F80ED', '#12A4A0', '#F2A33A', '#E3567A', '#2EAD6B', '#8E6CEF', '#5B6478'];
    const center = this.centerText, sub = this.centerSub, suffix = this.suffix;
    const centre = { id: 'zcenter', afterDraw: (ch: any) => {
      if (!center) { return; }
      const { ctx, chartArea: a } = ch; const x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2;
      ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = '#1B1640';
      ctx.font = '700 22px Inter, system-ui, sans-serif'; ctx.fillText(center, x, y + (sub ? 2 : 8));
      if (sub) { ctx.fillStyle = '#6B7185'; ctx.font = '12px Inter, system-ui, sans-serif'; ctx.fillText(sub, x, y + 20); }
      ctx.restore(); } };
    this.chart = new Chart(this.cv.nativeElement, {
      type: 'doughnut',
      data: { labels: this.labels, datasets: [{ data: this.values, backgroundColor: this.labels.map((_, i) => pal[i % pal.length]),
        borderColor: '#FFFFFF', borderWidth: 3, hoverOffset: 8, borderRadius: 4 } as any] },
      options: { responsive: true, maintainAspectRatio: false, cutout: '68%', animation: { animateRotate: true, duration: 800 },
        onClick: (_e: any, els: any[]) => { if (els.length) { this.pick.emit(els[0].index); } },
        plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1B1640', padding: 10,
          callbacks: { label: (c: any) => ` ${c.label}: ${c.formattedValue}${suffix}` } } } } as any,
      plugins: [centre],
    });
  }
}
