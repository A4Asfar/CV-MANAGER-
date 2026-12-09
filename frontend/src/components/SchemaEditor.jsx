import React, { useState } from 'react';
import { Rows } from './CustomBuilderEditor.jsx';
import { setAt } from './Repeatable.jsx';
import { FormInput } from './common.jsx';

const inp = 'w-full text-sm border border-emerald-200 rounded-lg px-2.5 py-1.5 bg-white focus:outline-none focus:border-emerald-600';
const blankRow = (cols) => Object.fromEntries(cols.map((c) => [c.key, '']));
const num = (schema, s) => (schema.numbered && s._n ? `${s._n}. ` : '');

function Section({ schema, s, d, setData }) {
  const path = [s.key];
  const head = <h3 className="text-sm font-bold text-emerald-900">{num(schema, s)}{s.title}</h3>;
  if (s.kind === 'fieldset')
    return (
      <div className={`grid gap-3 ${s.layout === 'grid' ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
        {s.fields.map((f) => <FormInput key={f.key} label={`${schema.numbered ? f._n + '. ' : ''}${f.label}`} value={d[f.key]} onChange={(v) => setAt(setData, [f.key], v)} />)}
      </div>
    );
  if (s.kind === 'text')
    return <div className="space-y-1.5">{head}<textarea rows={5} className={inp} value={d[s.key]} onChange={(e) => setAt(setData, path, e.target.value)} /></div>;
  if (s.kind === 'sign')
    return (
      <div className="space-y-2">{head}<p className="text-xs text-emerald-800/80 italic">{s.statement}</p>
        <div className="grid grid-cols-2 gap-3">
          <FormInput label="Name of signatory" value={d[s.key + 'Name']} onChange={(v) => setAt(setData, [s.key + 'Name'], v)} />
          <FormInput label="Date" value={d[s.key + 'Date']} onChange={(v) => setAt(setData, [s.key + 'Date'], v)} />
        </div>
      </div>
    );
  const items = d[s.key];
  const body =
    s.kind === 'bullets' || s.kind === 'tags' ? (
      <Rows path={path} items={items} setData={setData} blank={() => ''} addLabel={s.kind === 'tags' ? 'Add Tag' : 'Add Item'}
        render={(t, i) => <input className={inp} value={t} onChange={(e) => setAt(setData, [...path, i], e.target.value)} />} />
    ) : s.kind === 'table' ? (
      <Rows path={path} items={items} setData={setData} blank={() => blankRow(s.columns)} addLabel="Add Row"
        render={(row, i) => (
          <div className={`grid gap-1.5 ${s.twoCol ? 'grid-cols-1 sm:grid-cols-2' : ''}`} style={s.twoCol ? undefined : { gridTemplateColumns: `repeat(${s.columns.length}, minmax(0,1fr))` }}>
            {s.columns.map((c) => (s.twoCol || c.wide
              ? <textarea key={c.key} rows={2} className={inp} placeholder={c.label} value={row[c.key] ?? ''} onChange={(e) => setAt(setData, [...path, i, c.key], e.target.value)} />
              : <input key={c.key} className={inp} placeholder={c.label} value={row[c.key] ?? ''} onChange={(e) => setAt(setData, [...path, i, c.key], e.target.value)} />))}
          </div>)} />
    ) : (
      <Rows path={path} items={items} setData={setData} blank={() => blankRow(s.fields)} addLabel="Add Project"
        render={(row, i) => (
          <div className="grid sm:grid-cols-2 gap-1.5 p-2 border border-emerald-200 rounded-lg bg-emerald-50/30">
            {s.fields.map((c) => (c.multiline
              ? <textarea key={c.key} rows={3} className={inp + ' sm:col-span-2'} placeholder={c.label} value={row[c.key] ?? ''} onChange={(e) => setAt(setData, [...path, i, c.key], e.target.value)} />
              : <input key={c.key} className={inp} placeholder={c.label} value={row[c.key] ?? ''} onChange={(e) => setAt(setData, [...path, i, c.key], e.target.value)} />))}
          </div>)} />
    );
  return <div className="space-y-2">{head}{body}</div>;
}

export function SchemaEditor({ schema, data, setData, activeTab }) {
  const g = schema.groups.find((x) => x.id === activeTab) || schema.groups[0];
  return <div className="space-y-5">{g.sections.map((s) => <Section key={s.key} schema={schema} s={s} d={data} setData={setData} />)}</div>;
}
