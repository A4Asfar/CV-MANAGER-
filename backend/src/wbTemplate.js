// Fills the real NESPAK World Bank .docx: header (logo), footer (Page X of Y), styles, numbering and
// page setup come from templates/world_bank.docx; only the <w:body> content is regenerated from JSON.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const TPL = path.join(path.dirname(fileURLToPath(import.meta.url)), '../templates/world_bank.docx');
const BULLET_NUM = 20; // numId used by the template's own bullet list

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const arr = (v) => (Array.isArray(v) ? v : []);
const rpr = (o = {}) =>
  `<w:rPr>${o.b ? '<w:b/>' : ''}${o.i ? '<w:i/>' : ''}${o.u ? '<w:u w:val="single"/>' : ''}${o.sz ? `<w:sz w:val="${o.sz}"/><w:szCs w:val="${o.sz}"/>` : ''}</w:rPr>`;
const r = (t, o) => `<w:r>${rpr(o)}<w:t xml:space="preserve">${esc(t)}</w:t></w:r>`;
export const p = (t, o = {}) =>
  `<w:p><w:pPr>${o.keep ? '<w:keepNext/>' : ''}${o.bullet ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${BULLET_NUM}"/></w:numPr>` : ''}<w:spacing w:before="${o.before ?? 0}" w:after="${o.after ?? 80}"/>${o.ind ? `<w:ind w:left="${o.ind}"/>` : ''}<w:jc w:val="${o.jc ?? 'both'}"/></w:pPr>${t === '' ? '' : r(t, o)}</w:p>`;
export const h = (t) => p(t, { b: true, sz: 32, jc: 'left', keep: true, before: 200 });
export const bullet = (t) => p(t, { bullet: true });
const roman = (n) => { let s = ''; for (const [x, v] of [['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]]) while (n >= v) { s += x; n -= v; } return s; };

const BORDER = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((s) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('');
export function table(widths, rows, { bordered = false } = {}) {
  const cellsOf = (cells) => cells.map((c, i) => {
    const o = typeof c === 'object' && c !== null ? c : { t: c };
    return `<w:tc><w:tcPr><w:tcW w:w="${widths[i]}" w:type="dxa"/></w:tcPr>${String(o.t ?? '').split('\n').map((ln) => p(ln, { b: o.b, i: o.i, jc: o.jc ?? 'left', after: 40 })).join('')}</w:tc>`;
  }).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a, b) => a + b, 0)}" w:type="dxa"/>${bordered ? `<w:tblBorders>${BORDER}</w:tblBorders>` : ''}<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map((w) => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>${rows.map((c) => `<w:tr><w:trPr><w:cantSplit/></w:trPr>${cellsOf(c)}</w:tr>`).join('')}</w:tbl>`;
}
export const kv = (rows, w = [3600, 300, 6100]) => table(w, rows.map(([l, v, b]) => [{ t: l, b: b?.l }, { t: ':', b: true, jc: 'center' }, { t: v, b: b?.v }]));
export const grid = (w, head, rows, ital) => table(w, [head.map((t) => ({ t, b: true, i: ital, jc: 'center' })), ...(rows.length ? rows : [head.map(() => '')])], { bordered: true });

function experience(e, i) {
  let x = p(`${roman(i + 1)}.`, { b: true, jc: 'left', keep: true, before: 160 });
  x += kv([['Name of Employing Agency', e.employingAgency], ['Title of Position', e.titleOfPosition], ['Location of Assignment', e.location], ['Period of Assignment', e.period]], [3000, 300, 6700]);
  if (e.roleProgressionHeader) x += p(e.roleProgressionHeader, { b: true, i: true, u: true, jc: 'left', before: 80 });
  x += p('Activities', { b: true, u: true, jc: 'left', keep: true, before: 80 });
  if (e.summary) x += p(e.summary);
  if (arr(e.miscellaneousTasks).length) x += p('Miscellaneous Tasks', { b: true, jc: 'left', keep: true }) + arr(e.miscellaneousTasks).map(bullet).join('');
  if (arr(e.projects).length) {
    x += p('Name of Assignment or Projects', { jc: 'left', keep: true, before: 100 });
    for (const pr of arr(e.projects)) {
      const rows = [['Position:', pr.position], ['Project:', pr.project]];
      if (pr.year) rows.push(['Year:', pr.year]);
      if (pr.client) rows.push(['Client:', pr.client]);
      x += table([1300, 8700], rows.map(([l, v]) => [{ t: l, b: true }, { t: v, b: true }]));
      if (pr.activitiesIntro || arr(pr.subItems).length) {
        x += p('Activities Performed:', { b: true, u: true, jc: 'left', keep: true, before: 40 });
        if (pr.activitiesIntro) x += p(pr.activitiesIntro);
        x += arr(pr.subItems).map((s) => p(s, { ind: 360 })).join('');
      }
      x += p('', { after: 80 });
    }
  }
  return x;
}

