import { useEffect, useState } from 'react';
import { EXPENSE_CATEGORIES, MONTH_OPTIONS } from '../../constants/finance';
import { getYearOptions } from '../../utils/format';
import Modal from '../ui/Modal';

export default function BudgetModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
  defaultMonth,
  defaultYear,
  saving = false,
}) {
  const isEditing = Boolean(initialData);
  const now = new Date();
  const [form, setForm] = useState({
    category: 'overall',
    amount: '',
    month: defaultMonth || now.getMonth() + 1,
    year: defaultYear || now.getFullYear(),
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setForm({
        category: initialData ? initialData.category || 'overall' : 'overall',
        amount: initialData ? String(initialData.amount) : '',
        month: initialData?.month || defaultMonth || now.getMonth() + 1,
        year: initialData?.year || defaultYear || now.getFullYear(),
      });
    }
  }, [isOpen, initialData, defaultMonth, defaultYear]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(form.amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Budget amount must be greater than zero.');
      return;
    }
    setError('');
    onSubmit({
      month: Number(form.month),
      year: Number(form.year),
      category: form.category === 'overall' ? null : form.category,
      amount: num,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={saving ? () => {} : onClose}
      title={isEditing ? 'Edit budget' : 'Create budget'}
      subtitle="Set an overall monthly budget or a limit for a specific category."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div>
          <label htmlFor="bud-category" className="block text-sm font-medium text-slate-700 mb-1.5">
            Budget scope
          </label>
          <select
            id="bud-category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            <option value="overall">Overall Monthly Budget (All categories)</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bud-month" className="block text-sm font-medium text-slate-700 mb-1.5">
              Month
            </label>
            <select
              id="bud-month"
              value={form.month}
              onChange={(e) => setForm((f) => ({ ...f, month: Number(e.target.value) }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {MONTH_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="bud-year" className="block text-sm font-medium text-slate-700 mb-1.5">
              Year
            </label>
            <select
              id="bud-year"
              value={form.year}
              onChange={(e) => setForm((f) => ({ ...f, year: Number(e.target.value) }))}
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {getYearOptions().map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="bud-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
            Budget limit
          </label>
          <input
            id="bud-amount"
            type="number"
            step="0.01"
            min="0.01"
            required
            value={form.amount}
            onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
            placeholder="e.g., 25000"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
          <p className="mt-1.5 text-xs text-slate-500">
            Alerts trigger automatically at 80% (warning) and 100% (exceeded) utilization.
          </p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Create budget'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
