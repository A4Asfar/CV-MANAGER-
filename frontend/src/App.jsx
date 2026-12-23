import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import { createBlankWorldBankData } from './data/schemas.js';
import { SAMPLE_WORLD_BANK_FULL_DATA, RAW_SAMPLE_PARTIAL_CV } from './data/samples.js';
import { CvMeta } from './components/CvMeta.jsx';
import { ConflictDialog } from './components/ConflictDialog.jsx';
import { SideNav } from './components/SideNav.jsx';
import { Studio } from './components/Studio.jsx';
import { Toast } from './components/Toast.jsx';
import { BrandBanner, BrandFooter } from './components/Brand.jsx';
import { useUndo, useDraft, useTheme } from './lib/useEditor.js';
import { missingFields } from './lib/completeness.js';
import { TemplateRegistry } from './components/TemplateRegistry.jsx';
import { AppHeader } from './components/AppHeader.jsx';
import { TEMPLATE_CATALOG } from './data/catalog.js';
import { createBlankBuilderData } from './lib/builder.js';
import { extractIntoTemplate } from './lib/extract.js';
import { downloadDocx } from './lib/api.js';
import { mapFromMaster, toMaster, mergeBlank } from './lib/master.js';
import { uploadCv } from './lib/api.js';
import { api } from './lib/api.js';
import { SCHEMAS, blankFromSchema, countFields, SAMPLE_ADB_SCHEMA_DATA, SAMPLE_STANDARD_DATA, RAW_SAMPLE_ADB } from './data/formSchemas.js';

// Heavy or rarely used screens load on demand, keeping the first page small.
const ExtractorModal = lazy(() => import('./components/ExtractorModal.jsx').then((m) => ({ default: m.ExtractorModal })));
const ExtractReview = lazy(() => import('./components/ExtractReview.jsx').then((m) => ({ default: m.ExtractReview })));
const Dashboard = lazy(() => import('./components/Dashboard.jsx').then((m) => ({ default: m.Dashboard })));
const CompletenessPanel = lazy(() => import('./components/CompletenessPanel.jsx').then((m) => ({ default: m.CompletenessPanel })));
const StaffBank = lazy(() => import('./components/StaffBank.jsx').then((m) => ({ default: m.StaffBank })));
const AdminPanel = lazy(() => import('./components/AdminPanel.jsx').then((m) => ({ default: m.AdminPanel })));

