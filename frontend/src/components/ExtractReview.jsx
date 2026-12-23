import { CheckCircle2, CircleDashed, FileText } from 'lucide-react';
import { fieldReport } from '../lib/completeness.js';
import { Dialog } from './Dialog.jsx';

// Shown after a CV is read from an uploaded file: what was found, what was not, with one-line fields editable on the spot.
export function ExtractReview({ fileName, templateId, data, onChange, onClose }) {
  const rows = fieldReport(templateId, data);
  const missing = rows.filter((r) => !r.filled).length;
  return (
    <Dialog label="Review extracted details" onClose={onClose} className="bg-white rounded-xl w-full max-w-2xl max-h-[88vh] flex flex-col">
        <div className="p-5 border-b border-slate-200">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2"><FileText className="w-4 h-4 text-emerald-700" />Review what was read from {fileName}</h3>
          <p className="text-sm text-slate-600 mt-1">
            {missing ? `${missing} of ${rows.length} items were not found and are left blank.` : 'Every item was found.'} Check the details below, correct anything, then open the editor.
          </p>
        </div>
        <ul className="overflow-y-auto divide-y divide-slate-100 text-sm">
          {rows.map((r) => (
            <li key={r.key} className={`px-5 py-2 flex items-start gap-3 ${r.filled ? '' : 'bg-amber-50/60'}`}>
              {r.filled ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-1.5 shrink-0" aria-label="found" /> : <CircleDashed className="w-4 h-4 text-amber-600 mt-1.5 shrink-0" aria-label="not found" />}
              <span className="w-44 shrink-0 pt-1 text-slate-700">{r.label}</span>
              {r.scalar
                ? <input aria-label={r.label} value={r.value} onChange={(e) => onChange(r.key, e.target.value)} placeholder="Not found; type it here" className="flex-1 min-w-0 border border-slate-300 rounded px-2 py-1" />
                : <span className="flex-1 pt-1 text-slate-600">{r.filled ? `${r.count ?? 1} item${r.count === 1 ? '' : 's'} found` : 'Not found; add it in the editor'}</span>}
            </li>
          ))}
        </ul>
        <div className="p-4 border-t border-slate-200 flex justify-end">
          <button onClick={onClose} className="text-sm font-semibold px-4 py-2 rounded-md bg-emerald-700 text-white cursor-pointer">Looks good, open the editor</button>
        </div>
    </Dialog>
  );
}
