import { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { exportCsvApi } from '../api/analytics';
import {
  createIncomeApi,
  deleteIncomeApi,
  getIncomeApi,
  getIncomeSummaryApi,
  updateIncomeApi,
} from '../api/income';
import IncomeModal from '../components/forms/IncomeModal';
import Badge from '../components/ui/Badge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import StatCard from '../components/ui/StatCard';
import { INCOME_SOURCES, MONTH_OPTIONS, SOURCE_BADGE_STYLES } from '../constants/finance';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errors';
import { formatCurrency, formatDate, getMonthLabel, getYearOptions } from '../utils/format';

export default function IncomePage() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(null);
  const [meta, setMeta] = useState({ total: 0, page: 1, pages: 1 });
  const [filters, setFilters] = useState({
    search: '',
    source: 'all',
    sort: 'date_desc',
    page: 1,
  });
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { currency } = useAuth();
  const toast = useToast();

  const loadIncome = useCallback(async () => {
    setLoading(true);
    try {
      const listParams = {
        month: selectedMonth,
        year: selectedYear,
        sort: filters.sort,
        page: filters.page,
        per_page: 15,
      };
      if (filters.search.trim()) listParams.search = filters.search.trim();
      if (filters.source !== 'all') listParams.source = filters.source;

      const [listRes, sumRes] = await Promise.all([
        getIncomeApi(listParams),
        getIncomeSummaryApi({ month: selectedMonth, year: selectedYear }),
      ]);
      setItems(listRes.items);
      setMeta({ total: listRes.total, page: listRes.page, pages: listRes.pages });
      setSummary(sumRes);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load income records.'));
    } finally {
      setLoading(false);
    }
  }, [selectedMonth, selectedYear, filters, toast]);

  useEffect(() => {
    const timer = setTimeout(loadIncome, 180);
    return () => clearTimeout(timer);
  }, [loadIncome]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (editing) {
        await updateIncomeApi(editing.id, payload);
        toast.success('Income updated successfully.');
      } else {
        await createIncomeApi(payload);
        toast.success('Income recorded successfully.');
      }
      setModalOpen(false);
      setEditing(null);
      await loadIncome();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not save income record.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteIncomeApi(deleteTarget.id);
      toast.success('Income record deleted.');
      setDeleteTarget(null);
      await loadIncome();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete income record.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const filename = await exportCsvApi({ type: 'income' });
      toast.success(`Exported ${filename}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not export income CSV.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Period & actions bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select month"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(Number(e.target.value));
              setFilters((f) => ({ ...f, page: 1 }));
            }}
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
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(Number(e.target.value));
              setFilters((f) => ({ ...f, page: 1 }));
            }}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm focus:border-brand-500 focus:outline-none"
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
            onClick={handleExport}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <Plus className="h-4 w-4" />
            Add income
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          title={`Income (${getMonthLabel(selectedMonth, selectedYear)})`}
          value={formatCurrency(summary?.monthly_total || 0, currency)}
          subtitle={`${meta.total} entries in selected month`}
          icon={TrendingUp}
          tone="emerald"
          valueClassName="text-emerald-700"
        />
        <StatCard
          title="All-Time Income"
          value={formatCurrency(summary?.all_time_total || 0, currency)}
          subtitle="Cumulative earnings across all months"
          icon={Wallet}
          tone="teal"
        />
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Monthly Breakdown by Source
          </p>
          {summary?.by_source?.length ? (
            <ul className="mt-3 space-y-2">
              {summary.by_source.map((entry) => (
                <li key={entry.source} className="flex items-center justify-between text-xs">
                  <Badge className={SOURCE_BADGE_STYLES[entry.source] || SOURCE_BADGE_STYLES.Other}>
                    {entry.source}
                  </Badge>
                  <span className="font-semibold tabular-nums text-slate-800">
                    {formatCurrency(entry.amount, currency)} ({entry.percentage}%)
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-slate-400">No income logged for this month yet.</p>
          )}
        </div>
      </div>

      {/* Filter bar + Table */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search income description or source..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <div className="flex items-center gap-2.5">
            <select
              aria-label="Filter by source"
              value={filters.source}
              onChange={(e) => setFilters((f) => ({ ...f, source: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              <option value="all">All Sources</option>
              {INCOME_SOURCES.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort income"
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              <option value="date_desc">Newest first</option>
              <option value="date_asc">Oldest first</option>
              <option value="amount_desc">Highest amount</option>
              <option value="amount_asc">Lowest amount</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center">
            <Spinner label="Loading income..." />
          </div>
        ) : !items.length ? (
          <EmptyState
            icon={TrendingUp}
            title="No income records for this period"
            description="Record salary, business profits, freelancing payouts, or other earnings."
            action={
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Add income
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Source</th>
                    <th className="px-5 py-3">Description</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                        {formatDate(item.date)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <Badge className={SOURCE_BADGE_STYLES[item.source] || SOURCE_BADGE_STYLES.Other}>
                          {item.source}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-900 max-w-xs truncate">
                        {item.description || '—'}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right font-semibold tabular-nums text-emerald-600">
                        +{formatCurrency(item.amount, currency)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(item);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-700"
                            aria-label={`Edit ${item.source} income`}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(item)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${item.source} income`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {meta.pages > 1 ? (
              <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                <span>
                  Page {meta.page} of {meta.pages} ({meta.total} total)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={meta.page <= 1}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={meta.page >= meta.pages}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      <IncomeModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
        initialData={editing}
        saving={saving}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete income record"
        message={`Are you sure you want to delete this ${deleteTarget?.source} entry of ${formatCurrency(deleteTarget?.amount, currency)}?`}
        confirmLabel="Delete income"
      />
    </div>
  );
}
