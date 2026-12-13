import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Subscription } from 'rxjs';
import { FinanceService, GoalItem } from '../../core/services/finance';

@Component({
  selector: 'app-goals',
  standalone: false,
  templateUrl: './goals.html',
  styleUrl: './goals.scss'
})
export class Goals implements OnInit, OnDestroy {
  goalForm!: FormGroup;
  goals: GoalItem[] = [];
  editingGoalId: number | null = null;
  customContribution: { [id: number]: number } = {};

  private sub = new Subscription();

  constructor(
    private fb: FormBuilder,
    private financeService: FinanceService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.goalForm = this.fb.group({
      title: ['', Validators.required],
      targetAmount: [null, [Validators.required, Validators.min(1)]],
      savedAmount: [0, [Validators.required, Validators.min(0)]],
      targetDate: ['', Validators.required]
    });

    this.sub.add(this.financeService.goals$.subscribe((list) => (this.goals = list)));
  }

  getProgress(goal: GoalItem): number {
    if (!goal.targetAmount) return 0;
    return Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
  }

  getPercent(goal: GoalItem): number {
    return this.getProgress(goal);
  }

  startEdit(goal: GoalItem): void {
    this.editingGoalId = goal.id ?? null;
    this.goalForm.patchValue({
      title: goal.title,
      targetAmount: goal.targetAmount,
      savedAmount: goal.savedAmount,
      targetDate: goal.targetDate
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editingGoalId = null;
    this.goalForm.reset({ savedAmount: 0 });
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
      if (goal.id) this.customContribution[goal.id] = 0;
      this.snackBar.open(`Added $${amount} toward ${goal.title}!`, 'Close', { duration: 2000 });
    });
  }

  addContribution(id: number, amount: number | string): void {
    const goal = this.goals.find((g) => g.id === id);
    if (goal) {
      this.contribute(goal, Number(amount));
    }
  }

  deleteGoal(id: number): void {
    this.financeService.deleteGoal(id).subscribe(() => {
      this.snackBar.open('Goal deleted.', 'Close', { duration: 2000 });
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }
}
