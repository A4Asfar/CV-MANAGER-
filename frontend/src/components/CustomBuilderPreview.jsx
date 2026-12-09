import React from 'react';

const Blank = () => <span>&nbsp;</span>;

function Block({ b }) {
  const d = b.data;
  return (
    <section className="mb-4" style={{ breakInside: 'avoid-page' }}>
      <h2 className="font-bold uppercase text-[11.5pt] border-b border-emerald-800 mb-1.5">{b.title || '\u00A0'}</h2>
      {b.type === 'key_value' && (
        <table className="w-full text-[10.5pt]"><tbody>
          {d.rows.map((r, i) => (
            <tr key={i} className="align-top">
              <td className="w-[38%] py-0.5 pr-2 font-semibold">{r.label || <Blank />}</td>
              <td className="w-[3%] text-center">:</td>
              <td className="py-0.5">{r.value || <Blank />}</td>
            </tr>))}
        </tbody></table>
      )}
      {b.type === 'bullets' && <ul className="list-disc pl-6 space-y-0.5">{d.items.map((t, i) => <li key={i} className="text-justify">{t}</li>)}</ul>}
      {b.type === 'table' && (
        <table className="w-full border border-black border-collapse text-[10.5pt]">
          <thead><tr className="bg-emerald-50/70">{d.columns.map((c, i) => <th key={i} className="border border-black px-2 py-1">{c}</th>)}</tr></thead>
          <tbody>
            {(d.rows.length ? d.rows : [d.columns.map(() => '')]).map((r, i) => (
              <tr key={i}>{d.columns.map((_, c) => <td key={c} className="border border-black px-2 py-1 align-top">{r[c] || <Blank />}</td>)}</tr>))}
          </tbody>
        </table>
      )}
      {b.type === 'project_cards' && d.cards.map((c, i) => (
        <div key={i} className="mb-2.5" style={{ breakInside: 'avoid' }}>
          <div className="font-bold">{c.title || <Blank />}</div>
          {c.subtitle && <div className="italic text-[10.5pt]">{c.subtitle}</div>}
          {c.description && <p className="text-justify">{c.description}</p>}
        </div>))}
      {b.type === 'signature' && (
        <div>
          {d.statement && <p className="text-justify mb-10">{d.statement}</p>}
          <div className="flex justify-between pt-6 text-[10.5pt]">
            <div className="border-t border-black w-52 pt-1">{d.signerLabel || 'Signature'}</div>
            <div>Date: {d.date || 'DD/MM/YY'}</div>
          </div>
        </div>
      )}
    </section>
  );
}

export function CustomBuilderPreview({ data }) {
  const shown = data.blocks.filter((b) => b.isVisible);
  return (
    <div className="flex flex-col flex-1">
      <div className="border-t-[3px] border-emerald-800 mb-[2px]" />
      <div className="border-t border-emerald-800 mb-5" />
      {shown.length === 0 ? <div className="h-40" /> : shown.map((b) => <Block key={b.id} b={b} />)}
    </div>
  );
}
