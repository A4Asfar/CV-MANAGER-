import React, { useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const inp = 'w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20';

export function AuthGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = checking
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  if (user === undefined) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500" role="status">Loading…</div>;
  if (user) return children(user, async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); });
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { setUser((await api('/auth/login', { method: 'POST', body: f })).user); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 w-full max-w-sm space-y-5">
        <div className="text-center space-y-3">
          <div className="inline-block bg-emerald-700 text-white font-serif font-bold px-3 py-1.5 rounded tracking-widest text-sm">NESPAK</div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">CV Manager</h1>
            <p className="text-xs text-slate-500">Sign in to continue</p>
          </div>
        </div>
        <div className="space-y-3">
          <div><label htmlFor="u" className="block text-xs font-medium text-slate-600 mb-1">Username</label>
            <input id="u" className={inp} autoComplete="username" autoFocus value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></div>
          <div><label htmlFor="p" className="block text-xs font-medium text-slate-600 mb-1">Password</label>
            <input id="p" className={inp} type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        </div>
        {err && <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{err}</div>}
        <button disabled={busy || !f.username || !f.password} className="w-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold py-2 rounded-md cursor-pointer">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-xs text-slate-400">Internal use only</p>
    </div>
  );
}
