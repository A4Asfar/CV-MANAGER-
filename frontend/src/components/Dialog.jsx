import { useEffect, useRef } from 'react';
import { useEscape } from '../lib/useEditor.js';

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Shared modal shell: backdrop, Escape to close, focus moves in, Tab stays inside, focus returns to the opener on close.
export function Dialog({ label, onClose, role = 'dialog', backdrop = 'bg-black/40', className = '', closeOnBackdrop = true, children }) {
  const panel = useRef(null);
  useEscape(onClose);
  useEffect(() => {
    const opener = document.activeElement;
    const first = panel.current.querySelector(FOCUSABLE);
    (first || panel.current).focus();
    return () => { if (opener?.isConnected) opener.focus(); };
  }, []);
  const trap = (e) => {
    if (e.key !== 'Tab') return;
    const items = [...panel.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!items.length) { e.preventDefault(); return; }
    const [a, z] = [items[0], items[items.length - 1]];
    if (e.shiftKey && (document.activeElement === a || document.activeElement === panel.current)) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  return (
    <div className={`no-print fixed inset-0 z-50 flex items-center justify-center p-4 ${backdrop}`} onClick={closeOnBackdrop ? onClose : undefined}>
      <div ref={panel} role={role} aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={trap} onClick={(e) => e.stopPropagation()} className={`outline-none ${className}`}>
        {children}
      </div>
    </div>
  );
}
