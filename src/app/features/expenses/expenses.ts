import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { ExpenseItem, FinanceService } from '../../core/services/finance';

@Component({
  selector: 'app-expenses',
  standalone: false,
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class Expenses implements OnInit {
  expenseForm!: FormGroup;
  filteredExpenses$!: Observable<ExpenseItem[]>;
  selectedCategory = 'All';
  editingExpenseId: any = null;

  private selectedCategorySubject = new BehaviorSubject<string>('All');

  categories = ['Food & Dining', 'Rent & Utilities', 'Transportation', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];
  frequencies = ['Daily', 'Weekly', 'Monthly', 'Yearly'];
  displayedColumns: string[] = ['date', 'title', 'category', 'amount', 'recurring', 'actions'];

  constructor(
    private fb: FormBuilder,
    private financeService: FinanceService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.expenseForm = this.fb.group({
      title: ['', Validators.required],
      amount: [null, [Validators.required, Validators.min(0.01)]],
      category: ['', Validators.required],
      date: [new Date().toISOString().split('T')[0], Validators.required],
      recurring: [false],
      frequency: ['Monthly']
    });

    this.filteredExpenses$ = combineLatest([
      this.financeService.monthExpenses$,
      this.selectedCategorySubject
    ]).pipe(
      map(([expenses, category]) =>
        category === 'All'
          ? expenses
          : expenses.filter((e) => e.category === category)
      )
    );
  }

  applyFilter(category?: string): void {
    if (category !== undefined) {
      this.selectedCategory = category;
    }
    this.selectedCategorySubject.next(this.selectedCategory);
  }

  onCategoryFilterChange(category: string): void {
    this.applyFilter(category);
  }

  startEdit(expense: ExpenseItem): void {
    this.editingExpenseId = expense.id ?? null;
    this.expenseForm.patchValue({
      title: expense.title,
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      recurring: expense.recurring,
      frequency: expense.frequency || 'Monthly'
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingExpenseId = null;
    this.expenseForm.reset({
      date: new Date().toISOString().split('T')[0],
      recurring: false,
      frequency: 'Monthly'
    });
  }

  onSubmit(): void {
    if (this.expenseForm.invalid) return;
    const raw = this.expenseForm.value;
    const payload = {
      ...raw,
      frequency: raw.recurring ? raw.frequency : undefined
    };

    if (this.editingExpenseId !== null) {
      this.financeService.updateExpense({ id: this.editingExpenseId, ...payload }).subscribe(() => {
        this.snackBar.open('Expense updated!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    } else {
      this.financeService.addExpense(payload).subscribe(() => {
        this.snackBar.open('Expense added!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    }
  }

  deleteExpense(id: any): void {
    this.financeService.deleteExpense(id).subscribe(() => {
      if (String(this.editingExpenseId) === String(id)) {
        this.cancelEdit();
      }
      this.snackBar.open('Expense deleted.', 'Close', { duration: 2000 });
    });
  }
}
