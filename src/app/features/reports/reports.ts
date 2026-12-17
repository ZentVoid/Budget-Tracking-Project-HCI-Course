import { Component, OnInit } from '@angular/core';
import { Observable, combineLatest, firstValueFrom } from 'rxjs';
import { map } from 'rxjs/operators';
import { BudgetItem, ExpenseItem, FinanceService, GoalItem } from '../../core/services/finance';

export interface VarianceRow {
  category: string;
  budgeted: number;
  actual: number;
  variance: number;
}

export interface ReportViewModel {
  totalIncome: number;
  totalExpenses: number;
  netSavings: number;
  savingsRate: number;
  varianceRows: VarianceRow[];
  categories: string[];
  budgetedData: number[];
  actualData: number[];
  goals: GoalItem[];
}

@Component({
  selector: 'app-reports',
  standalone: false,
  templateUrl: './reports.html',
  styleUrl: './reports.scss',
})
export class Reports implements OnInit {
  reportData$!: Observable<ReportViewModel>;
  varianceColumns = ['category', 'budgeted', 'actual', 'variance', 'status'];

  constructor(private financeService: FinanceService) {}

  ngOnInit(): void {
    this.reportData$ = combineLatest([
      this.financeService.monthIncome$,
      this.financeService.monthExpenses$,
      this.financeService.budgets$,
      this.financeService.goals$,
      this.financeService.month$,
    ]).pipe(
      map(([income, expenses, budgets, goals, month]) => {
        const totalIncome = income.reduce((s, i) => s + Number(i.amount), 0);
        const totalExpenses = expenses.reduce(
          (s, e) => s + this.financeService.getEffectiveExpenseAmount(e, month),
          0
        );
        const netSavings = totalIncome - totalExpenses;
        const savingsRate = totalIncome > 0 ? netSavings / totalIncome : 0;

        const varianceRows: VarianceRow[] = budgets.map((b: BudgetItem) => {
          const actual = expenses
            .filter((e: ExpenseItem) => e.category === b.category)
            .reduce((s, e) => s + this.financeService.getEffectiveExpenseAmount(e, month), 0);
          return {
            category: b.category,
            budgeted: Number(b.limit),
            actual,
            variance: Number(b.limit) - actual,
          };
        });

        return {
          totalIncome,
          totalExpenses,
          netSavings,
          savingsRate,
          varianceRows,
          categories: varianceRows.map((r) => r.category),
          budgetedData: varianceRows.map((r) => r.budgeted),
          actualData: varianceRows.map((r) => r.actual),
          goals,
        };
      })
    );
  }

