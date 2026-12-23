import { useState, useMemo, useRef, useEffect } from 'react';
import { User, GraduationCap, Briefcase, Award, Code, Layers, FileCheck2, Eye, ZoomIn, ZoomOut } from 'lucide-react';
import { SCHEMAS } from '../data/formSchemas.js';
import { TEMPLATE_CATALOG } from '../data/catalog.js';
import { StructureMap } from './StructureMap.jsx';
import { WorldBankFormEditor } from './WorldBankFormEditor.jsx';
import { SchemaEditor } from './SchemaEditor.jsx';
import { CustomBuilderEditor } from './CustomBuilderEditor.jsx';
import { WorldBankPreview } from './WorldBankPreview.jsx';
import { SchemaPreview } from './SchemaPreview.jsx';
import { ModernPreview } from './ModernPreview.jsx';
import { CustomBuilderPreview } from './CustomBuilderPreview.jsx';

const ICONS = { User, GraduationCap, Briefcase, Award, FileCheck2 };

// CV Studio: step-pill form editor on the left, live A4 preview on the right.
export function Studio({ selectedTemplate, layout, datas, setters, mobileView, activeTab, setActiveTab }) {
  const [previewZoom, setPreviewZoom] = useState(100);
  // Narrow screens: shrink the whole A4 sheet to fit (instead of re-flowing it), so the preview matches the printout.
  const previewBox = useRef(null);
  const [fit, setFit] = useState(1);
  useEffect(() => {
    const el = previewBox.current;
    if (!el) return undefined;
    const A4_PX = 793.7; // 210mm at 96dpi
    const measure = () => { const cs = getComputedStyle(el); const w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); if (w > 0) setFit(Math.min(1, w / A4_PX)); };
    measure();
    const ro = new ResizeObserver(measure); ro.observe(el);
    return () => ro.disconnect();
  }, [mobileView]);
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

  return (
    <main className="flex-1 flex flex-col lg:flex-row overflow-hidden">
      {/* LEFT PANEL (45%): STEP-PILL FORM EDITOR */}
      <section
        className={`no-print w-full lg:w-[45%] bg-white border-r border-emerald-200 flex flex-col lg:h-full ${
          mobileView === 'preview' ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="px-4 py-2 bg-emerald-50/70 border-b border-emerald-200 flex items-center justify-between gap-2">
          <p className="text-xs text-emerald-950">
            <span className="font-bold text-emerald-800">Active Schema:</span>{' '}
            {TEMPLATE_CATALOG[selectedTemplate].name}
          </p>
        </div>

        <div className="hidden lg:block"><StructureMap templateId={selectedTemplate} data={datas[selectedTemplate]} /></div>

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
            <WorldBankFormEditor data={datas.world_bank} setData={setters.world_bank} activeTab={activeTab} />
          )}
          {selectedTemplate === 'adb_short' && (
            <SchemaEditor schema={SCHEMAS.adb_short} data={datas.adb_short} setData={setters.adb_short} activeTab={activeTab} />
          )}
          {selectedTemplate === 'custom_builder' && <CustomBuilderEditor data={datas.custom_builder} setData={setters.custom_builder} />}
          {selectedTemplate === 'nespak_standard' && (
            <SchemaEditor schema={SCHEMAS.nespak_standard} data={datas.nespak_standard} setData={setters.nespak_standard} activeTab={activeTab} />
          )}
        </div>
      </section>

      {/* RIGHT PANEL (55%): REAL-TIME A4 DOCUMENT PREVIEW */}
      <section
        ref={previewBox}
        className={`w-full lg:w-[55%] bg-emerald-50/50 lg:overflow-y-auto lg:h-full p-3 sm:p-6 flex flex-col items-center ${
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

        <div style={{ zoom: (previewZoom / 100) * fit }} className="flex justify-center">
          <div
            id="printable-cv-document"
            className="cv-serif bg-white text-black w-[210mm] max-w-none shrink-0 min-h-[297mm] shadow-md border border-emerald-200 px-[16mm] py-[14mm] text-[11pt] leading-[1.42] flex flex-col justify-between"
          >
            {selectedTemplate === 'world_bank' && <WorldBankPreview data={datas.world_bank} />}
            {selectedTemplate === 'adb_short' && <SchemaPreview schema={SCHEMAS.adb_short} data={datas.adb_short} />}
            {selectedTemplate === 'custom_builder' && <CustomBuilderPreview data={datas.custom_builder} />}
            {selectedTemplate === 'nespak_standard' && (layout === 'classic'
              ? <SchemaPreview schema={SCHEMAS.nespak_standard} data={datas.nespak_standard} />
              : <ModernPreview layout={layout} data={datas.nespak_standard} />)}
          </div>
        </div>
      </section>
    </main>
  );
}
