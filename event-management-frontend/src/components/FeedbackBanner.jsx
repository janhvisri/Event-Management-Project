import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export default function FeedbackBanner({
  type = 'info',
  message,
  actionLabel,
  onAction,
  onClose,
}) {
  if (!message) return null;

  const styles = {
    error: 'bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]',
    success: 'bg-[#E6FAF0] border-[#BBF7D0] text-[#15803D]',
    info: 'bg-[#EEF0FF] border-[#D5CFF8] text-[#3F2ED8]',
  };

  const Icon =
    type === 'error'
      ? AlertCircle
      : type === 'success'
      ? CheckCircle2
      : Info;

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={`mb-5 p-3.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${styles[type]}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <Icon className="w-4 h-4 shrink-0" />
        <span className="break-words">{message}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="px-2.5 py-1 rounded-lg bg-white/80 hover:bg-white font-semibold text-xs shadow-xs cursor-pointer"
          >
            {actionLabel}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Dismiss notification"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
