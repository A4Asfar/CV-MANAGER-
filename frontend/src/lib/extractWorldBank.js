// Reads a CV written in the NESPAK / World Bank layout ("Key Qualification:", "Education:", "Trainings:",
// "Employment Record:", "EXPERIENCE", "Computer Skills", "LANGUAGE CAPABILITY") and returns World Bank-shaped data.
// Returns null when the text does not look like that layout (callers then fall back to the generic extractor).
// Rule: never invent values; anything not found stays "" / [].
import { createBlankWorldBankData } from '../data/schemas.js';

const sp = (s) => s.replace(/\s+/g, ' ').trim();
const clean = (s) => sp(s).replace(/^[\s:|\-–]+/, '').trim();
const isBlank = (l) => /^[\s|]*$/.test(l);
const bullet = /^[-•*–]\s*/;

// Word files saved with a legacy encoding leave U+FFFD where dashes/apostrophes/quotes were.
const normalise = (t) => t
  .replace(/\u00a0/g, ' ')
  .replace(/(\w)\uFFFD(\w)/g, '$1\u2019$2')
  .replace(/\s\uFFFD\s/g, ' \u2013 ')
  .replace(/\uFFFD/g, '"');

const SCALARS = [
  ['proposed position', 'proposedPosition'], ['name of firm', 'nameOfFirm'], ['name of person', 'nameOfPerson'], ['nationality', 'nationality'],
  ['place of birth', 'dobAndPlace'], ['position in firm', 'positionInFirm'], ['specialization', 'specializationInFirm'],
  ['year of joining', 'yearOfJoining'], ['registration number', 'pecRegistration'], ['profession', 'profession']
];

