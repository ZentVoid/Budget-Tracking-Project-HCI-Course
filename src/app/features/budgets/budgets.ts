import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { BudgetItem, ExpenseItem, FinanceService } from '../../core/services/finance';

@Component({
  selector: 'app-budgets',
  standalone: false,
  templateUrl: './budgets.html',
  styleUrl: './budgets.scss'
})
export class Budgets implements OnInit, OnDestroy {
  budgetForm!: FormGroup;
  budgets: BudgetItem[] = [];
  expenses: ExpenseItem[] = [];
  editingBudgetId: number | null = null;
  categories = ['Food & Dining', 'Rent & Utilities', 'Transportation', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];

  private sub = new Subscription();

  constructor(
    private fb: FormBuilder,
    private financeService: FinanceService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.budgetForm = this.fb.group({
      category: ['', Validators.required],
      limit: [null, [Validators.required, Validators.min(1)]]
    });

    this.sub.add(this.financeService.budgets$.subscribe((b) => (this.budgets = b)));
    this.sub.add(this.financeService.expenses$.subscribe((e) => (this.expenses = e)));
  }

  getSpent(category: string): number {
    return this.expenses
      .filter((e) => e.category === category)
      .reduce((sum, e) => sum + Number(e.amount), 0);
  }

  getProgress(category: string, limit: number): number {
    if (!limit) return 0;
    return Math.min(100, Math.round((this.getSpent(category) / limit) * 100));
  }

  getPercent(budget: BudgetItem): number {
    return this.getProgress(budget.category, budget.limit);
  }

  getStatusClass(budgetOrCategory: BudgetItem | string, limit?: number): string {
      const category = typeof budgetOrCategory === 'string' ? budgetOrCategory : budgetOrCategory.category;
      const maxLimit = typeof budgetOrCategory === 'string' ? (limit ?? 0) : budgetOrCategory.limit;
      if (!maxLimit) return 'on-track';

      const pct = (this.getSpent(category) / maxLimit) * 100;
      if (pct >= 100) return 'over-budget';
      if (pct >= 80) return 'near-limit';
      return 'on-track';
    }

  startEdit(budget: BudgetItem): void {
    this.editingBudgetId = budget.id ?? null;
    this.budgetForm.patchValue({
      category: budget.category,
      limit: budget.limit
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingBudgetId = null;
    this.budgetForm.reset();
  }

  onSubmit(): void {
    if (this.budgetForm.invalid) return;
    const payload = this.budgetForm.value;

    if (this.editingBudgetId !== null) {
      this.financeService.updateBudget({ id: this.editingBudgetId, ...payload }).subscribe(() => {
        this.snackBar.open('Budget updated!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    } else {
      this.financeService.addBudget(payload).subscribe(() => {
        this.snackBar.open('Budget created!', 'Close', { duration: 2500 });
        this.budgetForm.reset();
      });
    }
  }

  deleteBudget(id: number): void {
    this.financeService.deleteBudget(id).subscribe(() => {
      this.snackBar.open('Budget deleted.', 'Close', { duration: 2000 });
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
