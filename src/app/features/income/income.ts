import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { FinanceService, IncomeItem } from '../../core/services/finance';

@Component({
  selector: 'app-income',
  standalone: false,
  templateUrl: './income.html',
  styleUrl: './income.scss'
})
export class Income implements OnInit, OnDestroy {
  incomeForm!: FormGroup;
  incomeList: IncomeItem[] = [];
  totalIncome = 0;
  editingIncomeId: number | null = null;
  displayedColumns: string[] = ['date', 'source', 'notes', 'amount', 'actions'];

  private sub = new Subscription();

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

    this.sub.add(
      this.financeService.income$.subscribe((list) => {
        this.incomeList = list;
        this.totalIncome = list.reduce((sum, item) => sum + Number(item.amount), 0);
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

  deleteIncome(id: number): void {
    this.financeService.deleteIncome(id).subscribe(() => {
      this.snackBar.open('Income deleted.', 'Close', { duration: 2000 });
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
