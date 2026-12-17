import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth';
import { FinanceService } from '../services/finance';
import { map } from 'rxjs';

@Component({
  selector: 'app-layout',
  standalone: false,
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
})
export class Layout {
  currentUser$: Observable<string | null>;
  month$: Observable<string>;

  navItems = [
    { label: 'Dashboard', icon: 'dashboard', route: '/dashboard' },
    { label: 'Budgets', icon: 'account_balance_wallet', route: '/budgets' },
    { label: 'Expenses', icon: 'receipt_long', route: '/expenses' },
    { label: 'Income', icon: 'trending_up', route: '/income' },
    { label: 'Savings Goals', icon: 'flag', route: '/goals' },
    { label: 'Reports', icon: 'bar_chart', route: '/reports' },
  ];

  constructor(private authService: AuthService, private router: Router, private finance: FinanceService) {
    this.month$ = this.finance.month$;
    this.currentUser$ = this.authService.currentUser$.pipe(
      map((user) => user ? (user.fullName || user.name || user.email) : null)
    );
  }

  // Change the month shown across all pages
  setMonth(month: string) {
    this.finance.setMonth(month);
  }

  logout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
