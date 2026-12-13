import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-summary-card',
  standalone: false,
  templateUrl: './summary-card.html',
  styleUrl: './summary-card.scss',
})
export class SummaryCard {
  @Input() title = '';
  @Input() amount = 0;
  @Input() icon = 'account_balance';
  @Input() accentColor = '#1e40af';
  @Input() isPercent = false;
}