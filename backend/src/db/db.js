// Embedded SQLite (node:sqlite) — one file, no server, fully offline.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const dir = process.env.DATA_DIR || path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data');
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
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT NOT NULL DEFAULT (datetime('now')), username TEXT, action TEXT NOT NULL, detail TEXT);
`);
// Lightweight migrations for databases created by earlier versions.
const cols = (t) => db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
if (!cols('users').includes('must_change')) db.exec('ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0');
if (!cols('cvs').includes('rev')) db.exec('ALTER TABLE cvs ADD COLUMN rev INTEGER NOT NULL DEFAULT 1');
if (!cols('cvs').includes('status')) db.exec("ALTER TABLE cvs ADD COLUMN status TEXT NOT NULL DEFAULT 'draft'");
if (!cols('cvs').includes('tags')) db.exec("ALTER TABLE cvs ADD COLUMN tags TEXT NOT NULL DEFAULT '[]'");
db.exec('CREATE INDEX IF NOT EXISTS idx_versions_cv ON cv_versions (cv_id)');
export const audit = (username, action, detail = '') => db.prepare('INSERT INTO audit (username, action, detail) VALUES (?,?,?)').run(username ?? null, action, String(detail));

// Runs fn inside one transaction (all-or-nothing).
export function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}
