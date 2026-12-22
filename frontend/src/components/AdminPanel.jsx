import React, { useEffect, useState } from 'react';
import { useEscape } from '../lib/useEditor.js';
import { api, downloadFile } from '../lib/api.js';

const inp = 'text-xs border border-emerald-300 rounded-lg px-2 py-1.5';
const btn = 'text-xs font-semibold border border-emerald-300 text-emerald-900 hover:bg-emerald-50 rounded-lg px-2.5 py-1 cursor-pointer';

export function AdminPanel({ me, onClose }) {
  useEscape(onClose);
  const [users, setUsers] = useState([]);
  const [log, setLog] = useState([]);
  const [nu, setNu] = useState({ username: '', password: '', role: 'viewer' });
  const [pw, setPw] = useState({ current: '', next: '' });
  const [msg, setMsg] = useState('');
  const [logQ, setLogQ] = useState('');
  const isAdmin = me.role === 'admin';
  const load = () => isAdmin && Promise.all([api('/users'), api('/audit')]).then(([u, a]) => { setUsers(u.users); setLog(a.entries); }).catch((e) => setMsg(e.message));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);
  const run = async (fn, ok) => { try { await fn(); setMsg(ok); load(); } catch (e) { setMsg(e.message); } };
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-label="Account and administration" className="bg-white rounded-xl w-full max-w-3xl max-h-[85vh] overflow-y-auto p-6 space-y-5" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-between"><h2 className="font-bold text-emerald-950">Account & Administration</h2><button className={btn} onClick={onClose}>Close</button></div>
        {msg && <div className="text-xs bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">{msg}</div>}
        <section className="space-y-2"><h3 className="text-sm font-bold text-emerald-900">Change my password</h3>
          <div className="flex gap-2 flex-wrap">
            <input type="password" className={inp} placeholder="Current" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
            <input type="password" className={inp} placeholder="New (min 10 chars)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <button className={btn} onClick={() => run(() => api('/auth/password', { method: 'POST', body: pw }).then(() => setPw({ current: '', next: '' })), 'Password changed.')}>Change</button>
          </div></section>
        {isAdmin && (<>
          <section className="space-y-2"><h3 className="text-sm font-bold text-emerald-900">Users</h3>
            <table className="w-full text-xs"><tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-emerald-100">
                  <td className="py-1.5 font-semibold">{u.username}{!u.active && ' (disabled)'}</td>
                  <td><select className={inp} value={u.role} onChange={(e) => run(() => api(`/users/${u.id}`, { method: 'PATCH', body: { role: e.target.value } }), 'Role updated.')}>
                    {['admin', 'editor', 'viewer'].map((r) => <option key={r}>{r}</option>)}</select></td>
                  <td className="text-right space-x-1">
                    <button className={btn} onClick={() => { const p = prompt(`New password for ${u.username} (min 10 chars):`); if (p) run(() => api(`/users/${u.id}`, { method: 'PATCH', body: { password: p } }), 'Password reset.'); }}>Reset password</button>
                    <button className={btn} onClick={() => run(() => api(`/users/${u.id}`, { method: 'PATCH', body: { active: !u.active } }), u.active ? 'User disabled.' : 'User enabled.')}>{u.active ? 'Disable' : 'Enable'}</button>
                  </td></tr>))}
            </tbody></table>
            <div className="flex gap-2 flex-wrap pt-1">
              <input className={inp} placeholder="Username" value={nu.username} onChange={(e) => setNu({ ...nu, username: e.target.value })} />
              <input type="password" className={inp} placeholder="Password (min 10)" value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} />
              <select className={inp} value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}>{['viewer', 'editor', 'admin'].map((r) => <option key={r}>{r}</option>)}</select>
              <button className={btn} onClick={() => run(() => api('/users', { method: 'POST', body: nu }).then(() => setNu({ username: '', password: '', role: 'viewer' })), 'User created.')}>Add user</button>
            </div></section>
          <section className="space-y-2"><h3 className="text-sm font-bold text-emerald-900">Database backup</h3>
            <p className="text-xs text-slate-500">Downloads a consistent copy of the whole database (users, CVs, versions, audit). Store it somewhere safe.</p>
            <button className={btn} onClick={() => run(() => downloadFile('/admin/backup', {}, 'cvmanager-backup.db'), 'Backup downloaded.')}>Download backup</button></section>
          <section><div className="flex items-center justify-between mb-1"><h3 className="text-sm font-bold text-emerald-900">Audit log (latest 200)</h3>
            <input className={inp} placeholder="Filter (user, action…)" aria-label="Filter audit log" value={logQ} onChange={(e) => setLogQ(e.target.value)} /></div>
            <div className="max-h-48 overflow-y-auto border border-emerald-100 rounded-lg text-[11px] font-mono">
              {log.filter((e) => !logQ || `${e.username} ${e.action} ${e.detail}`.toLowerCase().includes(logQ.toLowerCase())).map((e) => <div key={e.id} className="px-2 py-0.5 border-b border-emerald-50">{e.at} · {e.username || '-'} · {e.action} {e.detail}</div>)}
            </div></section>
        </>)}
      </div>
    </div>
  );
}
