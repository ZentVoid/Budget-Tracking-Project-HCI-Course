import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { ReactiveFormsModule } from '@angular/forms';
import { provideHttpClient } from '@angular/common/http';

import { AppRoutingModule } from './app-routing-module';
import { App } from './app';
import { Layout } from './core/layout/layout';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Dashboard } from './features/dashboard/dashboard';
import { Budgets } from './features/budgets/budgets';
import { Expenses } from './features/expenses/expenses';
import { Income } from './features/income/income';
import { Goals } from './features/goals/goals';
import { Reports } from './features/reports/reports';
import { ChartComponent } from './shared/chart/chart';
import { SummaryCard } from './shared/summary-card/summary-card';
import { BudgetStatusPipe } from './shared/pipes/budget-status.pipe';
import { HighlightOverBudgetDirective } from './shared/directives/highlight-over-budget.directive';

import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatDividerModule } from '@angular/material/divider';

@NgModule({
  declarations: [
    App,
    Layout,
    Login,
    Register,
    Dashboard,
    Budgets,
    Expenses,
    Income,
    Goals,
    Reports,
    SummaryCard,
    ChartComponent,
    BudgetStatusPipe,
    HighlightOverBudgetDirective
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    ReactiveFormsModule,
    MatSidenavModule,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatListModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSnackBarModule,
    MatTableModule,
    MatSelectModule,
    MatProgressBarModule,
    MatChipsModule,
    MatSlideToggleModule,
    MatTabsModule,
    MatDividerModule
  ],
  providers: [provideHttpClient()],
  bootstrap: [App]
})
export class AppModule {}
