import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Observable } from 'rxjs';
import { take } from 'rxjs/operators';
import { FinanceService, GoalItem } from '../../core/services/finance';

@Component({
  selector: 'app-goals',
  standalone: false,
  templateUrl: './goals.html',
  styleUrl: './goals.scss'
})
export class Goals implements OnInit {
  goalForm!: FormGroup;
  goals$!: Observable<GoalItem[]>;
  editingGoalId: any = null;
  types = ['Savings', 'Pay off debt'];

  constructor(
    private fb: FormBuilder,
    private financeService: FinanceService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.goals$ = this.financeService.goals$;

    this.goalForm = this.fb.group({
      title: ['', Validators.required],
      type: ['Savings', Validators.required],
      targetAmount: [null, [Validators.required, Validators.min(1)]],
      savedAmount: [0, [Validators.required, Validators.min(0)]],
      targetDate: ['', Validators.required]
    });
  }

  getProgress(goal: GoalItem): number {
    const target = Number(goal.targetAmount);
    const saved = Number(goal.savedAmount);
    if (!target || target <= 0) return 0;
    return Math.min(100, Math.round((saved / target) * 100));
  }

  getPercent(goal: GoalItem): number {
    return this.getProgress(goal);
  }

  isOverdue(goal: GoalItem): boolean {
    if (!goal.targetDate) return false;
    const target = Number(goal.targetAmount);
    const saved = Number(goal.savedAmount);
    if (target > 0 && saved >= target) return false; // already completed

    const today = new Date().toISOString().split('T')[0];
    return goal.targetDate < today;
  }

  startEdit(goal: GoalItem): void {
    this.editingGoalId = goal.id ?? null;
    this.goalForm.patchValue({
      title: goal.title,
      type: goal.type || 'Savings',
      targetAmount: goal.targetAmount,
      savedAmount: goal.savedAmount,
      targetDate: goal.targetDate
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingGoalId = null;
    this.goalForm.reset({ type: 'Savings', savedAmount: 0 });
  }

  onSubmit(): void {
    if (this.goalForm.invalid) return;
    const payload = this.goalForm.value;

    if (this.editingGoalId !== null) {
      this.financeService.updateGoal({ id: this.editingGoalId, ...payload }).subscribe(() => {
        this.snackBar.open('Savings goal updated!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    } else {
      this.financeService.addGoal(payload).subscribe(() => {
        this.snackBar.open('Savings goal created!', 'Close', { duration: 2500 });
        this.cancelEdit();
      });
    }
  }

  contribute(goal: GoalItem, amount: number): void {
    if (!amount || amount <= 0) return;
    this.financeService.contributeToGoal(goal, Number(amount)).subscribe(() => {
      this.snackBar.open(`Added $${amount} toward ${goal.title}!`, 'Close', { duration: 2000 });
    });
  }

  addContribution(id: any, amount: number | string): void {
    const value = Number(amount);
    if (!value || value <= 0) return;
    this.goals$.pipe(take(1)).subscribe((goals) => {
      const goal = goals.find((g) => String(g.id) === String(id));
      if (goal) {
        this.contribute(goal, value);
      }
    });
  }

  deleteGoal(id: any): void {
    this.financeService.deleteGoal(id).subscribe(() => {
      if (String(this.editingGoalId) === String(id)) {
        this.cancelEdit();
      }
      this.snackBar.open('Goal deleted.', 'Close', { duration: 2000 });
    });
  }
}
