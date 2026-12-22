import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SAMPLE_WORLD_BANK_FULL_DATA } from '../../frontend/src/data/samples.js';
import { renderWorldBankFromTemplate } from '../src/wbTemplate.js';
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'cvm-'));
const d = SAMPLE_WORLD_BANK_FULL_DATA;
fs.writeFileSync(path.join(out, 'template_full.docx'), await renderWorldBankFromTemplate(d));
fs.writeFileSync(path.join(out, 'template_blank.docx'), await renderWorldBankFromTemplate({}));
