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
  assert.equal(admin.status, 200); let ck = admin.cookie;
  assert.equal(admin.json.user.must_change, 1, 'first login forces a password change');
  assert.equal((await call('GET', '/cvs', null, ck)).json.code, 'must_change');
  assert.equal((await call('POST', '/auth/password', { current: 'TestPassword123', next: 'NewAdminPass456' }, ck)).status, 200);
  assert.equal((await call('GET', '/cvs', null, ck)).status, 200, 'unlocked after changing password');

  assert.equal((await call('POST', '/users', { username: 'vee', password: 'short', role: 'viewer' }, ck)).status, 400, 'weak password rejected');
  assert.equal((await call('POST', '/users', { username: 'vee', password: 'ViewerPass123', role: 'viewer' }, ck)).status, 201);
  const viewer = (await call('POST', '/auth/login', { username: 'vee', password: 'ViewerPass123' })).cookie;
  assert.equal((await call('GET', '/cvs', null, viewer)).json.code, 'must_change', 'new users must change password too');
  await call('POST', '/auth/password', { current: 'ViewerPass123', next: 'ViewerPass456' }, viewer);
  assert.equal((await call('GET', '/users', null, viewer)).status, 403, 'viewer cannot list users');
  assert.equal((await call('POST', '/cvs', { name: 'x', templateId: 'world_bank', data: {} }, viewer)).status, 403, 'viewer cannot save');

  const saved = await call('POST', '/cvs', { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'A B' } }, ck);
  assert.equal(saved.status, 201); const id = saved.json.id; assert.equal(saved.json.rev, 1);
  const put = await call('PUT', `/cvs/${id}`, { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'A C' }, rev: 1 }, ck);
  assert.equal(put.status, 200); assert.equal(put.json.rev, 2);
  const stale = await call('PUT', `/cvs/${id}`, { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'STALE' }, rev: 1 }, ck);
  assert.equal(stale.status, 409, 'stale save is rejected'); assert.equal(stale.json.code, 'conflict');
  assert.equal((await call('GET', `/cvs/${id}`, null, ck)).json.cv.data.nameOfPerson, 'A C', 'stale save did not overwrite');
  assert.equal((await call('PUT', `/cvs/${id}`, { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'A C' } }, ck)).status, 409, 'missing rev is treated as stale');
  assert.equal((await call('PUT', `/cvs/${id}`, { name: 'Test CV', templateId: 'world_bank', data: { nameOfPerson: 'A C' }, force: true }, ck)).status, 200, 'force overwrites');
  assert.equal((await call('GET', `/cvs/${id}/versions`, null, viewer)).json.versions.length, 3, 'every successful save keeps a version');
  assert.equal((await call('GET', `/cvs/${id}`, null, viewer)).json.cv.data.nameOfPerson, 'A C');
  assert.equal((await call('GET', '/cvs?q=A%20C', null, viewer)).json.cvs.length, 1, 'search finds CV content');
  assert.equal((await call('GET', '/cvs?q=zzz', null, viewer)).json.cvs.length, 0);
  assert.equal((await call('GET', '/cvs?template=adb_short', null, viewer)).json.cvs.length, 0);
  const vs = (await call('GET', `/cvs/${id}/versions`, null, viewer)).json.versions;
  assert.equal((await call('POST', `/cvs/${id}/versions/${vs[vs.length - 1].id}/restore`, null, ck)).status, 200);
  assert.equal((await call('GET', `/cvs/${id}`, null, ck)).json.cv.data.nameOfPerson, 'A B', 'restored first version');
  const stats = (await call('GET', '/stats', null, viewer)).json;
  assert.equal(stats.total, 1); assert.equal(stats.incompleteCount, 1);
  const zip = await call('POST', '/cvs/bulk-docx', { ids: [id] }, viewer);
  assert.equal(zip.status, 200); assert.equal(zip.res.headers.get('content-type'), 'application/zip');
  assert.equal((await call('POST', '/cvs/bulk-docx', { ids: [] }, viewer)).status, 400);
  assert.equal((await call('GET', '/admin/backup', null, viewer)).status, 403);
  const bk = await call('GET', '/admin/backup', null, ck); assert.equal(bk.status, 200);
  assert.equal((await call('DELETE', `/cvs/${id}`, null, ck)).status, 200);
  assert.equal((await call('GET', `/cvs/${id}`, null, ck)).status, 404);

  // ---- status & tags ----
  assert.equal((await call('POST', '/users', { username: 'eddie', password: 'EditorPass123', role: 'editor' }, ck)).status, 201);
  let ed = (await call('POST', '/auth/login', { username: 'eddie', password: 'EditorPass123' })).cookie;
  await call('POST', '/auth/password', { current: 'EditorPass123', next: 'EditorPass456' }, ed);
  const c2 = await call('POST', '/cvs', { name: 'Tagged', templateId: 'adb_short', data: { x: '1' }, tags: ['Foo', 'foo', 'bad!tag', 'Bridge Design'] }, ed);
  assert.deepEqual(c2.json.tags, ['foo', 'bridge design'], 'tags cleaned, lowercased, de-duplicated'); assert.equal(c2.json.status, 'draft');
  const id2 = c2.json.id;
  assert.equal((await call('PATCH', `/cvs/${id2}/meta`, { status: 'approved' }, ed)).status, 403, 'editor cannot approve');
  assert.equal((await call('PATCH', `/cvs/${id2}/meta`, { status: 'bogus' }, ed)).status, 400);
  assert.equal((await call('PATCH', `/cvs/${id2}/meta`, { status: 'approved' }, ck)).json.status, 'approved', 'admin approves');
  assert.equal((await call('PATCH', `/cvs/${id2}/meta`, { status: 'draft' }, ed)).status, 403, 'editor cannot un-approve');
  const rv = (await call('GET', `/cvs/${id2}`, null, ed)).json.cv.rev;
  const edit = await call('PUT', `/cvs/${id2}`, { name: 'Tagged', templateId: 'adb_short', data: { x: '2' }, rev: rv }, ed);
  assert.equal(edit.json.status, 'review', 'editing an approved CV sends it back to review');
  assert.equal((await call('GET', '/cvs?status=review', null, ed)).json.cvs.length, 1);
  assert.equal((await call('GET', '/cvs?status=approved', null, ed)).json.cvs.length, 0);
  assert.equal((await call('GET', '/cvs?tag=Bridge%20Design', null, ed)).json.cvs.length, 1, 'tag filter');
  assert.equal((await call('GET', '/cvs?tag=nope', null, ed)).json.cvs.length, 0);
  assert.equal((await call('GET', '/tags', null, viewer)).json.tags[0].name, 'foo');
  assert.equal((await call('GET', '/stats', null, viewer)).json.byStatus.review, 1);
  await call('DELETE', `/cvs/${id2}`, null, ck);

  // ---- trash ----
  const t1 = (await call('POST', '/cvs', { name: 'To trash', templateId: 'world_bank', data: { a: 1 } }, ed)).json.id;
  assert.equal((await call('DELETE', `/cvs/${t1}`, null, ed)).status, 200);
  assert.equal((await call('DELETE', `/cvs/${t1}`, null, ed)).status, 404, 'cannot delete twice');
  assert.equal((await call('GET', `/cvs/${t1}`, null, ed)).status, 404, 'trashed CV is hidden');
  assert.equal((await call('GET', '/cvs/trash', null, viewer)).status, 403, 'viewers cannot see the trash');
  const trash = (await call('GET', '/cvs/trash', null, ed)).json;
  assert.ok(trash.cvs.some((c) => c.id === t1 && c.deleted_by === 'eddie'));
  assert.equal((await call('POST', `/cvs/${t1}/restore`, null, ed)).status, 200);
  assert.equal((await call('GET', `/cvs/${t1}`, null, ed)).status, 200, 'restored CV is back');
  assert.equal((await call('POST', `/cvs/${t1}/restore`, null, ed)).status, 404, 'restore only works on trashed CVs');
  await call('DELETE', `/cvs/${t1}`, null, ed);
  assert.equal((await call('DELETE', `/cvs/${t1}/permanent`, null, ed)).status, 403, 'editor cannot purge');
  assert.equal((await call('DELETE', `/cvs/${t1}/permanent`, null, ck)).status, 200, 'admin purges');
  assert.equal((await call('POST', `/cvs/${t1}/restore`, null, ed)).status, 404, 'purged is gone for good');

  // ---- staff directory ----
  assert.equal((await call('POST', '/staff', { name: 'Engr. Test Person', designation: 'Structural Engineer', pec: 'Civil/123' }, viewer)).status, 403, 'viewer cannot add staff');
  assert.equal((await call('POST', '/staff', { name: '  ' }, ed)).status, 400);
  const st = await call('POST', '/staff', { name: 'Engr. Test Person', designation: 'Structural Engineer', pec: 'Civil/123' }, ed); assert.equal(st.status, 201);
  assert.equal((await call('POST', '/staff', { name: 'engr. test person' }, ed)).status, 409, 'duplicate name');
  const sid = st.json.id;
  const sc = await call('POST', '/cvs', { name: 'Staff CV', templateId: 'world_bank', data: { z: 1 }, staffId: sid }, ed);
  assert.equal(sc.json.staff_id, sid);
  assert.equal((await call('POST', '/cvs', { name: 'Bad', templateId: 'world_bank', data: {}, staffId: 9999 }, ed)).status, 400, 'unknown staff');
  assert.equal((await call('GET', `/cvs?staff=${sid}`, null, viewer)).json.cvs[0].staff_name, 'Engr. Test Person');
  assert.equal((await call('GET', '/staff', null, viewer)).json.staff.find((x) => x.id === sid).cv_count, 1);
  assert.equal((await call('PATCH', `/staff/${sid}`, { designation: 'Senior Engineer' }, ed)).status, 200);
  assert.equal((await call('PATCH', `/cvs/${sc.json.id}/meta`, { staffId: null }, ed)).json.staff_id, null, 'unlink');
  assert.equal((await call('PATCH', `/staff/${sid}`, { active: false }, ed)).status, 200);
  assert.equal((await call('GET', '/staff', null, viewer)).json.staff.some((x) => x.id === sid), false, 'inactive staff are hidden');
  assert.equal((await call('GET', '/staff?all=1', null, viewer)).json.staff.some((x) => x.id === sid), true);
  await call('DELETE', `/cvs/${sc.json.id}`, null, ed); await call('DELETE', `/cvs/${sc.json.id}/permanent`, null, ck);

  assert.equal((await call('PATCH', '/users/1', { active: false }, ck)).status, 400, 'last admin protected');
  const docx = await call('POST', '/cv/generate-docx', { templateId: 'world_bank', data: { nameOfPerson: 'A B' } }, viewer);
  assert.equal(docx.status, 200); assert.match(docx.res.headers.get('content-type'), /wordprocessingml/);
  assert.equal((await call('POST', '/cv/generate-docx', {}, viewer)).status, 400);
  const snaps = fs.readdirSync(path.join(dir, 'backups')).filter((f) => f.endsWith('.db'));
  assert.equal(snaps.length, 1, 'a daily auto-backup is written at start');
  console.log('API tests passed');
  done(0);
} catch (e) { console.error('API test FAILED:', e.message); done(1); }
