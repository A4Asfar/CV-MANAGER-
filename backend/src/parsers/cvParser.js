// Uploaded CV (pdf/docx/txt) -> plain text -> template JSON via the shared strict-blank extractors.
import mammoth from 'mammoth';
import { extractIntoTemplate } from '../../../frontend/src/lib/extract.js';
import { canonical, missingFields } from '../schemas/templateSchemas.js';

const ext = (name = '') => name.toLowerCase().match(/\.[a-z0-9]+$/)?.[0] ?? '';
export const SUPPORTED = ['.pdf', '.docx', '.txt'];

// DOCX tables become "a | b | c" rows so the pipe-row parsers can read them. Paragraph breaks inside a cell are kept as U+2028
// (the World Bank parser turns them back into lines; the generic parsers see them as spaces).
const htmlToText = (html) => html
  .replace(/<t([dh])([^>]*)>([\s\S]*?)<\/t[dh]>/gi, (_m, t, a, c) => `<t${t}${a}>${c.replace(/<\/p>\s*/gi, '\u2028').replace(/<p[^>]*>/gi, '').trim()}</t${t}>`)
  .replace(/<\/(td|th)>\s*<(td|th)[^>]*>/gi, ' | ').replace(/<\/tr>/gi, '\n').replace(/<\/(p|h\d|li)>/gi, '\n')
  .replace(/<li[^>]*>/gi, '- ').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s*\|\s*:\s*\|\s*/g, ': ').replace(/\n{3,}/g, '\n\n');

export async function fileToText(file) {
  const e = ext(file.originalname);
  if (e === '.txt') return file.buffer.toString('utf8');
  if (e === '.docx') return htmlToText((await mammoth.convertToHtml({ buffer: file.buffer })).value);
  if (e === '.pdf') {
    const { PDFParse } = await import('pdf-parse'); // loaded on demand: it needs browser globals that some hosts lack at start-up
    const parser = new PDFParse({ data: new Uint8Array(file.buffer) });
    try { return (await parser.getText()).text; } finally { await parser.destroy?.(); }
  }
  if (e === '.doc') {
    const err = new Error('Legacy .doc files cannot be read offline. Open it in Word and "Save As" .docx (or .pdf), then upload again.');
    err.status = 415; throw err;
  }
  const err = new Error(`Unsupported file type "${e || 'unknown'}". Use .pdf, .docx or .txt.`);
  err.status = 415; throw err;
}

export async function extractCv(file, templateId) {
  const id = canonical(templateId);
  const text = await fileToText(file);
  const data = extractIntoTemplate(id, text);
  const rawText = text.replace(/\u2028/g, ' ');
  return { templateId, rawText, data, missingFields: missingFields(id, data) };
}
