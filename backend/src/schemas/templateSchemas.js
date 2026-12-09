// Template registry: ids (+ aliases), schemas, and the "which fields are blank" report.
import { SCHEMAS } from '../../../frontend/src/data/formSchemas.js';

export const ALIASES = { adb_tech6: 'adb_short', custom_dynamic: 'custom_builder' };
export const TEMPLATE_IDS = ['world_bank', 'adb_tech6', 'nespak_standard', 'custom_dynamic'];
export const canonical = (id) => ALIASES[id] ?? id;
export { SCHEMAS };

const WB_SCALARS = [['proposedPosition', 'Proposed Position'], ['nameOfFirm', 'Name of Firm'], ['nameOfPerson', 'Name of Person'], ['nationality', 'Nationality'],
  ['dobAndPlace', 'Date & Place of Birth'], ['profession', 'Profession'], ['positionInFirm', 'Position in Firm'], ['specializationInFirm', 'Specialization in Firm'],
  ['yearOfJoining', 'Year of Joining Firm'], ['pecRegistration', 'PEC Registration Number'], ['keyQualificationSummary', 'Key Qualification Summary']];
const WB_LISTS = [['affiliations', 'Affiliations'], ['keyQualifications', 'Key Qualifications'], ['education', 'Education'], ['trainings', 'Trainings'],
  ['employmentRecord', 'Employment Record'], ['experiences', 'Experience / Projects'], ['computerSkills', 'Computer Skills'], ['languages', 'Language Capability']];
const empty = (v) => (Array.isArray(v) ? v.length === 0 : !String(v ?? '').trim());

// Exact labels of every field / section left blank in `data`.
export function missingFields(templateId, data) {
  const id = canonical(templateId);
  if (id === 'world_bank') return [...WB_SCALARS, ...WB_LISTS].filter(([k]) => empty(data[k])).map(([, l]) => l);
  const schema = SCHEMAS[id];
  if (!schema) return [];
  const out = [];
  for (const s of schema.groups.flatMap((g) => g.sections)) {
    if (s.kind === 'fieldset') s.fields.forEach((f) => empty(data[f.key]) && out.push(f.label));
    else if (s.kind !== 'sign' && empty(data[s.key])) out.push(s.title || s.key);
  }
  return out;
}
