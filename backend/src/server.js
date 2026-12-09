import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { generateDocx } from './generators/docxGenerator.js';
import { extractCv, SUPPORTED } from './parsers/cvParser.js';
import { TEMPLATE_IDS } from './schemas/templateSchemas.js';
import { sessionMiddleware, requireRole, ensureAdmin } from './auth/auth.js';
import { authRouter } from './auth/routes.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
app.use(cors({ exposedHeaders: ['Content-Disposition'] }));
app.use(express.json({ limit: '10mb' }));

app.use(sessionMiddleware);
ensureAdmin();
app.use('/api', authRouter);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', templates: TEMPLATE_IDS, uploadTypes: SUPPORTED }));
app.get('/api/templates', (_req, res) => res.json({ templates: TEMPLATE_IDS }));

app.post('/api/cv/extract', requireRole('editor'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded (field name: "file").' });
  try {
    res.json(await extractCv(req.file, req.body.templateId || 'world_bank'));
  } catch (e) {
    if (!e.status) console.error(e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Extraction failed', detail: e.status ? undefined : e.message });
  }
});

app.post('/api/cv/generate-docx', requireRole('viewer'), async (req, res) => {
  const { templateId, data, layout } = req.body ?? {};
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'Missing "data" object' });
  try {
    const buf = await generateDocx(templateId, data, layout);
    const name = String(data.nameOfPerson || data.expertName || data.candidateName || 'CV').replace(/[^\w.-]+/g, '_');
    res.set({
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="NESPAK_${name}.docx"`
    });
    res.send(buf);
  } catch (e) {
    if (!e.status) console.error(e);
    res.status(e.status || 500).json({ error: e.status ? e.message : 'Generation failed', detail: e.status ? undefined : e.message });
  }
});

// One-port deployment: serve the built React app (frontend/dist) next to the API.
const dist = path.resolve(here, '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`NESPAK CV Manager on http://localhost:${port}`));
