import { Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { Chart, ChartType, registerables } from 'chart.js';

Chart.register(...registerables);

const PALETTE = ['#1e40af', '#16a34a', '#dc2626', '#f59e0b', '#7c3aed', '#0891b2', '#db2777'];

@Component({
  selector: 'app-chart',
  standalone: false,
  template: '<canvas #canvas></canvas>',
  styles: [':host { display: block; position: relative; height: 260px; }']
})
export class ChartComponent implements OnChanges, OnDestroy {
  @Input() type: ChartType = 'bar';
  @Input() labels: string[] = [];
  @Input() datasets: { label: string; data: number[]; backgroundColor?: string | string[] }[] = [];
  @ViewChild('canvas', { static: true }) canvas!: ElementRef<HTMLCanvasElement>;

  private chart?: Chart;

  // Redraw whenever the inputs change
  ngOnChanges(): void {
    this.chart?.destroy();
    const pie = this.type === 'doughnut' || this.type === 'pie';
    const datasets = this.datasets.map((d, i) => ({
      ...d,
      backgroundColor: d.backgroundColor ?? (pie ? PALETTE : PALETTE[i % PALETTE.length])
    }));
    this.chart = new Chart(this.canvas.nativeElement, {
      type: this.type,
      data: { labels: this.labels, datasets },
      options: { responsive: true, maintainAspectRatio: false }
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}
