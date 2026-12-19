import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  createBudgetApi,
  deleteBudgetApi,
  getBudgetsApi,
  updateBudgetApi,
} from '../api/budgets';
import BudgetModal from '../components/forms/BudgetModal';
import Badge from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import ProgressBar from '../components/ui/ProgressBar';
import Spinner from '../components/ui/Spinner';
import StatCard from '../components/ui/StatCard';
import { CATEGORY_BADGE_STYLES, MONTH_OPTIONS } from '../constants/finance';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errors';
import { formatCurrency, getMonthLabel, getYearOptions } from '../utils/format';

function BudgetStatusBadge({ status }) {
  if (status === 'exceeded') {
    return (
      <Badge className="bg-rose-50 text-rose-700 border-rose-200 gap-1">
        <AlertTriangle className="h-3 w-3" />
        Exceeded (100%+)
      </Badge>
    );
  }
  if (status === 'warning') {
    return (
      <Badge className="bg-amber-50 text-amber-700 border-amber-200 gap-1">
        <AlertTriangle className="h-3 w-3" />
        Warning (80%+)
      </Badge>
    );
  }
  return (
    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1">
      <CheckCircle2 className="h-3 w-3" />
      On track
    </Badge>
  );
}

export default function BudgetsPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { currency } = useAuth();
  const toast = useToast();

  const loadBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getBudgetsApi({ month, year });
      setData(res);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load budgets.'));
    } finally {
      setLoading(false);
    }
  }, [month, year, toast]);

  useEffect(() => {
    loadBudgets();
  }, [loadBudgets]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await updateBudgetApi(editing.id, payload);
        toast.success('Budget updated successfully.');
      } else {
        await createBudgetApi(payload);
        toast.success('Budget created successfully.');
      }
      setModalOpen(false);
      setEditing(null);
      setMonth(payload.month);
      setYear(payload.year);
      await loadBudgets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save budget.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteBudgetApi(deleteTarget.id);
      toast.success('Budget deleted.');
      setDeleteTarget(null);
      await loadBudgets();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete budget.'));
    } finally {
      setDeleting(false);
    }
  };

  const summary = data?.summary || {};
  const overall = data?.overall;
  const categories = data?.categories || [];
  const warnings = data?.warnings || [];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Period & create bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select month"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none"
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
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none"
          >
            {getYearOptions().map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create budget
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <Spinner size="lg" label="Loading budgets..." />
        </div>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              title="Effective Monthly Budget"
              value={formatCurrency(summary.effective_budget || 0, currency)}
              subtitle={
                summary.budget_source === 'overall'
                  ? 'Based on overall monthly budget (no double counting)'
                  : summary.budget_source === 'category_sum'
                    ? 'Sum of category budgets (no overall budget set)'
                    : 'No budget configured yet'
              }
              icon={PiggyBank}
              tone="indigo"
            />
            <StatCard
              title="Total Spent"
              value={formatCurrency(summary.total_spent || 0, currency)}
              subtitle={`Recorded expenses in ${getMonthLabel(month, year)}`}
              icon={AlertTriangle}
              tone={summary.remaining < 0 ? 'rose' : 'slate'}
              valueClassName={summary.remaining < 0 ? 'text-rose-700' : 'text-slate-900'}
            />
            <StatCard
              title="Remaining Budget"
              value={formatCurrency(summary.remaining || 0, currency)}
              subtitle={
                summary.over_allocated
                  ? `Note: category budgets (${formatCurrency(summary.category_budgets_total, currency)}) exceed overall limit`
                  : summary.unallocated_from_overall !== null && summary.unallocated_from_overall !== undefined
                    ? `Unallocated from overall: ${formatCurrency(summary.unallocated_from_overall, currency)}`
                    : 'Remaining across your active budget'
              }
              icon={CheckCircle2}
              tone={summary.remaining < 0 ? 'rose' : 'emerald'}
              valueClassName={summary.remaining < 0 ? 'text-rose-700' : 'text-emerald-700'}
            />
          </div>

          {/* Alerts */}
          {warnings.length > 0 ? (
            <div className="space-y-2">
              {warnings.map((w) => (
                <div
                  key={w.budget_id}
                  role="alert"
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
                    w.status === 'exceeded'
                      ? 'border-rose-200 bg-rose-50 text-rose-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>{w.message}</span>
                </div>
              ))}
            </div>
          ) : null}

          {!overall && !categories.length ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card">
              <EmptyState
                icon={PiggyBank}
                title={`No budgets for ${getMonthLabel(month, year)}`}
                description="Create an overall monthly budget or category-wise limits to monitor your spending progress."
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(null);
                      setModalOpen(true);
                    }}
                    className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Create first budget
                  </button>
                }
              />
            </div>
          ) : (
            <div className="space-y-6">
              {/* Overall monthly budget card */}
              {overall ? (
                <section className="rounded-2xl border border-indigo-200/80 bg-white p-6 shadow-card">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-bold text-slate-900">
                          Overall Monthly Budget
                        </h2>
                        <BudgetStatusBadge status={overall.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Covers all expenses in {getMonthLabel(month, year)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(overall);
                          setModalOpen(true);
                        }}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-indigo-700"
                        aria-label="Edit overall monthly budget"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(overall)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete overall monthly budget"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                      <p className="text-sm text-slate-600">
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatCurrency(overall.spent, currency)}
                        </span>{' '}
                        spent of{' '}
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {formatCurrency(overall.amount, currency)}
                        </span>
                      </p>
                      <p className="text-sm font-bold tabular-nums text-slate-700">
                        {overall.percentage}% used
                      </p>
                    </div>
                    <ProgressBar percentage={overall.progress_bar_percentage} status={overall.status} height="h-3.5" />
                    <p
                      className={`mt-2.5 text-xs font-semibold tabular-nums ${
                        overall.remaining < 0 ? 'text-rose-600' : 'text-emerald-700'
                      }`}
                    >
                      {overall.remaining < 0
                        ? `Exceeded by ${formatCurrency(Math.abs(overall.remaining), currency)}`
                        : `${formatCurrency(overall.remaining, currency)} remaining`}
                    </p>
                  </div>
                </section>
              ) : null}

              {/* Category-wise budget grid */}
              {categories.length ? (
                <section>
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-3">
                    Category Budgets ({categories.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {categories.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card flex flex-col justify-between"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="space-y-1.5">
                            <Badge
                              className={
                                CATEGORY_BADGE_STYLES[item.category] || CATEGORY_BADGE_STYLES.Others
                              }
                            >
                              {item.category}
                            </Badge>
                            <div>
                              <BudgetStatusBadge status={item.status} />
                            </div>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(item);
                                setModalOpen(true);
                              }}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-indigo-700"
                              aria-label={`Edit ${item.category} budget`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Delete ${item.category} budget`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        <div className="mt-5">
                          <div className="flex items-baseline justify-between gap-2 mb-1.5 text-xs">
                            <span className="text-slate-600 tabular-nums">
                              <strong className="text-slate-900">
                                {formatCurrency(item.spent, currency)}
                              </strong>{' '}
                              / {formatCurrency(item.amount, currency)}
                            </span>
                            <span className="font-bold tabular-nums text-slate-700">
                              {item.percentage}%
                            </span>
                          </div>
                          <ProgressBar percentage={item.progress_bar_percentage} status={item.status} />
                          <p
                            className={`mt-2 text-xs font-medium tabular-nums ${
                              item.remaining < 0 ? 'text-rose-600' : 'text-slate-500'
                            }`}
                          >
                            {item.remaining < 0
                              ? `Over budget by ${formatCurrency(Math.abs(item.remaining), currency)}`
                              : `${formatCurrency(item.remaining, currency)} left`}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          )}
        </>
      )}

      <BudgetModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialData={editing}
        defaultMonth={month}
        defaultYear={year}
        saving={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete budget"
        message={`Are you sure you want to delete the ${deleteTarget?.category || 'overall monthly'} budget for ${getMonthLabel(month, year)}?`}
        confirmLabel="Delete budget"
      />
    </div>
  );
}
