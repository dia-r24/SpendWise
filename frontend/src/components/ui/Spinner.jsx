export default function Spinner({ size = 'md', label = 'Loading...', fullScreen = false }) {
  const sizes = {
    sm: 'h-4 w-4 border-2',
    md: 'h-8 w-8 border-[3px]',
    lg: 'h-11 w-11 border-[3px]',
  };

  const spinner = (
    <div className="flex flex-col items-center justify-center gap-3" role="status">
      <div
        className={`${sizes[size] || sizes.md} animate-spin rounded-full border-slate-200 border-t-brand-600`}
      />
      {label ? <span className="text-sm font-medium text-slate-500">{label}</span> : null}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-[#F6F8FB]">
        {spinner}
      </div>
    );
  }

  return spinner;
}
