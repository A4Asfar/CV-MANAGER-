import React, { useState } from 'react';
import { Plus, Eye, EyeOff } from 'lucide-react';
import { ItemTools, moveItem, dupItem, delItem, editAt, COLLAPSE_CLASS } from './Repeatable.jsx';
import { BLOCK_TYPES, createBlock, newId } from '../lib/builder.js';

const inp = 'w-full text-sm border border-emerald-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-emerald-600';
const addBtn = 'inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 px-2 py-1 rounded-md cursor-pointer';

export function Rows({ path, items, setData, render, blank, addLabel }) {
  return (
    <div className="space-y-2">
      {items.map((it, i) => (
        <div key={i} className="flex gap-2 items-start">
          <div className="flex-1">{render(it, i)}</div>
          <ItemTools idx={i} len={items.length} onMove={(d) => moveItem(setData, path, i, d)}
            onDup={() => dupItem(setData, path, i)} onDelete={() => delItem(setData, path, i)} />
        </div>
      ))}
      <button type="button" className={addBtn} onClick={() => editAt(setData, path, (a) => [...a, blank()])}>
        <Plus className="w-3.5 h-3.5" /> {addLabel}
      </button>
    </div>
  );
}

function BlockBody({ block, bi, setData }) {
  const base = ['blocks', bi, 'data'];
  const set = (path, v) => setData((p) => {
    const next = JSON.parse(JSON.stringify(p));
    let o = next;
    path.slice(0, -1).forEach((k) => (o = o[k]));
    o[path[path.length - 1]] = v;
    return next;
  });
  const d = block.data;
  if (block.type === 'key_value')
    return <Rows path={[...base, 'rows']} items={d.rows} setData={setData} blank={() => ({ label: '', value: '' })} addLabel="Add Row"
      render={(r, i) => (
        <div className="grid grid-cols-2 gap-2">
          <input className={inp} placeholder="Label" value={r.label} onChange={(e) => set([...base, 'rows', i, 'label'], e.target.value)} />
          <input className={inp} placeholder="Value" value={r.value} onChange={(e) => set([...base, 'rows', i, 'value'], e.target.value)} />
        </div>)} />;
  if (block.type === 'bullets')
    return <Rows path={[...base, 'items']} items={d.items} setData={setData} blank={() => ''} addLabel="Add Bullet"
      render={(t, i) => <input className={inp} value={t} onChange={(e) => set([...base, 'items', i], e.target.value)} />} />;
  if (block.type === 'project_cards')
    return <Rows path={[...base, 'cards']} items={d.cards} setData={setData} blank={() => ({ title: '', subtitle: '', description: '' })} addLabel="Add Card"
      render={(c, i) => (
        <div className="space-y-1.5 p-2 border border-emerald-200 rounded-lg bg-white">
          <input className={inp} placeholder="Title" value={c.title} onChange={(e) => set([...base, 'cards', i, 'title'], e.target.value)} />
          <input className={inp} placeholder="Subtitle (client / year)" value={c.subtitle} onChange={(e) => set([...base, 'cards', i, 'subtitle'], e.target.value)} />
          <textarea rows={3} className={inp} placeholder="Description" value={c.description} onChange={(e) => set([...base, 'cards', i, 'description'], e.target.value)} />
        </div>)} />;
  if (block.type === 'table')
    return (
      <div className="space-y-2">
        <div className="text-[11px] font-bold text-emerald-800">Columns</div>
        <Rows path={[...base, 'columns']} items={d.columns} setData={setData} blank={() => 'New column'} addLabel="Add Column"
          render={(c, i) => <input className={inp} value={c} onChange={(e) => set([...base, 'columns', i], e.target.value)} />} />
        <div className="text-[11px] font-bold text-emerald-800 pt-1">Rows</div>
        <Rows path={[...base, 'rows']} items={d.rows} setData={setData} blank={() => d.columns.map(() => '')} addLabel="Add Row"
          render={(row, i) => (
            <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${d.columns.length}, minmax(0,1fr))` }}>
              {d.columns.map((_, c) => (
                <input key={c} className={inp} placeholder={d.columns[c]} value={row[c] ?? ''} onChange={(e) => set([...base, 'rows', i, c], e.target.value)} />
              ))}
            </div>)} />
      </div>
    );
  return (
    <div className="space-y-1.5">
      <textarea rows={3} className={inp} placeholder="Declaration text" value={d.statement} onChange={(e) => set([...base, 'statement'], e.target.value)} />
      <div className="grid grid-cols-2 gap-2">
        <input className={inp} placeholder="Signer label" value={d.signerLabel} onChange={(e) => set([...base, 'signerLabel'], e.target.value)} />
        <input className={inp} placeholder="Date" value={d.date} onChange={(e) => set([...base, 'date'], e.target.value)} />
      </div>
    </div>
  );
}

export function CustomBuilderEditor({ data, setData }) {
  const [closed, setClosed] = useState({});
  const blocks = data.blocks;
  return (
    <div className="space-y-4">
      <div className="p-3 bg-emerald-50/60 border border-emerald-200 rounded-xl">
        <div className="text-xs font-bold text-emerald-900 mb-2">Add a block</div>
        <div className="flex flex-wrap gap-1.5">
          {Object.entries(BLOCK_TYPES).map(([type, t]) => (
            <button key={type} type="button" onClick={() => setData((p) => ({ ...p, blocks: [...p.blocks, createBlock(type)] }))}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 px-2.5 py-1 rounded-full cursor-pointer">
              <Plus className="w-3 h-3 text-emerald-700" /> {t.label}
            </button>
          ))}
        </div>
      </div>
      {blocks.length === 0 && (
        <div className="text-xs text-emerald-800/80 italic bg-emerald-50/50 border border-dashed border-emerald-300 rounded-lg px-3 py-4">
          Blank document. Add blocks above — nothing is pre-filled.
        </div>
      )}
      {blocks.map((b, i) => (
        <div key={b.id} className={`p-3 bg-white border border-emerald-300 rounded-xl space-y-3 ${closed[b.id] ? COLLAPSE_CLASS : ''} ${b.isVisible ? '' : 'opacity-60'}`}>
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5">{BLOCK_TYPES[b.type].label}</span>
            <input className={inp + ' font-semibold'} value={b.title}
              onChange={(e) => editAt(setData, ['blocks'], (a) => a.map((x, k) => (k === i ? { ...x, title: e.target.value } : x)))} />
            <button type="button" title={b.isVisible ? 'Hide in document' : 'Show in document'} className="p-1 rounded text-emerald-700 hover:bg-emerald-100 cursor-pointer"
              onClick={() => editAt(setData, ['blocks'], (a) => a.map((x, k) => (k === i ? { ...x, isVisible: !x.isVisible } : x)))}>
              {b.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
            <ItemTools idx={i} len={blocks.length} onMove={(d) => moveItem(setData, ['blocks'], i, d)}
              onDup={() => editAt(setData, ['blocks'], (a) => { const c = JSON.parse(JSON.stringify(a[i])); c.id = newId(); c.title += ' (copy)'; return [...a.slice(0, i + 1), c, ...a.slice(i + 1)]; })}
              onDelete={() => delItem(setData, ['blocks'], i)}
              collapsed={!!closed[b.id]} onToggle={() => setClosed((c) => ({ ...c, [b.id]: !c[b.id] }))} />
          </div>
          <BlockBody block={b} bi={i} setData={setData} />
        </div>
      ))}
    </div>
  );
}
