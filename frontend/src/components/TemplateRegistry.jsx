import { useState } from 'react';
import { ArrowRight, FileText, Upload, X } from 'lucide-react';
import { GALLERY } from '../data/catalog.js';

const Thumb = ({ kind }) => {
  const L = (w) => <div className="h-1 bg-emerald-300 rounded mb-1" style={{ width: w }} />;
  const page = 'bg-white border border-emerald-200 shadow-sm w-28 h-full p-2 overflow-hidden';
  if (kind === 'two') return <div className={page + ' flex gap-1 !p-0'}><div className="w-1/3 bg-emerald-700" /><div className="flex-1 p-1.5 pt-2">{L('80%')}{L('100%')}{L('60%')}{L('90%')}{L('70%')}</div></div>;
  if (kind === 'min') return <div className={page}><div className="h-2 w-14 bg-gray-300 rounded mb-1" /><div className="h-0.5 w-6 bg-emerald-600 mb-2" />{L('100%')}{L('90%')}{L('95%')}{L('60%')}</div>;
  if (kind === 'cmp') return <div className={page}><div className="border-b-2 border-emerald-600 mb-1 h-2" />{[...Array(9)].map((_, i) => <div key={i}>{L(`${60 + (i * 7) % 40}%`)}</div>)}</div>;
  if (kind === 'blocks') return <div className={page + ' space-y-1'}>{[0, 1, 2].map((i) => <div key={i} className="border border-dashed border-emerald-400 rounded p-1">{L('70%')}{L('90%')}</div>)}</div>;
  return <div className={page}><div className="border-t-2 border-emerald-700 mb-0.5" /><div className="border-t border-emerald-700 mb-1.5" />{[...Array(5)].map((_, i) => <div key={i}>{L(`${70 + (i * 9) % 30}%`)}</div>)}<div className="border border-emerald-300 h-6 mt-1" /></div>;
};

export function TemplateRegistry({ forStaff, onClearStaff, file, onFile, onSelect }) {
  const [galleryTab, setGalleryTab] = useState('all');
  return (
  <main className="flex-1 overflow-y-auto p-3 sm:p-6 max-w-6xl mx-auto w-full space-y-6">
    <div className="bg-white border border-emerald-200 rounded-2xl p-5 space-y-1 shadow-2xs">
      <h2 className="text-lg font-bold text-emerald-950">Start a new CV</h2>
      <p className="text-xs text-emerald-800/80">Pick a template. You fill in the details once, see the A4 preview live, then print it or download it as a Word file.</p>
      {forStaff && (
        <p className="text-xs bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2 mt-2 flex items-center justify-between gap-3">
          <span>Creating a CV for <b>{forStaff.name}</b>. Their details will be filled in automatically.</span>
          <button onClick={onClearStaff} className="font-semibold underline cursor-pointer">Not for them</button>
        </p>
      )}
    </div>

    <div className="bg-white border border-emerald-200 rounded-2xl p-5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-emerald-950">Already have the person's CV?</h3>
          <p className="text-xs text-emerald-800/80 mt-0.5">Upload it (.pdf, .docx or .txt), then pick a template below. The details are read from the file and filled in for you; anything not found stays blank.</p>
        </div>
        {file ? (
          <div className="flex items-center gap-2 text-xs bg-emerald-50 border border-emerald-300 rounded-lg px-3 py-2">
            <FileText className="w-4 h-4 text-emerald-700" />
            <span className="font-semibold text-emerald-900 max-w-56 truncate" title={file.name}>{file.name}</span>
            <button onClick={() => onFile(null)} aria-label="Remove file" className="text-emerald-800 hover:text-red-700 cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
        ) : (
          <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files[0] ?? null); }}
            className="inline-flex items-center gap-2 text-xs font-semibold bg-white hover:bg-emerald-50 text-emerald-900 border border-emerald-400 border-dashed rounded-lg px-4 py-2.5 cursor-pointer">
            <Upload className="w-4 h-4 text-emerald-700" />Choose or drop a CV file
            <input type="file" accept=".pdf,.docx,.txt" aria-label="Upload an existing CV" className="hidden" onChange={(e) => { onFile(e.target.files[0] ?? null); e.target.value = ''; }} />
          </label>
        )}
      </div>
      {file && <p className="text-xs text-emerald-900 mt-2">Now choose the template this CV should be written in.</p>}
    </div>

    <div className="flex gap-2">
      {[['all', 'All'], ['official', 'Official Formats'], ['modern', 'Modern Print'], ['custom', 'Custom']].map(([k, l]) => (
        <button key={k} onClick={() => setGalleryTab(k)}
          className={`px-4 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${galleryTab === k ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-50'}`}>{l}</button>
      ))}
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {GALLERY.filter((g) => galleryTab === 'all' || g.category === galleryTab).map((g) => {
        return (
          <div key={g.id} className="bg-white rounded-2xl border-2 border-emerald-200 hover:border-emerald-500 transition p-4 flex flex-col gap-3 shadow-2xs">
            <div className="h-44 bg-emerald-50/60 border border-emerald-100 rounded-xl p-3 flex justify-center"><Thumb kind={g.thumb} /></div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-emerald-950">{g.name}</h3>
              <span className="text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">{g.category}</span>
            </div>
            <p className="text-xs text-emerald-900/80 flex-1">{g.desc}</p>
            <button onClick={() => onSelect(g.templateId, g.layout)}
              className="w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer bg-emerald-700 text-white hover:bg-emerald-800">
              {file ? 'Use this template & fill it' : 'Use this template'} <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  </main>
  );
}
