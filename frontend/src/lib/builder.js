// Custom Dynamic Template: a document is just an ordered list of typed blocks.
export const BLOCK_TYPES = {
  key_value: { label: 'Key-Value', blank: () => ({ rows: [] }) },
  table: { label: 'Table', blank: () => ({ columns: ['Column 1', 'Column 2'], rows: [] }) },
  project_cards: { label: 'Project Cards', blank: () => ({ cards: [] }) },
  bullets: { label: 'Bullets', blank: () => ({ items: [] }) },
  signature: { label: 'Signature', blank: () => ({ statement: '', signerLabel: 'Signature', date: '' }) }
};

let n = 0;
export const newId = () => `blk_${Date.now().toString(36)}_${n++}`;
export const createBlock = (type, title = '') => ({
  id: newId(), type, title: title || BLOCK_TYPES[type].label, isVisible: true, data: BLOCK_TYPES[type].blank()
});
export const createBlankBuilderData = () => ({ blocks: [] });

// Blank-field rule: only structure found in the raw text is created; nothing is invented.
// "Heading:" followed by "- item" lines becomes a Bullets block; "Key: value" lines before any heading become Key-Value rows.
export function extractIntoBuilder(raw) {
  const res = createBlankBuilderData();
  if (!raw || !raw.trim()) return res;
  let cur = null;
  let kv = null;
  for (const l of raw.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)) {
    if (/^[-•*]\s+/.test(l) && cur) { cur.data.items.push(l.replace(/^[-•*]\s+/, '')); continue; }
    const head = l.match(/^([^:]{2,60}):$/);
    if (head) { cur = createBlock('bullets', head[1]); res.blocks.push(cur); continue; }
    const pair = l.match(/^([^:]{2,40}):\s*(.+)$/);
    if (pair && !cur) {
      if (!kv) { kv = createBlock('key_value', 'Details'); res.blocks.unshift(kv); }
      kv.data.rows.push({ label: pair[1], value: pair[2] });
    }
  }
  return res;
}
