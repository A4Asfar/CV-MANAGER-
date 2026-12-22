import { useState } from 'react';
import { X } from 'lucide-react';
import { STATUS_META } from '../data/catalog.js';

export const StatusBadge = ({ status }) => {
  const m = STATUS_META[status] || STATUS_META.draft;
  return <span className={`text-[11px] font-semibold border rounded-full px-2 py-0.5 ${m.cls}`}>{m.label}</span>;
};
export const TagChips = ({ tags = [], onRemove }) => tags.map((t) => (
  <span key={t} className="inline-flex items-center gap-1 text-[11px] bg-slate-100 text-slate-700 border border-slate-200 rounded-full px-2 py-0.5">
    {t}{onRemove && <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onRemove(t)} className="cursor-pointer"><X className="w-3 h-3" /></button>}
  </span>
));

// Status + tags of the CV being edited. Saved CVs update immediately; a new CV carries them into its first save.
export function CvMeta({ status, tags, staffId, staffList = [], role, saved, onChange }) {
  const [draft, setDraft] = useState('');
  const locked = status === 'approved' && role !== 'admin';
  const canEdit = role !== 'viewer';
  const addTag = () => {
    const t = draft.trim().toLowerCase();
    if (t && !tags.includes(t) && tags.length < 10) onChange({ tags: [...tags, t] });
    setDraft('');
  };
  return (
    <div className="no-print bg-white border-b border-slate-200 px-4 py-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <label className="flex items-center gap-2 text-slate-500">Status
        <select aria-label="CV status" value={status} disabled={!canEdit || locked} onChange={(e) => onChange({ status: e.target.value })}
          className="text-xs border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-900 disabled:opacity-60">
          {Object.entries(STATUS_META).map(([id, m]) => <option key={id} value={id} disabled={id === 'approved' && role !== 'admin'}>{m.label}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 text-slate-500">Staff
        <select aria-label="Linked staff member" value={staffId ?? ''} disabled={!canEdit} onChange={(e) => onChange({ staffId: e.target.value === '' ? null : Number(e.target.value) })}
          className="text-xs border border-slate-300 rounded-md px-2 py-1 bg-white text-slate-900 max-w-48 disabled:opacity-60">
          <option value="">Not linked</option>{staffList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </label>
      {locked && <span className="text-slate-400">Approved — only an admin can change this.</span>}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-slate-500">Tags</span>
        <TagChips tags={tags} onRemove={canEdit ? (t) => onChange({ tags: tags.filter((x) => x !== t) }) : undefined} />
        {canEdit && <input aria-label="Add tag" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={30}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }} onBlur={addTag}
          placeholder="add tag + Enter" className="text-xs border border-slate-300 rounded-md px-2 py-0.5 w-28 bg-white text-slate-900" />}
      </div>
      {!saved && <span className="text-slate-400 ml-auto">Applies on first save</span>}
    </div>
  );
}
