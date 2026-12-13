import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { ExpenseItem, FinanceService } from '../../core/services/finance';

@Component({
  selector: 'app-expenses',
  standalone: false,
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class Expenses implements OnInit, OnDestroy {
  expenseForm!: FormGroup;
  allExpenses: ExpenseItem[] = [];
  filteredExpenses: ExpenseItem[] = [];
  selectedCategory = 'All';
  editingExpenseId: number | null = null;

  categories = ['Food & Dining', 'Rent & Utilities', 'Transportation', 'Entertainment', 'Shopping', 'Healthcare', 'Other'];
  frequencies = ['Daily', 'Weekly', 'Monthly', 'Yearly'];
  displayedColumns: string[] = ['date', 'title', 'category', 'amount', 'recurring', 'actions'];

  private sub = new Subscription();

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

    this.sub.add(
      this.financeService.expenses$.subscribe((list) => {
        this.allExpenses = list;
        this.applyFilter();
      })
    );
  }

 applyFilter(category?: string): void {
     if (category !== undefined) {
       this.selectedCategory = category;
     }

     if (this.selectedCategory === 'All') {
       this.filteredExpenses = [...this.allExpenses];
     } else {
       this.filteredExpenses = this.allExpenses.filter((e) => e.category === this.selectedCategory);
     }
   }

  onCategoryFilterChange(category: string): void {
    this.selectedCategory = category;
    this.applyFilter();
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

  deleteExpense(id: number): void {
    this.financeService.deleteExpense(id).subscribe(() => {
      this.snackBar.open('Expense deleted.', 'Close', { duration: 2000 });
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
