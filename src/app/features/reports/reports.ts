import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { BudgetItem, ExpenseItem, FinanceService, GoalItem } from '../../core/services/finance';

export interface VarianceRow {
  category: string;
  budgeted: number;
  actual: number;
  variance: number;
}

@Component({
  selector: 'app-reports',
  standalone: false,
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class Reports implements OnInit, OnDestroy {
  totalIncome = 0;
  totalExpenses = 0;
  budgets: BudgetItem[] = [];
  expenses: ExpenseItem[] = [];
  goals: GoalItem[] = [];
  varianceRows: VarianceRow[] = [];
  varianceColumns = ['category', 'budgeted', 'actual', 'variance', 'status'];

  private subs: Subscription[] = [];

  constructor(private financeService: FinanceService) {}

  ngOnInit() {
    this.subs.push(
      this.financeService.income$.subscribe((list) => {
        this.totalIncome = list.reduce((s, i) => s + i.amount, 0);
      }),
      this.financeService.expenses$.subscribe((list) => {
        this.expenses = list;
        this.totalExpenses = list.reduce((s, e) => s + e.amount, 0);
        this.computeVariance();
      }),
      this.financeService.budgets$.subscribe((list) => {
        this.budgets = list;
        this.computeVariance();
      }),
      this.financeService.goals$.subscribe((list) => {
        this.goals = list;
      })
    );
  }

  computeVariance() {
    this.varianceRows = this.budgets.map((b) => {
      const actual = this.expenses
        .filter((e) => e.category === b.category)
        .reduce((s, e) => s + e.amount, 0);
      return {
        category: b.category,
        budgeted: b.limit,
        actual,
        variance: b.limit - actual,
      };
    });
  }

  get savingsRate(): number {
    if (this.totalIncome <= 0) return 0;
    return (this.totalIncome - this.totalExpenses) / this.totalIncome;
  }

  printReport() {
    window.print();
  }

  ngOnDestroy() {
    this.subs.forEach((s) => s.unsubscribe());
  }
}
