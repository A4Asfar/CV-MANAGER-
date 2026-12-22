import { useEscape } from '../lib/useEditor.js';
import React from 'react';
import { CheckCircle2, AlertTriangle, X } from 'lucide-react';

// Checklist of blank fields for the active CV; shown before export or on demand.
export function CompletenessPanel({ missing, onClose, onContinue, continueLabel }) {
  useEscape(onClose);
  return (
    <div className="no-print fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-label="Completeness check" className="bg-white rounded-xl w-full max-w-md max-h-[80vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2">
            {missing.length ? <AlertTriangle className="w-4 h-4 text-amber-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            {missing.length ? `${missing.length} field${missing.length > 1 ? 's' : ''} still blank` : 'All fields are filled'}
          </h3>
          <button aria-label="Close" onClick={onClose} className="cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        {missing.length > 0 && <ul className="text-sm text-slate-700 list-disc pl-5 space-y-0.5">{missing.map((m) => <li key={m}>{m}</li>)}</ul>}
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="text-xs font-semibold px-3 py-1.5 rounded-md border border-slate-300 cursor-pointer">{onContinue ? 'Go back and fill' : 'Close'}</button>
          {onContinue && <button onClick={onContinue} className="text-xs font-semibold px-3 py-1.5 rounded-md bg-emerald-700 text-white cursor-pointer">{continueLabel || 'Continue anyway'}</button>}
        </div>
      </div>
    </div>
  );
}
