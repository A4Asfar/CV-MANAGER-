import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { LoginVisual } from './LoginVisual.jsx';
import { BrandBanner, BrandFooter, BadgeLogo } from './Brand.jsx';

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

// Blurred poster with a green wash behind the card, as on the NESPAK DCMS sign-in.
function PosterBackdrop() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[#04301f]">
      <div className="absolute -inset-8 bg-[url(/login/quaid-poster.png)] bg-cover bg-[30%_30%] blur-[20px] brightness-[.85] saturate-[1.1]" />
      <div className="absolute inset-0 bg-[linear-gradient(160deg,rgba(16,140,96,.38),rgba(6,78,59,.45))]" />
    </div>
  );
}

// Sizes follow the screen HEIGHT (clamp + vh) so the card always fits without scrolling, from phones to large monitors.
const field = 'w-full h-[clamp(34px,5.4vh,42px)] px-3.5 text-sm rounded-[10px] border-[1.5px] border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-4 focus:ring-emerald-600/10 transition';
const label = 'block text-[clamp(11px,1.7vh,13px)] font-semibold text-emerald-950 mb-[clamp(2px,.7vh,6px)]';

function LoginScreen({ f, setF, err, busy, onSubmit }) {
  const [show, setShow] = useState(false);
  return (
    <div className="h-dvh min-h-[480px] flex flex-col overflow-x-hidden bg-white">
      <BrandBanner />

      <main className="relative flex-1 min-h-0 lg:grid lg:grid-cols-[40%_60%]">
        <LoginVisual />
        <section className="relative z-10 flex h-full p-3 sm:p-6 overflow-hidden lg:order-first">
          <div className="hidden lg:block"><PosterBackdrop /></div>
          <form onSubmit={onSubmit} className="relative m-auto w-full max-w-[400px] bg-white border border-emerald-200 rounded-2xl shadow-2xl shadow-black/40 px-[clamp(16px,2.4vw,32px)] py-[clamp(10px,2.2vh,22px)] space-y-[clamp(6px,1.6vh,14px)]">
            <div className="text-center">
              <BadgeLogo className="w-[clamp(52px,11vh,92px)] h-[clamp(52px,11vh,92px)] mb-1" />
              <h2 className="text-[clamp(16px,2.8vh,21px)] font-bold text-emerald-950 leading-tight">Welcome to CV Manager</h2>
              <p className="text-[clamp(11px,1.8vh,14px)] text-slate-500">Please sign-in to your account!</p>
            </div>
            {err && <div role="alert" className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-[10px] px-3 py-2">{err}</div>}
            <div>
              <label htmlFor="u" className={label}>User Name / Login ID</label>
              <input id="u" className={field} placeholder="Enter username" autoComplete="username" autoFocus value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />
            </div>
            <div>
              <label htmlFor="p" className={label}>Password</label>
              <div className="relative">
                <input id="p" className={`${field} pr-16`} type={show ? 'text' : 'password'} placeholder="Enter password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
                <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-2 top-1/2 -translate-y-1/2 text-[11.5px] font-semibold px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-700 hover:border-emerald-600 hover:text-emerald-700 cursor-pointer">{show ? 'Hide' : 'Show'}</button>
              </div>
            </div>
            <button disabled={busy || !f.username || !f.password} className="w-full h-[clamp(36px,5.8vh,44px)] rounded-[10px] bg-gradient-to-br from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 disabled:opacity-50 text-white text-[15px] font-semibold shadow-md shadow-emerald-600/30 cursor-pointer transition">{busy ? 'Signing in…' : 'Sign in'}</button>
            <div className="text-center text-[clamp(10px,1.6vh,12px)] leading-snug">
              <p className="text-slate-400">Version 1.0</p>
              <p className="font-semibold text-emerald-800">NESPAK Islamabad Office</p>
            </div>
          </form>
        </section>
      </main>

      <BrandFooter />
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
    <div className="min-h-dvh flex flex-col overflow-x-hidden bg-white">
      <BrandBanner />
      <main className="relative flex-1 flex p-4 sm:p-6">
      <PosterBackdrop />
      <form onSubmit={submit} className="relative m-auto bg-white border border-emerald-200 rounded-2xl shadow-2xl shadow-black/40 p-6 sm:p-8 w-full max-w-sm space-y-3">
        <BadgeLogo className="w-20 h-20" />
        <div className="text-center"><h2 className="text-lg font-semibold text-slate-900">Choose a new password</h2><p className="text-xs text-slate-500">You must replace your temporary password before continuing (min 10 characters).</p></div>
        <input className={inp} type="password" autoComplete="current-password" placeholder="Current (temporary) password" value={f.current} onChange={set('current')} />
        <input className={inp} type="password" autoComplete="new-password" placeholder="New password" value={f.next} onChange={set('next')} />
        <input className={inp} type="password" autoComplete="new-password" placeholder="Repeat new password" value={f.again} onChange={set('again')} />
        {err && <div role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">{err}</div>}
        <button className="w-full bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold py-2 rounded-md cursor-pointer">Save password</button>
        <button type="button" onClick={onLogout} className="w-full text-xs text-slate-500 hover:text-slate-800 cursor-pointer">Sign out</button>
      </form>
      </main>
      <BrandFooter />
    </div>
  );
}
