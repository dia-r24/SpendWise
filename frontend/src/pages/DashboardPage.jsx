import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  Plus,
  Receipt,
  RefreshCw,
  Scale,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { getDashboardApi } from '../api/analytics';
import { createExpenseApi } from '../api/expenses';
import { createIncomeApi } from '../api/income';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import IncomeExpenseChart from '../components/charts/IncomeExpenseChart';
import SpendingTrendChart from '../components/charts/SpendingTrendChart';
import ExpenseModal from '../components/forms/ExpenseModal';
import IncomeModal from '../components/forms/IncomeModal';
import Badge from '../components/ui/Badge';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import StatCard from '../components/ui/StatCard';
import {
  CATEGORY_BADGE_STYLES,
  MONTH_OPTIONS,
  SOURCE_BADGE_STYLES,
} from '../constants/finance';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errors';
import { formatCurrency, formatDate, getYearOptions } from '../utils/format';

export default function DashboardPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const { currency } = useAuth();
  const toast = useToast();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getDashboardApi({ month, year });
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickExpense = async (payload) => {
    setSaving(true);
    try {
      await createExpenseApi(payload);
      toast.success('Expense added successfully.');
      setExpenseModalOpen(false);
      await loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add expense.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickIncome = async (payload) => {
    setSaving(true);
    try {
      await createIncomeApi(payload);
      toast.success('Income recorded successfully.');
      setIncomeModalOpen(false);
      await loadDashboard();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not add income.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-24 flex justify-center">
        <Spinner size="lg" label="Loading dashboard..." />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-card">
        <p className="text-sm font-medium text-rose-700">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      </div>
    );
  }

  const cards = data?.cards || {};
  const warnings = data?.budget_warnings || [];
  const budgetSubtitle =
    cards.budget_source === 'overall'
      ? `Overall budget for ${data?.period?.label}`
      : cards.budget_source === 'category_sum'
        ? `Sum of category budgets for ${data?.period?.label}`
        : `No budget set for ${data?.period?.label}`;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Controls & quick actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {MONTH_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Select year"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {getYearOptions().map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIncomeModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
          >
            <Plus className="h-4 w-4" />
            Add income
          </button>
          <button
            type="button"
            onClick={() => setExpenseModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            <Plus className="h-4 w-4" />
            Add expense
          </button>
        </div>
      </div>

      {/* Budget warnings banner */}
      {warnings.length > 0 ? (
        <div className="space-y-2">
          {warnings.map((w) => (
            <div
              key={w.budget_id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm ${
                w.status === 'exceeded'
                  ? 'border-rose-200 bg-rose-50 text-rose-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <div className="flex items-center gap-2.5 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{w.message}</span>
              </div>
              <Link
                to="/budgets"
                className="text-xs font-semibold underline underline-offset-2 hover:opacity-80"
              >
                Manage budgets
              </Link>
            </div>
          ))}
        </div>
      ) : null}

      {/* Summary Cards (6 required metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title="Total Income"
          value={formatCurrency(cards.total_income, currency)}
          subtitle={`This month: ${formatCurrency(cards.monthly_income, currency)}`}
          icon={TrendingUp}
          tone="emerald"
          valueClassName="text-emerald-700"
        />
        <StatCard
          title="Total Expenses"
          value={formatCurrency(cards.total_expenses, currency)}
          subtitle={`This month: ${formatCurrency(cards.monthly_expenses, currency)}`}
          icon={TrendingDown}
          tone="rose"
          valueClassName="text-rose-700"
        />
        <StatCard
          title="Current Balance"
          value={formatCurrency(cards.current_balance, currency)}
          subtitle="All-time income minus expenses"
          icon={Wallet}
          tone={cards.current_balance >= 0 ? 'teal' : 'rose'}
          valueClassName={cards.current_balance >= 0 ? 'text-slate-900' : 'text-rose-700'}
        />
        <StatCard
          title="Monthly Budget"
          value={formatCurrency(cards.monthly_budget, currency)}
          subtitle={budgetSubtitle}
          icon={PiggyBank}
          tone="indigo"
        />
        <StatCard
          title="Remaining Budget"
          value={formatCurrency(cards.remaining_budget, currency)}
          subtitle={
            cards.monthly_budget > 0
              ? cards.remaining_budget < 0
                ? 'Over budget for this period'
                : 'Available to spend this month'
              : 'Create a budget to track remaining funds'
          }
          icon={Scale}
          tone={cards.remaining_budget < 0 ? 'rose' : 'amber'}
          valueClassName={cards.remaining_budget < 0 ? 'text-rose-700' : 'text-slate-900'}
        />
        <StatCard
          title="Total Savings"
          value={formatCurrency(cards.total_savings, currency)}
          subtitle={`Monthly savings: ${formatCurrency(cards.monthly_savings, currency)} (${cards.savings_rate ?? 0}%)`}
          icon={PiggyBank}
          tone="emerald"
          valueClassName={cards.total_savings >= 0 ? 'text-teal-700' : 'text-rose-700'}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <section className="xl:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Income vs. Expenses</h2>
            <p className="text-xs text-slate-500 mt-0.5">Last 6 months ending {data?.period?.label}</p>
          </div>
          <IncomeExpenseChart data={data?.monthly_income_vs_expense || []} currency={currency} />
        </section>

        <section className="xl:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Expenses by Category</h2>
            <p className="text-xs text-slate-500 mt-0.5">Breakdown for {data?.period?.label}</p>
          </div>
          <CategoryPieChart data={data?.category_breakdown || []} currency={currency} />
        </section>
      </div>

      {/* Charts Row 2 + Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6">
        <section className="xl:col-span-2 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Monthly Spending Trend</h2>
            <p className="text-xs text-slate-500 mt-0.5">Expense trajectory over the last 6 months</p>
          </div>
          <SpendingTrendChart data={data?.spending_trend || []} currency={currency} />
        </section>

        <section className="xl:col-span-3 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Transactions</h2>
              <p className="text-xs text-slate-500 mt-0.5">Latest expenses and income entries</p>
            </div>
            <Link
              to="/expenses"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 whitespace-nowrap"
            >
              View all &rarr;
            </Link>
          </div>

          {!data?.recent_transactions?.length ? (
            <EmptyState
              icon={Receipt}
              title="No transactions yet"
              description="Add your first income or expense entry to see activity here."
              action={
                <button
                  type="button"
                  onClick={() => setExpenseModalOpen(true)}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Add expense
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recent_transactions.map((tx) => {
                const isIncome = tx.type === 'income';
                const badgeClass = isIncome
                  ? SOURCE_BADGE_STYLES[tx.category] || SOURCE_BADGE_STYLES.Other
                  : CATEGORY_BADGE_STYLES[tx.category] || CATEGORY_BADGE_STYLES.Others;
                return (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                        }`}
                      >
                        {isIncome ? (
                          <ArrowDownLeft className="h-4 w-4" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {tx.description}
                        </p>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span>{formatDate(tx.date)}</span>
                          <Badge className={badgeClass}>{tx.category}</Badge>
                        </div>
                      </div>
                    </div>
                    <p
                      className={`shrink-0 text-sm font-bold tabular-nums ${
                        isIncome ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <ExpenseModal
        isOpen={expenseModalOpen}
        onClose={() => setExpenseModalOpen(false)}
        onSubmit={handleQuickExpense}
        saving={saving}
      />
      <IncomeModal
        isOpen={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        onSubmit={handleQuickIncome}
        saving={saving}
      />
    </div>
  );
}
