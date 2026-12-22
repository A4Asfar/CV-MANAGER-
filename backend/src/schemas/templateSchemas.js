// Template registry: ids (+ aliases), schemas, and the "which fields are blank" report.
import { SCHEMAS } from '../../../frontend/src/data/formSchemas.js';

export const ALIASES = { adb_tech6: 'adb_short', custom_dynamic: 'custom_builder' };
export const TEMPLATE_IDS = ['world_bank', 'adb_tech6', 'nespak_standard', 'custom_dynamic'];
export const canonical = (id) => ALIASES[id] ?? id;
export { SCHEMAS };
export { missingFields } from '../../../frontend/src/lib/completeness.js';

