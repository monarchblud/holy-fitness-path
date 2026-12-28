import { Sparkles, X } from 'lucide-react';
import type { ToastMessage } from '../hooks/useAppState';

interface ToastRegionProps {
  toasts: ToastMessage[];
  liveAnnouncement: string;
  onDismiss: (id: string) => void;
}

export function ToastRegion({ toasts, liveAnnouncement, onDismiss }: ToastRegionProps) {
  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
      {toasts.length > 0 ? (
        <div className="toast-region" aria-label="Notifications">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`toast ${toast.rankUp ? 'dp-rank-toast' : ''}`}
              role="status"
            >
              <span className="row" style={{ gap: '0.45rem' }}>
                {toast.rankUp ? (
                  <Sparkles size={16} aria-hidden="true" style={{ color: 'var(--gold)', flexShrink: 0 }} />
                ) : null}
                <span>{toast.text}</span>
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss message"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );
}
