// Template registry: ids (+ aliases), schemas, and the "which fields are blank" report.
import { SCHEMAS } from '../../../frontend/src/data/formSchemas.js';

export const TEMPLATE_IDS = ['world_bank', 'adb_tech6', 'nespak_standard', 'custom_dynamic'];
export { SCHEMAS };
export { missingFields, canonical, ALIASES } from '../../../frontend/src/lib/completeness.js';

