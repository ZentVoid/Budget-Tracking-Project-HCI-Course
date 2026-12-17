import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { FinanceService, IncomeItem } from '../../core/services/finance';

@Component({
  selector: 'app-income',
  standalone: false,
  templateUrl: './income.html',
  styleUrl: './income.scss'
})
export class Income implements OnInit {
  incomeForm!: FormGroup;
  incomeList$!: Observable<IncomeItem[]>;
  totalIncome$!: Observable<number>;
  editingIncomeId: any = null;
  displayedColumns: string[] = ['date', 'source', 'notes', 'amount', 'actions'];

  constructor(
    private fb: FormBuilder,
    private financeService: FinanceService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.incomeForm = this.fb.group({
      source: ['', Validators.required],
      amount: [null, [Validators.required, Validators.min(1)]],
      date: [new Date().toISOString().split('T')[0], Validators.required],
      notes: ['']
    });

    // Banner total stays scoped to the selected month
    this.totalIncome$ = this.financeService.monthIncome$.pipe(
      map((list) => list.reduce((sum, item) => sum + Number(item.amount), 0))
    );

    // Table shows income from the selected month and all earlier months (newest first)
    this.incomeList$ = combineLatest([
      this.financeService.income$,
      this.financeService.month$
    ]).pipe(
      map(([list, selectedMonth]) => {
        const filtered = selectedMonth
          ? list.filter((item) => (item.date || '').slice(0, 7) <= selectedMonth)
          : list;

        return [...filtered].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      })
    );
  }

  startEdit(item: IncomeItem): void {
    this.editingIncomeId = item.id ?? null;
    this.incomeForm.patchValue({
      source: item.source,
      amount: item.amount,
      date: item.date,
      notes: item.notes || ''
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingIncomeId = null;
    this.incomeForm.reset({ date: new Date().toISOString().split('T')[0] });
  }

  onSubmit(): void {
    if (this.incomeForm.invalid) return;
    const payload = this.incomeForm.value;

    if (this.editingIncomeId !== null) {
      this.financeService.updateIncome({ id: this.editingIncomeId, ...payload }).subscribe(() => {
        this.snackBar.open('Income updated!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    } else {
      this.financeService.addIncome(payload).subscribe(() => {
        this.snackBar.open('Income added!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    }
  }

  deleteIncome(id: any): void {
    this.financeService.deleteIncome(id).subscribe(() => {
      if (String(this.editingIncomeId) === String(id)) {
        this.cancelEdit();
      }
      this.snackBar.open('Income deleted.', 'Close', { duration: 2000 });
    });
  }
}
