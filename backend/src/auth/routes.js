import express from 'express';
import { db, audit } from '../db/db.js';
import { hashPassword, verifyPassword, passwordProblem, setSession, clearSession, requireRole, throttled, noteFail, clearFails } from './auth.js';

export const authRouter = express.Router();
const ROLES = ['admin', 'editor', 'viewer'];

authRouter.post('/auth/login', (req, res) => {
  const { username = '', password = '' } = req.body ?? {};
  const key = `${String(username).toLowerCase()}|${req.ip}`;
  if (throttled(key)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 15 minutes.' });
  const u = db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(String(username));
  if (!u || !verifyPassword(String(password), u.pass_hash)) { noteFail(key); audit(username, 'login_failed', req.ip); return res.status(401).json({ error: 'Wrong username or password.' }); }
  clearFails(key); setSession(res, u); audit(u.username, 'login');
  res.json({ user: { id: u.id, username: u.username, role: u.role } });
});
authRouter.post('/auth/logout', (req, res) => { clearSession(res); if (req.user) audit(req.user.username, 'logout'); res.json({ ok: true }); });
authRouter.get('/auth/me', (req, res) => (req.user ? res.json({ user: req.user }) : res.status(401).json({ error: 'Not signed in.' })));
authRouter.post('/auth/password', requireRole('viewer'), (req, res) => {
  const { current = '', next = '' } = req.body ?? {};
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(String(current), u.pass_hash)) return res.status(400).json({ error: 'Current password is wrong.' });
  const bad = passwordProblem(next); if (bad) return res.status(400).json({ error: bad });
  db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPassword(next), u.id);
  audit(u.username, 'password_changed'); res.json({ ok: true });
});

authRouter.get('/users', requireRole('admin'), (_q, res) => res.json({ users: db.prepare('SELECT id, username, role, active, created_at FROM users ORDER BY id').all() }));
authRouter.post('/users', requireRole('admin'), (req, res) => {
  const { username = '', password = '', role = 'viewer' } = req.body ?? {};
  if (!/^[\w.-]{3,32}$/.test(username)) return res.status(400).json({ error: 'Username: 3-32 letters, digits, . _ -' });
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role.' });
  const bad = passwordProblem(password); if (bad) return res.status(400).json({ error: bad });
  try { db.prepare('INSERT INTO users (username, pass_hash, role) VALUES (?,?,?)').run(username, hashPassword(password), role); }
  catch { return res.status(409).json({ error: 'Username already exists.' }); }
  audit(req.user.username, 'user_created', `${username} (${role})`); res.status(201).json({ ok: true });
});
authRouter.patch('/users/:id', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id), { role, active, password } = req.body ?? {};
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!u) return res.status(404).json({ error: 'No such user.' });
  const demotes = (role && role !== 'admin') || active === false || active === 0;
  if (u.role === 'admin' && demotes && db.prepare("SELECT COUNT(*) c FROM users WHERE role='admin' AND active=1").get().c <= 1)
    return res.status(400).json({ error: 'Cannot remove the last active admin.' });
  if (role) { if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role.' }); db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, id); }
  if (active !== undefined) db.prepare('UPDATE users SET active = ? WHERE id = ?').run(active ? 1 : 0, id);
  if (password) { const bad = passwordProblem(password); if (bad) return res.status(400).json({ error: bad }); db.prepare('UPDATE users SET pass_hash = ? WHERE id = ?').run(hashPassword(password), id); }
  audit(req.user.username, 'user_updated', `${u.username}: ${JSON.stringify({ role, active, password: password ? '***' : undefined })}`); res.json({ ok: true });
});
authRouter.get('/audit', requireRole('admin'), (_q, res) => res.json({ entries: db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 200').all() }));

// ---- CV library (SQLite, versioned) ----
authRouter.get('/cvs', requireRole('viewer'), (_q, res) => res.json({ cvs: db.prepare('SELECT id, name, template_id, layout, updated_by, updated_at FROM cvs WHERE deleted = 0 ORDER BY updated_at DESC').all() }));
authRouter.get('/cvs/:id', requireRole('viewer'), (req, res) => {
  const r = db.prepare('SELECT * FROM cvs WHERE id = ? AND deleted = 0').get(Number(req.params.id));
  r ? res.json({ cv: { ...r, data: JSON.parse(r.data) } }) : res.status(404).json({ error: 'Not found.' });
});
authRouter.get('/cvs/:id/versions', requireRole('viewer'), (req, res) => res.json({ versions: db.prepare('SELECT id, saved_by, saved_at FROM cv_versions WHERE cv_id = ? ORDER BY id DESC').all(Number(req.params.id)) }));
authRouter.get('/cvs/:id/versions/:vid', requireRole('viewer'), (req, res) => {
  const v = db.prepare('SELECT * FROM cv_versions WHERE id = ? AND cv_id = ?').get(Number(req.params.vid), Number(req.params.id));
  v ? res.json({ data: JSON.parse(v.data), saved_by: v.saved_by, saved_at: v.saved_at }) : res.status(404).json({ error: 'Not found.' });
});
const saveCv = (req, res) => {
  const { name = '', templateId = '', layout = 'classic', data } = req.body ?? {};
  if (!String(name).trim() || !templateId || !data || typeof data !== 'object') return res.status(400).json({ error: 'name, templateId and data are required.' });
  const json = JSON.stringify(data);
  let id = req.params.id ? Number(req.params.id) : null;
  if (id) {
    if (!db.prepare('SELECT 1 FROM cvs WHERE id = ? AND deleted = 0').get(id)) return res.status(404).json({ error: 'Not found.' });
    db.prepare("UPDATE cvs SET name=?, template_id=?, layout=?, data=?, updated_by=?, updated_at=datetime('now') WHERE id=?").run(name, templateId, layout, json, req.user.username, id);
  } else id = Number(db.prepare('INSERT INTO cvs (name, template_id, layout, data, updated_by) VALUES (?,?,?,?,?)').run(name, templateId, layout, json, req.user.username).lastInsertRowid);
  db.prepare('INSERT INTO cv_versions (cv_id, data, saved_by) VALUES (?,?,?)').run(id, json, req.user.username);
  audit(req.user.username, req.params.id ? 'cv_updated' : 'cv_created', `#${id} ${name}`);
  res.status(req.params.id ? 200 : 201).json({ id });
};
authRouter.post('/cvs', requireRole('editor'), saveCv);
authRouter.put('/cvs/:id', requireRole('editor'), saveCv);
authRouter.delete('/cvs/:id', requireRole('editor'), (req, res) => {
  db.prepare('UPDATE cvs SET deleted = 1 WHERE id = ?').run(Number(req.params.id));
  audit(req.user.username, 'cv_deleted', `#${req.params.id}`); res.json({ ok: true });
});
