import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import JSZip from 'jszip';
import { db, audit, tx, purgeCv, snapshotTo, TRASH_DAYS } from '../db/db.js';
import { generateDocx } from '../generators/docxGenerator.js';
import { missingFields } from '../schemas/templateSchemas.js';
import { hashPassword, verifyPassword, passwordProblem, setSession, clearSession, requireRole, requireUser, throttled, noteFail, clearFails } from './auth.js';

export const authRouter = express.Router();
const ROLES = ['admin', 'editor', 'viewer'];

// Open-access mode (OPEN_ACCESS=1, temporary deployments only): anyone may sign in with any name; new names become admins.
const OPEN_ACCESS_MODE = process.env.OPEN_ACCESS === '1';
const openUser = (username, password) => {
  const name = String(username).trim().slice(0, 40);
  if (!name || !String(password)) return null;
  let u = db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(name);
  if (!u) { db.prepare("INSERT INTO users (username, pass_hash, role, must_change) VALUES (?,?,'admin',0)").run(name, hashPassword(String(password))); audit(name, 'open_user_created'); u = db.prepare('SELECT * FROM users WHERE username = ?').get(name); }
  else if (verifyPassword(String(password), u.pass_hash)) { db.prepare("UPDATE users SET role = 'admin', must_change = 0 WHERE id = ?").run(u.id); u = db.prepare('SELECT * FROM users WHERE id = ?').get(u.id); }
  return u;
};

authRouter.post('/auth/login', (req, res) => {
  const { username = '', password = '' } = req.body ?? {};
  const key = `${String(username).toLowerCase()}|${req.ip}`;
  if (throttled(key)) return res.status(429).json({ error: 'Too many failed attempts. Try again in 15 minutes.' });
  const u = OPEN_ACCESS_MODE ? openUser(username, password) : db.prepare('SELECT * FROM users WHERE username = ? AND active = 1').get(String(username));
  if (!u || !verifyPassword(String(password), u.pass_hash)) { noteFail(key); audit(username, 'login_failed', req.ip); return res.status(401).json({ error: 'Wrong username or password.' }); }
  clearFails(key); setSession(res, u); audit(u.username, 'login');
  res.json({ user: { id: u.id, username: u.username, role: u.role, must_change: u.must_change } });
});
authRouter.post('/auth/logout', (req, res) => { clearSession(res); if (req.user) audit(req.user.username, 'logout'); res.json({ ok: true }); });
authRouter.get('/auth/me', (req, res) => (req.user ? res.json({ user: req.user }) : res.status(401).json({ error: 'Not signed in.' })));
authRouter.post('/auth/password', requireUser, (req, res) => {
  const { current = '', next = '' } = req.body ?? {};
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(String(current), u.pass_hash)) return res.status(400).json({ error: 'Current password is wrong.' });
  const bad = passwordProblem(next); if (bad) return res.status(400).json({ error: bad });
  db.prepare('UPDATE users SET pass_hash = ?, must_change = 0 WHERE id = ?').run(hashPassword(next), u.id);
  audit(u.username, 'password_changed'); res.json({ ok: true });
});

