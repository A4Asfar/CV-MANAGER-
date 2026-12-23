import { useEffect, useRef } from 'react';

const BULBS = ['#ef4444', '#facc15', '#a78bfa', '#34d399', '#f472b6', '#60a5fa'];

// Right-hand panel of the sign-in page: NESPAK building, poster, festive lights and falling snow (same as the DCMS sign-in).
export function LoginVisual() {
  const canvas = useRef(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const ctx = c.getContext('2d');
    let w = 0, h = 0, raf = 0;
    const size = () => { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight; };
    size();
    window.addEventListener('resize', size);
    const flakes = Array.from({ length: 130 }, (_, n) => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() ** 2 * 3.2, v: 0.35 + Math.random() * 0.9, d: Math.random() * 6.283,
      a: [Math.PI / 2, Math.PI / 2.6 + Math.random() * 0.2, Math.PI * 0.62 - Math.random() * 0.2][n % 3], o: 0.45 + Math.random() * 0.5 }));
    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.x += Math.cos(f.a) * f.v * 0.28 / w; f.y += Math.sin(f.a) * f.v * 0.28 / h; f.d += 0.004;
        if (f.y > 1 || f.x > 1 || f.x < 0) { f.x = Math.random(); f.y = 0; }
        ctx.beginPath(); ctx.arc(f.x * w + Math.sin(f.d) * 18, f.y * h, f.r, 0, 6.283);
        ctx.fillStyle = `rgba(255,255,255,${f.o})`; ctx.shadowColor = 'rgba(255,255,255,0.9)'; ctx.shadowBlur = f.r * 2; ctx.fill();
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', size); };
  }, []);

  return (
    <aside className="absolute inset-0 lg:relative lg:inset-auto overflow-hidden bg-[#03271b] isolate" aria-hidden="true">
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(160deg,rgba(6,95,70,.55),rgba(5,150,105,.3)),url(/login/nespak-building.png)] bg-cover bg-[50%_45%] saturate-90 brightness-95" />
      <img src="/login/quaid-poster.png" alt="" className="absolute inset-0 w-full h-full object-cover object-[38%_30%] opacity-55 contrast-105 saturate-110 brightness-[.8] lg:brightness-100" />
      <div className="absolute inset-0 lg:hidden bg-[linear-gradient(to_bottom,rgba(4,60,42,.3),rgba(2,30,20,.6))]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_top,rgba(2,30,20,.92)_0%,rgba(2,30,20,.55)_28%,transparent_55%),linear-gradient(to_bottom,rgba(2,30,20,.5)_0%,transparent_22%)]" />
      <div className="login-lights absolute top-0 inset-x-0 h-[34px] flex justify-around items-start border-t-2 border-black/35">
        {Array.from({ length: 28 }, (_, i) => <span key={i} style={{ background: BULBS[i % 6], animationDelay: `${(i % 6) * 0.8}s`, color: BULBS[i % 6] }} />)}
      </div>
      <canvas ref={canvas} className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className="hidden lg:block absolute top-[52px] right-7 text-center text-amber-200 [font-family:'Brush_Script_MT','Segoe_Script',cursive] text-[clamp(30px,5.4vh,44px)] leading-none [text-shadow:0_2px_8px_rgba(0,0,0,.4)]">
        <span className="block font-sans text-xs tracking-[6px]">HAPPY</span>New Year
      </div>
      <div className="hidden lg:block absolute bottom-0 inset-x-0 px-[6%] pb-[5vh] text-white [text-shadow:0_2px_8px_rgba(0,0,0,.4)]">
        <div className="font-extrabold tracking-[1.5px] text-[clamp(15px,2.6vh,24px)]">QUAID-I-AZAM DAY</div>
        <div className="font-black tracking-[2px] text-amber-200 leading-tight mb-1.5 text-[clamp(22px,4.4vh,38px)]">25 DECEMBER</div>
        <div className="italic font-semibold leading-snug opacity-95 text-[clamp(13px,2.1vh,17px)]">&ldquo;Failure is a word unknown to me.&rdquo;
          <span className="block not-italic text-xs mt-0.5 opacity-85">&mdash; Quaid-i-Azam Muhammad Ali Jinnah</span></div>
      </div>
    </aside>
  );
}
