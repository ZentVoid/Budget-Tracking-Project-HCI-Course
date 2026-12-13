import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, map, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface User {
  id?: string | number;
  fullName?: string;
  name?: string;
  email: string;
  password?: string;
}

export interface AuthResult {
  success: boolean;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = environment.apiUrl.replace(/\/+$/, '');
  private currentUserSubject = new BehaviorSubject<User | null>(
    JSON.parse(localStorage.getItem('bw_user') || 'null')
  );
  currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isLoggedIn(): boolean {
    return !!this.currentUserSubject.value;
  }

  private toArray(data: Record<string, User> | User[] | null): User[] {
    if (!data) return [];
    if (Array.isArray(data)) return data.filter(Boolean);
    return Object.entries(data).map(([key, val]) => ({ ...val, id: val.id ?? key }));
  }

  login(email: string, password: string): Observable<AuthResult> {
    return this.http.get<Record<string, User> | User[] | null>(`${this.baseUrl}/users.json`).pipe(
      map((raw) => {
        const users = this.toArray(raw);
        const found = users.find((u) => u.email === email && u.password === password);
        if (!found) {
          return { success: false, message: 'Invalid email or password.' };
        }
        const normalized: User = { ...found, fullName: found.fullName || found.name };
        localStorage.setItem('bw_user', JSON.stringify(normalized));
        this.currentUserSubject.next(normalized);
        return { success: true };
      }),
      catchError((err) => {
        console.error('Firebase login error:', err);
        return of({ success: false, message: `Server error: ${err.status || 'Network failed'}` });
      })
    );
  }

  register(fullName: string, email: string, password: string): Observable<AuthResult> {
    return this.http.get<Record<string, User> | User[] | null>(`${this.baseUrl}/users.json`).pipe(
      switchMap((raw) => {
        const users = this.toArray(raw);
        if (users.some((u) => u.email === email)) {
          return of({ success: false, message: 'Email is already registered.' });
        }
        const newUser: User = { fullName, name: fullName, email, password };
        return this.http.post<{ name: string }>(`${this.baseUrl}/users.json`, newUser).pipe(
          map((res) => {
            const created: User = { ...newUser, id: res.name };
            localStorage.setItem('bw_user', JSON.stringify(created));
            this.currentUserSubject.next(created);
            return { success: true };
          })
        );
      }),
      catchError((err) => {
        console.error('Firebase register error:', err);
        return of({ success: false, message: `Server error: ${err.status || 'Network failed'}` });
      })
    );
  }

  logout(): void {
    localStorage.removeItem('bw_user');
    this.currentUserSubject.next(null);
  }
}
