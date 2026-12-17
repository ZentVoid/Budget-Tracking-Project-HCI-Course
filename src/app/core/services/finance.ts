import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, EMPTY, Observable, combineLatest, of } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth';

export interface BudgetItem {
  id: any;
  category: string;
  limit: number;
  userId?: string;
}

export interface ExpenseItem {
  id: any;
  title: string;
  amount: number;
  category: string;
  date: string;
  recurring: boolean;
  frequency?: string; // 'daily' | 'weekly' | 'monthly'
  userId?: string;
}

export interface IncomeItem {
  id: any;
  source: string;
  amount: number;
  date: string;
  notes?: string;
  userId?: string;
}

export interface GoalItem {
  id: any;
  title: string;
  type?: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  userId?: string;
}

// Firebase returns an object keyed by id (or an array); turn it into a list
function toList<T>(raw: Record<string, T> | T[] | null): (T & { id: any })[] {
  if (!raw) return [];
  const entries = Array.isArray(raw) ? raw.map((v, i) => [i, v] as const) : Object.entries(raw);
  return entries.filter(([, v]) => v).map(([k, v]) => ({ ...v, id: k }));
}

// CRUD store for one Firebase collection, limited to the logged-in user's records
class Store<T extends { id?: any; userId?: string }> {
  private subject = new BehaviorSubject<T[]>([]);
  items$ = this.subject.asObservable();

  constructor(
    private http: HttpClient,
    private url: string,
    private uid: () => string | undefined,
    private newestFirst = false
  ) {}

  get value(): T[] {
    return this.subject.value;
  }

  load(): Observable<T[]> {
    const uid = this.uid();
    if (!uid) {
      this.subject.next([]);
      return of([]);
    }
    return this.http.get<Record<string, T> | T[] | null>(`${this.url}.json`).pipe(
      map((raw) => toList(raw).filter((i) => i.userId === uid) as unknown as T[]),
      tap((list) => this.subject.next(list))
    );
  }

  add(item: Omit<T, 'id'>): Observable<T> {
    const body = { ...item, userId: this.uid() };
    return this.http.post<{ name: string }>(`${this.url}.json`, body).pipe(
      map((res) => ({ ...body, id: res.name }) as unknown as T),
      tap((created) => this.subject.next(this.newestFirst ? [created, ...this.value] : [...this.value, created]))
    );
  }

  update(item: T): Observable<T> {
    const body = { ...item, userId: this.uid() };
    return this.http.put<T>(`${this.url}/${item.id}.json`, body).pipe(
      map(() => body),
      tap((u) => this.subject.next(this.value.map((i) => (String(i.id) === String(u.id) ? u : i))))
    );
  }

