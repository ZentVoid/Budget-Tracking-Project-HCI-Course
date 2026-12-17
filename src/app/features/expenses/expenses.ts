import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject, Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { ExpenseItem, FinanceService } from '../../core/services/finance';

export type ExpenseSortField = 'date' | 'amount' | 'category';
export type SortDirection = 'asc' | 'desc';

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
  selectedFrequency = 'All';
  sortBy: ExpenseSortField = 'date';
  sortDirection: SortDirection = 'desc';
  editingExpenseId: any = null;

  private selectedCategorySubject = new BehaviorSubject<string>('All');
  private selectedFrequencySubject = new BehaviorSubject<string>('All');
  private sortBySubject = new BehaviorSubject<ExpenseSortField>('date');
  private sortDirectionSubject = new BehaviorSubject<SortDirection>('desc');

  categories = ['Food & Dining', 'Rent & Utilities', 'Transportation', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];
  frequencies = ['Daily', 'Weekly', 'Monthly'];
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
      this.selectedCategorySubject,
      this.selectedFrequencySubject,
      this.sortBySubject,
      this.sortDirectionSubject
    ]).pipe(
      map(([expenses, category, frequency, sortBy, direction]) => {
        const filtered = expenses.filter((e) => {
          const matchesCategory = category === 'All' || e.category === category;
          const matchesFrequency =
            frequency === 'All' ||
            (frequency === 'One-time'
              ? !e.recurring
              : e.recurring && (e.frequency || '').toLowerCase() === frequency.toLowerCase());

          return matchesCategory && matchesFrequency;
        });

        const factor = direction === 'asc' ? 1 : -1;

        return [...filtered].sort((a, b) => {
          if (sortBy === 'amount') {
            return (Number(a.amount) - Number(b.amount)) * factor;
          }
          if (sortBy === 'category') {
            return (a.category || '').localeCompare(b.category || '') * factor;
          }
          // Default: sort by date ('YYYY-MM-DD')
          return (a.date || '').localeCompare(b.date || '') * factor;
        });
      })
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

  applyFrequencyFilter(frequency?: string): void {
    if (frequency !== undefined) {
      this.selectedFrequency = frequency;
    }
    this.selectedFrequencySubject.next(this.selectedFrequency);
  }

  onSortChange(field: ExpenseSortField): void {
    this.sortBy = field;
    this.sortDirection = field === 'category' ? 'asc' : 'desc';
    this.sortBySubject.next(this.sortBy);
    this.sortDirectionSubject.next(this.sortDirection);
  }

  toggleSortDirection(): void {
    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    this.sortDirectionSubject.next(this.sortDirection);
  }

  startEdit(expense: ExpenseItem): void {
    this.editingExpenseId = expense.id ?? null;
    this.expenseForm.patchValue({
      title: expense.title,
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      recurring: expense.recurring,
      frequency:
        expense.frequency && expense.frequency.toLowerCase() !== 'yearly'
          ? expense.frequency
          : 'Monthly'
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
