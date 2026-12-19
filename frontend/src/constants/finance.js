export const EXPENSE_CATEGORIES = [
  'Food',
  'Travel',
  'Shopping',
  'Education',
  'Healthcare',
  'Bills',
  'Entertainment',
  'Others',
];

export const INCOME_SOURCES = ['Salary', 'Business', 'Freelancing', 'Other'];

export const SUPPORTED_CURRENCIES = [
  { code: 'INR', label: 'INR (₹) — Indian Rupee' },
  { code: 'USD', label: 'USD ($) — US Dollar' },
  { code: 'EUR', label: 'EUR (€) — Euro' },
  { code: 'GBP', label: 'GBP (£) — British Pound' },
];

export const CATEGORY_COLORS = {
  Food: '#f97316',
  Travel: '#0ea5e9',
  Shopping: '#a855f7',
  Education: '#4f46e5',
  Healthcare: '#10b981',
  Bills: '#ef4444',
  Entertainment: '#ec4899',
  Others: '#64748b',
};

export const CATEGORY_BADGE_STYLES = {
  Food: 'bg-orange-50 text-orange-700 border-orange-200',
  Travel: 'bg-sky-50 text-sky-700 border-sky-200',
  Shopping: 'bg-purple-50 text-purple-700 border-purple-200',
  Education: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Healthcare: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Bills: 'bg-rose-50 text-rose-700 border-rose-200',
  Entertainment: 'bg-pink-50 text-pink-700 border-pink-200',
  Others: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const SOURCE_BADGE_STYLES = {
  Salary: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Business: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Freelancing: 'bg-teal-50 text-teal-700 border-teal-200',
  Other: 'bg-slate-100 text-slate-700 border-slate-200',
};

export const MONTH_OPTIONS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];
