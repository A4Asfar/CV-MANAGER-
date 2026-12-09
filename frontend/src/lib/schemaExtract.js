import { blankFromSchema, allSections } from '../data/formSchemas.js';

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const BULLET = /^[-•*]\s+/;

// Strict blank rule: only values literally present in the raw text are placed; everything else stays "" / [].
export function extractBySchema(schema, raw) {
  const data = blankFromSchema(schema);
  if (!raw || !raw.trim()) return data;
  const fields = {}, sections = {};
  for (const s of allSections(schema)) {
    if (s.kind === 'fieldset') s.fields.forEach((f) => [f.label, ...f.aliases].forEach((n) => (fields[norm(n)] = f.key)));
    else [s.title, ...(s.aliases || [])].forEach((n) => (sections[norm(n)] = s));
  }
  let cur = null;
  const cols = (s) => (s.kind === 'table' ? s.columns : s.fields).map((c) => c.key);
  for (const line of raw.split(/\r?\n/).map((l) => l.trim())) {
    if (!line) continue;
    if (!BULLET.test(line)) {
      const m = line.match(/^([^:|]{2,60}):\s*(.*)$/);
      if (m) {
        const k = norm(m[1]);
        if (fields[k] !== undefined) { if (m[2]) data[fields[k]] = m[2]; cur = null; continue; }
        if (sections[k]) {
          cur = sections[k];
          if (m[2]) { if (cur.kind === 'text') data[cur.key] = m[2]; else if (cur.kind === 'tags') data[cur.key].push(...m[2].split(',').map((x) => x.trim()).filter(Boolean)); }
          continue;
        }
      }
    }
    if (!cur) continue;
    const body = line.replace(BULLET, '');
    if (cur.kind === 'text') data[cur.key] = data[cur.key] ? `${data[cur.key]} ${line}` : line;
    else if (cur.kind === 'bullets') data[cur.key].push(body);
    else if (cur.kind === 'tags') data[cur.key].push(...body.split(',').map((x) => x.trim()).filter(Boolean));
    else if (cur.kind === 'table' || cur.kind === 'cards') {
      const parts = body.split('|').map((p) => p.trim());
      data[cur.key].push(Object.fromEntries(cols(cur).map((k, i) => [k, parts[i] || ''])));
    }
  }
  return data;
}
