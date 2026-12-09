import fs from 'node:fs';
import { renderWorldBankFromTemplate } from '../src/wbTemplate.js';
const d = JSON.parse(fs.readFileSync('out/sample_full.json', 'utf8'));
fs.writeFileSync('out/template_full.docx', await renderWorldBankFromTemplate(d));
fs.writeFileSync('out/template_blank.docx', await renderWorldBankFromTemplate({}));