  // Download the selected month's income and expenses as CSV
  async exportCsv(): Promise<void> {
    const [income, expenses] = await firstValueFrom(
      combineLatest([this.financeService.monthIncome$, this.financeService.monthExpenses$])
    );
    const cell = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Type', 'Date', 'Title', 'Category', 'Amount'],
      ...income.map((i) => ['Income', i.date, i.source, '', i.amount]),
      ...expenses.map((e) => ['Expense', e.date, e.title, e.category, e.amount]),
    ];
    const csv = rows.map((r) => r.map(cell).join(',')).join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = `BudgetWise_${this.financeService.month || 'all'}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  private escapeHtml(value: unknown): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async printReport(): Promise<void> {
    const [budgets, expenses, income, goals] = await firstValueFrom(
      combineLatest([
        this.financeService.budgets$,
        this.financeService.monthExpenses$,
        this.financeService.monthIncome$,
        this.financeService.goals$,
      ])
    );

    const month = this.financeService.month;
    const totalIncome = income.reduce((sum, i) => sum + Number(i.amount), 0);
    const totalExpenses = expenses.reduce(
      (sum, e) => sum + this.financeService.getEffectiveExpenseAmount(e, month),
      0
    );
    const netSavings = totalIncome - totalExpenses;
    const savingsRatePct = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;
    const today = new Date().toISOString().split('T')[0];

    const budgetRows = budgets.length
      ? budgets
          .map((b) => {
            const limit = Number(b.limit);
            const spent = expenses
              .filter((e) => e.category === b.category)
              .reduce((sum, e) => sum + this.financeService.getEffectiveExpenseAmount(e, month), 0);
            const variance = limit - spent;
            const pct = limit > 0 ? (spent / limit) * 100 : 0;
            const status = pct >= 100 ? 'Over Budget' : pct >= 80 ? 'Near Limit' : 'On Track';
            const statusColor = pct >= 100 ? '#c62828' : pct >= 80 ? '#ef6c00' : '#2e7d32';
            return `<tr>
              <td>${this.escapeHtml(b.category)}</td>
              <td>$${limit.toFixed(2)}</td>
              <td>$${spent.toFixed(2)}</td>
              <td>$${variance.toFixed(2)}</td>
              <td style="color: ${statusColor}; font-weight: bold;">${status}</td>
            </tr>`;
          })
          .join('')
      : '<tr><td colspan="5">No budgets recorded.</td></tr>';

    const expenseRows = expenses.length
      ? expenses
          .map(
            (e) => `<tr>
              <td>${this.escapeHtml(e.date)}</td>
              <td>${this.escapeHtml(e.title)}</td>
              <td>${this.escapeHtml(e.category)}</td>
              <td>${e.recurring ? this.escapeHtml(e.frequency || 'Yes') : 'No'}</td>
              <td>$${Number(e.amount).toFixed(2)}</td>
            </tr>`
          )
          .join('')
      : '<tr><td colspan="5">No expenses recorded.</td></tr>';

    const incomeRows = income.length
      ? income
          .map(
            (i) => `<tr>
              <td>${this.escapeHtml(i.date)}</td>
              <td>${this.escapeHtml(i.source)}</td>
              <td>${this.escapeHtml(i.notes || '-')}</td>
              <td>$${Number(i.amount).toFixed(2)}</td>
            </tr>`
          )
          .join('')
      : '<tr><td colspan="4">No income recorded.</td></tr>';

    const goalRows = goals.length
      ? goals
          .map((g) => {
            const saved = Number(g.savedAmount);
            const target = Number(g.targetAmount);
            const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
            return `<tr>
              <td>${this.escapeHtml(g.title)}</td>
              <td>$${saved.toFixed(2)}</td>
              <td>$${target.toFixed(2)}</td>
              <td>${pct}%</td>
              <td>${this.escapeHtml(g.targetDate)}</td>
            </tr>`;
          })
          .join('')
      : '<tr><td colspan="5">No savings goals recorded.</td></tr>';

    const reportHtml = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>BudgetWise_Report_${today}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #222; margin: 24px; }
          .header { background: #1976d2; color: #fff; padding: 16px 20px; border-radius: 6px; margin-bottom: 20px; }
          .header h1 { margin: 0 0 4px 0; font-size: 20px; }
          .header p { margin: 0; font-size: 12px; opacity: 0.9; }
          .summary { display: flex; gap: 12px; margin-bottom: 22px; }
          .card { flex: 1; border: 1px solid #ddd; border-radius: 6px; padding: 12px; background: #f9fafb; }
          .card span { display: block; font-size: 11px; color: #666; text-transform: uppercase; margin-bottom: 4px; }
          .card strong { font-size: 16px; color: #111; }
          h2 { font-size: 14px; margin: 18px 0 8px 0; color: #1976d2; border-bottom: 1px solid #e0e0e0; padding-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 14px; }
          th, td { border: 1px solid #ddd; padding: 7px 9px; text-align: left; }
          th { background: #f1f5f9; font-weight: bold; }
          tr:nth-child(even) { background: #fafafa; }
          @media print {
            body { margin: 10mm; }
            .header, th, .card { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>BudgetWise Financial Report</h1>
          <p>Generated on ${today} • Period: ${month || 'All time'}</p>
        </div>

        <div class="summary">
          <div class="card"><span>Total Income</span><strong>$${totalIncome.toFixed(2)}</strong></div>
          <div class="card"><span>Total Expenses</span><strong>$${totalExpenses.toFixed(2)}</strong></div>
          <div class="card"><span>Net Balance</span><strong>$${netSavings.toFixed(2)}</strong></div>
          <div class="card"><span>Savings Rate</span><strong>${savingsRatePct}%</strong></div>
        </div>

        <h2>Monthly Budgets vs. Actual Spending</h2>
        <table>
          <thead><tr><th>Category</th><th>Budgeted</th><th>Actual</th><th>Variance</th><th>Status</th></tr></thead>
          <tbody>${budgetRows}</tbody>
        </table>

        <h2>Expense Transactions</h2>
        <table>
          <thead><tr><th>Date</th><th>Title</th><th>Category</th><th>Recurring</th><th>Amount</th></tr></thead>
          <tbody>${expenseRows}</tbody>
        </table>

        <h2>Income Sources</h2>
        <table>
          <thead><tr><th>Date</th><th>Source</th><th>Notes</th><th>Amount</th></tr></thead>
          <tbody>${incomeRows}</tbody>
        </table>

        <h2>Savings Goals</h2>
        <table>
          <thead><tr><th>Goal</th><th>Saved</th><th>Target</th><th>Progress</th><th>Target Date</th></tr></thead>
          <tbody>${goalRows}</tbody>
        </table>
      </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) return;

    doc.open();
    doc.write(reportHtml);
    doc.close();

    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => document.body.removeChild(iframe), 1000);
  }
}
