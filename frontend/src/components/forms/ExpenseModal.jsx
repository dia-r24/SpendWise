import { useEffect, useState } from 'react';
import { EXPENSE_CATEGORIES } from '../../constants/finance';
import { todayISO } from '../../utils/format';
import Modal from '../ui/Modal';

export default function ExpenseModal({ isOpen, onClose, onSubmit, initialData = null, saving = false }) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState({
    amount: '',
    category: 'Food',
    description: '',
    date: todayISO(),
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setError('');
      setForm({
        amount: initialData ? String(initialData.amount) : '',
        category: initialData?.category || 'Food',
        description: initialData?.description || '',
        date: initialData?.date || todayISO(),
      });
    }
  }, [isOpen, initialData]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(form.amount);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Please enter an amount greater than zero.');
      return;
    }
    if (!form.description.trim()) {
      setError('Please enter a short description.');
      return;
    }
    if (!form.date) {
      setError('Please choose a transaction date.');
      return;
    }
    setError('');
    onSubmit({
      amount: num,
      category: form.category,
      description: form.description.trim(),
      date: form.date,
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={saving ? () => {} : onClose}
      title={isEditing ? 'Edit expense' : 'Add expense'}
      subtitle={isEditing ? 'Update the details for this transaction.' : 'Record a new expense in your tracker.'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="exp-amount" className="block text-sm font-medium text-slate-700 mb-1.5">
              Amount
            </label>
            <input
              id="exp-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0.00"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm tabular-nums focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="exp-date" className="block text-sm font-medium text-slate-700 mb-1.5">
              Date
            </label>
            <input
              id="exp-date"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
        </div>

        <div>
          <label htmlFor="exp-category" className="block text-sm font-medium text-slate-700 mb-1.5">
            Category
          </label>
          <select
            id="exp-category"
            value={form.category}
            onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          >
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="exp-description" className="block text-sm font-medium text-slate-700 mb-1.5">
            Description
          </label>
          <input
            id="exp-description"
            type="text"
            required
            maxLength={255}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="e.g., Weekly groceries, Metro pass, Electricity bill"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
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
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 transition-colors disabled:opacity-60"
          >
            {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Add expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
