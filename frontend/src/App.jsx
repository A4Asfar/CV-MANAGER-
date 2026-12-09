import React, { useState, useMemo } from 'react';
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
import { createBlankWorldBankData, createBlankADBData, createBlankCustomData } from './data/schemas.js';
import { SAMPLE_WORLD_BANK_FULL_DATA, RAW_SAMPLE_PARTIAL_CV } from './data/samples.js';
import { GALLERY, TEMPLATE_CATALOG, STAFF_CV_BANK, API_ENDPOINTS } from './data/catalog.js';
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

const Thumb = ({ kind }) => {
  const L = (w) => <div className="h-1 bg-emerald-300 rounded mb-1" style={{ width: w }} />;
  const page = 'bg-white border border-emerald-200 shadow-sm w-28 h-full p-2 overflow-hidden';
  if (kind === 'two') return <div className={page + ' flex gap-1 !p-0'}><div className="w-1/3 bg-emerald-700" /><div className="flex-1 p-1.5 pt-2">{L('80%')}{L('100%')}{L('60%')}{L('90%')}{L('70%')}</div></div>;
  if (kind === 'min') return <div className={page}><div className="h-2 w-14 bg-gray-300 rounded mb-1" /><div className="h-0.5 w-6 bg-emerald-600 mb-2" />{L('100%')}{L('90%')}{L('95%')}{L('60%')}</div>;
  if (kind === 'cmp') return <div className={page}><div className="border-b-2 border-emerald-600 mb-1 h-2" />{[...Array(9)].map((_, i) => <div key={i}>{L(`${60 + (i * 7) % 40}%`)}</div>)}</div>;
  if (kind === 'blocks') return <div className={page + ' space-y-1'}>{[0, 1, 2].map((i) => <div key={i} className="border border-dashed border-emerald-400 rounded p-1">{L('70%')}{L('90%')}</div>)}</div>;
  return <div className={page}><div className="border-t-2 border-emerald-700 mb-0.5" /><div className="border-t border-emerald-700 mb-1.5" />{[...Array(5)].map((_, i) => <div key={i}>{L(`${70 + (i * 9) % 30}%`)}</div>)}<div className="border border-emerald-300 h-6 mt-1" /></div>;
};