export function buildBody(d) {
  const A = (k) => arr(d[k]);
  return [
    p('CURRICULUM VITAE (CV) FOR PROPOSED PROFESSIONAL STAFF', { b: true, i: true, sz: 26, jc: 'center', after: 200 }),
    kv([
      ['Proposed Position', d.proposedPosition, { l: true, v: true }], ['Name of Firm', d.nameOfFirm, { v: true }], ['Name of Person', d.nameOfPerson, { v: true }],
      ['Nationality', d.nationality], ['Date & Place of Birth', d.dobAndPlace], ['Profession', d.profession], ['Position in Firm', d.positionInFirm],
      ['Specialization in Firm', d.specializationInFirm], ['Year of Joining Firm as Permanent Member', d.yearOfJoining],
      ['Registration Number with Pakistan Engineering Council', d.pecRegistration],
      ['Affiliation with Professional Institutions', A('affiliations').map((a) => `- ${a}`).join('\n')]
    ]),
    h('Key Qualification:'),
    d.keyQualificationSummary ? p(d.keyQualificationSummary) : '', A('keyQualifications').map(bullet).join(''),
    h('Education:'), grid([1908, 1589, 2866, 2102], ['Degree', 'Major/Minor', 'Institution', 'Date (D/Y.M)'], A('education').map((e) => [e.degree, e.majorMinor, e.institution, e.date]), true),
    d.thesisTitle || d.thesisAbstract ? p('Ph.D. Thesis', { b: true, i: true, jc: 'center', before: 120 }) + (d.thesisTitle ? p(d.thesisTitle, { b: true, i: true, u: true, jc: 'center' }) : '') + (d.thesisAbstract ? p(d.thesisAbstract) : '') : '',
    h('Trainings:'), A('trainings').map(bullet).join(''),
    h('Employment Record:'), grid([3300, 2600, 2050, 2050], ['Employer', 'Position', 'From', 'To'], A('employmentRecord').map((e) => [e.employer, e.position, e.from, e.to])),
    p('EXPERIENCE', { b: true, u: true, jc: 'left', keep: true, before: 240 }), A('experiences').map(experience).join(''),
    h('Computer Skills'), A('computerSkills').map(bullet).join(''),
    h('LANGUAGE CAPABILITY'), grid([2800, 2400, 2400, 2400], ['Languages', 'Writing', 'Reading', 'Speaking'], A('languages').map((l) => [l.language, l.writing, l.reading, l.speaking])),
    h('CERTIFICATION:'),
    p('I, the undersigned, certify that to the best of my knowledge and belief, these data correctly describe me, my qualifications and my experience.', { after: 600 }),
    table([6000, 4000], [[{ t: 'Signature of Staff Member' }, { t: `Date: ${d.certificationDate || 'DD/MM/YY'}`, jc: 'right' }]])
  ].join('');
}

export const renderWorldBankFromTemplate = (data) => renderBody(buildBody(data));

// Any body XML inside the NESPAK master (logo header, Page X of Y footer, styles, page setup).
export async function renderBody(bodyXml) {
  const zip = await JSZip.loadAsync(fs.readFileSync(TPL));
  const xml = await zip.file('word/document.xml').async('string');
  const i = xml.indexOf('<w:body>') + '<w:body>'.length;
  const j = xml.lastIndexOf('<w:sectPr');
  zip.file('word/document.xml', xml.slice(0, i) + bodyXml + xml.slice(j));
  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
