import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  const { type = 'info', title, message, action, duration = 4000 } = toast || {};
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, onClose, duration]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  const isError = toast.type === 'error';
  const isWarning = toast.type === 'warning';

  const badgeClass = isSuccess
    ? 'bg-emerald-900/90 text-white border-emerald-500'
    : isError
    ? 'bg-red-900/90 text-white border-red-500'
    : isWarning
    ? 'bg-amber-900/90 text-white border-amber-500'
    : 'bg-slate-900/90 text-white border-slate-700';

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-md w-full animate-bounce-short">
      <div
        className={`p-4 rounded-2xl shadow-2xl border-2 flex items-start gap-3 backdrop-blur-md ${badgeClass}`}
      >
        <div className="flex-shrink-0 mt-0.5">
          {isSuccess && <CheckCircle2 className="w-6 h-6 text-emerald-400" />}
          {isError && <XCircle className="w-6 h-6 text-red-400" />}
          {isWarning && <AlertTriangle className="w-6 h-6 text-amber-400" />}
          {!isSuccess && !isError && !isWarning && <Info className="w-6 h-6 text-blue-400" />}
        </div>
        <div className="flex-1">
          <p className="font-bold text-sm tracking-wide uppercase opacity-80">
            {toast.title || (isSuccess ? 'Operación Exitosa' : isError ? 'Error' : 'Notificación')}
          </p>
          <p className="text-sm font-medium mt-0.5 leading-snug">{toast.message}</p>
        </div>
        {action && (
          <button
            type="button"
            onClick={() => {
              onClose();
              action.onClick();
            }}
            className="self-center px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-black uppercase tracking-wide hover:bg-slate-200 transition-colors"
          >
            {action.label}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar"
          className="p-1 rounded-lg hover:bg-white/20 transition-colors text-white/70 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
