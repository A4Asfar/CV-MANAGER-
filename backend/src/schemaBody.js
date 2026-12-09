// Body XML for schema-driven templates (ADB TECH-6, NESPAK Standard) and the Custom Builder.
import { p, h, bullet, table, kv, grid } from './wbTemplate.js';
import { allSections } from '../../frontend/src/data/formSchemas.js';

const A = (v) => (Array.isArray(v) ? v : []);
const TOTAL = 10000;

function tableOf(columns, rows) {
  const weights = columns.map((c) => (c.wide ? 2 : 1));
  const sum = weights.reduce((a, b) => a + b, 0);
  return grid(weights.map((w) => Math.floor((TOTAL * w) / sum)), columns.map((c) => c.label), rows.map((r) => columns.map((c) => String(r[c.key] ?? ''))));
}
const signRow = (name, date) => table([6000, 4000], [[{ t: name || 'Signature' }, { t: `Date: ${date || 'DD/MM/YY'}`, jc: 'right' }]]);

export function schemaBody(schema, d) {
  let x = p(schema.title, { b: true, i: true, sz: 26, jc: 'center', after: 200 });
  for (const s of allSections(schema)) {
    const title = s.title ? h(`${schema.numbered ? `${s._n}. ` : ''}${s.title}`) : '';
    if (s.kind === 'fieldset') x += kv(s.fields.map((f) => [`${schema.numbered ? `${f._n}. ` : ''}${f.label}`, d[f.key] ?? '', { v: true }]));
    else if (s.kind === 'text') x += title + (d[s.key] ? p(d[s.key]) : '');
    else if (s.kind === 'bullets') x += title + A(d[s.key]).map(bullet).join('');
    else if (s.kind === 'tags') x += title + (A(d[s.key]).length ? p(A(d[s.key]).join('   •   '), { jc: 'left' }) : '');
    else if (s.kind === 'table') x += title + tableOf(s.columns, A(d[s.key]));
    else if (s.kind === 'cards')
      x += title + A(d[s.key]).map((r, i) =>
        p(`${i + 1}. ${r.title ?? ''}`, { b: true, jc: 'left', keep: true, before: 80 }) +
        p([['Client', r.client], ['Cost / Scale', r.costScale], ['Role', r.role]].filter(([, v]) => v).map(([l, v]) => `${l}: ${v}`).join('     '), { jc: 'left', i: true }) +
        (r.deliverables ? p(`Deliverables: ${r.deliverables}`) : '')).join('');
    else if (s.kind === 'sign') x += title + p(s.statement, { after: 600 }) + signRow(d[s.key + 'Name'], d[s.key + 'Date']);
  }
  return x;
}

export function builderBody(d) {
  let x = '';
  for (const b of A(d.blocks).filter((b) => b.isVisible !== false)) {
    const bd = b.data || {};
    x += h(b.title || '');
    if (b.type === 'key_value') x += kv(A(bd.rows).map((r) => [r.label, r.value]));
    else if (b.type === 'bullets') x += A(bd.items).map(bullet).join('');
    else if (b.type === 'table') {
      const cols = A(bd.columns);
      x += grid(cols.map(() => Math.floor(TOTAL / (cols.length || 1))), cols, A(bd.rows).map((r) => cols.map((_, i) => String(r[i] ?? ''))));
    } else if (b.type === 'project_cards')
      x += A(bd.cards).map((c) => p(c.title, { b: true, jc: 'left', keep: true, before: 80 }) + (c.subtitle ? p(c.subtitle, { i: true, jc: 'left' }) : '') + (c.description ? p(c.description) : '')).join('');
    else if (b.type === 'signature') x += (bd.statement ? p(bd.statement, { after: 600 }) : '') + signRow(bd.signerLabel, bd.date);
  }
  return x || p('', {});
}
