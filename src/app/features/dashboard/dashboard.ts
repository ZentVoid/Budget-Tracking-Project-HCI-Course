import { Component, OnInit } from '@angular/core';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { ExpenseItem, FinanceService, GoalItem } from '../../core/services/finance';

export interface DashboardViewModel {
  totalIncome: number;
  totalExpenses: number;
  remainingBudget: number;
  savingsPercent: number;
  goals: GoalItem[];
  recentExpenses: ExpenseItem[];
  categoryLabels: string[];
  categoryTotals: number[];
}

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit {
  dashboardData$!: Observable<DashboardViewModel>;

  constructor(private financeService: FinanceService) {}

  ngOnInit(): void {
    this.dashboardData$ = combineLatest([
      this.financeService.monthIncome$,
      this.financeService.monthExpenses$,
      this.financeService.budgets$,
      this.financeService.goals$,
      this.financeService.month$,
    ]).pipe(
      map(([income, expenses, budgets, goals, month]) => {
        const totalIncome = income.reduce((sum, i) => sum + Number(i.amount), 0);
        const totalExpenses = expenses.reduce(
          (sum, e) => sum + this.financeService.getEffectiveExpenseAmount(e, month),
          0
        );
        const totalBudget = budgets.reduce((sum, b) => sum + Number(b.limit), 0);
        const remainingBudget = totalBudget - totalExpenses;

        const totalSaved = goals.reduce((sum, g) => sum + Number(g.savedAmount), 0);
        const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);
        const savingsPercent = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

        // Spending per category for the chart (uses effective recurring amounts)
        const byCategory = new Map<string, number>();
        expenses.forEach((e) => {
          const effective = this.financeService.getEffectiveExpenseAmount(e, month);
          byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + effective);
        });

        return {
          totalIncome,
          totalExpenses,
          remainingBudget,
          savingsPercent,
          goals,
          recentExpenses: expenses.slice(0, 5),
          categoryLabels: [...byCategory.keys()],
          categoryTotals: [...byCategory.values()],
        };
      })
    );
  }
}