export default function App({ user, onLogout }) {
  const canEdit = user.role !== 'viewer';
  const [adminOpen, setAdminOpen] = useState(false);
  const [libKey, setLibKey] = useState(0);
  const [cvId, setCvId] = useState(null);
  const [activeView, setActiveView] = useState('studio');
  const [selectedTemplate, setSelectedTemplate] = useState('world_bank');
  const [layout, setLayout] = useState('classic');
  const [galleryTab, setGalleryTab] = useState('all');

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
  const handleSaveLibrary = async () => {
    try {
      const body = { name: cvLabel(), templateId: selectedTemplate, layout, data: activeTemplateData };
      const r = cvId ? await api('/cvs/' + cvId, { method: 'PUT', body }) : await api('/cvs', { method: 'POST', body });
      setCvId(r.id); setLibKey((k) => k + 1);
      showToast('Saved to library (new version recorded).');
    } catch (e) { showToast('Save failed: ' + e.message); }
  };
  const handleOpenSaved = (cv) => {
    setLayout(cv.layout || 'classic');
    setSelectedTemplate(cv.template_id);
    setters[cv.template_id](cv.data);
    setMaster((m) => toMaster(cv.template_id, cv.data, m));
    setCvId(cv.id); setActiveTab('sec1'); setActiveView('studio');
    showToast('Opened "' + cv.name + '" from library.');
  };

  const handleDownloadDocx = async () => {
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

  const ICONS = { User, GraduationCap, Briefcase, Award, FileCheck2 };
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
    { id: 'templates', label: 'Template Registry', sub: 'Locked Formats', icon: LayoutGrid },
    { id: 'bank', label: 'Staff CV Bank', sub: 'Saved Profiles', icon: FolderOpen },
    { id: 'backend', label: 'Backend & API', sub: 'Node + JSON Engine', icon: Server }
  ];

  return (
    <div className="min-h-screen bg-emerald-50/40 text-emerald-950 flex flex-col font-sans">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-cv-document, #printable-cv-document * {
            visibility: visible;
          }
          #printable-cv-document {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            transform: scale(1) !important;
            margin: 0 !important;
            padding: 12mm 14mm !important;
            box-shadow: none !important;
            border: none !important;
          }
          .no-print {
            display: none !important;
          }
        }
        .cv-serif {
          font-family: "Times New Roman", Times, Georgia, serif;
        }
      `}</style>

      {/* =====================================================================
          TOP HEADER BAR (100% CRISP WHITE & EMERALD GREEN)
      ===================================================================== */}
      <header className="no-print bg-white border-b border-emerald-200 sticky top-0 z-30 shadow-2xs">
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo & Status */}
          <div className="flex items-center gap-3">
            <div className="bg-emerald-700 text-white font-serif font-bold px-3 py-1.5 rounded-lg border border-emerald-800 tracking-widest text-sm shadow-2xs">
              NESPAK
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-bold text-base sm:text-lg tracking-tight text-emerald-950">
                  NESPAK CV Engine
                </h1>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
                  100% Template Headings Locked
                </span>
              </div>
              <p className="text-xs text-emerald-700/80 hidden sm:block">
                Complete 21-Page World Bank Schema • Dynamic Body & Blank-Field Preservation
              </p>
            </div>
          </div>

          {/* Center: Quick Template Switcher */}
          <div className="flex items-center gap-2 bg-emerald-50/80 px-3 py-1.5 rounded-xl border border-emerald-200">
            <Layers className="w-4 h-4 text-emerald-700 shrink-0" />
            <label
              htmlFor="template-select"
              className="text-xs font-semibold text-emerald-900 whitespace-nowrap"
            >
              Active Template:
            </label>
            <select
              id="template-select"
              value={selectedTemplate}
              onChange={(e) => handleSelectTemplate(e.target.value)}
              className="bg-white text-emerald-950 text-xs sm:text-sm font-semibold rounded-lg px-2.5 py-1 border border-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-600/25 cursor-pointer"
            >
              <option value="world_bank">1. World Bank Format (Full 16-Heading Schema)</option>
              <option value="adb_short">2. ADB / Donor Standard (FORM TECH-6)</option>
              <option value="custom_builder">4. Custom Dynamic Template Builder</option>
              <option value="nespak_standard">3. NESPAK Standard Proposal CV</option>
            </select>
          </div>

          {/* Right: Global Actions */}
          <div className="flex items-center gap-2 flex-wrap">
            {canEdit && (
              <button onClick={handleSaveLibrary} className="text-xs sm:text-sm font-semibold px-3 py-2 rounded-lg border border-emerald-400 bg-white text-emerald-900 hover:bg-emerald-50 cursor-pointer">Save to Library</button>
            )}
            <button onClick={() => setAdminOpen(true)} title="Account & administration" className="text-xs font-semibold px-2.5 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 cursor-pointer">{user.username} · {user.role}</button>
            <button onClick={onLogout} className="text-xs font-semibold px-2.5 py-2 rounded-lg border border-emerald-300 text-emerald-900 hover:bg-emerald-50 cursor-pointer">Sign out</button>
            <button
              onClick={() => setIsExtractorOpen(true)}
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-lg transition shadow-2xs cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Extract Raw CV</span>
            </button>

            <button
              onClick={handleExportJSON}
              title="Download active template JSON"
              className="flex items-center gap-1.5 bg-white hover:bg-emerald-50 text-emerald-900 text-xs sm:text-sm font-semibold px-3 py-2 rounded-lg border border-emerald-300 transition cursor-pointer"
            >
              <Download className="w-4 h-4 text-emerald-700" />
              <span className="hidden md:inline">Export JSON</span>
            </button>

            <button
              onClick={handleDownloadDocx}
              title="Generate a Word (.docx) file on the server"
              className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-lg transition cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Download .docx</span>
            </button>

            <button
              onClick={() => {
                if (activeView !== 'studio') setActiveView('studio');
                setTimeout(() => window.print(), 100);
              }}
              className="flex items-center gap-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-lg border border-emerald-400 transition cursor-pointer"
            >
              <Printer className="w-4 h-4 text-emerald-800" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Sub-Status & Demo Preset Strip */}
        <div className="bg-emerald-50 border-t border-emerald-200 px-4 py-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-900">
                <Lock className="w-3.5 h-3.5 text-emerald-700" />
                {TEMPLATE_CATALOG[selectedTemplate].badge}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold bg-white text-emerald-900 px-2.5 py-0.5 rounded-full border border-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
                Populated: {fieldStats.filled}/{fieldStats.total} • Blank Kept: {fieldStats.blank}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => { carryOver(selectedTemplate, selectedTemplate); showToast('Master Profile applied to blank fields only.'); }}
                title="Fill this template's blank fields from the shared Master Profile"
                className="inline-flex items-center gap-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-1 rounded-md transition cursor-pointer font-semibold"
              >
                <Database className="w-3 h-3 text-emerald-700" />
                Apply Master
              </button>
              <label className="inline-flex items-center gap-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-1 rounded-md transition cursor-pointer font-semibold">
                <FolderOpen className="w-3 h-3 text-emerald-700" />
                Import JSON
                <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => { handleImportJSON(e.target.files[0]); e.target.value = ''; }} />
              </label>
              <button
                onClick={handleClearActiveToBlank}
                className="inline-flex items-center gap-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-1 rounded-md transition cursor-pointer font-semibold"
              >
                <Trash2 className="w-3 h-3 text-emerald-700" />
                Clear to Blank
              </button>

              <button
                onClick={handleLoadPartialBlankDemo}
                className="inline-flex items-center gap-1 bg-white hover:bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-1 rounded-md transition cursor-pointer font-semibold"
              >
                <FileSpreadsheet className="w-3 h-3 text-emerald-700" />
                Demo Partial CV (Blanks)
              </button>

              {selectedTemplate !== 'custom_builder' && (
                <button
                  onClick={handleLoadActiveSample}
                  className="inline-flex items-center gap-1 bg-emerald-700 text-white hover:bg-emerald-800 px-2.5 py-1 rounded-md transition cursor-pointer font-semibold"
                >
                  <RotateCcw className="w-3 h-3" />
                  {selectedTemplate === 'world_bank' ? 'Load Full Multi-Page CV' : 'Reload Sample'}
                </button>
              )}

              {activeView === 'studio' && (
                <div className="flex lg:hidden bg-white rounded-md p-0.5 border border-emerald-300 ml-1">
                  <button
                    onClick={() => setMobileView('editor')}
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      mobileView === 'editor' ? 'bg-emerald-700 text-white' : 'text-emerald-800'
                    }`}
                  >
                    Form
                  </button>
                  <button
                    onClick={() => setMobileView('preview')}
                    className={`px-2 py-0.5 rounded text-xs font-semibold ${
                      mobileView === 'preview' ? 'bg-emerald-700 text-white' : 'text-emerald-800'
                    }`}
                  >
                    A4
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-white text-emerald-950 border-2 border-emerald-600 px-4 py-3 rounded-xl shadow-lg flex items-center gap-2.5 text-sm font-medium max-w-md">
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

          <div className="hidden md:block p-3 m-2.5 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <Database className="w-3.5 h-3.5 text-emerald-700" />
              <span>21-Page Schema Ready</span>
            </div>
            <p className="text-[11px] text-emerald-800/85 leading-relaxed">
              Every heading & subheading from the NESPAK World Bank CV is locked. Unsupplied fields stay strictly <code className="font-mono font-bold">""</code>.
            </p>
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
        {activeView === 'templates' && (
          <main className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
            <div className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
              <div>
                <h2 className="text-lg font-bold text-emerald-950">
                  Locked Donor & Corporate Template Registry
                </h2>
                <p className="text-xs text-emerald-800/80 mt-0.5">
                  All 16 headings and subheadings from the 21-page NESPAK World Bank format are preserved identically. Only body values change.
                </p>
              </div>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-300 px-3 py-1.5 rounded-full">
                3 Active Master Schemas
              </span>
            </div>

            <div className="flex gap-2">
              {[['all', 'All'], ['official', 'Official Formats'], ['modern', 'Modern Print'], ['custom', 'Custom']].map(([k, l]) => (
                <button key={k} onClick={() => setGalleryTab(k)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${galleryTab === k ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-white text-emerald-900 border-emerald-300 hover:bg-emerald-50'}`}>{l}</button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {GALLERY.filter((g) => galleryTab === 'all' || g.category === galleryTab).map((g) => {
                const isCurrent = selectedTemplate === g.templateId && layout === g.layout;
                return (
                  <div key={g.id} className={`bg-white rounded-2xl border-2 p-4 flex flex-col gap-3 shadow-2xs ${isCurrent ? 'border-emerald-700' : 'border-emerald-200'}`}>
                    <div className="h-44 bg-emerald-50/60 border border-emerald-100 rounded-xl p-3 flex justify-center"><Thumb kind={g.thumb} /></div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-emerald-950">{g.name}</h3>
                      <span className="text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">{g.category}</span>
                    </div>
                    <p className="text-xs text-emerald-900/80 flex-1">{g.desc}</p>
                    <button onClick={() => handleSelectTemplate(g.templateId, true, g.layout)}
                      className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${isCurrent ? 'bg-emerald-50 text-emerald-900 border border-emerald-400' : 'bg-emerald-700 text-white hover:bg-emerald-800'}`}>
                      {isCurrent ? 'Open in CV Studio' : 'Use Template'} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </main>
        )}

        {/* ===================================================================
            SCREEN 3: STAFF CV BANK
        =================================================================== */}
        {activeView === 'bank' && (
          <main className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
            <SavedCvs canEdit={canEdit} refreshKey={libKey} onOpen={handleOpenSaved} />
            <div className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
              <div>
                <h2 className="text-lg font-bold text-emerald-950">
                  Staff CV Repository (Proposal Ready Profiles)
                </h2>
                <p className="text-xs text-emerald-800/80 mt-0.5">
                  Compare a full multi-page Senior Engineer CV against a partial Junior Engineer CV where missing fields remain strictly blank.
                </p>
              </div>
              <button
                onClick={() => {
                  handleClearActiveToBlank();
                  setActiveView('studio');
                }}
                className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Start New Blank CV
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {STAFF_CV_BANK.map((staff) => {
                const tplMeta = TEMPLATE_CATALOG[staff.templateId];
                return (
                  <div
                    key={staff.id}
                    className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-emerald-500 transition"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                          {tplMeta.badge}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50/70 px-2.5 py-0.5 rounded-full border border-emerald-200">
                          {staff.status}
                        </span>
                      </div>

                      <h3 className="text-base font-bold text-emerald-950">{staff.staffName}</h3>
                      <p className="text-xs font-medium text-emerald-900">{staff.designation}</p>
                      <p className="text-xs text-emerald-700">{staff.pec}</p>
                    </div>

                    <div className="pt-3 border-t border-emerald-100 flex items-center justify-between gap-2">
                      <button
                        onClick={() => {
                          handleSelectTemplate(staff.templateId, true);
                          handleClearActiveToBlank();
                        }}
                        className="text-xs font-semibold text-emerald-800 hover:bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200 transition cursor-pointer"
                      >
                        Reset Blank
                      </button>
                      <button
                        onClick={() => handleLoadStaffFromBank(staff)}
                        className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer"
                      >
                        <span>Load into Studio</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </main>
        )}

        {/* ===================================================================
            SCREEN 4: BACKEND & API MONITOR (100% GREEN & WHITE UI)
        =================================================================== */}
        {activeView === 'backend' && (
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
