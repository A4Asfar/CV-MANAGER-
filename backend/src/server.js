import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import { rateLimit } from 'express-rate-limit';
import multer from 'multer';
import { generateDocx } from './generators/docxGenerator.js';
import { extractCv, SUPPORTED } from './parsers/cvParser.js';
import { TEMPLATE_IDS } from './schemas/templateSchemas.js';
import { sessionMiddleware, requireRole, ensureAdmin } from './auth/auth.js';
import { authRouter, DEMO_OPEN } from './auth/routes.js';
import { purgeTrash, autoBackup } from './db/db.js';

// Known errors carry .status and a safe message; anything else is logged and hidden behind a generic one.
const fail = (res, e, generic) => {
  if (!e.status) console.error(e);
  res.status(e.status || 500).json({ error: e.status ? e.message : generic, detail: e.status ? undefined : e.message });
};
const here = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.disable('x-powered-by');
app.use(compression());
// Same-origin by default (UI is served by this server / Vite proxy). Set CORS_ORIGIN=https://host to allow another origin.
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : false, credentials: true, exposedHeaders: ['Content-Disposition'] }));
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"], imgSrc: ["'self'", 'data:', 'blob:'], objectSrc: ["'none'"], upgradeInsecureRequests: null } }, strictTransportSecurity: false, crossOriginEmbedderPolicy: false }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 300, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many requests. Slow down.' } }));
app.use(express.json({ limit: '10mb' }));

app.use(sessionMiddleware);
ensureAdmin();
purgeTrash();
setInterval(purgeTrash, 6 * 3600 * 1000).unref(); // empty the 30-day trash
if (!process.env.VERCEL) { autoBackup(); setInterval(autoBackup, 6 * 3600 * 1000).unref(); } // daily snapshot in data/backups (keeps 7)
app.use('/api', authRouter);
app.get('/api/health', (_req, res) => res.json({ status: 'ok', templates: TEMPLATE_IDS, uploadTypes: SUPPORTED, demo: DEMO_OPEN }));
app.get('/api/templates', (_req, res) => res.json({ templates: TEMPLATE_IDS }));

app.post('/api/cv/extract', requireRole('editor'), upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded (field name: "file").' });
  try {
    res.json(await extractCv(req.file, req.body.templateId || 'world_bank'));
  } catch (e) { fail(res, e, 'Extraction failed'); }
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
  } catch (e) { fail(res, e, 'Generation failed'); }
});

// One-port deployment: serve the built React app (frontend/dist) next to the API.
const dist = path.resolve(here, '../../frontend/dist');
if (fs.existsSync(dist)) {
  app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true })); // hashed filenames
  app.use(express.static(dist, { maxAge: 0 }));
  app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large' || err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'Payload too large.' });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

export default app; // Vercel runs the app as a function (see api/index.js)
if (!process.env.VERCEL) {
  const port = process.env.PORT || 3001;
  const server = app.listen(port, () => console.log(`NESPAK CV Manager on http://localhost:${port}`));
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
}
