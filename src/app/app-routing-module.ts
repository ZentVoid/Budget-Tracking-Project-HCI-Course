import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { Layout } from './core/layout/layout';
import { Dashboard } from './features/dashboard/dashboard';
import { Budgets } from './features/budgets/budgets';
import { Expenses } from './features/expenses/expenses';
import { Income } from './features/income/income';
import { Goals } from './features/goals/goals';
import { Reports } from './features/reports/reports';
import { AuthGuard } from './core/guards/auth-guard';

const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  {
    path: '',
    component: Layout,
    canActivate: [AuthGuard],
    children: [
      { path: 'dashboard', component: Dashboard },
      { path: 'budgets', component: Budgets },
      { path: 'expenses', component: Expenses },
      { path: 'income', component: Income },
      { path: 'goals', component: Goals },
      { path: 'reports', component: Reports }
    ]
  },
  { path: '**', redirectTo: 'login' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
