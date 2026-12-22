// API smoke test: spawns the server on a temp DB and checks auth, roles, CV library and docx export.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cvtest-'));
const port = 4100 + Math.floor(Math.random() * 500);
const base = `http://localhost:${port}/api`;
const srv = spawn(process.execPath, ['src/server.js'], { env: { ...process.env, PORT: port, DATA_DIR: dir, ADMIN_PASSWORD: 'TestPassword123' }, stdio: 'ignore' });
const done = (code) => {
  srv.once('exit', () => { try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* temp dir, best effort */ } process.exit(code); });
  srv.kill();
};

const call = async (method, url, body, cookie) => {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, body: body && JSON.stringify(body) });
  return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], json: r.headers.get('content-type')?.includes('json') ? await r.json() : null, res: r };
};

try {
  for (let i = 0; i < 40; i++) { try { await fetch(base + '/health'); break; } catch { await new Promise((r) => setTimeout(r, 250)); } }
  assert.equal((await call('GET', '/cvs')).status, 401, 'library requires login');
  assert.equal((await call('POST', '/auth/login', { username: 'admin', password: 'wrong' })).status, 401);
  const admin = await call('POST', '/auth/login', { username: 'admin', password: 'TestPassword123' });
  assert.equal(admin.status, 200); const ck = admin.cookie;

  assert.equal((await call('POST', '/users', { username: 'vee', password: 'short', role: 'viewer' }, ck)).status, 400, 'weak password rejected');
  assert.equal((await call('POST', '/users', { username: 'vee', password: 'ViewerPass123', role: 'viewer' }, ck)).status, 201);
  const viewer = (await call('POST', '/auth/login', { username: 'vee', password: 'ViewerPass123' })).cookie;
  assert.equal((await call('GET', '/users', null, viewer)).status, 403, 'viewer cannot list users');
  assert.equal((await call('POST', '/cvs', { name: 'x', templateId: 'world_bank', data: {} }, viewer)).status, 403, 'viewer cannot save');

  const saved = await call('POST', '/cvs', { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'A B' } }, ck);
  assert.equal(saved.status, 201); const id = saved.json.id;
  assert.equal((await call('PUT', `/cvs/${id}`, { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'A C' } }, ck)).status, 200);
  assert.equal((await call('GET', `/cvs/${id}/versions`, null, viewer)).json.versions.length, 2, 'two versions kept');
  assert.equal((await call('GET', `/cvs/${id}`, null, viewer)).json.cv.data.nameOfPerson, 'A C');
  assert.equal((await call('DELETE', `/cvs/${id}`, null, ck)).status, 200);
  assert.equal((await call('GET', `/cvs/${id}`, null, ck)).status, 404);

  assert.equal((await call('PATCH', '/users/1', { active: false }, ck)).status, 400, 'last admin protected');
  const docx = await call('POST', '/cv/generate-docx', { templateId: 'world_bank', data: { nameOfPerson: 'A B' } }, viewer);
  assert.equal(docx.status, 200); assert.match(docx.res.headers.get('content-type'), /wordprocessingml/);
  assert.equal((await call('POST', '/cv/generate-docx', {}, viewer)).status, 400);
  console.log('API tests passed');
  done(0);
} catch (e) { console.error('API test FAILED:', e.message); done(1); }
