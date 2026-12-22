// Browser print / "Save as PDF". The app shell scrolls inside clipped containers, so printing it directly cuts the CV
// after the first page. Instead, while printing we put a clean copy of the CV directly under <body> (see index.css)
// and let the browser paginate it onto A4 pages. Works for the Print button and for Ctrl+P alike.
export function installPrint() {
  let root = null;
  const before = () => {
    const src = document.getElementById('printable-cv-document');
    if (!src) return;
    root = document.createElement('div');
    root.id = 'print-root';
    const copy = src.cloneNode(true);
    copy.removeAttribute('id');
    copy.classList.add('print-doc');
    root.appendChild(copy);
    document.body.appendChild(root);
  };
  const after = () => { root?.remove(); root = null; };
  window.addEventListener('beforeprint', before);
  window.addEventListener('afterprint', after);
  return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); after(); };
}
