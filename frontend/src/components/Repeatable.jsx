import React from 'react';
import { ArrowUp, ArrowDown, Copy, Trash2, ChevronDown, ChevronRight } from 'lucide-react';

const btn = 'p-1 rounded text-emerald-700 hover:bg-emerald-100 disabled:opacity-30 disabled:hover:bg-transparent cursor-pointer';

// Up / Down / Duplicate / Delete (+ optional collapse) controls for one repeatable item.
export function ItemTools({ idx, len, onMove, onDup, onDelete, collapsed, onToggle }) {
  return (
    <span className="inline-flex items-center shrink-0">
      {onToggle && (
        <button type="button" title={collapsed ? 'Expand' : 'Collapse'} onClick={onToggle} className={btn}>
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      )}
      <button type="button" title="Move up" disabled={idx === 0} onClick={() => onMove(-1)} className={btn}><ArrowUp className="w-3.5 h-3.5" /></button>
      <button type="button" title="Move down" disabled={idx >= len - 1} onClick={() => onMove(1)} className={btn}><ArrowDown className="w-3.5 h-3.5" /></button>
      <button type="button" title="Duplicate" onClick={onDup} className={btn}><Copy className="w-3.5 h-3.5" /></button>
      <button type="button" title="Delete" onClick={onDelete} className="p-1 rounded text-emerald-600 hover:text-red-600 hover:bg-red-50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
    </span>
  );
}

// Immutable helpers shared by all editors. `path` points at an array inside the state object.
const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)));
export function editAt(setData, path, fn) {
  setData((prev) => {
    const next = clone(prev);
    const parent = path.slice(0, -1).reduce((o, k) => o[k], next);
    const key = path[path.length - 1];
    parent[key] = fn(parent[key]);
    return next;
  });
}
export const moveItem = (setData, path, i, d) =>
  editAt(setData, path, (a) => {
    const j = i + d;
    if (j < 0 || j >= a.length) return a;
    const c = [...a];
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  });
export const dupItem = (setData, path, i) =>
  editAt(setData, path, (a) => [...a.slice(0, i + 1), clone(a[i]), ...a.slice(i + 1)]);
export const delItem = (setData, path, i) => editAt(setData, path, (a) => a.filter((_, k) => k !== i));

// Tailwind trick: when closed, hide every child except the header (first child).
export const COLLAPSE_CLASS = '[&>:not(:first-child)]:hidden';

export function setAt(setData, path, v) {
  setData((prev) => {
    const next = clone(prev);
    const o = path.slice(0, -1).reduce((x, k) => x[k], next);
    o[path[path.length - 1]] = v;
    return next;
  });
}
