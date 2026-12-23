import { FileText, AlertCircle, Sparkles, X } from 'lucide-react';
import { TEMPLATE_CATALOG } from '../data/catalog.js';
import { RAW_SAMPLE_PARTIAL_CV } from '../data/samples.js';
import { RAW_SAMPLE_ADB } from '../data/formSchemas.js';
import { Dialog } from './Dialog.jsx';

// Paste or upload raw CV text and map it into the active template.
export function ExtractorModal({ templateId, text, setText, onUpload, onRun, onClose }) {
  return (
    <Dialog label="Extract raw CV" onClose={onClose} backdrop="bg-emerald-950/25 backdrop-blur-xs" closeOnBackdrop={false} className="bg-white rounded-2xl max-w-2xl w-full shadow-xl border-2 border-emerald-600 overflow-hidden flex flex-col max-h-[90vh]">
          <div className="px-5 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-700" />
              <h2 className="font-bold text-base text-emerald-950">
                Extract Raw CV into {TEMPLATE_CATALOG[templateId].badge}
              </h2>
            </div>
            <button
              onClick={() => onClose()}
              className="text-emerald-800 hover:bg-emerald-100 p-1.5 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4 overflow-y-auto bg-white">
            <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-950 space-y-1">
              <p className="font-bold flex items-center gap-1.5 text-emerald-800">
                <AlertCircle className="w-4 h-4 text-emerald-700" />
                Template-Specific Extraction & Blank-Field Rule:
              </p>
              <p>
                Raw text is mapped strictly into{' '}
                <strong>{TEMPLATE_CATALOG[templateId].name}</strong> fields. Any field
                missing from your input stays strictly <strong>blank ("")</strong>—never
                auto-filled or copied from another template.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setText(RAW_SAMPLE_PARTIAL_CV)}
                className="text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-lg border border-emerald-300 transition cursor-pointer"
              >
                Load Partial Junior Engineer CV (Test Blanks)
              </button>
              <button
                onClick={() => setText(RAW_SAMPLE_ADB)}
                className="text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-lg border border-emerald-300 transition cursor-pointer"
              >
                Load Water/ADB Specialist Sample
              </button>
              <button
                onClick={() => setText('')}
                className="text-xs font-semibold bg-white hover:bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200 transition cursor-pointer"
              >
                Clear Text
              </button>
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); onUpload(e.dataTransfer.files[0]); }}
              className="block border-2 border-dashed border-emerald-400 bg-emerald-50/50 hover:bg-emerald-50 rounded-xl p-5 text-center cursor-pointer">
              <div className="text-sm font-bold text-emerald-900">Drop a CV here or click to upload</div>
              <div className="text-[11px] text-emerald-800/80">.pdf, .docx, .txt — read on the server; fields not found stay blank (.doc: save as .docx first)</div>
              <input type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={(e) => { onUpload(e.target.files[0]); e.target.value = ''; }} />
            </label>

            <div>
              <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                Paste Raw CV Text:
              </label>
              <textarea
                rows={10}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full font-mono text-xs border border-emerald-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 bg-emerald-50/30 text-emerald-950"
              />
            </div>
          </div>

          <div className="px-5 py-3.5 bg-emerald-50/70 border-t border-emerald-200 flex items-center justify-end gap-2.5">
            <button
              onClick={() => onClose()}
              className="px-4 py-2 text-xs font-semibold text-emerald-900 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-lg transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              onClick={onRun}
              className="px-4 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Extract into Active Template
            </button>
          </div>
    </Dialog>
  );
}