export function extractWorldBank(rawText) {
  if (!rawText || !rawText.trim()) return null;
  // U+2028 marks paragraph breaks inside a table cell: real line breaks for one-column cells, plain spaces inside "a | b" rows.
  const lines = normalise(rawText).split(/\r?\n/).flatMap((l) => (l.includes('|') ? [l.replace(/\u2028/g, ' ')] : l.split('\u2028')));
  const find = (rx, from = 0) => { for (let i = from; i < lines.length; i++) if (rx.test(sp(lines[i]))) return i; return -1; };

  const kq = find(/^key qualifications?\s*:?$/i);
  if (kq < 0) return null;
  const edu = find(/^education\s*:?$/i, kq);
  const thesis = edu >= 0 ? find(/^ph\.?\s?d\.?\s*thesis\s*:?$/i, edu) : -1;
  const tr = find(/^trainings?\s*:?$/i, Math.max(edu, kq));
  const emp = find(/^employment record\s*:?$/i, Math.max(tr, edu, kq));
  const exp = find(/^experience\s*:?$/i, Math.max(emp, tr, edu, kq));
  const skills = find(/^computer skills\b/i, Math.max(exp, emp, tr, edu, kq));
  const lang = find(/^language capability\s*:?$/i, Math.max(skills, exp, emp, tr, edu, kq));
  const cert = find(/^certification\b/i, Math.max(lang, skills, exp, emp, tr, edu, kq));
  const marks = [kq, edu, thesis, tr, emp, exp, skills, lang, cert].filter((i) => i >= 0).sort((a, b) => a - b);
  const region = (start) => (start < 0 ? [] : lines.slice(start + 1, marks.find((m) => m > start) ?? lines.length));

  const out = createBlankWorldBankData();

  // ---- header: "Label : value", labels may wrap onto the previous line ----
  const head = lines.slice(0, kq);
  const aff = head.findIndex((l) => /affiliation/i.test(l));
  let acc = '';
  for (const raw of aff >= 0 ? head.slice(0, aff) : head) {
    const line = sp(raw.replace(/\t/g, ' '));
    if (!line || /curriculum vitae/i.test(line)) continue;
    const m = /^(.*?):\s*(.*)$/.exec(line);
    if (!m) { acc = `${acc} ${line}`; continue; }
    const label = `${acc} ${m[1]}`.toLowerCase();
    acc = '';
    const key = SCALARS.find(([k]) => label.includes(k))?.[1];
    if (key && !out[key]) out[key] = clean(m[2]);
  }
  // Affiliations: the label wraps around the first value, entries start with "-", "(PEC ...)" continues the previous one.
  for (const raw of aff >= 0 ? head.slice(aff) : []) {
    const l = sp(raw.replace(/\t/g, ' ')).replace(/^affiliation with\s*/i, '').replace(/^[:\s]+/, '').replace(/^professional institutions\s*/i, '').trim();
    if (!l) continue;
    const b = l.replace(/^[:\s]+/, '');
    if (bullet.test(b)) out.affiliations.push(b.replace(bullet, '').trim());
    else if (out.affiliations.length) out.affiliations[out.affiliations.length - 1] += ` ${b}`;
    else out.affiliations.push(b);
  }

  // ---- key qualification: opening paragraph + bullets ----
  const paras = [];
  for (const raw of region(kq)) {
    const l = sp(raw);
    if (isBlank(l)) continue;
    if (bullet.test(l)) out.keyQualifications.push(l.replace(bullet, ''));
    else if (out.keyQualifications.length) out.keyQualifications[out.keyQualifications.length - 1] += ` ${l}`;
    else paras.push(l);
  }
  out.keyQualificationSummary = paras.join(' ');

  // ---- education table (+ thesis) ----
  for (const raw of region(edu)) {
    if (isBlank(raw)) continue;
    const p = raw.split('|').map(sp);
    if (p.length < 2 || /^degree$/i.test(p[0])) continue;
    out.education.push({ degree: p[0] || '', majorMinor: p[1] || '', institution: p[2] || '', date: p[3] || '' });
  }
  const th = region(thesis).map(sp).filter((l) => !isBlank(l));
  // Titles are usually in capitals (a block of upper-case lines); otherwise the first line is the title.
  const caps = th.findIndex((l) => l !== l.toUpperCase());
  const titleEnd = caps === 0 ? Math.min(1, th.length) : caps < 0 ? th.length : caps;
  out.thesisTitle = th.slice(0, titleEnd).join(' ');
  out.thesisAbstract = th.slice(titleEnd).join(' ');

  // ---- trainings ----
  for (const raw of region(tr)) {
    const l = sp(raw.replace(/^[\s|]+|[\s|]+$/g, '')).replace(bullet, '').trim();
    if (l && l !== out.trainings[out.trainings.length - 1]) out.trainings.push(l);
  }

  // ---- employment record table ----
  for (const raw of region(emp)) {
    if (isBlank(raw)) continue;
    const p = raw.split('|').map(sp);
    if (p.length < 2 || /^employer$/i.test(p[0])) continue;
    out.employmentRecord.push({ employer: p[0] || '', position: p[1] || '', from: p[2] || '', to: p[3] || '' });
  }

  // ---- experience: agency blocks, each with a summary/tasks and project entries ----
  // Table cells sometimes glue "Position:\t…" onto the end of the previous cell; break the line there.
  const expLines = region(exp).flatMap((l) => l.replace(/(?<=\S)\s+(?=(?:Position|Project|Year|Client):\t)/g, '\n').split('\n'));
  let cur = null, proj = null, misc = false; // misc: lines under a "Miscellaneous Tasks" heading
  const blankProject = (position = '') => ({ position, project: '', year: '', client: '', activitiesIntro: '', subItems: [] });
  const closeProj = () => { if (proj && cur) cur.projects.push(proj); proj = null; };
  const closeExp = () => { closeProj(); if (cur) out.experiences.push(cur); cur = null; };
  const ensureExp = () => { cur ??= { employingAgency: '', titleOfPosition: '', location: '', period: '', roleProgressionHeader: '', summary: '', miscellaneousTasks: [], projects: [] }; };
  const field = (l, rx) => { const m = rx.exec(l); return m ? clean(m[1]) : null; };
  for (const raw of expLines) {
    const l = sp(raw.replace(/\t/g, ' '));
    if (isBlank(l) || /^(?:[ivxlc]+\.)$/i.test(l) || /^name of assignment or projects?$/i.test(l)) continue;
    let v;
    if ((v = field(l, /^name of employing agency\s*:?\s*(.*)$/i)) !== null) { closeExp(); ensureExp(); cur.employingAgency = v; misc = false; continue; }
    if ((v = field(l, /^title of position\s*:?\s*(.*)$/i)) !== null) { ensureExp(); cur.titleOfPosition = v; continue; }
    if ((v = field(l, /^location of assignment\s*:?\s*(.*)$/i)) !== null) { ensureExp(); cur.location = v; continue; }
    if ((v = field(l, /^period of assignment\s*:?\s*(.*)$/i)) !== null) { ensureExp(); cur.period = v; continue; }
    if (/^activities\s*:?$/i.test(l)) { ensureExp(); closeProj(); misc = false; continue; }
    if (/^miscellaneous( tasks?)?\s*:?$/i.test(l)) { ensureExp(); closeProj(); misc = true; continue; }
    if ((v = field(l, /^position\s*:\s*(.*)$/i)) !== null) {
      ensureExp(); closeProj();
      // Cells sometimes glue "Position ... Project : TITLE Narrative..." into one line.
      const [pos, ...rest] = v.split(/\s+Project\s*:\s*/i);
      proj = blankProject(pos);
      if (rest.length) {
        const r = rest.join(' ');
        const m = /^((?:[A-Z0-9&(),./'’-]+\s+){2,}?)(?=[A-Z][a-z])/.exec(r); // upper-case title, then a sentence
        proj.project = m ? m[1].trim() : r;
        if (m) proj.activitiesIntro = r.slice(m[0].length).trim();
      }
      continue;
    }
    if ((v = field(l, /^project\s*:\s*(.*)$/i)) !== null) { ensureExp(); if (!proj || proj.project) { closeProj(); proj = blankProject(cur.titleOfPosition); } proj.project = v; continue; }
    if (proj && (v = field(l, /^year\s*:\s*(.*)$/i)) !== null) { proj.year = v; continue; }
    if (proj && (v = field(l, /^client\s*:\s*(.*)$/i)) !== null) { proj.client = v; continue; }
    if (proj && /^activities performed\s*:?$/i.test(l)) continue;
    ensureExp();
    const text = l.replace(bullet, '').replace(/^[ivxlc]+\.\s+/i, '').trim();
    if (proj) {
      const item = bullet.test(l) || /^[ivxlc]+\.\s/i.test(l) || /^[a-z]\)\s/i.test(l);
      if (item || proj.subItems.length) {
        if (item) proj.subItems.push(text.replace(/^[a-z]\)\s*/i, '')); else proj.subItems[proj.subItems.length - 1] += ` ${text}`;
      } else proj.activitiesIntro = proj.activitiesIntro ? `${proj.activitiesIntro} ${text}` : text;
    } else if (misc || bullet.test(l)) cur.miscellaneousTasks.push(text);
    else if (cur.miscellaneousTasks.length) cur.miscellaneousTasks[cur.miscellaneousTasks.length - 1] += ` ${text}`;
    else cur.summary = cur.summary ? `${cur.summary} ${text}` : text;
  }
  closeExp();

  // ---- computer skills (one entry per bullet) ----
  for (const raw of region(skills)) {
    const l = sp(raw.replace(/^[\s|]+|[\s|]+$/g, '')).replace(bullet, '').trim();
    if (l) out.computerSkills.push(l);
  }

  // ---- languages table ----
  for (const raw of region(lang)) {
    const p = raw.split(/\t+|\|/).map(sp).filter(Boolean);
    if (p.length < 2 || /^languages?$/i.test(p[0])) continue;
    out.languages.push({ language: p[0], writing: p[1] || '', reading: p[2] || '', speaking: p[3] || '' });
  }

  // ---- certification date ("Date: 12/05/24"); a blank line "Date: ______" stays empty ----
  const d = /date\s*:\s*(\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4})/i.exec(region(cert).join(' '));
  out.certificationDate = d ? d[1] : '';
  return out;
}
