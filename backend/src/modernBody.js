// Modern print layouts for NESPAK Standard data (same fields, different look). Blank stays blank.
import { p, h, table, bullet } from './wbTemplate.js';
const arr = (v) => (Array.isArray(v) ? v : []);
const metaRows = (d) => [['PEC', d.pec], ['Designation', d.designation], ['Division', d.division], ['Joined', d.joined], ['Experience', d.experience], ['Contact', d.contact]].filter(([, v]) => v);
const edu = (d) => arr(d.education).map((e) => p(`${e.degree || ''}${e.institution ? ', ' + e.institution : ''}${e.year ? ' (' + e.year + ')' : ''}`, { jc: 'left' })).join('');
const projects = (d, compact) => arr(d.projects).map((r) =>
  p(r.title || '', { b: true, jc: 'left', keep: true, after: 20 }) + p([r.client, r.costScale, r.role].filter(Boolean).join(' • '), { i: true, jc: 'left', after: 20 }) +
  (!compact && r.deliverables ? p(r.deliverables) : '')).join('');
const sign = (d) => d.verifyName || d.verifyDate ? p(`Signed: ${d.verifyName || ''}    Date: ${d.verifyDate || ''}`, { before: 300, jc: 'left' }) : '';

export function modernBody(layout, d) {
  const head = p(d.candidateName || '', { b: true, sz: layout === 'minimal' ? 44 : 36, jc: 'left', after: 20 }) + p(d.nominatedRole || '', { b: true, jc: 'left', after: 120 });
  if (layout === 'two_col') {
    const left = head + metaRows(d).map(([l, v]) => p(`${l}: ${v}`, { jc: 'left', after: 40 })).join('') +
      (arr(d.expertise).length ? p('CORE EXPERTISE', { b: true, jc: 'left', before: 160 }) + arr(d.expertise).map(bullet).join('') : '');
    const right = (d.proposalTitle ? p(d.proposalTitle, { i: true, jc: 'left' }) : '') + h('Executive Profile') + (d.profile ? p(d.profile) : '') + h('Education') + edu(d) + h('Major Projects') + projects(d) + sign(d);
    return table([3300, 6700], [[{ t: '' }, { t: '' }]]).replace(/<w:tc>.*?<\/w:tc><w:tc>.*?<\/w:tc>/s, `<w:tc><w:tcPr><w:tcW w:w="3300" w:type="dxa"/></w:tcPr>${left}</w:tc><w:tc><w:tcPr><w:tcW w:w="6700" w:type="dxa"/></w:tcPr>${right}</w:tc>`);
  }
  const meta = metaRows(d).map(([l, v]) => `${l}: ${v}`).join('   |   ');
  if (layout === 'compact')
    return head + (meta ? p(meta, { jc: 'left', sz: 18 }) : '') + (d.profile ? p(d.profile, { sz: 20 }) : '') +
      (arr(d.expertise).length ? p(`Expertise: ${arr(d.expertise).join(' · ')}`, { sz: 20 }) : '') + h('Education') + edu(d) + h('Projects') + projects(d, true) + sign(d);
  return head + (meta ? p(meta, { jc: 'left', i: true }) : '') + h('Profile') + (d.profile ? p(d.profile) : '') +
    (arr(d.expertise).length ? h('Expertise') + p(arr(d.expertise).join('  •  '), { jc: 'left' }) : '') + h('Education') + edu(d) + h('Projects') + projects(d) + sign(d);
}
