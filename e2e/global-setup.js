// The first admin must replace the temporary password; do it once through the API so tests can just sign in.
export const ADMIN = { username: 'admin', password: 'E2eFinalPassword2' };

export default async function globalSetup(config) {
  const base = config.projects[0].use.baseURL + '/api';
  const login = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'admin', password: 'E2eTempPassword1' }) });
  if (!login.ok) throw new Error('E2E setup: admin login failed ' + login.status);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const r = await fetch(base + '/auth/password', { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify({ current: 'E2eTempPassword1', next: ADMIN.password }) });
  if (!r.ok) throw new Error('E2E setup: password change failed ' + r.status);
}
