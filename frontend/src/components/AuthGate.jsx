import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const inp = 'w-full text-sm border border-emerald-300 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-700';

export function AuthGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = checking
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  useEffect(() => { api('/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  if (user === undefined) return <div className="p-10 text-sm text-emerald-800">Loading…</div>;
  if (user) return children(user, async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); });
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    try { setUser((await api('/auth/login', { method: 'POST', body: f })).user); } catch (x) { setErr(x.message); }
  };
  return (
    <div className="min-h-screen bg-emerald-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white border border-emerald-200 rounded-2xl shadow-md p-7 w-full max-w-sm space-y-4">
        <div><div className="text-lg font-bold text-emerald-950">NESPAK CV Manager</div><div className="text-xs text-emerald-800/80">Sign in to continue</div></div>
        <input className={inp} placeholder="Username" autoFocus value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
        <input className={inp} type="password" placeholder="Password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{err}</div>}
        <button className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold py-2 rounded-lg cursor-pointer">Sign in</button>
      </form>
    </div>
  );
}
