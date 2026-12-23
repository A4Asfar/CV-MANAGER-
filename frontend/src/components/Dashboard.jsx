import { useEffect, useState } from 'react';
import { FileText, AlertTriangle, Users, Layers } from 'lucide-react';
import { api } from '../lib/api.js';

import { TEMPLATE_LABELS as NAMES, STATUS_META } from '../data/catalog.js';
import { StatusBadge } from './CvMeta.jsx';

const Stat = ({ icon: Icon, label, value, tone = 'text-emerald-700' }) => (
  <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center gap-3">
    <div className={`w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center ${tone}`}><Icon className="w-5 h-5" /></div>
    <div><div className="text-2xl font-semibold text-slate-900 leading-none">{value}</div><div className="text-xs text-slate-500 mt-1">{label}</div></div>
  </div>
);

export function Dashboard({ refreshKey, onOpen }) {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/stats').then(setS).catch((e) => setErr(e.message)); }, [refreshKey]);
  const open = (id) => api(`/cvs/${id}`).then((x) => onOpen(x.cv));
  if (err) return <main className="p-6 text-sm text-red-700">{err}</main>;
  if (!s) return <main className="p-6 text-sm text-slate-500" role="status">Loading…</main>;
  const max = Math.max(1, ...Object.values(s.byTemplate));
  return (
    <main className="flex-1 overflow-y-auto p-3 sm:p-6 max-w-6xl mx-auto w-full space-y-6">
      <h2 className="text-lg font-semibold text-slate-900">Dashboard</h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat icon={FileText} label="CVs in library" value={s.total} />
        <Stat icon={AlertTriangle} label="With blank fields" value={s.incompleteCount} tone="text-amber-600" />
        <Stat icon={Layers} label="Templates in use" value={Object.keys(s.byTemplate).length} />
        <Stat icon={Users} label="Active users" value={s.users} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4 items-start">
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">CVs by template</h3>
          {Object.keys(s.byTemplate).length === 0 && <p className="text-xs text-slate-500 italic">No CVs saved yet.</p>}
          {Object.entries(s.byTemplate).map(([id, n]) => (
            <div key={id} className="text-xs"><div className="flex justify-between text-slate-700 mb-1"><span>{NAMES[id] || id}</span><span>{n}</span></div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-emerald-600" style={{ width: `${(n / max) * 100}%` }} /></div></div>))}
        </section>
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">By status</h3>
          {Object.keys(STATUS_META).map((id) => <div key={id} className="flex justify-between items-center text-xs"><StatusBadge status={id} /><span className="text-slate-700">{s.byStatus[id] || 0}</span></div>)}
          <h3 className="text-sm font-semibold text-slate-900 pt-3">Recently updated</h3>
          {s.recent.length === 0 && <p className="text-xs text-slate-500 italic">Nothing yet.</p>}
          {s.recent.map((r) => (
            <button key={r.id} onClick={() => open(r.id)} className="w-full text-left text-xs rounded-md px-2 py-1.5 hover:bg-slate-50 cursor-pointer">
              <div className="font-medium text-slate-900 truncate">{r.name}</div><div className="text-slate-500">{r.updated_by} · {r.updated_at}</div></button>))}
        </section>
        <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-semibold text-slate-900">Needs attention</h3>
          {s.incomplete.length === 0 && <p className="text-xs text-slate-500 italic">Every saved CV is complete.</p>}
          {s.incomplete.map((r) => (
            <button key={r.id} onClick={() => open(r.id)} className="w-full text-left text-xs rounded-md px-2 py-1.5 hover:bg-slate-50 cursor-pointer flex justify-between gap-2">
              <span className="font-medium text-slate-900 truncate">{r.name}</span><span className="text-amber-600 shrink-0">{r.missing} blank</span></button>))}
        </section>
      </div>
    </main>
  );
}
