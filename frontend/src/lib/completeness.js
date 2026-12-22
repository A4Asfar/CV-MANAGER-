// Which fields of a CV are still blank. Shared by the editor (live checklist) and the server (dashboard).
import { SCHEMAS } from '../data/formSchemas.js';

export const ALIASES = { adb_tech6: 'adb_short', custom_dynamic: 'custom_builder' };
export const canonical = (id) => ALIASES[id] ?? id;

const WB_SCALARS = [['proposedPosition', 'Proposed Position'], ['nameOfFirm', 'Name of Firm'], ['nameOfPerson', 'Name of Person'], ['nationality', 'Nationality'],
  ['dobAndPlace', 'Date & Place of Birth'], ['profession', 'Profession'], ['positionInFirm', 'Position in Firm'], ['specializationInFirm', 'Specialization in Firm'],
  ['yearOfJoining', 'Year of Joining Firm'], ['pecRegistration', 'PEC Registration Number'], ['keyQualificationSummary', 'Key Qualification Summary']];
const WB_LISTS = [['affiliations', 'Affiliations'], ['keyQualifications', 'Key Qualifications'], ['education', 'Education'], ['trainings', 'Trainings'],
  ['employmentRecord', 'Employment Record'], ['experiences', 'Experience / Projects'], ['computerSkills', 'Computer Skills'], ['languages', 'Language Capability']];
const empty = (v) => (Array.isArray(v) ? v.length === 0 : !String(v ?? '').trim());

// One row per field / section of the template: { key, label, scalar, filled, count, value }.
// `scalar` fields hold one text value (editable inline); the rest are lists/tables (count = items).
export function fieldReport(templateId, data) {
  const id = canonical(templateId);
  const row = (key, label, scalar) => {
    const v = data[key];
    return { key, label, scalar, filled: !empty(v), count: Array.isArray(v) ? v.length : null, value: scalar ? String(v ?? '') : '' };
  };
  if (id === 'world_bank') return [...WB_SCALARS.map(([k, l]) => row(k, l, true)), ...WB_LISTS.map(([k, l]) => row(k, l, false))];
  const schema = SCHEMAS[id];
  if (!schema) return [];
  return schema.groups.flatMap((g) => g.sections).flatMap((s) => {
    if (s.kind === 'fieldset') return s.fields.map((f) => row(f.key, f.label, true));
    return s.kind === 'sign' ? [] : [row(s.key, s.title || s.key, false)];
  });
}

// Exact labels of every field / section left blank in `data`.
export const missingFields = (templateId, data) => fieldReport(templateId, data).filter((r) => !r.filled).map((r) => r.label);
