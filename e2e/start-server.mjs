// Starts a fresh, throw-away server for the e2e run (new empty DB every time).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
process.env.DATA_DIR = path.join(here, '.data');
process.env.PORT = process.env.E2E_PORT || '3990';
process.env.ADMIN_PASSWORD = 'E2eTempPassword1';
fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
await import('../backend/src/server.js');
