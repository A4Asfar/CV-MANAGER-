import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cvm-'));
import { renderBody } from '../src/wbTemplate.js';
import { schemaBody, builderBody } from '../src/schemaBody.js';
import { SCHEMAS, SAMPLE_ADB_SCHEMA_DATA, SAMPLE_STANDARD_DATA, blankFromSchema } from '../../frontend/src/data/formSchemas.js';
const builder = { blocks: [
  { id: 'a', type: 'key_value', title: 'Details', isVisible: true, data: { rows: [{ label: 'Name', value: 'Ali' }] } },
  { id: 'b', type: 'table', title: 'Skills', isVisible: true, data: { columns: ['Tool', 'Level'], rows: [['ETABS', 'Expert']] } },
  { id: 'c', type: 'bullets', title: 'Hidden', isVisible: false, data: { items: ['x'] } },
  { id: 'd', type: 'signature', title: 'Sign', isVisible: true, data: { statement: 'True.', signerLabel: 'Signature', date: '' } }] };
const jobs = { adb_full: schemaBody(SCHEMAS.adb_short, SAMPLE_ADB_SCHEMA_DATA), adb_blank: schemaBody(SCHEMAS.adb_short, blankFromSchema(SCHEMAS.adb_short)),
  std_full: schemaBody(SCHEMAS.nespak_standard, SAMPLE_STANDARD_DATA), builder: builderBody(builder), builder_blank: builderBody({ blocks: [] }) };
for (const [k, xml] of Object.entries(jobs)) fs.writeFileSync(`${out}/t_${k}.docx`, await renderBody(xml));
