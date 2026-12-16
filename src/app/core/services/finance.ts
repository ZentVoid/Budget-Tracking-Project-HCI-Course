import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, EMPTY } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface BudgetItem {
  id: any;
  category: string;
  limit: number;
}

export interface ExpenseItem {
  id: any;
  title: string;
  amount: number;
  category: string;
  date: string;
  recurring: boolean;
  frequency?: string;
}

export interface IncomeItem {
  id: any;
  source: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface GoalItem {
  id: any;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
}

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');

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

  private mapFirebaseList<T extends { id?: any }>(raw: Record<string, T> | T[] | null): T[] {
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.reduce<T[]>((acc, item, idx) => {
        if (item) {
          acc.push({ ...item, id: item.id ?? idx });
        }
        return acc;
      }, []);
    }
    return Object.entries(raw).map(([key, val]) => ({ ...val, id: key }));
  }

  refreshAll(): void {
    this.loadBudgets().subscribe();
    this.loadExpenses().subscribe();
    this.loadIncome().subscribe();
    this.loadGoals().subscribe();
  }

  loadBudgets(): Observable<BudgetItem[]> {
    return this.http.get<Record<string, BudgetItem> | BudgetItem[] | null>(`${this.baseUrl}/budgets.json`).pipe(
      map((raw) => this.mapFirebaseList(raw)),
      tap((data) => this.budgetsSubject.next(data))
    );
  }

  loadExpenses(): Observable<ExpenseItem[]> {
    return this.http.get<Record<string, ExpenseItem> | ExpenseItem[] | null>(`${this.baseUrl}/expenses.json`).pipe(
      map((raw) => this.mapFirebaseList(raw)),
      tap((data) => this.expensesSubject.next(data))
    );
  }

  loadIncome(): Observable<IncomeItem[]> {
    return this.http.get<Record<string, IncomeItem> | IncomeItem[] | null>(`${this.baseUrl}/income.json`).pipe(
      map((raw) => this.mapFirebaseList(raw)),
      tap((data) => this.incomeSubject.next(data))
    );
  }

  loadGoals(): Observable<GoalItem[]> {
    return this.http.get<Record<string, GoalItem> | GoalItem[] | null>(`${this.baseUrl}/goals.json`).pipe(
      map((raw) => this.mapFirebaseList(raw)),
      tap((data) => this.goalsSubject.next(data))
    );
  }

  // ==================== BUDGETS ====================
  addBudget(itemOrCategory: Omit<BudgetItem, 'id'> | string, limit?: number): Observable<BudgetItem> {
    const payload =
      typeof itemOrCategory === 'string'
        ? { category: itemOrCategory, limit: Number(limit) }
        : itemOrCategory;

    return this.http.post<{ name: string }>(`${this.baseUrl}/budgets.json`, payload).pipe(
      map((res) => ({ ...payload, id: res.name } as BudgetItem)),
      tap((created) => this.budgetsSubject.next([...this.budgetsSubject.value, created]))
    );
  }

  updateBudget(item: BudgetItem): Observable<BudgetItem> {
    return this.http.put<BudgetItem>(`${this.baseUrl}/budgets/${item.id}.json`, item).pipe(
      map(() => item),
      tap((updated) => {
        const list = this.budgetsSubject.value.map((b) => (String(b.id) === String(updated.id) ? updated : b));
        this.budgetsSubject.next(list);
      })
    );
  }

  deleteBudget(id: any): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/budgets/${id}.json`).pipe(
      tap(() => {
        this.budgetsSubject.next(this.budgetsSubject.value.filter((b) => String(b.id) !== String(id)));
      })
    );
  }

  // ==================== EXPENSES ====================
  addExpense(item: Omit<ExpenseItem, 'id'>): Observable<ExpenseItem> {
    return this.http.post<{ name: string }>(`${this.baseUrl}/expenses.json`, item).pipe(
      map((res) => ({ ...item, id: res.name } as ExpenseItem)),
      tap((created) => this.expensesSubject.next([created, ...this.expensesSubject.value]))
    );
  }

  updateExpense(item: ExpenseItem): Observable<ExpenseItem> {
    return this.http.put<ExpenseItem>(`${this.baseUrl}/expenses/${item.id}.json`, item).pipe(
      map(() => item),
      tap((updated) => {
        const list = this.expensesSubject.value.map((e) => (String(e.id) === String(updated.id) ? updated : e));
        this.expensesSubject.next(list);
      })
    );
  }

  deleteExpense(id: any): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/expenses/${id}.json`).pipe(
      tap(() => {
        this.expensesSubject.next(this.expensesSubject.value.filter((e) => String(e.id) !== String(id)));
      })
    );
  }

  // ==================== INCOME ====================
  addIncome(item: Omit<IncomeItem, 'id'>): Observable<IncomeItem> {
    return this.http.post<{ name: string }>(`${this.baseUrl}/income.json`, item).pipe(
      map((res) => ({ ...item, id: res.name } as IncomeItem)),
      tap((created) => this.incomeSubject.next([created, ...this.incomeSubject.value]))
    );
  }

  updateIncome(item: IncomeItem): Observable<IncomeItem> {
    return this.http.put<IncomeItem>(`${this.baseUrl}/income/${item.id}.json`, item).pipe(
      map(() => item),
      tap((updated) => {
        const list = this.incomeSubject.value.map((i) => (String(i.id) === String(updated.id) ? updated : i));
        this.incomeSubject.next(list);
      })
    );
  }

  deleteIncome(id: any): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/income/${id}.json`).pipe(
      tap(() => {
        this.incomeSubject.next(this.incomeSubject.value.filter((i) => String(i.id) !== String(id)));
      })
    );
  }

  // ==================== GOALS ====================
  addGoal(item: Omit<GoalItem, 'id'>): Observable<GoalItem> {
    return this.http.post<{ name: string }>(`${this.baseUrl}/goals.json`, item).pipe(
      map((res) => ({ ...item, id: res.name } as GoalItem)),
      tap((created) => this.goalsSubject.next([...this.goalsSubject.value, created]))
    );
  }

  updateGoal(item: GoalItem): Observable<GoalItem> {
    return this.http.put<GoalItem>(`${this.baseUrl}/goals/${item.id}.json`, item).pipe(
      map(() => item),
      tap((updated) => {
        const list = this.goalsSubject.value.map((g) => (String(g.id) === String(updated.id) ? updated : g));
        this.goalsSubject.next(list);
      })
    );
  }

  contributeToGoal(goalOrId: GoalItem | any, amount: number): Observable<GoalItem> {
    const goal =
      typeof goalOrId === 'object' && goalOrId !== null
        ? goalOrId
        : this.goalsSubject.value.find((g) => String(g.id) === String(goalOrId));

    if (!goal) return EMPTY;

    const updatedGoal: GoalItem = {
      ...goal,
      savedAmount: Math.max(0, Number(goal.savedAmount) + Number(amount))
    };
    return this.updateGoal(updatedGoal);
  }

  deleteGoal(id: any): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/goals/${id}.json`).pipe(
      tap(() => {
        this.goalsSubject.next(this.goalsSubject.value.filter((g) => String(g.id) !== String(id)));
      })
    );
  }
}
