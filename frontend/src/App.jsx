import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
FileText,
  Printer,
  Download,
  Trash2,
  Plus,
  Lock,
  Edit3,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Layers,
  BarChart3,
  User,
  GraduationCap,
  Briefcase,
  Award,
  Code,
  X,
  Eye,
  FileCheck2,
  Server,
  Database,
  LayoutGrid,
  Play,
  ZoomIn,
  ZoomOut,
  Check,
  Copy,
  ShieldCheck,
  Activity,
  FolderOpen,
  ArrowRight,
  BookOpen,
  FileSpreadsheet
} from 'lucide-react';
import { createBlankWorldBankData } from './data/schemas.js';
import { SAMPLE_WORLD_BANK_FULL_DATA, RAW_SAMPLE_PARTIAL_CV } from './data/samples.js';
import { CvMeta } from './components/CvMeta.jsx';
import { ConflictDialog } from './components/ConflictDialog.jsx';
import { Dashboard } from './components/Dashboard.jsx';
import { CompletenessPanel } from './components/CompletenessPanel.jsx';
import { useUndo, useDraft, useTheme, useEscape } from './lib/useEditor.js';
import { missingFields } from './lib/completeness.js';
import { TemplateRegistry } from './components/TemplateRegistry.jsx';
import { StaffBank } from './components/StaffBank.jsx';
import { AppHeader } from './components/AppHeader.jsx';
import { TEMPLATE_CATALOG, STAFF_CV_BANK, API_ENDPOINTS } from './data/catalog.js';
import { createBlankBuilderData } from './lib/builder.js';
import { CustomBuilderEditor } from './components/CustomBuilderEditor.jsx';
import { CustomBuilderPreview } from './components/CustomBuilderPreview.jsx';
import { extractIntoTemplate } from './lib/extract.js';
import { downloadDocx } from './lib/api.js';
import { WorldBankFormEditor } from './components/WorldBankFormEditor.jsx';
import { mapFromMaster, toMaster, mergeBlank } from './lib/master.js';
import { StructureMap } from './components/StructureMap.jsx';
import { SchemaEditor } from './components/SchemaEditor.jsx';
import { SchemaPreview } from './components/SchemaPreview.jsx';
import { uploadCv } from './lib/api.js';
import { AdminPanel } from './components/AdminPanel.jsx';
import { SavedCvs } from './components/SavedCvs.jsx';
import { api } from './lib/api.js';
import { ModernPreview } from './components/ModernPreview.jsx';
import { SCHEMAS, blankFromSchema, countFields, SAMPLE_ADB_SCHEMA_DATA, SAMPLE_STANDARD_DATA, RAW_SAMPLE_ADB } from './data/formSchemas.js';
import { WorldBankPreview } from './components/WorldBankPreview.jsx';

const ICONS = { User, GraduationCap, Briefcase, Award, FileCheck2 };

