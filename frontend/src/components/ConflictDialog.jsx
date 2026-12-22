import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { useEscape } from '../lib/useEditor.js';

// Shown when someone else saved the same CV after you opened it.
export function ConflictDialog({ message, onOverwrite, onCopy, onClose }) {
  useEscape(onClose);
  const b = 'text-xs font-semibold px-3 py-1.5 rounded-md border cursor-pointer';
  return (
    <div className="no-print fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="alertdialog" aria-label="Save conflict" className="bg-white rounded-xl w-full max-w-md p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-600" />This CV was changed by someone else</h3>
        <p className="text-sm text-slate-600">{message} Saving now could erase their changes.</p>
        <ul className="text-xs text-slate-500 list-disc pl-5 space-y-0.5">
          <li><b>Save as copy</b> keeps both versions (recommended).</li>
          <li><b>Overwrite</b> replaces theirs; it stays available under History.</li>
        </ul>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className={`${b} border-slate-300`}>Cancel</button>
          <button onClick={onOverwrite} className={`${b} border-red-300 text-red-700`}>Overwrite</button>
          <button onClick={onCopy} className={`${b} bg-emerald-700 border-emerald-700 text-white`}>Save as copy</button>
        </div>
      </div>
    </div>
  );
}
