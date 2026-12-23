// Shared look for every screen: green banner on top, green footer at the bottom, round NESPAK badge for cards.

export function BrandBanner() {
  return (
    <header className="no-print relative shrink-0 overflow-hidden bg-gradient-to-r from-[#022c1e] via-emerald-700 to-teal-600 border-b-[3px] border-amber-300/70 shadow-lg shadow-emerald-900/30">
      <div aria-hidden="true" className="absolute inset-0 opacity-[0.12] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:20px_20px]" />
      <div aria-hidden="true" className="absolute -right-24 -top-24 w-80 h-80 rounded-full bg-emerald-300/10" />
      <div aria-hidden="true" className="absolute right-40 -bottom-32 w-64 h-64 rounded-full bg-amber-200/10" />
      <div className="relative max-w-[1360px] mx-auto px-4 sm:px-5 py-[clamp(4px,1.2vh,10px)] flex items-center gap-3 sm:gap-5">
        <img src="/login/cv-manager-logo.svg" alt="" className="h-[clamp(40px,10.5vh,80px)] w-auto aspect-[240/220] shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,.35)]" />
        <div className="min-w-0">
          <h1 className="text-white font-extrabold uppercase tracking-wide text-[clamp(16px,3.2vh,24px)] leading-tight drop-shadow">CV <span className="text-amber-200">Manager</span></h1>
          <div className="text-emerald-100 text-[clamp(9px,1.7vh,13px)] font-semibold uppercase tracking-[0.1em] sm:tracking-[0.18em] mt-0.5 sm:mt-1">Professional CVs &middot; Template &middot; Fill &middot; Print</div>
        </div>
      </div>
    </header>
  );
}

export function BrandFooter() {
  return (
    <footer className="no-print shrink-0 min-h-10 py-2 flex items-center justify-center px-5 text-center text-xs font-medium text-white bg-gradient-to-r from-emerald-800 via-emerald-600 to-emerald-800">
      &copy; {new Date().getFullYear()} National Engineering Services Pakistan (Pvt.) Limited. All rights reserved.
    </footer>
  );
}

// Round gold-ringed badge with the NESPAK mark and "1973 - 2026 / 50+ years experience" lettering.
export function BadgeLogo({ className = 'w-24 h-24' }) {
  return (
    <div className={`relative mx-auto drop-shadow-[0_4px_10px_rgba(6,95,70,0.25)] ${className}`}>
      <svg viewBox="0 0 200 200" width="100%" height="100%" aria-hidden="true">
        <defs>
          <path id="badgeArcTop" d="M26,100 a74,74 0 0,1 148,0" />
          <path id="badgeArcBottom" d="M10,100 a90,90 0 0,0 180,0" />
        </defs>
        <circle cx="100" cy="100" r="97" fill="#fffdf2" stroke="#c9a227" strokeWidth="4" />
        <circle cx="100" cy="100" r="64" fill="#ffffff" stroke="#c9a227" strokeWidth="1.5" />
        <text fontSize="16" fontWeight="800" letterSpacing="2" fill="#065f46" fontFamily="Arial, sans-serif" textAnchor="middle"><textPath href="#badgeArcTop" startOffset="50%">1973 &#8211; 2026</textPath></text>
        <text fontSize="13" fontWeight="800" letterSpacing="1" fill="#065f46" fontFamily="Arial, sans-serif" textAnchor="middle"><textPath href="#badgeArcBottom" startOffset="50%">50+ YEARS EXPERIENCE</textPath></text>
      </svg>
      <img src="/login/nespak-logo.png" alt="NESPAK" className="absolute top-1/2 left-1/2 w-[52%] h-auto -translate-x-1/2 -translate-y-1/2 object-contain" />
    </div>
  );
}
