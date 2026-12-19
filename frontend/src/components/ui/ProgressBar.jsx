export default function ProgressBar({ percentage = 0, status = 'normal', height = 'h-2.5' }) {
  const clamped = Math.max(0, Math.min(Number(percentage) || 0, 100));
  const barColors = {
    normal: 'bg-brand-600',
    warning: 'bg-amber-500',
    exceeded: 'bg-rose-600',
  };

  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${height}`}>
      <div
        className={`${height} rounded-full transition-all duration-500 ease-out ${barColors[status] || barColors.normal}`}
        style={{ width: `${clamped}%` }}
        role="progressbar"
        aria-valuenow={Math.round(Number(percentage) || 0)}
        aria-valuemin={0}
        aria-valuemax={100}
      />
    </div>
  );
}
