import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { LoginVisual } from './LoginVisual.jsx';

const inp = 'w-full text-sm border border-slate-300 rounded-md px-3 py-2 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20';

export function AuthGate({ children }) {
  const [user, setUser] = useState(undefined); // undefined = checking
  const [f, setF] = useState({ username: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api('/auth/me').then((r) => setUser(r.user)).catch(() => setUser(null)); }, []);
  if (user === undefined) return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500" role="status">Loading…</div>;
  if (user?.must_change) return <ForcedPasswordChange onDone={() => setUser({ ...user, must_change: 0 })} onLogout={async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); }} />;
  if (user) return children(user, async () => { await api('/auth/logout', { method: 'POST' }).catch(() => {}); setUser(null); });
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { setUser((await api('/auth/login', { method: 'POST', body: f })).user); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return <LoginScreen f={f} setF={setF} err={err} busy={busy} onSubmit={submit} />;
}

// Same look as the NESPAK DCMS sign-in: green banner, welcome card on the left, branded panel on the right, green footer bar.
function LoginScreen({ f, setF, err, busy, onSubmit }) {
  const [show, setShow] = useState(false);
  const [demo, setDemo] = useState(false);
  useEffect(() => { api('/health').then((r) => setDemo(!!r.demo)).catch(() => {}); }, []);
  const field = 'w-full h-10 px-3.5 text-sm rounded-[10px] border-[1.5px] border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition';
  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-white">
      <header className="relative shrink-0 overflow-hidden bg-gradient-to-r from-[#022c1e] via-emerald-700 to-teal-600 border-b-[3px] border-amber-300/70 shadow-lg shadow-emerald-900/30">
        <div aria-hidden="true" className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
        <div aria-hidden="true" className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-300/10" />
        <div aria-hidden="true" className="absolute right-40 -bottom-32 w-64 h-64 rounded-full bg-amber-200/10" />
        <div className="relative max-w-[1360px] mx-auto px-5 py-2.5 flex items-center gap-5">
          <img src="/login/cv-manager-logo.svg" alt="" className="h-20 w-[88px] shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,.35)]" />
          <div className="min-w-0">
            <h1 className="text-white font-extrabold uppercase tracking-wide text-xl sm:text-2xl leading-tight drop-shadow">CV <span className="text-amber-200">Manager</span></h1>
            <div className="text-emerald-100 text-xs sm:text-[13px] font-semibold uppercase tracking-[0.18em] mt-1">Professional CVs &middot; Template &middot; Fill &middot; Print</div>
          </div>
          <div className="ml-auto hidden md:flex items-center gap-3">
            <div className="text-right leading-tight">
              <div className="text-white text-xs font-bold uppercase tracking-wider">NESPAK</div>
              <div className="text-emerald-100 text-[11px] font-semibold">Islamabad Office</div>
            </div>
            <img src="/login/nespak-logo.png" alt="NESPAK" className="h-11 w-auto bg-white rounded-lg p-1.5 shadow-md" />
          </div>
        </div>
      </header>

      <main className="flex-1 min-h-0 grid lg:grid-cols-[40%_60%]">
        <section className="relative flex items-center justify-center p-6 bg-emerald-900 overflow-y-auto">
          <div aria-hidden="true" className="absolute -inset-8 bg-[url(/login/quaid-poster.png)] bg-cover bg-[30%_30%] blur-[20px] brightness-90 saturate-110" />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-emerald-500/40 to-emerald-900/50" />
          <form onSubmit={onSubmit} className="relative w-full max-w-[400px] bg-white border border-emerald-200 rounded-2xl shadow-2xl shadow-black/40 px-8 py-6 space-y-4">
            <div className="text-center">
              <img src="/login/nespak-logo.png" alt="NESPAK" className="h-14 w-auto mx-auto mb-2" />
              <h2 className="text-xl font-bold text-emerald-950">Welcome to CV Manager</h2>
              <p className="text-sm text-slate-500">Please sign-in to your account!</p>
            </div>
            {demo && <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-[10px] px-3 py-2"><b>Demo:</b> type any name and password to get in (you become an admin). Data here is temporary.</div>}
            {err && <div role="alert" className="text-sm text-rose-800 bg-rose-50 border border-rose-200 rounded-[10px] px-4 py-3">{err}</div>}
            <div>
              <label htmlFor="u" className="block text-[13px] font-semibold text-emerald-950 mb-1.5">User Name / Login ID</label>
              <input id="u" className={field} placeholder="Enter username" autoComplete="username" autoFocus value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
            </div>
            <div>
              <label htmlFor="p" className="block text-[13px] font-semibold text-emerald-950 mb-1.5">Password</label>
              <div className="relative">
                <input id="p" className={`${field} pr-16`} type={show ? 'text' : 'password'} placeholder="Enter password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 text-[11.5px] font-semibold px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-700 cursor-pointer">{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            <button disabled={busy || !f.username || !f.password} className="w-full h-11 rounded-[10px] bg-gradient-to-br from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 text-white text-[15px] font-semibold shadow-md shadow-emerald-600/30 cursor-pointer transition">{busy ? 'Signing in…' : 'Sign in'}</button>
            <p className="text-center text-xs text-slate-400">Version 1.0</p>
            <p className="text-center text-xs font-semibold text-emerald-800">NESPAK Islamabad Office</p>
          </form>
        </section>

        <LoginVisual />
      </main>

      <footer className="shrink-0 h-10 flex items-center justify-center px-5 text-xs font-medium text-white bg-gradient-to-r from-emerald-800 via-emerald-600 to-emerald-800">
        &copy; {new Date().getFullYear()} National Engineering Services Pakistan (Pvt.) Limited. All rights reserved.
      </footer>
    </div>
  );
}

function ForcedPasswordChange({ onDone, onLogout }) {
  const [f, setF] = useState({ current: '', next: '', again: '' });
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (f.next !== f.again) return setErr('The new passwords do not match.');
    try { await api('/auth/password', { method: 'POST', body: { current: f.current, next: f.next } }); onDone(); } catch (x) { setErr(x.message); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 w-full max-w-sm space-y-4">
        <div><h1 className="text-lg font-semibold text-slate-900">Choose a new password</h1><p className="text-xs text-slate-500">You must replace your temporary password before continuing (min 10 characters).</p></div>
        <input className={inp} type="password" autoComplete="current-password" placeholder="Current (temporary) password" value={f.current} onChange={set('current')} />
        <input className={inp} type="password" autoComplete="new-password" placeholder="New password" value={f.next} onChange={set('next')} />
        <input className={inp} type="password" autoComplete="new-password" placeholder="Repeat new password" value={f.again} onChange={set('again')} />
        {err && <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{err}</div>}
        <button className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold py-2 rounded-md cursor-pointer">Save password</button>
        <button type="button" onClick={onLogout} className="w-full text-xs text-slate-500 hover:text-slate-800 cursor-pointer">Sign out</button>
      </form>
    </div>
  );
}
