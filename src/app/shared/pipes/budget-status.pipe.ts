import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'budgetStatus',
  standalone: false
})
export class BudgetStatusPipe implements PipeTransform {
  transform(spent: number, limit: number): string {
    if (!limit || limit <= 0) return 'No Limit';
    const ratio = (spent / limit) * 100;
    if (ratio >= 100) return 'Over Budget';
    if (ratio >= 80) return 'Near Limit';
    return 'On Track';
  }
}