export default function App({ user, onLogout }) {
  const canEdit = user.role !== 'viewer';
  const [adminOpen, setAdminOpen] = useState(false);
  const [libKey, setLibKey] = useState(0);
  const [cvId, setCvId] = useState(null);
  const [cvRev, setCvRev] = useState(null); // revision of the library CV we loaded; guards against overwriting others' saves
  const [conflict, setConflict] = useState(null);
  const [review, setReview] = useState(null); // { fileName, templateId } after reading an uploaded CV
  const [meta, setMeta] = useState({ status: 'draft', tags: [], staffId: null });
  const [staffList, setStaffList] = useState([]);
  const [activeView, setActiveView] = useState('templates');
  const [selectedTemplate, setSelectedTemplate] = useState('world_bank');
  const [layout, setLayout] = useState('classic');

  // COMPLETELY SEPARATE STATE PER TEMPLATE
  const [wbData, setWbData] = useState(createBlankWorldBankData);
  const [adbData, setAdbData] = useState(blankFromSchema(SCHEMAS.adb_short));
  const [customData, setCustomData] = useState(blankFromSchema(SCHEMAS.nespak_standard));
  const [builderData, setBuilderData] = useState(createBlankBuilderData());
  const [master, setMaster] = useState(createBlankWorldBankData);

  const [activeTab, setActiveTab] = useState('sec1');
  const [isExtractorOpen, setIsExtractorOpen] = useState(false);
  const [rawInputText, setRawInputText] = useState(RAW_SAMPLE_PARTIAL_CV);
  const [toastMessage, setToastMessage] = useState(null);
  const [mobileView, setMobileView] = useState('editor');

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
  useEffect(() => { api('/staff').then((r) => setStaffList(r.staff)).catch(() => {}); }, [libKey]);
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

  // New CV from a gallery template: always blank (never seeded from the master/sample), optionally for a staff member.
  const [forStaff, setForStaff] = useState(null); // staff member chosen in the directory before picking a template
  const [pendingFile, setPendingFile] = useState(null); // an existing CV chosen on the "New CV" screen, read once a template is picked
  const staffPrefill = (templateId, p) => {
    if (!p) return {};
    if (templateId === 'world_bank') return { nameOfPerson: p.name, positionInFirm: p.designation, pecRegistration: p.pec };
    if (templateId === 'adb_short') return { expertName: p.name };
    if (templateId === 'nespak_standard') return { candidateName: p.name };
    return {};
  };
  const startNewCv = (templateId, newLayout = 'classic', p = forStaff, file = pendingFile) => {
    setSelectedTemplate(templateId); setLayout(newLayout); setActiveTab('sec1');
    const prefill = staffPrefill(templateId, p);
    if (templateId === 'world_bank') setWbData({ ...createBlankWorldBankData(), ...prefill });
    else if (templateId === 'adb_short') setAdbData({ ...blankFromSchema(SCHEMAS.adb_short), ...prefill });
    else if (templateId === 'custom_builder') setBuilderData(createBlankBuilderData());
    else setCustomData({ ...blankFromSchema(SCHEMAS.nespak_standard), ...prefill });
    setCvId(null); setCvRev(null); setMeta({ status: 'draft', tags: [], staffId: p?.id ?? null });
    setForStaff(null); setPendingFile(null); setActiveView('studio');
    if (file && templateId !== 'custom_builder') extractFileInto(file, templateId, prefill);
    else showToast(p ? `New ${TEMPLATE_CATALOG[templateId].badge} CV for ${p.name}.` : `New ${TEMPLATE_CATALOG[templateId].badge} CV. Fill in the form; the preview updates as you type.`);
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

  // Read an uploaded CV (pdf/docx/txt) on the server and pour what it contains into `templateId`; anything not found stays blank.
  const extractFileInto = async (file, templateId, prefill = null) => {
    try {
      showToast(`Reading ${file.name}…`);
      const r = await uploadCv(file, templateId);
      const data = prefill ? mergeBlank(r.data, prefill) : r.data;
      setters[templateId](data);
      setMaster((m) => toMaster(templateId, data, m));
      setRawInputText(r.rawText);
      setIsExtractorOpen(false);
      if (templateId === 'custom_builder') showToast(`Read ${file.name}.`); else setReview({ fileName: file.name, templateId });
    } catch (e) {
      showToast(`Upload failed: ${e.message}`);
    }
  };
  const handleUploadCv = (file) => file && extractFileInto(file, selectedTemplate);

  const cvLabel = () => { const d = activeTemplateData; return d.nameOfPerson || d.expertName || d.candidateName || 'Untitled CV'; };
  const handleSaveLibrary = async ({ force = false, asCopy = false } = {}) => {
    setConflict(null);
    try {
      const body = { name: cvLabel() + (asCopy ? ' (copy)' : ''), templateId: selectedTemplate, layout, data: activeTemplateData };
      const update = cvId && !asCopy;
      // Status/tags are sent only for a new CV; for an existing one they change through the meta panel (PATCH),
      // so the server can apply its own rule: editing an approved CV sends it back to review.
      const r = update ? await api('/cvs/' + cvId, { method: 'PUT', body: { ...body, rev: cvRev, force } }) : await api('/cvs', { method: 'POST', body: { ...body, tags: meta.tags, staffId: meta.staffId, status: meta.status === 'approved' ? 'draft' : meta.status } });
      setCvId(r.id); setCvRev(r.rev); setMeta({ status: r.status, tags: r.tags, staffId: r.staff_id }); setLibKey((k) => k + 1); markSaved(selectedTemplate, activeTemplateData);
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
    try { const r = await api(`/cvs/${cvId}/meta`, { method: 'PATCH', body: patch }); setMeta({ status: r.status, tags: r.tags, staffId: r.staff_id }); setLibKey((k) => k + 1); }
    catch (e) { setMeta(prev); showToast(e.message); }
  };
  const handleOpenSaved = (cv) => {
    setLayout(cv.layout || 'classic');
    setSelectedTemplate(cv.template_id);
    setters[cv.template_id](cv.data);
    setMaster((m) => toMaster(cv.template_id, cv.data, m));
    markSaved(cv.template_id, cv.data); setCvId(cv.id); setCvRev(cv.rev); setMeta({ status: cv.status, tags: cv.tags, staffId: cv.staff_id }); setActiveTab('sec1'); setActiveView('studio');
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



  return (
    <div className="min-h-dvh lg:h-dvh bg-emerald-50/40 text-emerald-950 flex flex-col font-sans">

      <a href="#main" onClick={(e) => { e.preventDefault(); const m = document.querySelector('main'); m?.setAttribute('tabindex', '-1'); m?.focus(); }}
        className="no-print sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:bg-white focus:text-emerald-900 focus:font-semibold focus:px-3 focus:py-2 focus:rounded-md focus:shadow-lg">Skip to main content</a>
      <BrandBanner />
      <AppHeader
        user={user} canEdit={canEdit} selectedTemplate={selectedTemplate} badge={TEMPLATE_CATALOG[selectedTemplate].badge}
        fieldStats={fieldStats} activeView={activeView} mobileView={mobileView} setMobileView={setMobileView}
        onSelectTemplate={handleSelectTemplate} onSave={() => handleSaveLibrary()} onExtract={() => setIsExtractorOpen(true)}
        onExportJson={handleExportJSON} onDownloadDocx={handleDownloadDocx} onOpenAdmin={() => setAdminOpen(true)} onLogout={onLogout}
        onPrint={() => { if (activeView !== 'studio') setActiveView('studio'); setTimeout(() => window.print(), 100); }}
        onApplyMaster={() => { carryOver(selectedTemplate, selectedTemplate); showToast('Master Profile applied to blank fields only.'); }}
        dark={dark} onToggleTheme={toggleDark} onUndo={undo} onRedo={redo} canUndo={canUndo} canRedo={canRedo} dirty={dirty} draftSavedAt={draftApi.savedAt} missingCount={missing.length} onCheck={() => setCheck({})}
        onImportJson={handleImportJSON} onClear={handleClearActiveToBlank} onLoadSample={handleLoadActiveSample}
      />

      {activeView === 'studio' && <CvMeta status={meta.status} tags={meta.tags} staffId={meta.staffId} staffList={staffList} role={user.role} saved={!!cvId} onChange={changeMeta} />}
      {draftApi.draft && (
        <div role="alert" className="no-print bg-amber-50 border-b border-amber-200 px-4 py-2 text-xs text-amber-900 flex flex-wrap items-center gap-3">
          <span>Unsaved draft found from {new Date(draftApi.draft.savedAt).toLocaleString()}.</span>
          <button onClick={restoreDraft} className="font-semibold underline cursor-pointer">Restore</button>
          <button onClick={draftApi.discard} className="font-semibold underline cursor-pointer">Discard</button>
        </div>
      )}

      <Toast message={toastMessage} />

      {/* =====================================================================
          SHELL BODY: LEFT GREEN & WHITE NAVIGATION RAIL + ACTIVE SCREEN
      ===================================================================== */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row md:overflow-hidden">
        <SideNav activeView={activeView} onSelect={setActiveView} />
        <Suspense fallback={<div className="flex-1 grid place-items-center text-sm text-slate-500" role="status">Loading…</div>}>

        {/* ===================================================================
            SCREEN 1: CV STUDIO (SPLIT-SCREEN FORM EDITOR + LIVE A4 PREVIEW)
        =================================================================== */}
        {activeView === 'studio' && <Studio selectedTemplate={selectedTemplate} layout={layout} datas={datas} setters={setters} mobileView={mobileView} activeTab={activeTab} setActiveTab={setActiveTab} />}

        {activeView === 'dashboard' && <Dashboard refreshKey={libKey} onOpen={handleOpenSaved} />}
        {activeView === 'templates' && (
          <TemplateRegistry forStaff={forStaff} onClearStaff={() => setForStaff(null)} file={pendingFile} onFile={setPendingFile} onSelect={(t, l) => startNewCv(t, l)} />
        )}

        {activeView === 'bank' && (
          <StaffBank onChanged={() => setLibKey((k) => k + 1)} canEdit={canEdit} isAdmin={user.role === 'admin'} libKey={libKey} onOpenSaved={handleOpenSaved} onNewCvForStaff={(p) => { setForStaff(p); setActiveView('templates'); }} />
        )}
        </Suspense>
      </div>

      {/* =====================================================================
          RAW CV EXTRACTOR MODAL
      ===================================================================== */}
      <BrandFooter />
      <Suspense fallback={null}>
      {review && <ExtractReview fileName={review.fileName} templateId={review.templateId} data={datas[review.templateId]} onChange={(k, v) => setters[review.templateId]((d) => ({ ...d, [k]: v }))} onClose={() => setReview(null)} />}
      {conflict && <ConflictDialog message={conflict} onClose={() => setConflict(null)} onOverwrite={() => handleSaveLibrary({ force: true })} onCopy={() => handleSaveLibrary({ asCopy: true })} />}
      {check && <CompletenessPanel missing={missing} onClose={() => setCheck(null)} onContinue={check.onContinue} continueLabel={check.label} />}
      {adminOpen && <AdminPanel me={user} onClose={() => setAdminOpen(false)} />}
      {isExtractorOpen && <ExtractorModal templateId={selectedTemplate} text={rawInputText} setText={setRawInputText} onUpload={handleUploadCv} onRun={handleRunExtraction} onClose={() => setIsExtractorOpen(false)} />}
      </Suspense>
    </div>
  );
}