authRouter.get('/users', requireRole('admin'), (_q, res) => res.json({ users: db.prepare('SELECT id, username, role, active, created_at FROM users ORDER BY id').all() }));
authRouter.post('/users', requireRole('admin'), (req, res) => {
  const { username = '', password = '', role = 'viewer' } = req.body ?? {};
  if (!/^[\w.-]{3,32}$/.test(username)) return res.status(400).json({ error: 'Username: 3-32 letters, digits, . _ -' });
  if (!ROLES.includes(role)) return res.status(400).json({ error: 'Invalid role.' });
  const bad = passwordProblem(password); if (bad) return res.status(400).json({ error: bad });
  try { db.prepare('INSERT INTO users (username, pass_hash, role, must_change) VALUES (?,?,?,1)').run(username, hashPassword(password), role); }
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
  if (password) { const bad = passwordProblem(password); if (bad) return res.status(400).json({ error: bad }); db.prepare('UPDATE users SET pass_hash = ?, must_change = 1 WHERE id = ?').run(hashPassword(password), id); }
  audit(req.user.username, 'user_updated', `${u.username}: ${JSON.stringify({ role, active, password: password ? '***' : undefined })}`); res.json({ ok: true });
});
authRouter.get('/audit', requireRole('admin'), (_q, res) => res.json({ entries: db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 200').all() }));

// ---- CV library (SQLite, versioned) ----
export const STATUSES = ['draft', 'review', 'approved'];
// Tags: up to 10, lowercase, letters/digits/space/._/- only, max 30 chars each, de-duplicated.
export const cleanTags = (v) => [...new Set((Array.isArray(v) ? v : []).map((t) => String(t).trim().toLowerCase()).filter((t) => /^[\w .\/-]{1,30}$/.test(t)))].slice(0, 10);
const escLike = (x) => String(x).replace(/[\\%_]/g, (c) => '\\' + c);
const parseRow = (r) => ({ ...r, tags: JSON.parse(r.tags || '[]') });
const SORTS = { updated: 'updated_at DESC', name: 'name COLLATE NOCASE ASC', template: 'template_id ASC, name COLLATE NOCASE ASC', oldest: 'updated_at ASC', status: "CASE status WHEN 'review' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, updated_at DESC" };
// ---- staff directory ----
const cleanStaff = (b = {}) => ({ name: String(b.name ?? '').trim().slice(0, 100), designation: String(b.designation ?? '').trim().slice(0, 100), pec: String(b.pec ?? '').trim().slice(0, 50), office: String(b.office ?? '').trim().slice(0, 100) });
authRouter.get('/staff', requireRole('viewer'), (req, res) => {
  const all = req.query.all === '1';
  res.json({ staff: db.prepare(`SELECT s.*, (SELECT COUNT(*) FROM cvs c WHERE c.staff_id = s.id AND c.deleted = 0) AS cv_count FROM staff s ${all ? '' : 'WHERE s.active = 1'} ORDER BY s.name COLLATE NOCASE`).all() });
});
authRouter.post('/staff', requireRole('editor'), (req, res) => {
  const f = cleanStaff(req.body);
  if (!f.name) return res.status(400).json({ error: 'Name is required.' });
  if (db.prepare('SELECT 1 FROM staff WHERE active = 1 AND lower(name) = lower(?)').get(f.name)) return res.status(409).json({ error: 'A staff member with this name already exists.' });
  const id = Number(db.prepare('INSERT INTO staff (name, designation, pec, office, created_by) VALUES (?,?,?,?,?)').run(f.name, f.designation, f.pec, f.office, req.user.username).lastInsertRowid);
  audit(req.user.username, 'staff_created', `#${id} ${f.name}`); res.status(201).json({ id });
});
authRouter.patch('/staff/:id', requireRole('editor'), (req, res) => {
  const id = Number(req.params.id), cur = db.prepare('SELECT * FROM staff WHERE id = ?').get(id);
  if (!cur) return res.status(404).json({ error: 'Not found.' });
  const f = { ...cleanStaff({ ...cur, ...req.body }) };
  if (!f.name) return res.status(400).json({ error: 'Name is required.' });
  const active = req.body?.active === undefined ? cur.active : req.body.active ? 1 : 0;
  db.prepare('UPDATE staff SET name=?, designation=?, pec=?, office=?, active=? WHERE id=?').run(f.name, f.designation, f.pec, f.office, active, id);
  audit(req.user.username, active === cur.active ? 'staff_updated' : active ? 'staff_reactivated' : 'staff_deactivated', `#${id} ${f.name}`); res.json({ ok: true });
});
authRouter.get('/cvs/trash', requireRole('editor'), (_q, res) => {
  res.json({ days: TRASH_DAYS, cvs: db.prepare('SELECT id, name, template_id, status, deleted_by, deleted_at FROM cvs WHERE deleted = 1 ORDER BY deleted_at DESC').all() });
});
authRouter.get('/cvs', requireRole('viewer'), (req, res) => {
  const { q = '', template = '', status = '', tag = '', staff = '', sort = 'updated' } = req.query;
  const where = ['deleted = 0'], args = [];
  if (template) { where.push('template_id = ?'); args.push(String(template)); }
  if (Number.isInteger(Number(staff)) && String(staff).trim()) { where.push('staff_id = ?'); args.push(Number(staff)); }
  if (STATUSES.includes(status)) { where.push('status = ?'); args.push(status); }
  if (String(tag).trim()) { where.push("tags LIKE ? ESCAPE '\\'"); args.push(`%"${escLike(String(tag).trim().toLowerCase())}"%`); }
  if (String(q).trim()) {
    const like = `%${escLike(String(q).trim())}%`;
    where.push("(name LIKE ? ESCAPE '\\' OR data LIKE ? ESCAPE '\\')"); args.push(like, like);
  }
  const rows = db.prepare(`SELECT id, name, template_id, layout, status, tags, staff_id, (SELECT name FROM staff WHERE staff.id = cvs.staff_id) AS staff_name, updated_by, updated_at FROM cvs WHERE ${where.join(' AND ')} ORDER BY ${SORTS[sort] || SORTS.updated}`).all(...args).map(parseRow);
  res.json({ cvs: rows });
});
authRouter.get('/tags', requireRole('viewer'), (_q, res) => {
  const counts = {};
  for (const { tags } of db.prepare('SELECT tags FROM cvs WHERE deleted = 0').all()) for (const t of JSON.parse(tags)) counts[t] = (counts[t] || 0) + 1;
  res.json({ tags: Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })) });
});
authRouter.get('/stats', requireRole('viewer'), (_q, res) => {
  const rows = db.prepare('SELECT id, name, template_id, status, data, updated_by, updated_at FROM cvs WHERE deleted = 0').all();
  const byTemplate = {}, byStatus = {}; const incomplete = [];
  for (const r of rows) {
    byTemplate[r.template_id] = (byTemplate[r.template_id] || 0) + 1;
    byStatus[r.status] = (byStatus[r.status] || 0) + 1;
    const missing = missingFields(r.template_id, JSON.parse(r.data));
    if (missing.length) incomplete.push({ id: r.id, name: r.name, template_id: r.template_id, missing: missing.length });
  }
  incomplete.sort((a, b) => b.missing - a.missing);
  res.json({
    total: rows.length, byTemplate, byStatus, incomplete: incomplete.slice(0, 8), incompleteCount: incomplete.length,
    recent: db.prepare('SELECT id, name, template_id, updated_by, updated_at FROM cvs WHERE deleted = 0 ORDER BY updated_at DESC LIMIT 8').all(),
    users: db.prepare('SELECT COUNT(*) c FROM users WHERE active = 1').get().c
  });
});
authRouter.post('/cvs/bulk-docx', requireRole('viewer'), async (req, res) => {
  const ids = [...new Set((req.body?.ids ?? []).map(Number).filter(Number.isInteger))].slice(0, 100);
  if (!ids.length) return res.status(400).json({ error: 'No CVs selected.' });
  const zip = new JSZip(), used = new Set();
  for (const id of ids) {
    const r = db.prepare('SELECT * FROM cvs WHERE id = ? AND deleted = 0').get(id);
    if (!r) continue;
    let base = r.name.replace(/[^\w.-]+/g, '_') || `CV_${id}`, n = base, i = 1;
    while (used.has(n)) n = `${base}_${++i}`;
    used.add(n);
    zip.file(`${n}.docx`, await generateDocx(r.template_id, JSON.parse(r.data), r.layout));
  }
  if (!used.size) return res.status(404).json({ error: 'None of the selected CVs exist.' });
  audit(req.user.username, 'bulk_export', `${used.size} CVs`);
  res.set({ 'Content-Type': 'application/zip', 'Content-Disposition': 'attachment; filename="NESPAK_CVs.zip"' });
  res.send(await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
});
authRouter.post('/cvs/:id/versions/:vid/restore', requireRole('editor'), (req, res) => {
  const id = Number(req.params.id);
  const v = db.prepare('SELECT * FROM cv_versions WHERE id = ? AND cv_id = ?').get(Number(req.params.vid), id);
  if (!v || !db.prepare('SELECT 1 FROM cvs WHERE id = ? AND deleted = 0').get(id)) return res.status(404).json({ error: 'Not found.' });
  const rev = tx(() => {
    db.prepare("UPDATE cvs SET data = ?, updated_by = ?, updated_at = datetime('now'), rev = rev + 1 WHERE id = ?").run(v.data, req.user.username, id);
    db.prepare('INSERT INTO cv_versions (cv_id, data, saved_by) VALUES (?,?,?)').run(id, v.data, req.user.username);
    return db.prepare('SELECT rev FROM cvs WHERE id = ?').get(id).rev;
  });
  audit(req.user.username, 'cv_restored', `#${id} from version ${v.id}`);
  res.json({ ok: true, rev });
});
authRouter.get('/admin/backup', requireRole('admin'), (req, res) => {
  const file = path.join(os.tmpdir(), `cvbackup-${Date.now()}.db`);
  snapshotTo(file);
  audit(req.user.username, 'backup_downloaded');
  res.download(file, `cvmanager-backup-${new Date().toISOString().slice(0, 10)}.db`, () => fs.rm(file, { force: true }, () => {}));
});
authRouter.get('/cvs/:id', requireRole('viewer'), (req, res) => {
  const r = db.prepare('SELECT * FROM cvs WHERE id = ? AND deleted = 0').get(Number(req.params.id));
  r ? res.json({ cv: { ...parseRow(r), data: JSON.parse(r.data) } }) : res.status(404).json({ error: 'Not found.' });
});
authRouter.get('/cvs/:id/versions', requireRole('viewer'), (req, res) => res.json({ versions: db.prepare('SELECT id, saved_by, saved_at FROM cv_versions WHERE cv_id = ? ORDER BY id DESC').all(Number(req.params.id)) }));
authRouter.get('/cvs/:id/versions/:vid', requireRole('viewer'), (req, res) => {
  const v = db.prepare('SELECT * FROM cv_versions WHERE id = ? AND cv_id = ?').get(Number(req.params.vid), Number(req.params.id));
  v ? res.json({ data: JSON.parse(v.data), saved_by: v.saved_by, saved_at: v.saved_at }) : res.status(404).json({ error: 'Not found.' });
});
// Create (POST) or update (PUT). Updates are optimistic: the client sends the `rev` it loaded; if someone saved
// in between we answer 409 with who/when, and the client may retry with force=true or save as a copy.
const saveCv = (req, res) => {
  const { name = '', templateId = '', layout = 'classic', data, rev, force = false, status, tags, staffId } = req.body ?? {};
  if (!String(name).trim() || !templateId || !data || typeof data !== 'object') return res.status(400).json({ error: 'name, templateId and data are required.' });
  if (status !== undefined && !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  if (status === 'approved' && req.user.role !== 'admin') return res.status(403).json({ error: 'Only an admin can approve a CV.' });
  if (staffId != null && !db.prepare('SELECT 1 FROM staff WHERE id = ?').get(Number(staffId))) return res.status(400).json({ error: 'Unknown staff member.' });
  const json = JSON.stringify(data);
  const updating = !!req.params.id;
  const result = tx(() => {
    let id = updating ? Number(req.params.id) : null;
    if (updating) {
      const cur = db.prepare('SELECT rev, status, data, updated_by, updated_at FROM cvs WHERE id = ? AND deleted = 0').get(id);
      if (!cur) return { status: 404, body: { error: 'Not found.' } };
      if (status !== undefined && status !== cur.status && cur.status === 'approved' && req.user.role !== 'admin') return { status: 403, body: { error: 'Only an admin can change an approved CV\'s status.' } };
      if (!force && cur.rev !== rev) return { status: 409, body: { error: `${cur.updated_by} saved a newer version at ${cur.updated_at}.`, code: 'conflict', current: cur } };
      // Changing the content of an approved CV sends it back to review (unless the caller explicitly sets a status).
      const next = status ?? (cur.status === 'approved' && cur.data !== json ? 'review' : cur.status);
      db.prepare("UPDATE cvs SET name=?, template_id=?, layout=?, data=?, status=?, tags=COALESCE(?, tags), updated_by=?, updated_at=datetime('now'), rev = rev + 1 WHERE id=?")
        .run(name, templateId, layout, json, next, tags === undefined ? null : JSON.stringify(cleanTags(tags)), req.user.username, id);
    } else id = Number(db.prepare('INSERT INTO cvs (name, template_id, layout, data, status, tags, staff_id, updated_by) VALUES (?,?,?,?,?,?,?,?)').run(name, templateId, layout, json, status ?? 'draft', JSON.stringify(cleanTags(tags)), staffId == null ? null : Number(staffId), req.user.username).lastInsertRowid);
    db.prepare('INSERT INTO cv_versions (cv_id, data, saved_by) VALUES (?,?,?)').run(id, json, req.user.username);
    return { status: updating ? 200 : 201, body: { id, ...db.prepare('SELECT rev, status, tags, staff_id FROM cvs WHERE id = ?').get(id) } };
  });
  if (result.status < 300) audit(req.user.username, updating ? (force ? 'cv_overwritten' : 'cv_updated') : 'cv_created', `#${result.body.id} ${name}`);
  res.status(result.status).json(result.body.tags ? { ...result.body, tags: JSON.parse(result.body.tags) } : result.body);
};
// Status / tags only: no new content version, no conflict check.
authRouter.patch('/cvs/:id/meta', requireRole('editor'), (req, res) => {
  const id = Number(req.params.id), { status, tags, staffId } = req.body ?? {};
  const cur = db.prepare('SELECT status FROM cvs WHERE id = ? AND deleted = 0').get(id);
  if (!cur) return res.status(404).json({ error: 'Not found.' });
  if (status !== undefined && !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' });
  if ((status === 'approved' || (cur.status === 'approved' && status !== undefined && status !== 'approved')) && req.user.role !== 'admin') return res.status(403).json({ error: 'Only an admin can approve or un-approve a CV.' });
  if (status !== undefined) db.prepare('UPDATE cvs SET status = ? WHERE id = ?').run(status, id);
  if (tags !== undefined) db.prepare('UPDATE cvs SET tags = ? WHERE id = ?').run(JSON.stringify(cleanTags(tags)), id);
  if (staffId !== undefined) {
    if (staffId !== null && !db.prepare('SELECT 1 FROM staff WHERE id = ?').get(Number(staffId))) return res.status(400).json({ error: 'Unknown staff member.' });
    db.prepare('UPDATE cvs SET staff_id = ? WHERE id = ?').run(staffId === null ? null : Number(staffId), id);
  }
  audit(req.user.username, 'cv_meta', `#${id} ${JSON.stringify({ status, tags, staffId })}`);
  res.json({ ok: true, ...parseRow(db.prepare('SELECT status, tags, staff_id FROM cvs WHERE id = ?').get(id)) });
});
authRouter.post('/cvs', requireRole('editor'), saveCv);
authRouter.put('/cvs/:id', requireRole('editor'), saveCv);
authRouter.delete('/cvs/:id', requireRole('editor'), (req, res) => {
  const r = db.prepare("UPDATE cvs SET deleted = 1, deleted_by = ?, deleted_at = datetime('now') WHERE id = ? AND deleted = 0").run(req.user.username, Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Not found.' });
  audit(req.user.username, 'cv_deleted', `#${req.params.id}`); res.json({ ok: true });
});
authRouter.post('/cvs/:id/restore', requireRole('editor'), (req, res) => {
  const r = db.prepare('UPDATE cvs SET deleted = 0, deleted_by = NULL, deleted_at = NULL WHERE id = ? AND deleted = 1').run(Number(req.params.id));
  if (!r.changes) return res.status(404).json({ error: 'Not in the trash.' });
  audit(req.user.username, 'cv_undeleted', `#${req.params.id}`); res.json({ ok: true });
});
authRouter.delete('/cvs/:id/permanent', requireRole('admin'), (req, res) => {
  const id = Number(req.params.id);
  if (!db.prepare('SELECT 1 FROM cvs WHERE id = ? AND deleted = 1').get(id)) return res.status(404).json({ error: 'Not in the trash.' });
  purgeCv(id); audit(req.user.username, 'cv_purged', `#${id}`); res.json({ ok: true });
});
