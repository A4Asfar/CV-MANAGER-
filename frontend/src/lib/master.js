// Master Profile = World Bank-shaped JSON (the richest schema). Other templates map to/from it.
// Rule: never invent values — a target field with no source stays "" / [].
const has = (v) => (Array.isArray(v) ? v.length > 0 : String(v ?? '').trim() !== '');
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => has(v)));
const dash = (a, b) => [a, b].filter((x) => String(x ?? '').trim()).join(' – ');
const join = (a, b) => [a, b].filter((x) => String(x ?? '').trim()).join(' — ');

export function mapFromMaster(templateId, m) {
  if (templateId === 'world_bank') return m;
  if (templateId === 'adb_short')
    return {
      position: m.proposedPosition, firm: m.nameOfFirm, expertName: m.nameOfPerson, dob: m.dobAndPlace, citizenship: m.nationality,
      education: (m.education || []).map((e) => ({ institution: e.institution, degree: e.degree, year: e.date })),
      associations: m.affiliations, training: m.trainings, summary: m.keyQualificationSummary,
      languages: (m.languages || []).map((l) => ({ language: l.language, speaking: l.speaking, reading: l.reading, writing: l.writing })),
      employment: (m.employmentRecord || []).map((e) => ({ period: dash(e.from, e.to), organization: join(e.employer, e.position), country: '', description: '' }))
    };
  if (templateId === 'nespak_standard')
    return {
      candidateName: m.nameOfPerson, nominatedRole: m.proposedPosition, pec: m.pecRegistration, designation: m.positionInFirm,
      division: '', joined: m.yearOfJoining, profile: m.keyQualificationSummary,
      education: (m.education || []).map((e) => ({ degree: e.degree, institution: e.institution, year: e.date })),
      projects: (m.experiences || []).flatMap((x) => x.projects || []).map((p) => ({ title: p.project, client: p.client, costScale: '', role: p.position, deliverables: p.activitiesIntro }))
    };
  return null; // custom_builder is user-defined: no automatic mapping
}

// Fold a template's non-empty values back into the master (never blanks existing master data).
export function toMaster(templateId, d, master) {
  let o = {};
  if (templateId === 'world_bank') o = d;
  else if (templateId === 'adb_short')
    o = { nameOfPerson: d.expertName, proposedPosition: d.position, nameOfFirm: d.firm, dobAndPlace: d.dob, nationality: d.citizenship,
      affiliations: d.associations, trainings: d.training, keyQualificationSummary: d.summary,
      education: (d.education || []).map((e) => ({ degree: e.degree, majorMinor: '', institution: e.institution, date: e.year })),
      languages: (d.languages || []).map((l) => ({ language: l.language, writing: l.writing, reading: l.reading, speaking: l.speaking })) };
  else if (templateId === 'nespak_standard')
    o = { nameOfPerson: d.candidateName, proposedPosition: d.nominatedRole, pecRegistration: d.pec, positionInFirm: d.designation,
      yearOfJoining: d.joined, keyQualificationSummary: d.profile,
      education: (d.education || []).map((e) => ({ degree: e.degree, majorMinor: '', institution: e.institution, date: e.year })) };
  return { ...master, ...clean(o) };
}

// Values found in `mapped` replace those in `target` (used for freshly extracted, structured data).
export const overlay = (target, mapped) => ({ ...target, ...(mapped ? clean(mapped) : {}) });

// Fill only blank fields of `target` from `mapped` — user-entered values are never overwritten.
export function mergeBlank(target, mapped) {
  if (!mapped) return target;
  const next = { ...target };
  for (const [k, v] of Object.entries(mapped)) if (!has(next[k]) && has(v)) next[k] = v;
  return next;
}
