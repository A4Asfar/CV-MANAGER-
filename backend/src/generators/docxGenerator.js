// Fills the NESPAK master .docx (logo header, rules, Page X of Y footer) with the template body.
import { renderWorldBankFromTemplate, renderBody } from '../wbTemplate.js';
import { schemaBody, builderBody } from '../schemaBody.js';
import { modernBody } from '../modernBody.js';
import { SCHEMAS, canonical } from '../schemas/templateSchemas.js';

const RENDERERS = {
  world_bank: renderWorldBankFromTemplate,
  adb_short: (d) => renderBody(schemaBody(SCHEMAS.adb_short, d)),
  nespak_standard: (d, layout) => renderBody(['two_col', 'minimal', 'compact'].includes(layout) ? modernBody(layout, d) : schemaBody(SCHEMAS.nespak_standard, d)),
  custom_builder: (d) => renderBody(builderBody(d))
};
export const supported = () => Object.keys(RENDERERS);
export const generateDocx = (templateId, data, layout) => {
  const r = RENDERERS[canonical(templateId)];
  if (!r) { const e = new Error(`Unsupported templateId: ${templateId}`); e.status = 400; throw e; }
  return r(data, layout);
};
