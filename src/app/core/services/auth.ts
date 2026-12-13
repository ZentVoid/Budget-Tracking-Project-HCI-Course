import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { catchError, map, switchMap, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

export interface UserAccount {
  id: number;
  fullName: string;
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/users`;
  private readonly sessionKey = 'budgetwise_active_user';

  private currentUserSubject = new BehaviorSubject<string | null>(this.loadStoredUserName());
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private http: HttpClient) {}

  private loadStoredUserName(): string | null {
    const raw = sessionStorage.getItem(this.sessionKey);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed.fullName || parsed.email || null;
    } catch {
      return raw;
    }
  }

  isLoggedIn(): boolean {
    return this.currentUserSubject.value !== null;
  }

  login(email: string, password: string = ''): Observable<boolean> {
    const query = password
      ? `${this.apiUrl}?email=${encodeURIComponent(email.trim())}&password=${encodeURIComponent(password)}`
      : `${this.apiUrl}?email=${encodeURIComponent(email.trim())}`;

    return this.http.get<UserAccount[]>(query).pipe(
      map((users) => {
        if (users.length > 0) {
          const user = users[0];
          sessionStorage.setItem(this.sessionKey, JSON.stringify(user));
          this.currentUserSubject.next(user.fullName || user.email);
          return true;
        }
        return false;
      }),
      catchError(() => of(false))
    );
  }

  register(
    fullName: string,
    email: string = `${Date.now()}@budgetwise.com`,
    password: string = '123456'
  ): Observable<{ success: boolean; message?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    return this.http.get<UserAccount[]>(`${this.apiUrl}?email=${encodeURIComponent(cleanEmail)}`).pipe(
      switchMap((existing) => {
        if (existing.length > 0) {
          return of({ success: false, message: 'An account with this email already exists.' });
        }
        const newUser: Omit<UserAccount, 'id'> = {
          fullName: fullName.trim(),
          email: cleanEmail,
          password
        };
        return this.http.post<UserAccount>(this.apiUrl, newUser).pipe(
          tap((created) => {
            sessionStorage.setItem(this.sessionKey, JSON.stringify(created));
            this.currentUserSubject.next(created.fullName);
          }),
          map(() => ({ success: true }))
        );
      }),
      catchError(() => of({ success: false, message: 'Server error. Make sure json-server is running on port 3000.' }))
    );
  }

  logout(): void {
    sessionStorage.removeItem(this.sessionKey);
    this.currentUserSubject.next(null);
  }
}
