import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth';
import { map } from 'rxjs';

@Component({
  selector: 'app-layout',
  standalone: false,
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout {
  currentUser$: Observable<string | null>;

  navItems = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'Budgets', icon: 'account_balance_wallet', route: '/budgets' },
    { label: 'Expenses', icon: 'receipt_long', route: '/expenses' },
    { label: 'Income', icon: 'trending_up', route: '/income' },
    { label: 'Savings Goals', icon: 'flag', route: '/goals' },
    { label: 'Reports', icon: 'bar_chart', route: '/reports' },
  ];

  constructor(private authService: AuthService, private router: Router) {
    this.currentUser$ = this.authService.currentUser$.pipe(
      map((user) => user ? (user.fullName || user.name || user.email) : null)
    );
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
