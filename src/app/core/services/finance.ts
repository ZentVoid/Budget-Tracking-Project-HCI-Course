import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, EMPTY } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface BudgetItem {
  id: number;
  category: string;
  limit: number;
}

export interface ExpenseItem {
  id: number;
  title: string;
  amount: number;
  category: string;
  date: string;
  recurring: boolean;
  frequency?: string;
}

export interface IncomeItem {
  id: number;
  source: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface GoalItem {
  id: number;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
}

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  private readonly baseUrl = environment.apiUrl;

  private budgetsSubject = new BehaviorSubject<BudgetItem[]>([]);
  private expensesSubject = new BehaviorSubject<ExpenseItem[]>([]);
  private incomeSubject = new BehaviorSubject<IncomeItem[]>([]);
  private goalsSubject = new BehaviorSubject<GoalItem[]>([]);

  public budgets$ = this.budgetsSubject.asObservable();
  public expenses$ = this.expensesSubject.asObservable();
  public income$ = this.incomeSubject.asObservable();
  public goals$ = this.goalsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.refreshAll();
  }

  refreshAll(): void {
    this.loadBudgets().subscribe();
    this.loadExpenses().subscribe();
    this.loadIncome().subscribe();
    this.loadGoals().subscribe();
  }

  loadBudgets(): Observable<BudgetItem[]> {
    return this.http.get<BudgetItem[]>(`${this.baseUrl}/budgets`).pipe(
      tap((data) => this.budgetsSubject.next(data))
    );
  }

  loadExpenses(): Observable<ExpenseItem[]> {
    return this.http.get<ExpenseItem[]>(`${this.baseUrl}/expenses`).pipe(
      tap((data) => this.expensesSubject.next(data))
    );
  }

  loadIncome(): Observable<IncomeItem[]> {
    return this.http.get<IncomeItem[]>(`${this.baseUrl}/income`).pipe(
      tap((data) => this.incomeSubject.next(data))
    );
  }

  loadGoals(): Observable<GoalItem[]> {
    return this.http.get<GoalItem[]>(`${this.baseUrl}/goals`).pipe(
      tap((data) => this.goalsSubject.next(data))
    );
  }

  // ==================== BUDGETS ====================
  addBudget(itemOrCategory: Omit<BudgetItem, 'id'> | string, limit?: number): Observable<BudgetItem> {
    const payload =
      typeof itemOrCategory === 'string'
        ? { category: itemOrCategory, limit: Number(limit) }
        : itemOrCategory;

    return this.http.post<BudgetItem>(`${this.baseUrl}/budgets`, payload).pipe(
      tap((created) => this.budgetsSubject.next([...this.budgetsSubject.value, created]))
    );
  }

  updateBudget(item: BudgetItem): Observable<BudgetItem> {
    return this.http.put<BudgetItem>(`${this.baseUrl}/budgets/${item.id}`, item).pipe(
      tap((updated) => {
        const list = this.budgetsSubject.value.map((b) => (b.id === updated.id ? updated : b));
        this.budgetsSubject.next(list);
      })
    );
  }

  deleteBudget(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/budgets/${id}`).pipe(
      tap(() => {
        this.budgetsSubject.next(this.budgetsSubject.value.filter((b) => b.id !== id));
      })
    );
  }

  // ==================== EXPENSES ====================
  addExpense(item: Omit<ExpenseItem, 'id'>): Observable<ExpenseItem> {
    return this.http.post<ExpenseItem>(`${this.baseUrl}/expenses`, item).pipe(
      tap((created) => this.expensesSubject.next([created, ...this.expensesSubject.value]))
    );
  }

  updateExpense(item: ExpenseItem): Observable<ExpenseItem> {
    return this.http.put<ExpenseItem>(`${this.baseUrl}/expenses/${item.id}`, item).pipe(
      tap((updated) => {
        const list = this.expensesSubject.value.map((e) => (e.id === updated.id ? updated : e));
        this.expensesSubject.next(list);
      })
    );
  }

  deleteExpense(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/expenses/${id}`).pipe(
      tap(() => {
        this.expensesSubject.next(this.expensesSubject.value.filter((e) => e.id !== id));
      })
    );
  }

  // ==================== INCOME ====================
  addIncome(item: Omit<IncomeItem, 'id'>): Observable<IncomeItem> {
    return this.http.post<IncomeItem>(`${this.baseUrl}/income`, item).pipe(
      tap((created) => this.incomeSubject.next([created, ...this.incomeSubject.value]))
    );
  }

  updateIncome(item: IncomeItem): Observable<IncomeItem> {
    return this.http.put<IncomeItem>(`${this.baseUrl}/income/${item.id}`, item).pipe(
      tap((updated) => {
        const list = this.incomeSubject.value.map((i) => (i.id === updated.id ? updated : i));
        this.incomeSubject.next(list);
      })
    );
  }

  deleteIncome(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/income/${id}`).pipe(
      tap(() => {
        this.incomeSubject.next(this.incomeSubject.value.filter((i) => i.id !== id));
      })
    );
  }

  // ==================== GOALS ====================
  addGoal(item: Omit<GoalItem, 'id'>): Observable<GoalItem> {
    return this.http.post<GoalItem>(`${this.baseUrl}/goals`, item).pipe(
      tap((created) => this.goalsSubject.next([...this.goalsSubject.value, created]))
    );
  }

  updateGoal(item: GoalItem): Observable<GoalItem> {
    return this.http.put<GoalItem>(`${this.baseUrl}/goals/${item.id}`, item).pipe(
      tap((updated) => {
        const list = this.goalsSubject.value.map((g) => (g.id === updated.id ? updated : g));
        this.goalsSubject.next(list);
      })
    );
  }

  contributeToGoal(goalOrId: GoalItem | number, amount: number): Observable<GoalItem> {
    const goal =
      typeof goalOrId === 'number'
        ? this.goalsSubject.value.find((g) => g.id === goalOrId)
        : goalOrId;

    if (!goal) return EMPTY;

    const updatedGoal: GoalItem = {
      ...goal,
      savedAmount: Math.max(0, Number(goal.savedAmount) + Number(amount))
    };
    return this.updateGoal(updatedGoal);
  }

  deleteGoal(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/goals/${id}`).pipe(
      tap(() => {
        this.goalsSubject.next(this.goalsSubject.value.filter((g) => g.id !== id));
      })
    );
  }
}
