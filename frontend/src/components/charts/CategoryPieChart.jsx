import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CATEGORY_COLORS } from '../../constants/finance';
import { formatCurrency } from '../../utils/format';

function CustomTooltip({ active, payload, currency }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-elevated text-xs">
      <p className="font-semibold text-slate-900">{item.category || item.source}</p>
      <p className="mt-1 tabular-nums text-slate-700 font-medium">
        {formatCurrency(item.amount, currency)} ({item.percentage}%)
      </p>
    </div>
  );
}

const FALLBACK_COLORS = ['#0d9488', '#4f46e5', '#f59e0b', '#0ea5e9', '#ec4899', '#64748b'];

export default function CategoryPieChart({ data = [], currency = 'INR', height = 270, labelKey = 'category' }) {
  if (!data.length) {
    return (
      <div className="flex items-center justify-center text-sm text-slate-400" style={{ height }}>
        No category spending recorded for this period.
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <div className="w-full sm:w-56 shrink-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amount"
              nameKey={labelKey}
              cx="50%"
              cy="50%"
              innerRadius={58}
              outerRadius={92}
              paddingAngle={2}
              strokeWidth={2}
              stroke="#ffffff"
            >
              {data.map((entry, idx) => (
                <Cell
                  key={entry[labelKey]}
                  fill={CATEGORY_COLORS[entry[labelKey]] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip currency={currency} />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="w-full flex-1 space-y-2 max-h-60 overflow-y-auto pr-1">
        {data.map((item, idx) => {
          const color = CATEGORY_COLORS[item[labelKey]] || FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
          return (
            <li key={item[labelKey]} className="flex items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2 min-w-0">
                <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <span className="truncate font-medium text-slate-700">{item[labelKey]}</span>
              </div>
              <div className="text-right shrink-0">
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatCurrency(item.amount, currency)}
                </span>
                <span className="ml-2 text-xs text-slate-400 tabular-nums">{item.percentage}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
