// Thin client for the NESPAK CV backend (proxied to :3001 by Vite in dev).
export const downloadDocx = (templateId, data, layout) =>
  downloadFile('/cv/generate-docx', { method: 'POST', body: { templateId, data, layout } }, `NESPAK_${templateId}.docx`);

export async function uploadCv(file, templateId) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('templateId', templateId);
  const res = await fetch('/api/cv/extract', { method: 'POST', body: fd });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || res.statusText);
  return j;
}

// JSON helper for the authenticated API (session cookie is sent automatically, same origin).
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(j.error || res.statusText); e.status = res.status; e.body = j; throw e; }
  return j;
}

// Authenticated download (zip, db backup…) saved through the browser.
export async function downloadFile(path, { method = 'GET', body } = {}, fallbackName = 'download') {
  const res = await fetch(`/api${path}`, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || res.statusText); }
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
  return name;
}
