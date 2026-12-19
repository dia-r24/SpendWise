const LOCALE_MAP = {
  INR: 'en-IN',
  USD: 'en-US',
  EUR: 'de-DE',
  GBP: 'en-GB',
};

export function formatCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  const safeNum = Number.isFinite(num) ? num : 0;
  const code = LOCALE_MAP[currency] ? currency : 'INR';
  return new Intl.NumberFormat(LOCALE_MAP[code], {
    style: 'currency',
    currency: code,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeNum);
}

export function formatCompactCurrency(amount, currency = 'INR') {
  const num = Number(amount);
  const safeNum = Number.isFinite(num) ? num : 0;
  const code = LOCALE_MAP[currency] ? currency : 'INR';
  return new Intl.NumberFormat(LOCALE_MAP[code], {
    style: 'currency',
    currency: code,
    notation: Math.abs(safeNum) >= 100000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(safeNum) >= 100000 ? 1 : 0,
  }).format(safeNum);
}

export function formatDate(dateString) {
  if (!dateString) return '—';
  const parts = String(dateString).slice(0, 10).split('-');
  if (parts.length !== 3) return dateString;
  const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dt.getTime())) return dateString;
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysAgoISO(days) {
  const dt = new Date();
  dt.setDate(dt.getDate() - days);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthLabel(month, year) {
  const dt = new Date(year, month - 1, 1);
  return dt.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function getYearOptions(centerYear = new Date().getFullYear()) {
  const years = [];
  for (let y = centerYear - 3; y <= centerYear + 2; y += 1) {
    years.push(y);
  }
  return years;
}
