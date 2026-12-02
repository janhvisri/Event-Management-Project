import React from 'react';
import { AlertTriangle, CheckCircle2, X, Loader2 } from 'lucide-react';

export default function AlertsPopover({
  alerts = [],
  isLoading,
  dismissingId,
  onDismiss,
  onClose,
}) {
  return (
    <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl border border-[#ECEAF6] shadow-xl z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0EEF8] bg-[#FAF9FE]">
        <div>
          <h4 className="text-sm font-bold text-[#1E1B4B]">Capacity Alerts</h4>
          <p className="text-xs text-[#6B6A88]">
            Sessions at full seat capacity
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-lg text-[#6B6A88] hover:bg-[#ECEAF6] cursor-pointer"
          aria-label="Close alerts"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="divide-y divide-[#F3F1FA] max-h-72 overflow-y-auto">
        {isLoading ? (
          <div className="p-6 flex items-center justify-center gap-2 text-xs text-[#6B6A88]">
            <Loader2 className="w-4 h-4 animate-spin text-[#5B45F8]" />
            <span>Loading alerts...</span>
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-6 text-center">
            <CheckCircle2 className="w-8 h-8 text-[#16A34A] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#1E1B4B]">All clear</p>
            <p className="text-xs text-[#6B6A88] mt-0.5">
              No active capacity alerts right now.
            </p>
          </div>
        ) : (
          alerts.map((alert) => {
            const sessionTitle = alert.session?.title || 'Session';
            const capacity = alert.session?.capacity;
            const isBusy = dismissingId === alert._id;
            return (
              <div
                key={alert._id}
                className="p-4 flex items-start gap-3 hover:bg-[#FAF9FE] transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#1E1B4B] truncate">
                    {sessionTitle}
                  </p>
                  <p className="text-xs text-[#6B6A88] truncate">
                    Capacity alert &bull;{' '}
                    <span className="font-semibold text-[#DC2626]">
                      {capacity ? `${capacity} seats reached` : 'At capacity'}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onDismiss(alert._id)}
                  className="text-xs font-semibold text-[#5B45F8] hover:text-[#4330D8] px-2 py-1 rounded-lg hover:bg-[#EEF0FF] transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
                >
                  {isBusy ? 'Dismissing...' : 'Dismiss'}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
