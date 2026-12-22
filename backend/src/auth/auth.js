// Password hashing (scrypt), signed session cookies (HMAC), roles, login throttling.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, audit, DATA_DIR } from '../db/db.js';

// SESSION_SECRET lets several server instances (e.g. serverless) share one signing key; otherwise a key file is kept in the data dir.
const keyFile = path.join(DATA_DIR, 'session.key');
if (!process.env.SESSION_SECRET && !fs.existsSync(keyFile)) fs.writeFileSync(keyFile, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const SECRET = process.env.SESSION_SECRET || fs.readFileSync(keyFile, 'utf8');
const TTL_MS = 8 * 3600 * 1000;
const COOKIE = 'nespak_session';

export const hashPassword = (pw) => { const s = crypto.randomBytes(16).toString('hex'); return `${s}:${crypto.scryptSync(pw, s, 64).toString('hex')}`; };
export const verifyPassword = (pw, stored) => {
  const [s, h] = stored.split(':');
  const a = Buffer.from(h, 'hex'), b = crypto.scryptSync(pw, s, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};
export const passwordProblem = (pw) => (typeof pw !== 'string' || pw.length < 10 ? 'Password must be at least 10 characters.' : null);

const sign = (payload) => { const b = Buffer.from(JSON.stringify(payload)).toString('base64url'); return `${b}.${crypto.createHmac('sha256', SECRET).update(b).digest('base64url')}`; };
const unsign = (tok) => {
  const [b, sig] = String(tok || '').split('.');
  if (!b || !sig) return null;
  const good = crypto.createHmac('sha256', SECRET).update(b).digest('base64url');
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  const p = JSON.parse(Buffer.from(b, 'base64url').toString());
  return p.exp > Date.now() ? p : null;
};
export const setSession = (res, user) => res.append('Set-Cookie', `${COOKIE}=${sign({ id: user.id, exp: Date.now() + TTL_MS })}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${TTL_MS / 1000}`);
export const clearSession = (res) => res.append('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);

// Attaches req.user (or null) from the cookie; deactivated users are rejected immediately.
export function sessionMiddleware(req, _res, next) {
  const m = /(?:^|;\s*)nespak_session=([^;]+)/.exec(req.headers.cookie || '');
  const p = m && unsign(m[1]);
  req.user = p ? db.prepare('SELECT id, username, role, must_change FROM users WHERE id = ? AND active = 1').get(p.id) ?? null : null;
  next();
}
export const requireUser = (req, res, next) => (req.user ? next() : res.status(401).json({ error: 'Please sign in.' }));
const RANK = { viewer: 1, editor: 2, admin: 3 };
export const requireRole = (min) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Please sign in.' });
  if (req.user.must_change) return res.status(403).json({ error: 'Please change your password first.', code: 'must_change' });
  if (RANK[req.user.role] < RANK[min]) return res.status(403).json({ error: `Requires ${min} role.` });
  next();
};

const fails = new Map(); // key -> [timestamps]
export const throttled = (key) => (fails.get(key) ?? []).filter((t) => Date.now() - t < 15 * 60000).length >= 5;
export const noteFail = (key) => fails.set(key, [...(fails.get(key) ?? []).filter((t) => Date.now() - t < 15 * 60000), Date.now()]);
export const clearFails = (key) => fails.delete(key);

// First run: create an admin with a random password and print it once.
export function ensureAdmin() {
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c) return;
  const pw = process.env.ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url');
  db.prepare('INSERT INTO users (username, pass_hash, role, must_change) VALUES (?,?,?,1)').run('admin', hashPassword(pw), 'admin');
  audit('system', 'admin_created');
  console.log(`\n  First run — admin account created.\n  username: admin\n  password: ${pw}\n  (shown once; change it after signing in)\n`);
}
