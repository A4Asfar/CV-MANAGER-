import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

// Server-side CV library (SQLite). Open loads into the editor; versions are kept on every save.
export function SavedCvs({ canEdit, refreshKey, onOpen }) {
  const [rows, setRows] = useState([]);
  const [err, setErr] = useState('');
  const load = () => api('/cvs').then((r) => setRows(r.cvs)).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [refreshKey]);
  return (
    <div className="bg-white border border-emerald-200 rounded-2xl p-5 space-y-3">
      <h2 className="text-base font-bold text-emerald-950">Saved CV Library (database)</h2>
      {err && <div className="text-xs text-red-700">{err}</div>}
      {rows.length === 0 && <div className="text-xs italic text-emerald-800/80">Nothing saved yet — use "Save to Library" in the editor.</div>}
      {rows.map((r) => (
        <div key={r.id} className="flex items-center justify-between gap-3 border border-emerald-100 rounded-xl px-3 py-2 text-xs">
          <div><div className="font-bold text-emerald-950">{r.name}</div><div className="text-emerald-800/80">{r.template_id} · {r.updated_by} · {r.updated_at}</div></div>
          <div className="flex gap-1.5">
            <button className="font-semibold bg-emerald-700 text-white rounded-lg px-3 py-1 cursor-pointer" onClick={() => api(`/cvs/${r.id}`).then((x) => onOpen(x.cv))}>Open</button>
            {canEdit && <button className="font-semibold border border-red-300 text-red-700 rounded-lg px-3 py-1 cursor-pointer"
              onClick={() => confirm(`Delete "${r.name}"?`) && api(`/cvs/${r.id}`, { method: 'DELETE' }).then(load)}>Delete</button>}
          </div>
        </div>))}
    </div>
  );
}
