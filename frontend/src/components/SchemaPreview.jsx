import React from 'react';

const Blank = () => <span>&nbsp;</span>;

function Section({ schema, s, d }) {
  const title = s.title && (
    <h2 className="font-bold uppercase text-[11.5pt] border-b border-emerald-800 mb-1.5">{schema.numbered ? `${s._n}. ` : ''}{s.title}</h2>
  );
  if (s.kind === 'fieldset')
    return s.layout === 'grid' ? (
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 mb-4 text-[10.5pt] border border-emerald-800 p-2">
        {s.fields.map((f) => <div key={f.key}><span className="font-semibold">{f.label}: </span>{d[f.key] || <Blank />}</div>)}
      </div>
    ) : (
      <table className="w-full mb-4 text-[10.5pt]"><tbody>
        {s.fields.map((f) => (
          <tr key={f.key} className="align-top">
            <td className="w-[40%] py-0.5 pr-2">{schema.numbered ? `${f._n}. ` : ''}{f.label}</td>
            <td className="w-[3%] text-center font-bold">:</td>
            <td className="py-0.5 font-semibold">{d[f.key] || <Blank />}</td>
          </tr>))}
      </tbody></table>
    );
  let body = null;
  if (s.kind === 'text') body = d[s.key] ? <p className="text-justify">{d[s.key]}</p> : <div className="h-5" />;
  else if (s.kind === 'bullets') body = d[s.key].length ? <ul className="list-disc pl-6">{d[s.key].map((t, i) => <li key={i}>{t}</li>)}</ul> : <div className="h-5" />;
  else if (s.kind === 'tags')
    body = d[s.key].length ? <div className="flex flex-wrap gap-1.5">{d[s.key].map((t, i) => <span key={i} className="border border-emerald-800 px-2 py-0.5 text-[10pt] rounded-sm">{t}</span>)}</div> : <div className="h-5" />;
  else if (s.kind === 'table') {
    const rows = d[s.key].length ? d[s.key] : [{}];
    body = (
      <table className="w-full border border-black border-collapse text-[10.5pt]">
        <thead><tr className="bg-emerald-50/70">{s.columns.map((c) => <th key={c.key} className="border border-black px-2 py-1">{c.label}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} style={{ breakInside: 'avoid' }}>{s.columns.map((c) => <td key={c.key} className="border border-black px-2 py-1 align-top">{r[c.key] || <Blank />}</td>)}</tr>)}</tbody>
      </table>
    );
  } else if (s.kind === 'cards')
    body = d[s.key].length ? d[s.key].map((r, i) => (
      <div key={i} className="mb-2.5" style={{ breakInside: 'avoid' }}>
        <div className="font-bold">{i + 1}. {r.title || <Blank />}</div>
        <div className="text-[10.5pt]">{[['Client', r.client], ['Cost / Scale', r.costScale], ['Role', r.role]].filter(([, v]) => v).map(([l, v]) => <span key={l} className="mr-4"><b>{l}:</b> {v}</span>)}</div>
        {r.deliverables && <p className="text-justify"><b>Deliverables:</b> {r.deliverables}</p>}
      </div>)) : <div className="h-5" />;
  else if (s.kind === 'sign')
    body = (
      <div><p className="text-justify mb-10">{s.statement}</p>
        <div className="flex justify-between text-[10.5pt]">
          <div className="border-t border-black w-56 pt-1">{d[s.key + 'Name'] || 'Signature'}</div>
          <div>Date: {d[s.key + 'Date'] || 'DD/MM/YY'}</div>
        </div>
      </div>);
  return <section className="mb-4">{title}{body}</section>;
}

export function SchemaPreview({ schema, data }) {
  return (
    <div className="flex flex-col flex-1 justify-between">
      <div>
        <div className="border-t-[3px] border-emerald-800 mb-[2px]" /><div className="border-t border-emerald-800 mb-4" />
        <h1 className="text-center font-bold italic text-[13pt] uppercase mb-5">{schema.title}</h1>
        {schema.groups.flatMap((g) => g.sections).map((s) => <Section key={s.key} schema={schema} s={s} d={data} />)}
      </div>
      <div className="mt-4 border-t border-emerald-800 pt-1 text-center text-[9pt] text-emerald-900">{schema.footer}</div>
    </div>
  );
}
