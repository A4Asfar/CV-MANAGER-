// Embedded SQLite (node:sqlite) — one file, no server, fully offline.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

// On Vercel only the temp folder is writable (demo use: data resets when the function restarts).
const dir = process.env.DATA_DIR || (process.env.VERCEL ? path.join(os.tmpdir(), 'cvmanager') : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data'));
fs.mkdirSync(dir, { recursive: true });
export const DATA_DIR = dir;
export const db = new DatabaseSync(path.join(dir, 'cvmanager.db'));
db.exec(`
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, username TEXT UNIQUE NOT NULL, pass_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','editor','viewer')), active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS cvs (id INTEGER PRIMARY KEY, name TEXT NOT NULL, template_id TEXT NOT NULL, layout TEXT NOT NULL DEFAULT 'classic',
  data TEXT NOT NULL, updated_by TEXT NOT NULL, updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS cv_versions (id INTEGER PRIMARY KEY, cv_id INTEGER NOT NULL, data TEXT NOT NULL, saved_by TEXT NOT NULL, saved_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS staff (id INTEGER PRIMARY KEY, name TEXT NOT NULL, designation TEXT NOT NULL DEFAULT '', pec TEXT NOT NULL DEFAULT '', office TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 1, created_by TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')));
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT (datetime('now')), username TEXT, action TEXT NOT NULL, detail TEXT);
`);
// Lightweight migrations for databases created by earlier versions.
const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
if (!cols('users').includes('must_change')) db.exec('ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0');
if (!cols('cvs').includes('rev')) db.exec('ALTER TABLE cvs ADD COLUMN rev INTEGER NOT NULL DEFAULT 1');
if (!cols('cvs').includes('status')) db.exec("ALTER TABLE cvs ADD COLUMN status TEXT NOT NULL DEFAULT 'draft'");
if (!cols('cvs').includes('tags')) db.exec("ALTER TABLE cvs ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'");
if (!cols('cvs').includes('deleted_at')) db.exec('ALTER TABLE cvs ADD COLUMN deleted_at TEXT');
if (!cols('cvs').includes('deleted_by')) db.exec('ALTER TABLE cvs ADD COLUMN deleted_by TEXT');
if (!cols('cvs').includes('staff_id')) db.exec('ALTER TABLE cvs ADD COLUMN staff_id INTEGER');
db.exec('CREATE INDEX IF NOT EXISTS idx_versions_cv ON cv_versions (cv_id)');
export const audit = (username, action, detail = '') => db.prepare('INSERT INTO audit (username, action, detail) VALUES (?,?,?)').run(username ?? null, action, String(detail));

// Runs fn inside one transaction (all-or-nothing).
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}

export const TRASH_DAYS = 30;
// Permanently removes CVs (and their versions) that have sat in the trash longer than TRASH_DAYS.
export function purgeTrash() {
  const old = db.prepare("SELECT id FROM cvs WHERE deleted = 1 AND deleted_at IS NOT NULL AND deleted_at < datetime('now', ?)").all(`-${TRASH_DAYS} days`).map((r) => r.id);
  for (const id of old) purgeCv(id);
  if (old.length) audit('system', 'trash_purged', `${old.length} CVs`);
  return old.length;
}
export const purgeCv = (id) => tx(() => { db.prepare('DELETE FROM cv_versions WHERE cv_id = ?').run(id); db.prepare('DELETE FROM cvs WHERE id = ?').run(id); });

// Consistent copy of the live database (safe while the server is running).
export const snapshotTo = (file) => db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);

export const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const BACKUP_KEEP = Math.max(1, Number(process.env.BACKUP_KEEP) || 7);
// One snapshot per day in data/backups, newest BACKUP_KEEP kept. Returns the new file, or null if today's exists.
export function autoBackup() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const file = path.join(BACKUP_DIR, `cvmanager-${new Date().toISOString().slice(0, 10)}.db`);
  const made = !fs.existsSync(file);
  if (made) snapshotTo(file);
  const all = fs.readdirSync(BACKUP_DIR).filter((f) => /^cvmanager-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const f of all.slice(0, -BACKUP_KEEP)) fs.rmSync(path.join(BACKUP_DIR, f), { force: true });
  if (made) audit('system', 'auto_backup', path.basename(file));
  return made ? file : null;
}
