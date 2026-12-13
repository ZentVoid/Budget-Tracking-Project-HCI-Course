import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import {
  BudgetItem,
  ExpenseItem,
  FinanceService,
  GoalItem,
  IncomeItem,
} from '../../core/services/finance';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class Dashboard implements OnInit, OnDestroy {
  totalIncome = 0;
  totalExpenses = 0;
  totalBudget = 0;
  savingsPercent = 0;
  recentExpenses: ExpenseItem[] = [];
  goals: GoalItem[] = [];

  private subs: Subscription[] = [];

  constructor(private financeService: FinanceService) {}

  ngOnInit() {
    this.subs.push(
      this.financeService.income$.subscribe((list: IncomeItem[]) => {
        this.totalIncome = list.reduce((sum, item) => sum + item.amount, 0);
      }),
      this.financeService.expenses$.subscribe((list: ExpenseItem[]) => {
        this.totalExpenses = list.reduce((sum, item) => sum + item.amount, 0);
        this.recentExpenses = list.slice(0, 5);
      }),
      this.financeService.budgets$.subscribe((list: BudgetItem[]) => {
        this.totalBudget = list.reduce((sum, item) => sum + item.limit, 0);
      }),
      this.financeService.goals$.subscribe((list: GoalItem[]) => {
        this.goals = list;
        const target = list.reduce((s, g) => s + g.targetAmount, 0);
        const saved = list.reduce((s, g) => s + g.savedAmount, 0);
        this.savingsPercent = target > 0 ? (saved / target) * 100 : 0;
      })
    );
  }

  get remainingBudget(): number {
    return this.totalBudget - this.totalExpenses;
  }

  ngOnDestroy() {
    this.subs.forEach((s) => s.unsubscribe());
  }
}