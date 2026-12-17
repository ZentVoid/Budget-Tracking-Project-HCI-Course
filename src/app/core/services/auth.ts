import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, catchError, defer, from, map, of, switchMap } from 'rxjs';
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

  // SHA-256 hex digest so plain passwords are never stored
  private hash(password: string): Observable<string> {
    const data = new TextEncoder().encode(password);
    return from(crypto.subtle.digest('SHA-256', data)).pipe(
      map((buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(''))
    );
  }

  // Save the session without the password
  private startSession(user: User): void {
    const { password, ...safe } = user;
    localStorage.setItem('bw_user', JSON.stringify(safe));
    this.currentUserSubject.next(safe);
  }

  login(email: string, password: string): Observable<AuthResult> {
    // defer so hashing errors are caught below instead of thrown
    return defer(() => this.hash(password)).pipe(
      switchMap((hashed) =>
        this.http.get<Record<string, User> | User[] | null>(`${this.baseUrl}/users.json`).pipe(
          map((raw) => {
            const found = this.toArray(raw).find((u) => u.email === email);
            if (!found) {
              return { success: false, message: 'No account found with this email. Please sign up first.' };
            }
            if (found.password !== hashed) {
              return { success: false, message: 'Incorrect password.' };
            }
            this.startSession({ ...found, fullName: found.fullName || found.name });
            return { success: true };
          })
        )
      ),
      catchError((err) => {
        console.error('Firebase login error:', err);
        return of({ success: false, message: `Server error: ${err.status || err.message || 'Network failed'}` });
      })
    );
  }

  register(fullName: string, email: string, password: string): Observable<AuthResult> {
    return defer(() => this.hash(password)).pipe(
      switchMap((hashed) =>
        this.http.get<Record<string, User> | User[] | null>(`${this.baseUrl}/users.json`).pipe(
          switchMap((raw) => {
            if (this.toArray(raw).some((u) => u.email === email)) {
              return of({ success: false, message: 'Email is already registered.' });
            }
            const newUser: User = { fullName, name: fullName, email, password: hashed };
            return this.http.post<{ name: string }>(`${this.baseUrl}/users.json`, newUser).pipe(
              map((res) => {
                this.startSession({ ...newUser, id: res.name });
                return { success: true };
              })
            );
          })
        )
      ),
      catchError((err) => {
        console.error('Firebase register error:', err);
        return of({ success: false, message: `Server error: ${err.status || err.message || 'Network failed'}` });
      })
    );
  }

  logout(): void {
    localStorage.removeItem('bw_user');
    this.currentUserSubject.next(null);
  }
}
