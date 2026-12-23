import { useEffect, useMemo, useState } from 'react';
import { History, Download, Search, X } from 'lucide-react';
import { useEscape } from '../lib/useEditor.js';
import { api, downloadFile } from '../lib/api.js';

import { TEMPLATE_LABELS as NAMES, STATUS_META } from '../data/catalog.js';
import { StatusBadge, TagChips } from './CvMeta.jsx';
const field = 'text-xs border border-slate-300 rounded-md px-2.5 py-1.5 bg-white text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20';
const small = 'text-xs font-semibold rounded-md px-2.5 py-1 border cursor-pointer disabled:opacity-50';

const changedKeys = (a = {}, b = {}) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));

function VersionHistory({ cv, canEdit, onClose, onRestored }) {
  useEscape(onClose);
  const [versions, setVersions] = useState(null);
  const [current, setCurrent] = useState(null);
  const [diffs, setDiffs] = useState({});
  const [err, setErr] = useState('');
  useEffect(() => {
    Promise.all([api(`/cvs/${cv.id}/versions`), api(`/cvs/${cv.id}`)]).then(([v, c]) => { setVersions(v.versions); setCurrent(c.cv.data); }).catch((e) => setErr(e.message));
  }, [cv.id]);
  const compare = async (v) => { const x = await api(`/cvs/${cv.id}/versions/${v.id}`); setDiffs((d) => ({ ...d, [v.id]: changedKeys(x.data, current) })); };
  const restore = async (v) => {
    if (!confirm('Restore this version? The current content is kept in history as well.')) return;
    try { await api(`/cvs/${cv.id}/versions/${v.id}/restore`, { method: 'POST' }); onRestored(); onClose(); } catch (e) { setErr(e.message); }
  };
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-label="Version history" className="bg-white rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-5 space-y-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between items-center"><h3 className="font-semibold text-slate-900">Version history — {cv.name}</h3><button aria-label="Close" onClick={onClose}><X className="w-4 h-4" /></button></div>
        {err && <div className="text-xs text-red-700">{err}</div>}
        {!versions && !err && <div className="text-xs text-slate-500">Loading…</div>}
        {versions?.map((v, i) => (
          <div key={v.id} className="border border-slate-200 rounded-lg px-3 py-2 text-xs space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div><span className="font-semibold">{i === 0 ? 'Latest' : `Version ${versions.length - i}`}</span> · {v.saved_by} · {v.saved_at}</div>
              <div className="flex gap-1.5">
                {i > 0 && <button className={`${small} border-slate-300`} onClick={() => compare(v)}>Compare with current</button>}
                {i > 0 && canEdit && <button className={`${small} bg-emerald-700 border-emerald-700 text-white`} onClick={() => restore(v)}>Restore</button>}
              </div>
            </div>
            {diffs[v.id] && <div className="text-slate-600">{diffs[v.id].length ? `Differs in: ${diffs[v.id].join(', ')}` : 'Identical to current.'}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

function Trash({ isAdmin, onChanged, refreshKey }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [n, setN] = useState(0);
  useEffect(() => { api('/cvs/trash').then(setData).catch((e) => setErr(e.message)); }, [n, refreshKey]);
  const act = (p) => p.then(() => { setN((x) => x + 1); onChanged?.(); }).catch((e) => setErr(e.message));
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">Deleted CVs stay here for {data?.days ?? 30} days, then are removed for good.</p>
      {err && <div role="alert" className="text-xs text-red-700">{err}</div>}
      {data?.cvs.length === 0 && <div className="text-xs italic text-slate-500">The trash is empty.</div>}
      {data?.cvs.map((r) => (
        <div key={r.id} className="flex items-center justify-between gap-3 border border-slate-200 rounded-lg px-3 py-2 text-xs">
          <span className="min-w-0"><span className="block font-semibold text-slate-900 truncate">{r.name}</span><span className="text-slate-500">Deleted by {r.deleted_by} · {r.deleted_at}</span></span>
          <span className="flex gap-1.5 shrink-0">
            <button className={`${small} bg-emerald-700 border-emerald-700 text-white`} onClick={() => act(api(`/cvs/${r.id}/restore`, { method: 'POST' }))}>Restore</button>
            {isAdmin && <button className={`${small} border-red-300 text-red-700`} onClick={() => confirm(`Permanently delete "${r.name}"? This cannot be undone.`) && act(api(`/cvs/${r.id}/permanent`, { method: 'DELETE' }))}>Delete forever</button>}
          </span>
        </div>))}
    </div>
  );
}

// Server-side CV library (SQLite): search, filter, bulk export, version history.
export function SavedCvs({ canEdit, isAdmin, refreshKey, onOpen, onChanged, staff = '', onStaffChange = () => {} }) {
  const [staffList, setStaffList] = useState([]);
  const [tab, setTab] = useState('library');
  const [notice, setNotice] = useState(null); // { id, name } of the CV just moved to the trash
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [template, setTemplate] = useState('');
  const [status, setStatus] = useState('');
  const [tag, setTag] = useState('');
  const [allTags, setAllTags] = useState([]);
  const [sort, setSort] = useState('updated');
  const [picked, setPicked] = useState(new Set());
  const [history, setHistory] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      const qs = new URLSearchParams({ q, template, status, tag, staff, sort });
      api(`/cvs?${qs}`).then((r) => { setRows(r.cvs); setErr(''); }).catch((e) => setErr(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [q, template, status, tag, staff, sort, refreshKey, reload]);
  useEffect(() => { api('/staff?all=1').then((r) => setStaffList(r.staff)).catch(() => {}); }, [refreshKey]);
  useEffect(() => { api('/tags').then((r) => setAllTags(r.tags)).catch(() => {}); }, [refreshKey, reload]);

  const allOn = useMemo(() => rows?.length && rows.every((r) => picked.has(r.id)), [rows, picked]);
  const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  // Bulk actions reuse the single-CV endpoints; failures (e.g. an editor trying to approve) are reported, not hidden.
  const bulk = async (label, call) => {
    setBusy(true); setNotice(null);
    const ids = [...picked];
    const res = await Promise.allSettled(ids.map(call));
    const failed = res.filter((x) => x.status === 'rejected');
    setErr(failed.length ? `${label}: ${failed.length} of ${ids.length} failed — ${failed[0].reason?.message || 'error'}` : '');
    setPicked(new Set(ids.filter((_, i) => res[i].status === 'rejected')));
    setBusy(false); setReload((n) => n + 1); onChanged?.();
  };
  const setStatusAll = (st) => st && bulk('Status change', (id) => api(`/cvs/${id}/meta`, { method: 'PATCH', body: { status: st } }));
  const trashAll = () => confirm(`Move ${picked.size} CV(s) to the trash? You can restore them within 30 days.`) && bulk('Delete', (id) => api(`/cvs/${id}`, { method: 'DELETE' }));
  const exportZip = async () => {
    setBusy(true);
    try { await downloadFile('/cvs/bulk-docx', { method: 'POST', body: { ids: [...picked] } }, 'NESPAK_CVs.zip'); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1" role="tablist">
          {[['library', 'Saved CV library'], ...(canEdit ? [['trash', 'Trash']] : [])].map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`text-sm font-semibold px-3 py-1 rounded-md cursor-pointer ${tab === id ? 'bg-slate-100 text-slate-900' : 'text-slate-500 hover:text-slate-800'}`}>{label}</button>))}
        </div>
        {tab === 'library' && <div className="flex flex-wrap items-center gap-2">
          <div className="relative"><Search className="w-3.5 h-3.5 absolute left-2 top-2 text-slate-400" />
            <input className={`${field} pl-7 w-48`} placeholder="Search name or content" aria-label="Search CVs" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select className={field} aria-label="Filter by template" value={template} onChange={(e) => setTemplate(e.target.value)}>
            <option value="">All templates</option>{Object.entries(NAMES).map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select>
          {staffList.length > 0 && <select className={field} aria-label="Filter by staff" value={staff} onChange={(e) => onStaffChange(e.target.value)}>
            <option value="">Any staff</option>{staffList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
          <select className={field} aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Any status</option>{Object.entries(STATUS_META).map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}</select>
          {allTags.length > 0 && <select className={field} aria-label="Filter by tag" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="">Any tag</option>{allTags.map((t) => <option key={t.name} value={t.name}>{t.name} ({t.count})</option>)}</select>}
          <select className={field} aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="updated">Recently updated</option><option value="name">Name A–Z</option><option value="oldest">Oldest first</option><option value="status">Needs review first</option><option value="template">Template</option></select>
        </div>}
      </div>
      {tab === 'trash' && <Trash isAdmin={isAdmin} onChanged={onChanged} refreshKey={refreshKey} />}
      {tab === 'library' && <>
      {notice && (
        <div role="status" className="text-xs bg-slate-50 border border-slate-200 rounded-md px-3 py-2 flex items-center gap-3">
          Moved "{notice.name}" to the trash.
          <button aria-label="Undo delete" className="font-semibold underline cursor-pointer" onClick={() => api(`/cvs/${notice.id}/restore`, { method: 'POST' }).then(() => { setNotice(null); setReload((n) => n + 1); onChanged?.(); })}>Undo</button>
        </div>
      )}
      {err && <div role="alert" className="text-xs text-red-700">{err}</div>}
      {rows && rows.length > 0 && (
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={!!allOn} onChange={() => setPicked(allOn ? new Set() : new Set(rows.map((r) => r.id)))} />Select all ({rows.length})</label>
          {picked.size > 0 && <button disabled={busy} onClick={exportZip} className={`${small} bg-emerald-700 border-emerald-700 text-white inline-flex items-center gap-1`}><Download className="w-3.5 h-3.5" />{busy ? 'Working…' : `Export ${picked.size} as .docx (zip)`}</button>}
          {picked.size > 0 && canEdit && <>
            <select disabled={busy} aria-label="Set status for selected" className={field} value="" onChange={(e) => setStatusAll(e.target.value)}>
              <option value="">Set status of {picked.size}…</option>{Object.entries(STATUS_META).filter(([id]) => isAdmin || id !== 'approved').map(([id, m]) => <option key={id} value={id}>{m.label}</option>)}</select>
            <button disabled={busy} onClick={trashAll} className={`${small} border-red-300 text-red-700`}>Delete {picked.size}</button>
          </>}
        </div>
      )}
      {rows?.length === 0 && <div className="text-xs italic text-slate-500">{q || template || status || tag || staff ? 'No CVs match your search.' : 'Nothing saved yet — use "Save to library" in the editor.'}</div>}
      {rows?.map((r) => (
        <div key={r.id} className="flex items-center justify-between gap-3 border border-slate-200 rounded-lg px-3 py-2 text-xs">
          <label className="flex items-center gap-3 min-w-0 cursor-pointer">
            <input type="checkbox" checked={picked.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.name}`} />
            <span className="min-w-0"><span className="flex items-center gap-2 flex-wrap"><span className="font-semibold text-slate-900 truncate">{r.name}</span><StatusBadge status={r.status} />{r.staff_name && <span className="text-[11px] text-slate-600">· {r.staff_name}</span>}<TagChips tags={r.tags} /></span><span className="text-slate-500">{NAMES[r.template_id] || r.template_id} · {r.updated_by} · {r.updated_at}</span></span>
          </label>
          <div className="flex gap-1.5 shrink-0">
            <button className={`${small} border-slate-300 inline-flex items-center gap-1`} onClick={() => setHistory(r)}><History className="w-3.5 h-3.5" />History</button>
            <button className={`${small} bg-emerald-700 border-emerald-700 text-white`} onClick={() => api(`/cvs/${r.id}`).then((x) => onOpen(x.cv))}>Open</button>
            {canEdit && <button className={`${small} border-red-300 text-red-700`}
              onClick={() => api(`/cvs/${r.id}`, { method: 'DELETE' }).then(() => { setNotice({ id: r.id, name: r.name }); setReload((n) => n + 1); onChanged?.(); })}>Delete</button>}
          </div>
        </div>))}
      </>}
      {history && <VersionHistory cv={history} canEdit={canEdit} onClose={() => setHistory(null)} onRestored={() => { setReload((n) => n + 1); onChanged?.(); }} />}
    </div>
  );
}
