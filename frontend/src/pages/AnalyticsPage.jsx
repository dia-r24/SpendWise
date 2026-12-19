import { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Download,
  PiggyBank,
  Receipt,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { exportCsvApi, getReportApi } from '../api/analytics';
import CategoryPieChart from '../components/charts/CategoryPieChart';
import IncomeExpenseChart from '../components/charts/IncomeExpenseChart';
import Spinner from '../components/ui/Spinner';
import StatCard from '../components/ui/StatCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../utils/errors';
import { daysAgoISO, formatCurrency, todayISO } from '../utils/format';

export default function AnalyticsPage() {
  const [startDate, setStartDate] = useState(daysAgoISO(90));
  const [endDate, setEndDate] = useState(todayISO());
  const [exportType, setExportType] = useState('all');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const { currency } = useAuth();
  const toast = useToast();

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getReportApi({ start_date: startDate, end_date: endDate });
      setReport(res);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to generate report.'));
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, toast]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const applyPreset = (days) => {
    setEndDate(todayISO());
    setStartDate(daysAgoISO(days));
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const filename = await exportCsvApi({
        start_date: startDate,
        end_date: endDate,
        type: exportType,
      });
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export CSV report.'));
    } finally {
      setExporting(false);
    }
  };

  const summary = report?.summary || {};

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Controls */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-card space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="rep-start" className="block text-xs font-semibold text-slate-500 mb-1">
                Start date
              </label>
              <input
                id="rep-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="rep-end" className="block text-xs font-semibold text-slate-500 mb-1">
                End date
              </label>
              <input
                id="rep-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
              />
            </div>
            <div className="flex items-center gap-1.5 pb-0.5">
              {[
                { label: '30D', days: 30 },
                { label: '90D', days: 90 },
                { label: '6M', days: 180 },
                { label: '1Y', days: 365 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.days)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Export transaction type"
              value={exportType}
              onChange={(e) => setExportType(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
            >
              <option value="all">All Transactions</option>
              <option value="expenses">Expenses Only</option>
              <option value="income">Income Only</option>
            </select>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <Spinner size="lg" label="Generating financial report..." />
        </div>
      ) : (
        <>
          {/* Summary metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              title="Period Income"
              value={formatCurrency(summary.total_income || 0, currency)}
              subtitle={`${summary.income_count || 0} income entries`}
              icon={TrendingUp}
              tone="emerald"
              valueClassName="text-emerald-700"
            />
            <StatCard
              title="Period Expenses"
              value={formatCurrency(summary.total_expenses || 0, currency)}
              subtitle={`${summary.expense_count || 0} expense entries`}
              icon={TrendingDown}
              tone="rose"
              valueClassName="text-rose-700"
            />
            <StatCard
              title="Net Savings"
              value={formatCurrency(summary.net_savings || 0, currency)}
              subtitle={`Savings rate: ${summary.savings_rate ?? 0}%`}
              icon={PiggyBank}
              tone={summary.net_savings >= 0 ? 'teal' : 'rose'}
              valueClassName={summary.net_savings >= 0 ? 'text-teal-700' : 'text-rose-700'}
            />
            <StatCard
              title="Avg. Daily Expense"
              value={formatCurrency(summary.avg_daily_expense || 0, currency)}
              subtitle={`${summary.transaction_count || 0} total transactions`}
              icon={Calendar}
              tone="indigo"
            />
          </div>

          {/* Monthly comparison chart */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
            <h2 className="text-base font-semibold text-slate-900">
              Monthly Income vs. Expenses
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              {report?.start_date} to {report?.end_date}
            </p>
            <IncomeExpenseChart data={report?.monthly_breakdown || []} currency={currency} height={310} />
          </section>

          {/* Breakdown charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
              <h2 className="text-base font-semibold text-slate-900">
                Category-wise Expense Analysis
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Share of total spending by category
              </p>
              <CategoryPieChart
                data={report?.category_breakdown || []}
                currency={currency}
                labelKey="category"
              />
            </section>

            <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-card">
              <h2 className="text-base font-semibold text-slate-900">
                Income Sources Breakdown
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 mb-4">
                Share of total earnings by income source
              </p>
              <CategoryPieChart
                data={report?.income_breakdown || []}
                currency={currency}
                labelKey="source"
              />
            </section>
          </div>

          {/* Monthly summary table */}
          <section className="rounded-2xl border border-slate-200/80 bg-white shadow-card overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 flex items-center gap-2">
              <Receipt className="h-4 w-4 text-slate-500" />
              <h2 className="text-base font-semibold text-slate-900">Monthly Savings Table</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Month</th>
                    <th className="px-5 py-3 text-right">Income</th>
                    <th className="px-5 py-3 text-right">Expenses</th>
                    <th className="px-5 py-3 text-right">Net Savings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(report?.monthly_breakdown || []).map((row) => (
                    <tr key={row.label} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-medium text-slate-900">{row.label}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-emerald-600 font-medium">
                        {formatCurrency(row.income, currency)}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-rose-600 font-medium">
                        {formatCurrency(row.expenses, currency)}
                      </td>
                      <td
                        className={`px-5 py-3 text-right tabular-nums font-bold ${
                          row.savings >= 0 ? 'text-teal-700' : 'text-rose-700'
                        }`}
                      >
                        {formatCurrency(row.savings, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
