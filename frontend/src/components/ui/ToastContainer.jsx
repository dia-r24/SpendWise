import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

const STYLES = {
  success: {
    container: 'bg-white border-emerald-200 text-slate-900',
    icon: <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />,
  },
  error: {
    container: 'bg-white border-rose-200 text-slate-900',
    icon: <XCircle className="h-5 w-5 text-rose-600 shrink-0" />,
  },
  warning: {
    container: 'bg-white border-amber-200 text-slate-900',
    icon: <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />,
  },
  info: {
    container: 'bg-white border-sky-200 text-slate-900',
    icon: <Info className="h-5 w-5 text-sky-600 shrink-0" />,
  },
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none"
    >
      {toasts.map((t) => {
        const style = STYLES[t.type] || STYLES.info;
        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto animate-fade-in flex items-start gap-3 rounded-xl border px-4 py-3 shadow-elevated ${style.container}`}
          >
            {style.icon}
            <p className="text-sm font-medium leading-snug flex-1">{t.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-slate-400 hover:text-slate-700 transition-colors p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
