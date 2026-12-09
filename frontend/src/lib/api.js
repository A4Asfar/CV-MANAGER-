// Thin client for the NESPAK CV backend (proxied to :3001 by Vite in dev).
export async function downloadDocx(templateId, data, layout) {
  const res = await fetch('/api/cv/generate-docx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ templateId, data, layout })
  });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).error || msg; } catch {}
    throw new Error(msg);
  }
  const blob = await res.blob();
  const name = /filename="([^"]+)"/.exec(res.headers.get('Content-Disposition') || '')?.[1] || `NESPAK_${templateId}.docx`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
  return name;
}

export async function uploadCv(file, templateId) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('templateId', templateId);
  const res = await fetch('/api/cv/extract', { method: 'POST', body: fd });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.error || res.statusText);
  return j;
}
