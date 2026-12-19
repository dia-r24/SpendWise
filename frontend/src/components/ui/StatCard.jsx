const TONE_STYLES = {
  teal: {
    bg: 'bg-teal-50',
    text: 'text-teal-700',
    ring: 'ring-teal-100',
  },
  emerald: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    ring: 'ring-emerald-100',
  },
  rose: {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    ring: 'ring-rose-100',
  },
  indigo: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    ring: 'ring-indigo-100',
  },
  amber: {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    ring: 'ring-amber-100',
  },
  slate: {
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    ring: 'ring-slate-200',
  },
};

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'teal', valueClassName = 'text-slate-900' }) {
  const style = TONE_STYLES[tone] || TONE_STYLES.teal;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card transition-shadow hover:shadow-elevated">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className={`mt-2 text-2xl font-bold tracking-tight tabular-nums truncate ${valueClassName}`}>
            {value}
          </p>
        </div>
        {Icon ? (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${style.bg} ${style.text} ${style.ring}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        ) : null}
      </div>
      {subtitle ? <p className="mt-3 text-xs font-medium text-slate-500">{subtitle}</p> : null}
    </div>
  );
}
