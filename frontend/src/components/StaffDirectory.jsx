import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, UserX, FilePlus2, FolderSearch } from 'lucide-react';
import { api } from '../lib/api.js';

const field = 'text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20';
const small = 'text-xs font-semibold rounded-md px-2.5 py-1 border cursor-pointer inline-flex items-center gap-1';
const EMPTY = { name: '', designation: '', pec: '', office: '' };

function StaffForm({ initial = EMPTY, onSave, onCancel, saveLabel }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await onSave(f); } catch (x) { setErr(x.message); } };
  return (
    <form onSubmit={submit} className="grid sm:grid-cols-5 gap-2 items-start">
      <input aria-label="Staff name" required className={`${field} sm:col-span-1`} placeholder="Full name *" value={f.name} onChange={set('name')} />
      <input aria-label="Designation" className={field} placeholder="Designation" value={f.designation} onChange={set('designation')} />
      <input aria-label="PEC registration" className={field} placeholder="PEC no." value={f.pec} onChange={set('pec')} />
      <input aria-label="Office" className={field} placeholder="Office" value={f.office} onChange={set('office')} />
      <div className="flex gap-1.5"><button className={`${small} bg-emerald-700 border-emerald-700 text-white`}>{saveLabel}</button>
        {onCancel && <button type="button" onClick={onCancel} className={`${small} border-slate-300`}>Cancel</button>}</div>
      {err && <div role="alert" className="sm:col-span-5 text-xs text-red-700">{err}</div>}
    </form>
  );
}

// Staff directory: who we have CVs for. "New CV" starts a CV pre-filled with the person's details and linked to them.
export function StaffDirectory({ canEdit, refreshKey, onNewCv, onViewCvs, onChanged }) {
  const [staff, setStaff] = useState(null);
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [n, setN] = useState(0);
  useEffect(() => { api('/staff').then((r) => setStaff(r.staff)).catch((e) => setErr(e.message)); }, [n, refreshKey]);
  const done = () => { setAdding(false); setEditing(null); setN((x) => x + 1); onChanged?.(); };
  const shown = (staff ?? []).filter((s) => !q.trim() || `${s.name} ${s.designation} ${s.pec} ${s.office}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">Staff directory</h2>
        <div className="flex items-center gap-2">
          <div className="relative"><Search className="w-3.5 h-3.5 absolute left-2 top-2 text-slate-400" />
            <input className={`${field} pl-7 w-48`} placeholder="Search staff" aria-label="Search staff" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {canEdit && <button onClick={() => setAdding(true)} className={`${small} bg-emerald-700 border-emerald-700 text-white`}><Plus className="w-3.5 h-3.5" />Add staff</button>}
        </div>
      </div>
      {err && <div role="alert" className="text-xs text-red-700">{err}</div>}
      {adding && <StaffForm saveLabel="Add" onCancel={() => setAdding(false)} onSave={(f) => api('/staff', { method: 'POST', body: f }).then(done)} />}
      {staff?.length === 0 && !adding && <p className="text-xs italic text-slate-500">No staff yet.{canEdit ? ' Use "Add staff" to create the first entry.' : ''}</p>}
      {staff && staff.length > 0 && shown.length === 0 && <p className="text-xs italic text-slate-500">No staff match your search.</p>}
      <div className="grid md:grid-cols-2 gap-3">
        {shown.map((s) => (
          <div key={s.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-2">
            {editing === s.id ? (
              <StaffForm initial={s} saveLabel="Save" onCancel={() => setEditing(null)} onSave={(f) => api(`/staff/${s.id}`, { method: 'PATCH', body: f }).then(done)} />
            ) : (<>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="font-semibold text-sm text-slate-900 truncate">{s.name}</div>
                  <div className="text-slate-600">{s.designation || 'No designation'}{s.office && ` · ${s.office}`}</div>
                  <div className="text-slate-500">{s.pec ? `PEC: ${s.pec}` : 'PEC: not entered'}</div></div>
                <span className="text-[11px] bg-slate-100 text-slate-700 rounded-full px-2 py-0.5 shrink-0">{s.cv_count} CV{s.cv_count === 1 ? '' : 's'}</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {canEdit && <button onClick={() => onNewCv(s)} className={`${small} bg-emerald-700 border-emerald-700 text-white`}><FilePlus2 className="w-3.5 h-3.5" />New CV</button>}
                <button onClick={() => onViewCvs(s.id)} disabled={!s.cv_count} className={`${small} border-slate-300 disabled:opacity-40`}><FolderSearch className="w-3.5 h-3.5" />View CVs</button>
                {canEdit && <button onClick={() => setEditing(s.id)} className={`${small} border-slate-300`}><Pencil className="w-3.5 h-3.5" />Edit</button>}
                {canEdit && <button onClick={() => confirm(`Remove ${s.name} from the directory? Their CVs are kept.`) && api(`/staff/${s.id}`, { method: 'PATCH', body: { active: false } }).then(done).catch((e) => setErr(e.message))} className={`${small} border-red-300 text-red-700`}><UserX className="w-3.5 h-3.5" />Remove</button>}
              </div>
            </>)}
          </div>))}
      </div>
    </section>
  );
}