  remove(id: any): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}.json`).pipe(
      tap(() => this.subject.next(this.value.filter((i) => String(i.id) !== String(id))))
    );
  }
}

@Injectable({ providedIn: 'root' })
export class FinanceService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private uid = () => (this.auth.currentUser?.id != null ? String(this.auth.currentUser.id) : undefined);

  private budgetStore = new Store<BudgetItem>(this.http, `${this.baseUrl}/budgets`, this.uid);
  private expenseStore = new Store<ExpenseItem>(this.http, `${this.baseUrl}/expenses`, this.uid, true);
  private incomeStore = new Store<IncomeItem>(this.http, `${this.baseUrl}/income`, this.uid, true);
  private goalStore = new Store<GoalItem>(this.http, `${this.baseUrl}/goals`, this.uid);

  budgets$ = this.budgetStore.items$;
  expenses$ = this.expenseStore.items$;
  income$ = this.incomeStore.items$;
  goals$ = this.goalStore.items$;

  // Selected month as 'YYYY-MM' ('' means all time)
  private monthSubject = new BehaviorSubject<string>(new Date().toISOString().slice(0, 7));
  month$ = this.monthSubject.asObservable();

  // Expenses visible in the selected month (unmodified objects for the Expenses page)
  monthExpenses$ = combineLatest([this.expenses$, this.month$]).pipe(
    map(([list, month]) => list.filter((i) => this.isExpenseVisibleInMonth(i, month)))
  );

  // Total effective expenses for the selected month (applies daily/weekly multipliers)
  totalMonthExpenses$ = combineLatest([this.monthExpenses$, this.month$]).pipe(
    map(([list, month]) => list.reduce((sum, i) => sum + this.getEffectiveExpenseAmount(i, month), 0))
  );

  // Income limited to the selected month
  monthIncome$ = this.filterByMonth(this.income$);

  constructor() {
    // Reload data whenever the user logs in or out
    this.auth.currentUser$.subscribe(() => this.refreshAll());
  }

  private filterByMonth<T extends { date: string }>(source: Observable<T[]>): Observable<T[]> {
    return combineLatest([source, this.month$]).pipe(
      map(([list, month]) => list.filter((i) => !month || (i.date || '').startsWith(month)))
    );
  }

  private getDaysInMonth(yearMonth: string): number {
    const [year, month] = yearMonth.split('-').map(Number);
    return new Date(year, month, 0).getDate();
  }

  private getWeekOfMonth(day: number): number {
    return Math.ceil(day / 7); // Days 1-7 = W1, 8-14 = W2, 15-21 = W3, 22-28 = W4, 29-31 = W5
  }

  private isRecurringFrequency(item: ExpenseItem): boolean {
    if (!item.recurring) return false;
    const freq = (item.frequency || '').toLowerCase();
    return freq === 'daily' || freq === 'weekly' || freq === 'monthly';
  }

  isExpenseVisibleInMonth(item: ExpenseItem, selectedMonth: string): boolean {
    if (!selectedMonth) return true;
    const itemMonth = (item.date || '').slice(0, 7);
    if (!itemMonth) return false;
    return this.isRecurringFrequency(item) ? itemMonth <= selectedMonth : itemMonth === selectedMonth;
  }

  /**
   * Calculates the effective amount for Budgets spent and Total Expenses
   * without modifying the stored ExpenseItem displayed on the Expenses page.
   * Uses inclusive counting (+ 1) so an expense added today counts once immediately.
   */
  getEffectiveExpenseAmount(item: ExpenseItem, selectedMonth: string = this.month): number {
    const base = Number(item.amount) || 0;
    const freq = item.recurring ? (item.frequency || '').toLowerCase() : '';

    // One-time and monthly recurring expenses always count as 1x base amount
    if (freq !== 'daily' && freq !== 'weekly') {
      return base;
    }

    const itemDate = item.date || '';
    const itemMonth = itemDate.slice(0, 7);
    const creationDay = Number(itemDate.slice(8, 10)) || 1;

    const now = new Date();
    const todayMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const todayDay = now.getDate();

    const targetMonth = selectedMonth || todayMonth;

    // Before creation month or in a future month that hasn't started yet
    if (targetMonth < itemMonth || targetMonth > todayMonth) {
      return 0;
    }

    const startDay = itemMonth === targetMonth ? creationDay : 1;
    const endDay = targetMonth === todayMonth ? todayDay : this.getDaysInMonth(targetMonth);

    if (freq === 'daily') {
      const daysElapsed = endDay < startDay ? 0 : endDay - startDay + 1;
      return base * daysElapsed;
    }

    if (freq === 'weekly') {
      const startWeek = this.getWeekOfMonth(startDay);
      const endWeek = this.getWeekOfMonth(endDay);
      const weeksElapsed = endWeek < startWeek ? 0 : endWeek - startWeek + 1;
      return base * weeksElapsed;
    }

    return base;
  }

  get budgetsSnapshot(): BudgetItem[] {
    return this.budgetStore.value;
  }

  get month(): string {
    return this.monthSubject.value;
  }

  setMonth(month: string): void {
    this.monthSubject.next(month);
  }

  refreshAll(): void {
    this.loadBudgets().subscribe();
    this.loadExpenses().subscribe();
    this.loadIncome().subscribe();
    this.loadGoals().subscribe();
  }

  loadBudgets = () => this.budgetStore.load();
  loadExpenses = () => this.expenseStore.load();
  loadIncome = () => this.incomeStore.load();
  loadGoals = () => this.goalStore.load();

  // Budgets
  addBudget = (item: Omit<BudgetItem, 'id'>) => this.budgetStore.add(item);
  updateBudget = (item: BudgetItem) => this.budgetStore.update(item);
  deleteBudget = (id: any) => this.budgetStore.remove(id);

  // Expenses
  addExpense = (item: Omit<ExpenseItem, 'id'>) => this.expenseStore.add(item);
  updateExpense = (item: ExpenseItem) => this.expenseStore.update(item);
  deleteExpense = (id: any) => this.expenseStore.remove(id);

  // Income
  addIncome = (item: Omit<IncomeItem, 'id'>) => this.incomeStore.add(item);
  updateIncome = (item: IncomeItem) => this.incomeStore.update(item);
  deleteIncome = (id: any) => this.incomeStore.remove(id);

  // Goals
  addGoal = (item: Omit<GoalItem, 'id'>) => this.goalStore.add(item);
  updateGoal = (item: GoalItem) => this.goalStore.update(item);
  deleteGoal = (id: any) => this.goalStore.remove(id);

  contributeToGoal(goal: GoalItem, amount: number): Observable<GoalItem> {
    const current = this.goalStore.value.find((g) => String(g.id) === String(goal.id));
    if (!current) return EMPTY;
    const savedAmount = Math.max(0, Number(current.savedAmount) + Number(amount));
    return this.updateGoal({ ...current, savedAmount });
  }
}
