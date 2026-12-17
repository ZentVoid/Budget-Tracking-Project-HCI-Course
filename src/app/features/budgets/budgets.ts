import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { BudgetItem, ExpenseItem, FinanceService } from '../../core/services/finance';

@Component({
  selector: 'app-budgets',
  standalone: false,
  templateUrl: './budgets.html',
  styleUrl: './budgets.scss'
})
export class Budgets implements OnInit {
  budgetForm!: FormGroup;
  budgets$!: Observable<BudgetItem[]>;
  expenses$!: Observable<ExpenseItem[]>;
  editingBudgetId: any = null;
  categories = ['Food & Dining', 'Rent & Utilities', 'Transportation', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];

  constructor(
    private fb: FormBuilder,
    private financeService: FinanceService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.budgets$ = this.financeService.budgets$;
    this.expenses$ = this.financeService.monthExpenses$;

    this.budgetForm = this.fb.group({
      category: ['', Validators.required],
      limit: [null, [Validators.required, Validators.min(1)]]
    });
  }

  getSpent(category: string, expenses: ExpenseItem[]): number {
    return expenses
      .filter((e) => e.category === category)
      .reduce((sum, e) => sum + this.financeService.getEffectiveExpenseAmount(e), 0);
  }

  getProgress(category: string, limit: number, expenses: ExpenseItem[]): number {
    if (!limit) return 0;
    return Math.min(100, Math.round((this.getSpent(category, expenses) / limit) * 100));
  }

  getPercent(budget: BudgetItem, expenses: ExpenseItem[]): number {
    return this.getProgress(budget.category, budget.limit, expenses);
  }

  getStatusClass(budgetOrCategory: BudgetItem | string, expenses: ExpenseItem[], limit?: number): string {
    const category = typeof budgetOrCategory === 'string' ? budgetOrCategory : budgetOrCategory.category;
    const maxLimit = typeof budgetOrCategory === 'string' ? (limit ?? 0) : budgetOrCategory.limit;
    if (!maxLimit) return 'on-track';

    const pct = (this.getSpent(category, expenses) / maxLimit) * 100;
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

    // One budget per category
    const duplicate = this.financeService.budgetsSnapshot.some(
      (b) => b.category === payload.category && b.id !== this.editingBudgetId
    );
    if (duplicate) {
      this.snackBar.open('A budget for this category already exists.', 'Close', { duration: 2500 });
      return;
    }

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

  deleteBudget(id: any): void {
    this.financeService.deleteBudget(id).subscribe(() => {
      this.snackBar.open('Budget deleted.', 'Close', { duration: 2000 });
    });
  }
}
