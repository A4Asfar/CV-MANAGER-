import { useCallback, useEffect, useRef, useState } from 'react';

// Undo/redo for one editable value. Typing bursts (<600 ms apart) collapse into one step.
// `resetKey` (e.g. the active template) clears the history.
export function useUndo(value, setValue, resetKey) {
  const past = useRef([]), future = useRef([]), committed = useRef(value), burstBase = useRef(null), timer = useRef(null), skip = useRef(false), key = useRef(resetKey);
  const [flags, setFlags] = useState({ canUndo: false, canRedo: false });
  const bump = useCallback(() => setFlags({ canUndo: past.current.length > 0 || !!timer.current, canRedo: future.current.length > 0 }), []);
  const flush = useCallback(() => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; past.current.push(burstBase.current); future.current = []; committed.current = value; burstBase.current = null; }
  }, [value]);

  useEffect(() => {
    if (key.current !== resetKey) { key.current = resetKey; past.current = []; future.current = []; committed.current = value; clearTimeout(timer.current); timer.current = null; bump(); return; }
    if (skip.current) { skip.current = false; committed.current = value; return; }
    if (value === committed.current) return;
    if (!timer.current) { burstBase.current = committed.current; queueMicrotask(bump); }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null; past.current.push(burstBase.current); if (past.current.length > 100) past.current.shift();
      future.current = []; committed.current = value; bump();
    }, 600);
    return () => clearTimeout(timer.current);
  }, [value, resetKey, bump]);

  const undo = useCallback(() => {
    flush();
    const prev = past.current.pop(); if (prev === undefined) return;
    future.current.push(committed.current); committed.current = prev; skip.current = true; setValue(prev); bump();
  }, [flush, setValue, bump]);
  const redo = useCallback(() => {
    const next = future.current.pop(); if (next === undefined) return;
    past.current.push(committed.current); committed.current = next; skip.current = true; setValue(next); bump();
  }, [setValue, bump]);
  return { undo, redo, ...flags };
}

// Local draft autosave (survives a closed tab / crash). Not a substitute for "Save to library".
export function useDraft(storageKey, snapshot) {
  const [draft, setDraft] = useState(() => { try { return JSON.parse(localStorage.getItem(storageKey)); } catch { return null; } });
  const [savedAt, setSavedAt] = useState(null);
  const armed = useRef(false);
  useEffect(() => {
    if (draft && !armed.current) return; // wait until the user decides about the old draft
    if (!snapshot) { localStorage.removeItem(storageKey); return; } // nothing unsaved -> no draft
    const t = setTimeout(() => {
      try { localStorage.setItem(storageKey, JSON.stringify({ ...snapshot, savedAt: new Date().toISOString() })); setSavedAt(new Date()); } catch { /* storage full or blocked */ }
    }, 1500);
    return () => clearTimeout(t);
  }, [snapshot, storageKey, draft]);
  const discard = () => { armed.current = true; localStorage.removeItem(storageKey); setDraft(null); };
  const accept = () => { armed.current = true; const d = draft; setDraft(null); return d; };
  const clear = () => localStorage.removeItem(storageKey);
  return { draft, savedAt, discard, accept, clear };
}

// Light / dark preference, kept in localStorage and applied as a class on <html>.
export function useTheme() {
  const [dark, setDark] = useState(() => localStorage.getItem('nespak_theme') === 'dark');
  useEffect(() => { document.documentElement.classList.toggle('dark', dark); localStorage.setItem('nespak_theme', dark ? 'dark' : 'light'); }, [dark]);
  return [dark, () => setDark((d) => !d)];
}

// Close a modal on Escape.
export function useEscape(onClose) {
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
}
