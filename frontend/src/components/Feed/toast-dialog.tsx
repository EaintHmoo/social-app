import { X } from 'lucide-react';

export type ToastState = { type: 'success' | 'error'; message: string } | null;

export function ToastDialog({
  toast,
  onDismiss,
}: {
  toast: Exclude<ToastState, null>;
  onDismiss: () => void;
}) {
  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`fixed right-4 top-4 z-[100] flex max-w-sm items-start gap-3 rounded-lg border bg-card p-4 text-sm shadow-lg ${
        toast.type === 'success' ? 'border-primary/40' : 'border-destructive/50'
      }`}
    >
      <span className="flex-1">{toast.message}</span>
      <button
        aria-label="Dismiss notification"
        onClick={onDismiss}
        className="text-muted-foreground hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
