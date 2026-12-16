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
      this.financeService.income$,
      this.financeService.expenses$,
      this.financeService.budgets$,
      this.financeService.goals$,
    ]).pipe(
      map(([income, expenses, budgets, goals]) => {
        const totalIncome = income.reduce((sum, i) => sum + Number(i.amount), 0);
        const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
        const totalBudget = budgets.reduce((sum, b) => sum + Number(b.limit), 0);
        const remainingBudget = totalBudget - totalExpenses;

        const totalSaved = goals.reduce((sum, g) => sum + Number(g.savedAmount), 0);
        const totalTarget = goals.reduce((sum, g) => sum + Number(g.targetAmount), 0);
        const savingsPercent = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;

        return {
          totalIncome,
          totalExpenses,
          remainingBudget,
          savingsPercent,
          goals,
          recentExpenses: expenses.slice(0, 5),
        };
      })
    );
  }
}
