import React from 'react';
import { FileText, Printer, Download, Trash2, Sparkles, RotateCcw, Database, FolderOpen, FileSpreadsheet, LogOut, Save, User, Undo2, Redo2, Moon, Sun, ClipboardCheck } from 'lucide-react';

const btn = 'inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-md border transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 disabled:opacity-50';
const primary = `${btn} bg-emerald-700 border-emerald-700 text-white hover:bg-emerald-800`;
const secondary = `${btn} bg-white border-slate-300 text-slate-700 hover:bg-slate-50`;
const ghost = 'inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40';

const TEMPLATES = [
  ['world_bank', 'World Bank (full schema)'],
  ['adb_short', 'ADB / Donor (FORM TECH-6)'],
  ['nespak_standard', 'NESPAK Standard'],
  ['custom_builder', 'Custom template builder'],
];

export function AppHeader(p) {
  const { user, canEdit, selectedTemplate, badge, fieldStats, activeView, mobileView } = p;
  const pct = fieldStats.total ? Math.round((fieldStats.filled / fieldStats.total) * 100) : 0;
  return (
    <header className="no-print bg-white border-b border-slate-200 md:sticky top-0 z-30">
      <div className="px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex items-center gap-2.5 mr-2">
          <div className="bg-emerald-700 text-white font-serif font-bold px-2.5 py-1 rounded tracking-widest text-xs">NESPAK</div>
          <h1 className="font-semibold text-sm text-slate-900 tracking-tight">CV Manager</h1>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="template-select" className="text-xs font-medium text-slate-500">Template</label>
          <select
            id="template-select"
            value={selectedTemplate}
            onChange={(e) => p.onSelectTemplate(e.target.value)}
            className="bg-white text-slate-900 text-sm rounded-md px-2.5 py-1 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 cursor-pointer"
          >
            {TEMPLATES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-2 ml-auto flex-wrap">
          {canEdit && <button onClick={p.onSave} className={secondary}><Save className="w-3.5 h-3.5" />Save to library</button>}
          <button onClick={p.onExtract} className={secondary}><Sparkles className="w-3.5 h-3.5" />Import CV</button>
          <button onClick={p.onExportJson} title="Download active template as JSON" className={secondary}><Download className="w-3.5 h-3.5" /><span className="hidden lg:inline">JSON</span></button>
          <button onClick={p.onPrint} className={secondary}><Printer className="w-3.5 h-3.5" /><span className="hidden lg:inline">Print / PDF</span></button>
          <button onClick={p.onDownloadDocx} title="Generate a Word (.docx) file" className={primary}><FileText className="w-3.5 h-3.5" />Download .docx</button>
          <span className="w-px h-6 bg-slate-200 mx-1" />
          <button onClick={p.onOpenAdmin} title="Account & administration" className={ghost}><User className="w-3.5 h-3.5" />{user.username}<span className="text-slate-400">· {user.role}</span></button>
          <button onClick={p.onToggleTheme} title={p.dark ? 'Switch to light mode' : 'Switch to dark mode'} className={ghost}>{p.dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}<span className="sr-only">Toggle theme</span></button>
          <button onClick={p.onLogout} title="Sign out" className={ghost}><LogOut className="w-3.5 h-3.5" /><span className="sr-only">Sign out</span></button>
        </div>
      </div>

      <div className="bg-slate-50 border-t border-slate-200 px-4 py-1.5 flex flex-col sm:flex-row sm:flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 text-slate-600">
          <span className="font-medium">{badge}</span>
          <span className={p.dirty ? 'text-amber-600 font-medium' : 'text-slate-400'} aria-live="polite">
            {p.dirty ? (p.draftSavedAt ? `Unsaved changes · draft kept ${p.draftSavedAt.toLocaleTimeString()}` : 'Unsaved changes') : 'All changes saved'}
          </span>
          <span className="flex items-center gap-2" title={`${fieldStats.filled} of ${fieldStats.total} fields filled, ${fieldStats.blank} blank`}>
            <span className="w-24 h-1.5 rounded-full bg-slate-200 overflow-hidden"><span className="block h-full bg-emerald-600" style={{ width: `${pct}%` }} /></span>
            {fieldStats.filled}/{fieldStats.total} filled
          </span>
        </div>
        <div className="flex items-center gap-1 overflow-x-auto max-w-full whitespace-nowrap pb-0.5 sm:flex-wrap sm:overflow-visible">
          <button onClick={p.onUndo} disabled={!p.canUndo} title="Undo (Ctrl+Z)" className={`${ghost} disabled:opacity-40`}><Undo2 className="w-3.5 h-3.5" /><span className="sr-only">Undo</span></button>
          <button onClick={p.onRedo} disabled={!p.canRedo} title="Redo (Ctrl+Y)" className={`${ghost} disabled:opacity-40`}><Redo2 className="w-3.5 h-3.5" /><span className="sr-only">Redo</span></button>
          <button onClick={p.onCheck} title="List blank fields" className={ghost}><ClipboardCheck className="w-3.5 h-3.5" />Check{p.missingCount > 0 && <span className="bg-amber-100 text-amber-800 rounded-full px-1.5 text-[10px] font-semibold">{p.missingCount}</span>}</button>
          <span className="w-px h-4 bg-slate-200 mx-1" />
          <button onClick={p.onApplyMaster} title="Fill blank fields from the shared Master Profile" className={ghost}><Database className="w-3.5 h-3.5" />Apply master</button>
          <label className={ghost}><FolderOpen className="w-3.5 h-3.5" />Import JSON
            <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { p.onImportJson(e.target.files[0]); e.target.value = ''; }} />
          </label>
          <button onClick={p.onClear} className={ghost}><Trash2 className="w-3.5 h-3.5" />Clear</button>
          <button onClick={p.onDemoPartial} className={ghost}><FileSpreadsheet className="w-3.5 h-3.5" />Partial demo</button>
          {selectedTemplate !== 'custom_builder' && (
            <button onClick={p.onLoadSample} className={ghost}><RotateCcw className="w-3.5 h-3.5" />{selectedTemplate === 'world_bank' ? 'Load full sample' : 'Reload sample'}</button>
          )}
          {activeView === 'studio' && (
            <div className="flex lg:hidden bg-white rounded-md p-0.5 border border-slate-300 ml-1">
              {[['editor', 'Form'], ['preview', 'A4']].map(([id, label]) => (
                <button key={id} onClick={() => p.setMobileView(id)} className={`px-2 py-0.5 rounded text-xs font-semibold ${mobileView === id ? 'bg-emerald-700 text-white' : 'text-slate-700'}`}>{label}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
