import fs from 'node:fs';
import { modernBody } from '../src/modernBody.js';
import { renderBody } from '../src/wbTemplate.js';
import { SAMPLE_STANDARD_DATA } from '../../frontend/src/data/formSchemas.js';
for (const l of ['two_col','minimal','compact']) { const b = await renderBody(modernBody(l, SAMPLE_STANDARD_DATA)); fs.writeFileSync(`out/modern_${l}.docx`, b); console.log(l, b.length); }
