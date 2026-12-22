import { CheckCircle2 } from 'lucide-react';

export function Toast({ message }) {
  if (!message) return null;
  return (
    <div role="status" aria-live="polite" className="no-print fixed bottom-5 right-5 z-50 bg-white text-emerald-950 border-2 border-emerald-600 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium max-w-md">
      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