export default function App({ user, onLogout }) {
  const canEdit = user.role !== 'viewer';
  const [adminOpen, setAdminOpen] = useState(false);
  const [libKey, setLibKey] = useState(0);
  const [cvId, setCvId] = useState(null);
  const [cvRev, setCvRev] = useState(null); // revision of the library CV we loaded; guards against overwriting others' saves
  const [conflict, setConflict] = useState(null);
  const [meta, setMeta] = useState({ status: 'draft', tags: [] });
  const [activeView, setActiveView] = useState('studio');
  const [selectedTemplate, setSelectedTemplate] = useState('world_bank');
  const [layout, setLayout] = useState('classic');

  // COMPLETELY SEPARATE STATE PER TEMPLATE
  const [wbData, setWbData] = useState(SAMPLE_WORLD_BANK_FULL_DATA);
  const [adbData, setAdbData] = useState(blankFromSchema(SCHEMAS.adb_short));
  const [customData, setCustomData] = useState(blankFromSchema(SCHEMAS.nespak_standard));
  const [builderData, setBuilderData] = useState(createBlankBuilderData());
  const [master, setMaster] = useState(SAMPLE_WORLD_BANK_FULL_DATA);

  const [activeTab, setActiveTab] = useState('sec1');
  const [previewZoom, setPreviewZoom] = useState(100);
  const [isExtractorOpen, setIsExtractorOpen] = useState(false);
  const [rawInputText, setRawInputText] = useState(RAW_SAMPLE_PARTIAL_CV);
  const [toastMessage, setToastMessage] = useState(null);
  const [mobileView, setMobileView] = useState('split');

  // Backend & API Monitor interactive state
  const [selectedEndpoint, setSelectedEndpoint] = useState('extract');
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [apiSimulationLog, setApiSimulationLog] = useState({
    status: '200 OK',
    endpoint: 'POST /api/cv/extract',
    timestamp: '10:49:12 PKT',
    duration: '138 ms',
    blankFieldsPreserved: 1,
    message: 'All 16 NESPAK World Bank headings validated. Unmapped fields strictly preserved as "".'
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const activeTemplateData = useMemo(() => {
    if (selectedTemplate === 'world_bank') return wbData;
    if (selectedTemplate === 'adb_short') return adbData;
    if (selectedTemplate === 'custom_builder') return builderData;
    return customData;
  }, [selectedTemplate, wbData, adbData, customData, builderData]);

  const datas = { world_bank: wbData, adb_short: adbData, nespak_standard: customData, custom_builder: builderData };
  const setters = { world_bank: setWbData, adb_short: setAdbData, nespak_standard: setCustomData, custom_builder: setBuilderData };
  // ---- undo/redo, local draft, unsaved-changes guard, completeness check, theme ----
  const [dark, toggleDark] = useTheme();
  const { undo, redo, canUndo, canRedo } = useUndo(activeTemplateData, setters[selectedTemplate], selectedTemplate);
  const [savedSnap, setSavedSnap] = useState({ world_bank: JSON.stringify(wbData), adb_short: JSON.stringify(adbData), nespak_standard: JSON.stringify(customData), custom_builder: JSON.stringify(builderData) });
  const dirty = useMemo(() => JSON.stringify(activeTemplateData) !== savedSnap[selectedTemplate], [activeTemplateData, selectedTemplate, savedSnap]);
  const markSaved = (tpl, data) => setSavedSnap((m) => ({ ...m, [tpl]: JSON.stringify(data) }));
  const draftSnapshot = useMemo(() => (dirty ? { template: selectedTemplate, layout, cvId, cvRev, datas: datas } : null), [dirty, selectedTemplate, layout, cvId, cvRev, wbData, adbData, customData, builderData]); // eslint-disable-line react-hooks/exhaustive-deps
  const draftApi = useDraft(`nespak_draft_${user.id}`, draftSnapshot);
  const restoreDraft = () => {
    const d = draftApi.accept(); if (!d) return;
    setWbData(d.datas.world_bank); setAdbData(d.datas.adb_short); setCustomData(d.datas.nespak_standard); setBuilderData(d.datas.custom_builder);
    setSelectedTemplate(d.template); setLayout(d.layout || 'classic'); setCvId(d.cvId ?? null); setCvRev(d.cvRev ?? null);
    showToast('Draft restored.');
  };
  useEscape(() => setIsExtractorOpen(false));
  const missing = useMemo(() => missingFields(selectedTemplate, activeTemplateData), [selectedTemplate, activeTemplateData]);
  const saveRef = useRef(null);
  const [check, setCheck] = useState(null); // null | { onContinue?, label? }
  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    const keys = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 's') { e.preventDefault(); if (canEdit) saveRef.current?.(); return; }
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return;
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo(); }
    };
    window.addEventListener('beforeunload', warn); window.addEventListener('keydown', keys);
    return () => { window.removeEventListener('beforeunload', warn); window.removeEventListener('keydown', keys); };
  }, [dirty, undo, redo, canEdit]);

  // Fold `from` into the master, then fill blank fields of `to` from it (never overwrites typed values).
  const carryOver = (from, to) => {
    const m = toMaster(from, datas[from], master);
    setMaster(m);
    const mapped = mapFromMaster(to, m);
    if (mapped) setters[to]((prev) => mergeBlank(prev, mapped));
  };
  const handleImportJSON = async (file) => {
    if (!file) return;
    try {
      const obj = JSON.parse(await file.text());
      if (obj.templateId && obj.bodyData && setters[obj.templateId]) {
        setters[obj.templateId](obj.bodyData);
        setMaster((m) => toMaster(obj.templateId, obj.bodyData, m));
        setSelectedTemplate(obj.templateId);
        setActiveTab('sec1');
        showToast(`Imported ${obj.templateId} JSON.`);
      } else if (obj.nameOfPerson !== undefined) {
        setMaster(obj);
        showToast('Master Profile imported. Click "Apply Master" to fill blank fields.');
      } else showToast('Unrecognised JSON file.');
    } catch {
      showToast('Could not read that JSON file.');
    }
  };

  const handleSelectTemplate = (newTemplateId, switchToStudio = false, newLayout = 'classic') => {
    setLayout(newLayout);
    carryOver(selectedTemplate, newTemplateId);
    setSelectedTemplate(newTemplateId);
    setActiveTab('sec1');
    if (newTemplateId === 'world_bank') setRawInputText(RAW_SAMPLE_PARTIAL_CV);
    else if (newTemplateId === 'adb_short') setRawInputText(RAW_SAMPLE_ADB);
    else setRawInputText('');
    if (switchToStudio) setActiveView('studio');
    showToast(
      `Switched to "${TEMPLATE_CATALOG[newTemplateId].name}" — loaded its independent schema.`
    );
  };

  const handleLoadStaffFromBank = (staffItem) => {
    setSelectedTemplate(staffItem.templateId);
    setActiveTab('sec1');
    if (staffItem.templateId === 'world_bank') setWbData(staffItem.data);
    else if (staffItem.templateId === 'adb_short') setAdbData(staffItem.data);
    else setCustomData(staffItem.data);
    setMaster((m) => toMaster(staffItem.templateId, staffItem.data, m));
    setActiveView('studio');
    showToast(`Loaded "${staffItem.staffName}" into CV Studio.`);
  };

  // Compute active template's filled vs blank field stats
  const fieldStats = useMemo(() => {
    if (SCHEMAS[selectedTemplate]) return countFields(SCHEMAS[selectedTemplate], selectedTemplate === 'adb_short' ? adbData : customData);
    let scalarValues = [];
    if (selectedTemplate === 'world_bank') {
      scalarValues = [
        wbData.proposedPosition,
        wbData.nameOfFirm,
        wbData.nameOfPerson,
        wbData.nationality,
        wbData.dobAndPlace,
        wbData.profession,
        wbData.positionInFirm,
        wbData.specializationInFirm,
        wbData.yearOfJoining,
        wbData.pecRegistration,
        wbData.keyQualificationSummary,
        wbData.thesisTitle,
        wbData.certificationDate
      ];
    } else if (selectedTemplate === 'custom_builder') {
      scalarValues = builderData.blocks.map((b) => (b.title || '').trim());
    }
    const filled = scalarValues.filter((v) => v && v.trim() !== '').length;
    return {
      filled,
      total: scalarValues.length,
      blank: scalarValues.length - filled
    };
  }, [selectedTemplate, wbData, adbData, customData, builderData]);

  const handleClearActiveToBlank = () => {
    if (selectedTemplate === 'world_bank') setWbData(createBlankWorldBankData());
    else if (selectedTemplate === 'adb_short') setAdbData(blankFromSchema(SCHEMAS.adb_short));
    else if (selectedTemplate === 'custom_builder') setBuilderData(createBlankBuilderData());
    else setCustomData(blankFromSchema(SCHEMAS.nespak_standard));
    showToast('All body fields cleared to blank (""). Headings & tables remain locked.');
  };

  const handleLoadActiveSample = () => {
    if (selectedTemplate === 'world_bank') {
      setWbData(SAMPLE_WORLD_BANK_FULL_DATA);
      showToast('Loaded complete multi-project World Bank CV (all headings & subheadings).');
    } else if (selectedTemplate === 'adb_short') {
      setAdbData(SAMPLE_ADB_SCHEMA_DATA);
      showToast('Loaded ADB / Donor Short Proposal sample CV.');
    } else {
      setCustomData(SAMPLE_STANDARD_DATA);
      showToast('Loaded NESPAK Standard Proposal sample.');
    }
  };

  const handleLoadPartialBlankDemo = () => {
    setSelectedTemplate('world_bank');
    setWbData(extractIntoTemplate('world_bank', RAW_SAMPLE_PARTIAL_CV));
    setActiveTab('sec1');
    showToast(
      'Loaded Junior Engineer partial CV — missing fields (Position in Firm, Trainings, Thesis) left strictly blank!'
    );
  };

  const handleRunExtraction = () => {
    const extracted = extractIntoTemplate(selectedTemplate, rawInputText);
    setMaster((m) => toMaster(selectedTemplate, extracted, m));
    if (selectedTemplate === 'world_bank') setWbData(extracted);
    else if (selectedTemplate === 'adb_short') setAdbData(extracted);
    else if (selectedTemplate === 'custom_builder') setBuilderData(extracted);
    else setCustomData(extracted);
    setIsExtractorOpen(false);
    setActiveView('studio');
    showToast(
      `Extracted into "${TEMPLATE_CATALOG[selectedTemplate].name}". Unmentioned fields left blank.`
    );
  };

  const handleExportJSON = () => {
    const payload = {
      templateId: selectedTemplate,
      templateName: TEMPLATE_CATALOG[selectedTemplate].name,
      exportedAt: new Date().toISOString(),
      bodyData: activeTemplateData
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NESPAK_${selectedTemplate}_CV.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Template JSON exported.');
  };

  const handleUploadCv = async (file) => {
    if (!file) return;
    try {
      const r = await uploadCv(file, selectedTemplate);
      setters[selectedTemplate](r.data);
      setMaster((m) => toMaster(selectedTemplate, r.data, m));
      setRawInputText(r.rawText);
      setIsExtractorOpen(false);
      showToast(`Extracted from ${file.name}. ${r.missingFields.length} fields left blank: ${r.missingFields.slice(0, 4).join(', ')}${r.missingFields.length > 4 ? '…' : ''}`);
    } catch (e) {
      showToast(`Upload failed: ${e.message}`);
    }
  };

  const cvLabel = () => { const d = activeTemplateData; return d.nameOfPerson || d.expertName || d.candidateName || 'Untitled CV'; };
  const handleSaveLibrary = async ({ force = false, asCopy = false } = {}) => {
    setConflict(null);
    try {
      const body = { name: cvLabel() + (asCopy ? ' (copy)' : ''), templateId: selectedTemplate, layout, data: activeTemplateData };
      const update = cvId && !asCopy;
      // Status/tags are sent only for a new CV; for an existing one they change through the meta panel (PATCH),
      // so the server can apply its own rule: editing an approved CV sends it back to review.
      const r = update ? await api('/cvs/' + cvId, { method: 'PUT', body: { ...body, rev: cvRev, force } }) : await api('/cvs', { method: 'POST', body: { ...body, tags: meta.tags, status: meta.status === 'approved' ? 'draft' : meta.status } });
      setCvId(r.id); setCvRev(r.rev); setMeta({ status: r.status, tags: r.tags }); setLibKey((k) => k + 1); markSaved(selectedTemplate, activeTemplateData);
      showToast(asCopy ? 'Saved as a new copy.' : r.status !== meta.status ? 'Saved. Content changed, so the CV went back to "In review".' : 'Saved to library (new version recorded).');
    } catch (e) {
      if (e.body?.code === 'conflict') setConflict(e.message); else showToast('Save failed: ' + e.message);
    }
  };
  useEffect(() => { saveRef.current = handleSaveLibrary; });
  const changeMeta = async (patch) => {
    const prev = meta;
    setMeta((m) => ({ ...m, ...patch }));
    if (!cvId) return;
    try { const r = await api(`/cvs/${cvId}/meta`, { method: 'PATCH', body: patch }); setMeta({ status: r.status, tags: r.tags }); setLibKey((k) => k + 1); }
    catch (e) { setMeta(prev); showToast(e.message); }
  };
  const handleOpenSaved = (cv) => {
    setLayout(cv.layout || 'classic');
    setSelectedTemplate(cv.template_id);
    setters[cv.template_id](cv.data);
    setMaster((m) => toMaster(cv.template_id, cv.data, m));
    markSaved(cv.template_id, cv.data); setCvId(cv.id); setCvRev(cv.rev); setMeta({ status: cv.status, tags: cv.tags }); setActiveTab('sec1'); setActiveView('studio');
    showToast('Opened "' + cv.name + '" from library.');
  };

  const handleDownloadDocx = () => (missing.length ? setCheck({ onContinue: runDownloadDocx, label: 'Export anyway' }) : runDownloadDocx());
  const runDownloadDocx = async () => {
    setCheck(null);
    try {
      const name = await downloadDocx(selectedTemplate, activeTemplateData, layout);
      showToast(`Downloaded ${name}`);
    } catch (e) {
      showToast(`Word export failed: ${e.message}`);
    }
  };

  const handleSimulateApiCall = (ep) => {
    const now = new Date();
    const timeStr = now.toTimeString().split(' ')[0] + ' PKT';
    setSelectedEndpoint(ep.id);
    setApiSimulationLog({
      status: '200 OK',
      endpoint: `${ep.method} ${ep.path}`,
      timestamp: timeStr,
      duration: ep.latency,
      blankFieldsPreserved: fieldStats.blank,
      message:
        ep.id === 'generate_docx'
          ? `Generated NESPAK_${selectedTemplate}_Output.docx with ${fieldStats.filled} populated fields and ${fieldStats.blank} blank cells.`
          : ep.id === 'extract'
          ? `Parsed input into "${TEMPLATE_CATALOG[selectedTemplate].badge}" schema. Preserved ${fieldStats.blank} missing fields as "".`
          : `Returned ${Object.keys(TEMPLATE_CATALOG).length} locked corporate/donor template schemas.`
    });
    showToast(`Simulated ${ep.method} ${ep.path} — 200 OK`);
  };

  const handleCopyPayload = () => {
    const text = JSON.stringify(
      {
        templateId: selectedTemplate,
        strictBlankMode: true,
        data: activeTemplateData
      },
      null,
      2
    );
    navigator.clipboard?.writeText(text);
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
    showToast('JSON payload copied to clipboard.');
  };

  const templateTabs = useMemo(() => {
    if (SCHEMAS[selectedTemplate]) return SCHEMAS[selectedTemplate].groups.map((g) => ({ id: g.id, label: g.label, icon: ICONS[g.icon] }));
    if (selectedTemplate === 'custom_builder') return [{ id: 'sec1', label: 'Document Blocks', icon: Layers }];
    if (selectedTemplate === 'world_bank') {
      return [
        { id: 'sec1', label: '1. Staff Biodata', icon: User },
        { id: 'sec2', label: '2. Qualifications & Trainings', icon: Award },
        { id: 'sec3', label: '3. Education & Ph.D. Thesis', icon: GraduationCap },
        { id: 'sec4', label: '4. Employment & Projects', icon: Briefcase },
        { id: 'sec5', label: '5. Skills & Languages', icon: Code }
      ];
    }
    return [];
  }, [selectedTemplate]);

  const navItems = [
    { id: 'studio', label: 'CV Studio', sub: 'Editor & Live A4', icon: Edit3 },
    { id: 'dashboard', label: 'Dashboard', sub: 'Library Overview', icon: BarChart3 },
    { id: 'templates', label: 'Template Registry', sub: 'Locked Formats', icon: LayoutGrid },
    { id: 'bank', label: 'Staff CV Bank', sub: 'Saved Profiles', icon: FolderOpen },
    { id: 'backend', label: 'Backend & API', sub: 'Node + JSON Engine', icon: Server, adminOnly: true }
  ].filter((n) => !n.adminOnly || user.role === 'admin');

  return (
    <div className="min-h-screen bg-emerald-50/40 text-emerald-950 flex flex-col font-sans">

      <AppHeader
        user={user} canEdit={canEdit} selectedTemplate={selectedTemplate} badge={TEMPLATE_CATALOG[selectedTemplate].badge}
        fieldStats={fieldStats} activeView={activeView} mobileView={mobileView} setMobileView={setMobileView}
        onSelectTemplate={handleSelectTemplate} onSave={() => handleSaveLibrary()} onExtract={() => setIsExtractorOpen(true)}
        onExportJson={handleExportJSON} onDownloadDocx={handleDownloadDocx} onOpenAdmin={() => setAdminOpen(true)} onLogout={onLogout}
        onPrint={() => { if (activeView !== 'studio') setActiveView('studio'); setTimeout(() => window.print(), 100); }}
        onApplyMaster={() => { carryOver(selectedTemplate, selectedTemplate); showToast('Master Profile applied to blank fields only.'); }}
        dark={dark} onToggleTheme={toggleDark} onUndo={undo} onRedo={redo} canUndo={canUndo} canRedo={canRedo} dirty={dirty} draftSavedAt={draftApi.savedAt} missingCount={missing.length} onCheck={() => setCheck({})}
        onImportJson={handleImportJSON} onClear={handleClearActiveToBlank} onDemoPartial={handleLoadPartialBlankDemo} onLoadSample={handleLoadActiveSample}
      />

      {activeView === 'studio' && <CvMeta status={meta.status} tags={meta.tags} role={user.role} saved={!!cvId} onChange={changeMeta} />}
      {draftApi.draft && (
        <div role="alert" className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex flex-wrap items-center gap-3">
          <span>Unsaved draft found from {new Date(draftApi.draft.savedAt).toLocaleString()}.</span>
          <button onClick={restoreDraft} className="font-semibold underline cursor-pointer">Restore</button>
          <button onClick={draftApi.discard} className="font-semibold underline cursor-pointer">Discard</button>
        </div>
      )}

      {/* Toast Feedback */}
      {toastMessage && (
        <div role="status" aria-live="polite" className="no-print fixed bottom-5 right-5 z-50 bg-white text-emerald-950 border-2 border-emerald-600 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* =====================================================================
          SHELL BODY: LEFT GREEN & WHITE NAVIGATION RAIL + ACTIVE SCREEN
      ===================================================================== */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        <aside className="no-print w-full md:w-56 bg-white border-b md:border-b-0 md:border-r border-emerald-200 flex md:flex-col justify-between shrink-0">
          <nav className="p-2.5 flex md:flex-col gap-1.5 overflow-x-auto w-full">
            <div className="hidden md:block px-2.5 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
              Workspace Screens
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition whitespace-nowrap cursor-pointer border ${
                    isActive
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                      : 'bg-white text-emerald-950 border-transparent hover:bg-emerald-50 hover:border-emerald-200'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-emerald-700'
                    }`}
                  />
                  <div>
                    <div className="text-xs font-bold leading-tight">{item.label}</div>
                    <div
                      className={`text-[10px] hidden md:block mt-0.5 ${
                        isActive ? 'text-emerald-100' : 'text-emerald-700/75'
                      }`}
                    >
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          <div className="hidden md:block p-3 m-2.5 border border-slate-200 rounded-lg text-[11px] text-slate-500 space-y-1">
            <div className="font-semibold text-slate-700">Shortcuts</div>
            <div><kbd className="font-mono">Ctrl+S</kbd> save to library</div>
            <div><kbd className="font-mono">Ctrl+Z</kbd> / <kbd className="font-mono">Ctrl+Y</kbd> undo / redo</div>
            <div><kbd className="font-mono">Esc</kbd> close dialog</div>
          </div>
        </aside>

        {/* ===================================================================
            SCREEN 1: CV STUDIO (SPLIT-SCREEN FORM EDITOR + LIVE A4 PREVIEW)
        =================================================================== */}
        {activeView === 'studio' && (
          <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
            {/* LEFT PANEL (45%): STEP-PILL FORM EDITOR */}
            <section
              className={`no-print w-full lg:w-[45%] bg-white border-r border-emerald-200 flex flex-col h-[calc(100vh-104px)] ${
                mobileView === 'preview' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="px-4 py-2 bg-emerald-50/70 border-b border-emerald-200 flex items-center justify-between gap-2">
                <p className="text-xs text-emerald-950">
                  <span className="font-bold text-emerald-800">Active Schema:</span>{' '}
                  {TEMPLATE_CATALOG[selectedTemplate].name}
                </p>
              </div>

              <StructureMap templateId={selectedTemplate} data={activeTemplateData} />

              {/* Step-Pills Navigation Bar */}
              <div className="px-3 py-2.5 border-b border-emerald-200 bg-white flex flex-wrap gap-1.5 shrink-0">
                {templateTabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full border transition cursor-pointer ${
                        isActive
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                          : 'bg-emerald-50/60 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <Icon
                        className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-emerald-700'}`}
                      />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Editor Body */}
              <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-white">
                {selectedTemplate === 'world_bank' && (
                  <WorldBankFormEditor data={wbData} setData={setWbData} activeTab={activeTab} />
                )}
                {selectedTemplate === 'adb_short' && (
                  <SchemaEditor schema={SCHEMAS.adb_short} data={adbData} setData={setAdbData} activeTab={activeTab} />
                )}
                {selectedTemplate === 'custom_builder' && <CustomBuilderEditor data={builderData} setData={setBuilderData} />}
                {selectedTemplate === 'nespak_standard' && (
                  <SchemaEditor schema={SCHEMAS.nespak_standard} data={customData} setData={setCustomData} activeTab={activeTab} />
                )}
              </div>
            </section>

            {/* RIGHT PANEL (55%): REAL-TIME A4 DOCUMENT PREVIEW */}
            <section
              className={`w-full lg:w-[55%] bg-emerald-50/50 overflow-y-auto h-[calc(100vh-104px)] p-4 sm:p-6 flex flex-col items-center ${
                mobileView === 'editor' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="no-print w-full max-w-[210mm] mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950 bg-white px-3.5 py-2 rounded-xl border border-emerald-200 shadow-2xs">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Eye className="w-3.5 h-3.5 text-emerald-700" />
                  Live Multi-Page A4 Preview — {TEMPLATE_CATALOG[selectedTemplate].badge}
                </span>

                <div className="flex items-center gap-1.5">
                  <span className="text-emerald-700 font-medium mr-1 hidden sm:inline">
                    Zoom:
                  </span>
                  <button
                    onClick={() => setPreviewZoom(85)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                      previewZoom === 85
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <ZoomOut className="w-3 h-3" />
                    85%
                  </button>
                  <button
                    onClick={() => setPreviewZoom(100)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-xs font-semibold cursor-pointer ${
                      previewZoom === 100
                        ? 'bg-emerald-700 text-white border-emerald-700'
                        : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    <ZoomIn className="w-3 h-3" />
                    100%
                  </button>
                </div>
              </div>

              <div
                style={{
                  transform: `scale(${previewZoom / 100})`,
                  transformOrigin: 'top center'
                }}
                className="transition-transform duration-150 w-full flex justify-center"
              >
                <div
                  id="printable-cv-document"
                  className="cv-serif bg-white text-black w-full max-w-[210mm] min-h-[297mm] shadow-md border border-emerald-200 px-[16mm] py-[14mm] text-[11pt] leading-[1.42] flex flex-col justify-between"
                >
                  {selectedTemplate === 'world_bank' && <WorldBankPreview data={wbData} />}
                  {selectedTemplate === 'adb_short' && <SchemaPreview schema={SCHEMAS.adb_short} data={adbData} />}
                  {selectedTemplate === 'custom_builder' && <CustomBuilderPreview data={builderData} />}
                  {selectedTemplate === 'nespak_standard' && (layout === 'classic'
                    ? <SchemaPreview schema={SCHEMAS.nespak_standard} data={customData} />
                    : <ModernPreview layout={layout} data={customData} />)}
                </div>
              </div>
            </section>
          </main>
        )}

        {/* ===================================================================
            SCREEN 2: TEMPLATE REGISTRY
        =================================================================== */}
        {activeView === 'dashboard' && <Dashboard refreshKey={libKey} onOpen={handleOpenSaved} />}
        {activeView === 'templates' && (
          <TemplateRegistry selectedTemplate={selectedTemplate} layout={layout} onSelect={handleSelectTemplate} />
        )}

        {/* ===================================================================
            SCREEN 3: STAFF CV BANK
        =================================================================== */}
        {activeView === 'bank' && (
          <StaffBank onChanged={() => setLibKey((k) => k + 1)} canEdit={canEdit} isAdmin={user.role === 'admin'} libKey={libKey} onOpenSaved={handleOpenSaved} onLoadStaff={handleLoadStaffFromBank}
            onNewBlank={() => { handleClearActiveToBlank(); setActiveView('studio'); }}
            onResetBlank={(id) => { handleSelectTemplate(id, true); handleClearActiveToBlank(); }} />
        )}

        {/* ===================================================================
            SCREEN 4: BACKEND & API MONITOR (100% GREEN & WHITE UI)
        =================================================================== */}
        {activeView === 'backend' && user.role === 'admin' && (
          <main className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
            <div className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center justify-center text-emerald-700">
                  <Server className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-emerald-950">
                    Node.js / Express Backend & Document Engine Monitor
                  </h2>
                  <p className="text-xs text-emerald-800/80">
                    Local Intranet Architecture • React Static Build + Express REST API + docxtemplater
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-300 px-3.5 py-2 rounded-xl text-xs font-bold text-emerald-900">
                <Activity className="w-4 h-4 text-emerald-700" />
                <span>Status: 200 OK • Intranet Offline-Ready</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 space-y-4">
                <div className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3 shadow-2xs">
                  <h3 className="text-sm font-bold text-emerald-950 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    REST API Endpoints
                  </h3>

                  <div className="space-y-2.5">
                    {API_ENDPOINTS.map((ep) => {
                      const isSel = selectedEndpoint === ep.id;
                      return (
                        <div
                          key={ep.id}
                          onClick={() => setSelectedEndpoint(ep.id)}
                          className={`p-3 rounded-xl border transition cursor-pointer ${
                            isSel
                              ? 'bg-emerald-50 border-emerald-600'
                              : 'bg-white border-emerald-200 hover:bg-emerald-50/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-bold bg-emerald-700 text-white px-2 py-0.5 rounded">
                                {ep.method}
                              </span>
                              <code className="text-xs font-mono font-bold text-emerald-950">
                                {ep.path}
                              </code>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSimulateApiCall(ep);
                              }}
                              className="inline-flex items-center gap-1 bg-white hover:bg-emerald-700 hover:text-white text-emerald-800 border border-emerald-300 px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer"
                            >
                              <Play className="w-3 h-3" />
                              Test API
                            </button>
                          </div>
                          <p className="text-xs text-emerald-900/80 mt-1.5">{ep.summary}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border-2 border-emerald-300 rounded-2xl p-4 space-y-2.5 shadow-2xs">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950">
                      Latest Mock API Response Log
                    </span>
                    <span className="text-[11px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                      {apiSimulationLog.status} • {apiSimulationLog.duration}
                    </span>
                  </div>
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 text-xs space-y-1 text-emerald-950">
                    <div>
                      <span className="font-bold">Endpoint:</span>{' '}
                      <code className="font-mono">{apiSimulationLog.endpoint}</code>
                    </div>
                    <div>
                      <span className="font-bold">Timestamp:</span> {apiSimulationLog.timestamp}
                    </div>
                    <div>
                      <span className="font-bold">Blank Fields Preserved:</span>{' '}
                      {apiSimulationLog.blankFieldsPreserved} empty keys (
                      <code className="font-mono">""</code>)
                    </div>
                    <p className="pt-1 text-emerald-900 font-medium">
                      {apiSimulationLog.message}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 bg-white border border-emerald-200 rounded-2xl p-4 flex flex-col justify-between shadow-2xs">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-100">
                    <div>
                      <h3 className="text-sm font-bold text-emerald-950">
                        Live Template JSON Payload Inspector
                      </h3>
                      <p className="text-xs text-emerald-800/80">
                        Active Schema: <strong>{TEMPLATE_CATALOG[selectedTemplate].name}</strong>
                      </p>
                    </div>

                    <button
                      onClick={handleCopyPayload}
                      className="inline-flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer"
                    >
                      {copiedPayload ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-emerald-700" />
                          <span>Copy JSON</span>
                        </>
                      )}
                    </button>
                  </div>

                  <pre className="mt-3 bg-emerald-50/60 border border-emerald-200 rounded-xl p-4 text-xs font-mono text-emerald-950 overflow-auto max-h-[420px] leading-relaxed">
                    {JSON.stringify(
                      {
                        endpoint:
                          API_ENDPOINTS.find((e) => e.id === selectedEndpoint)?.path ||
                          '/api/cv/extract',
                        templateId: selectedTemplate,
                        lockedHeadingsCount:
                          TEMPLATE_CATALOG[selectedTemplate].lockedHeadingsCount,
                        strictBlankFieldRule: true,
                        stats: fieldStats,
                        bodyData: activeTemplateData
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* =====================================================================
          RAW CV EXTRACTOR MODAL
      ===================================================================== */}
      {conflict && <ConflictDialog message={conflict} onClose={() => setConflict(null)} onOverwrite={() => handleSaveLibrary({ force: true })} onCopy={() => handleSaveLibrary({ asCopy: true })} />}
      {check && <CompletenessPanel missing={missing} onClose={() => setCheck(null)} onContinue={check.onContinue} continueLabel={check.label} />}
      {adminOpen && <AdminPanel me={user} onClose={() => setAdminOpen(false)} />}
      {isExtractorOpen && (
        <div className="no-print fixed inset-0 z-50 bg-emerald-950/25 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-xl border-2 border-emerald-600 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-5 py-4 bg-emerald-50 border-b border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-700" />
                <h2 className="font-bold text-base text-emerald-950">
                  Extract Raw CV into {TEMPLATE_CATALOG[selectedTemplate].badge}
                </h2>
              </div>
              <button
                onClick={() => setIsExtractorOpen(false)}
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
                  <strong>{TEMPLATE_CATALOG[selectedTemplate].name}</strong> fields. Any field
                  missing from your input stays strictly <strong>blank ("")</strong>—never
                  auto-filled or copied from another template.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setRawInputText(RAW_SAMPLE_PARTIAL_CV)}
                  className="text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-lg border border-emerald-300 transition cursor-pointer"
                >
                  Load Partial Junior Engineer CV (Test Blanks)
                </button>
                <button
                  onClick={() => setRawInputText(RAW_SAMPLE_ADB)}
                  className="text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3 py-1.5 rounded-lg border border-emerald-300 transition cursor-pointer"
                >
                  Load Water/ADB Specialist Sample
                </button>
                <button
                  onClick={() => setRawInputText('')}
                  className="text-xs font-semibold bg-white hover:bg-emerald-50 text-emerald-800 px-3 py-1.5 rounded-lg border border-emerald-200 transition cursor-pointer"
                >
                  Clear Text
                </button>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleUploadCv(e.dataTransfer.files[0]); }}
                className="block border-2 border-dashed border-emerald-400 bg-emerald-50/50 hover:bg-emerald-50 rounded-xl p-5 text-center cursor-pointer">
                <div className="text-sm font-bold text-emerald-900">Drop a CV here or click to upload</div>
                <div className="text-[11px] text-emerald-800/80">.pdf, .docx, .txt — read on the server; fields not found stay blank (.doc: save as .docx first)</div>
                <input type="file" accept=".pdf,.docx,.doc,.txt" className="hidden" onChange={(e) => { handleUploadCv(e.target.files[0]); e.target.value = ''; }} />
              </label>

              <div>
                <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                  Paste Raw CV Text:
                </label>
                <textarea
                  rows={10}
                  value={rawInputText}
                  onChange={(e) => setRawInputText(e.target.value)}
                  className="w-full font-mono text-xs border border-emerald-300 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 bg-emerald-50/30 text-emerald-950"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-emerald-50/70 border-t border-emerald-200 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setIsExtractorOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-emerald-900 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-lg transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleRunExtraction}
                className="px-4 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg shadow-2xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileText className="w-4 h-4" />
                Extract into Active Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
