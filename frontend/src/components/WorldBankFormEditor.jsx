import React, { useState } from 'react';
import { toRoman } from '../lib/extract.js';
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
import { FormInput, EmptySectionHint } from './common.jsx';
import { ItemTools, moveItem, dupItem, delItem, COLLAPSE_CLASS } from './Repeatable.jsx';

export function WorldBankFormEditor({ data, setData, activeTab }) {
  const [closed, setClosed] = useState({});
  const tgl = (key) => setClosed((c) => ({ ...c, [key]: !c[key] }));
  const tools = (path, i, len, key) => (
    <ItemTools
      idx={i}
      len={len}
      onMove={(d) => moveItem(setData, path, i, d)}
      onDup={() => dupItem(setData, path, i)}
      onDelete={() => delItem(setData, path, i)}
      {...(key ? { collapsed: !!closed[key], onToggle: () => tgl(key) } : {})}
    />
  );
  const updateField = (k, v) => setData((p) => ({ ...p, [k]: v }));
  const addStr = (k) => setData((p) => ({ ...p, [k]: [...p[k], ''] }));
  const updStr = (k, i, v) =>
    setData((p) => {
      const arr = [...p[k]];
      arr[i] = v;
      return { ...p, [k]: arr };
    });
  const delStr = (k, i) => setData((p) => ({ ...p, [k]: p[k].filter((_, idx) => idx !== i) }));

  const addRow = (k, row) => setData((p) => ({ ...p, [k]: [...p[k], row] }));
  const updRow = (k, i, f, v) =>
    setData((p) => {
      const arr = [...p[k]];
      arr[i] = { ...arr[i], [f]: v };
      return { ...p, [k]: arr };
    });
  const delRow = (k, i) => setData((p) => ({ ...p, [k]: p[k].filter((_, idx) => idx !== i) }));

  if (activeTab === 'sec1') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <FormInput
            label="PROPOSED POSITION"
            value={data.proposedPosition}
            onChange={(v) => updateField('proposedPosition', v)}
          />
          <FormInput
            label="Name of Person"
            value={data.nameOfPerson}
            onChange={(v) => updateField('nameOfPerson', v)}
          />
          <div className="sm:col-span-2">
            <FormInput
              label="Name of Firm"
              value={data.nameOfFirm}
              onChange={(v) => updateField('nameOfFirm', v)}
            />
          </div>
          <FormInput
            label="Nationality"
            value={data.nationality}
            onChange={(v) => updateField('nationality', v)}
          />
          <FormInput
            label="Date & Place of Birth"
            value={data.dobAndPlace}
            onChange={(v) => updateField('dobAndPlace', v)}
          />
          <FormInput
            label="Profession"
            value={data.profession}
            onChange={(v) => updateField('profession', v)}
          />
          <FormInput
            label="Position in Firm"
            value={data.positionInFirm}
            onChange={(v) => updateField('positionInFirm', v)}
          />
          <FormInput
            label="Specialization in Firm"
            value={data.specializationInFirm}
            onChange={(v) => updateField('specializationInFirm', v)}
          />
          <FormInput
            label="Year of Joining Firm as Permanent Member"
            value={data.yearOfJoining}
            onChange={(v) => updateField('yearOfJoining', v)}
          />
          <div className="sm:col-span-2">
            <FormInput
              label="Registration Number with Pakistan Engineering Council"
              value={data.pecRegistration}
              onChange={(v) => updateField('pecRegistration', v)}
            />
          </div>
        </div>

        <div className="pt-3 border-t border-emerald-100">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-emerald-950">
              Affiliation with Professional Institutions
            </label>
            <button
              onClick={() => addStr('affiliations')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Affiliation
            </button>
          </div>
          {data.affiliations.length === 0 ? (
            <EmptySectionHint text="No affiliations entered (renders blank)." />
          ) : (
            <div className="space-y-2">
              {data.affiliations.map((item, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => updStr('affiliations', idx, e.target.value)}
                    className="flex-1 text-sm border border-emerald-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-600"
                  />
                  {tools(['affiliations'], idx, data['affiliations'].length)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'sec2') {
    return (
      <div className="space-y-5">
        <div>
          <label className="block text-xs font-bold text-emerald-950 mb-1.5">
            Key Qualification Summary Paragraph
          </label>
          <textarea
            rows={3}
            value={data.keyQualificationSummary}
            onChange={(e) => updateField('keyQualificationSummary', e.target.value)}
            className="w-full text-sm border border-emerald-200 rounded-lg p-2.5 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-emerald-950">
              Key Qualification Bullet Points
            </label>
            <button
              onClick={() => addStr('keyQualifications')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Bullet
            </button>
          </div>
          {data.keyQualifications.length === 0 ? (
            <EmptySectionHint text="No qualification bullets entered." />
          ) : (
            <div className="space-y-2">
              {data.keyQualifications.map((q, idx) => (
                <div key={idx} className="flex gap-2 items-start">
                  <textarea
                    rows={2}
                    value={q}
                    onChange={(e) => updStr('keyQualifications', idx, e.target.value)}
                    className="flex-1 text-sm border border-emerald-200 rounded-lg p-2 focus:outline-none focus:border-emerald-600"
                  />
                  {tools(['keyQualifications'], idx, data['keyQualifications'].length)}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-emerald-100">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-emerald-950">
              Trainings ({data.trainings.length})
            </label>
            <button
              onClick={() => addStr('trainings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Training
            </button>
          </div>
          {data.trainings.length === 0 ? (
            <EmptySectionHint text="No trainings entered." />
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {data.trainings.map((t, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={t}
                    onChange={(e) => updStr('trainings', idx, e.target.value)}
                    className="flex-1 text-sm border border-emerald-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-600"
                  />
                  {tools(['trainings'], idx, data['trainings'].length)}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (activeTab === 'sec3') {
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-emerald-950">EDUCATION Table Rows</h3>
            <p className="text-xs text-emerald-700">
              Locked Columns: Degree | Major/Minor | Institution | Date (D/Y.M)
            </p>
          </div>
          <button
            onClick={() =>
              addRow('education', { degree: '', majorMinor: '', institution: '', date: '' })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-700 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Degree
          </button>
        </div>

        {data.education.length === 0 ? (
          <EmptySectionHint text="No education rows entered." />
        ) : (
          <div className="space-y-3">
            {data.education.map((edu, idx) => (
              <div
                key={idx}
                className="p-3.5 bg-emerald-50/40 border border-emerald-200 rounded-xl space-y-2.5"
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-emerald-800">Degree #{idx + 1}</span>
                  {tools(['education'], idx, data['education'].length)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <FormInput
                    label="Degree"
                    value={edu.degree}
                    onChange={(v) => updRow('education', idx, 'degree', v)}
                  />
                  <FormInput
                    label="Major/Minor"
                    value={edu.majorMinor}
                    onChange={(v) => updRow('education', idx, 'majorMinor', v)}
                  />
                  <FormInput
                    label="Institution"
                    value={edu.institution}
                    onChange={(v) => updRow('education', idx, 'institution', v)}
                  />
                  <FormInput
                    label="Date (D/Y.M)"
                    value={edu.date}
                    onChange={(v) => updRow('education', idx, 'date', v)}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-4 border-t border-emerald-100 space-y-3">
          <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
            Ph.D. Thesis Sub-Section (Optional — renders blank if empty)
          </h4>
          <FormInput
            label="Ph.D. Thesis Title"
            value={data.thesisTitle}
            onChange={(v) => updateField('thesisTitle', v)}
          />
          <div>
            <label className="block text-xs font-semibold text-emerald-950 mb-1">
              Ph.D. Thesis Abstract
            </label>
            <textarea
              rows={4}
              value={data.thesisAbstract}
              onChange={(e) => updateField('thesisAbstract', e.target.value)}
              className="w-full text-sm border border-emerald-200 rounded-lg p-2.5 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>
    );
  }

  if (activeTab === 'sec4') {
    const addExp = () =>
      setData((p) => ({
        ...p,
        experiences: [
          ...p.experiences,
          {
            employingAgency: '',
            titleOfPosition: '',
            location: '',
            period: '',
            roleProgressionHeader: '',
            summary: '',
            miscellaneousTasks: [],
            projects: []
          }
        ]
      }));
    const updExp = (i, f, v) =>
      setData((p) => {
        const arr = [...p.experiences];
        arr[i] = { ...arr[i], [f]: v };
        return { ...p, experiences: arr };
      });
    const delExp = (i) =>
      setData((p) => ({ ...p, experiences: p.experiences.filter((_, idx) => idx !== i) }));

    const addMiscTask = (expIdx) =>
      setData((p) => {
        const arr = [...p.experiences];
        arr[expIdx] = {
          ...arr[expIdx],
          miscellaneousTasks: [...(arr[expIdx].miscellaneousTasks || []), '']
        };
        return { ...p, experiences: arr };
      });
    const updMiscTask = (expIdx, tIdx, v) =>
      setData((p) => {
        const arr = [...p.experiences];
        const tasks = [...(arr[expIdx].miscellaneousTasks || [])];
        tasks[tIdx] = v;
        arr[expIdx] = { ...arr[expIdx], miscellaneousTasks: tasks };
        return { ...p, experiences: arr };
      });
    const delMiscTask = (expIdx, tIdx) =>
      setData((p) => {
        const arr = [...p.experiences];
        arr[expIdx] = {
          ...arr[expIdx],
          miscellaneousTasks: (arr[expIdx].miscellaneousTasks || []).filter(
            (_, idx) => idx !== tIdx
          )
        };
        return { ...p, experiences: arr };
      });

    const addProj = (expIdx) =>
      setData((p) => {
        const arr = [...p.experiences];
        arr[expIdx] = {
          ...arr[expIdx],
          projects: [
            ...arr[expIdx].projects,
            { position: '', project: '', year: '', client: '', activitiesIntro: '', subItems: [] }
          ]
        };
        return { ...p, experiences: arr };
      });
    const updProj = (expIdx, pIdx, f, v) =>
      setData((p) => {
        const arr = [...p.experiences];
        const projs = [...arr[expIdx].projects];
        projs[pIdx] = { ...projs[pIdx], [f]: v };
        arr[expIdx] = { ...arr[expIdx], projects: projs };
        return { ...p, experiences: arr };
      });
    const delProj = (expIdx, pIdx) =>
      setData((p) => {
        const arr = [...p.experiences];
        arr[expIdx] = {
          ...arr[expIdx],
          projects: arr[expIdx].projects.filter((_, idx) => idx !== pIdx)
        };
        return { ...p, experiences: arr };
      });

    const addProjSubItem = (expIdx, pIdx) =>
      setData((p) => {
        const arr = [...p.experiences];
        const projs = [...arr[expIdx].projects];
        projs[pIdx] = {
          ...projs[pIdx],
          subItems: [...(projs[pIdx].subItems || []), '']
        };
        arr[expIdx] = { ...arr[expIdx], projects: projs };
        return { ...p, experiences: arr };
      });
    const updProjSubItem = (expIdx, pIdx, sIdx, v) =>
      setData((p) => {
        const arr = [...p.experiences];
        const projs = [...arr[expIdx].projects];
        const subs = [...(projs[pIdx].subItems || [])];
        subs[sIdx] = v;
        projs[pIdx] = { ...projs[pIdx], subItems: subs };
        arr[expIdx] = { ...arr[expIdx], projects: projs };
        return { ...p, experiences: arr };
      });
    const delProjSubItem = (expIdx, pIdx, sIdx) =>
      setData((p) => {
        const arr = [...p.experiences];
        const projs = [...arr[expIdx].projects];
        projs[pIdx] = {
          ...projs[pIdx],
          subItems: (projs[pIdx].subItems || []).filter((_, idx) => idx !== sIdx)
        };
        arr[expIdx] = { ...arr[expIdx], projects: projs };
        return { ...p, experiences: arr };
      });

    return (
      <div className="space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-950">Employment Record Table</h3>
            <button
              onClick={() =>
                addRow('employmentRecord', { employer: '', position: '', from: '', to: '' })
              }
              className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg hover:bg-emerald-800 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Employer
            </button>
          </div>
          {data.employmentRecord.length === 0 ? (
            <EmptySectionHint text="No employment records entered." />
          ) : (
            data.employmentRecord.map((emp, idx) => (
              <div
                key={idx}
                className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-xl space-y-2"
              >
                <div className="flex justify-between">
                  <span className="text-xs font-bold text-emerald-800">Record #{idx + 1}</span>
                  {tools(['employmentRecord'], idx, data['employmentRecord'].length)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <FormInput
                    label="Employer"
                    value={emp.employer}
                    onChange={(v) => updRow('employmentRecord', idx, 'employer', v)}
                  />
                  <FormInput
                    label="Position"
                    value={emp.position}
                    onChange={(v) => updRow('employmentRecord', idx, 'position', v)}
                  />
                  <FormInput
                    label="From"
                    value={emp.from}
                    onChange={(v) => updRow('employmentRecord', idx, 'from', v)}
                  />
                  <FormInput
                    label="To"
                    value={emp.to}
                    onChange={(v) => updRow('employmentRecord', idx, 'to', v)}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-4 border-t border-emerald-100 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-emerald-950">
              EXPERIENCE Blocks (Roman I, II, III...)
            </h3>
            <button
              onClick={addExp}
              className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-800 text-white px-3 py-1.5 rounded-lg hover:bg-emerald-900 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Roman Block
            </button>
          </div>

          {data.experiences.length === 0 ? (
            <EmptySectionHint text="No experience blocks entered." />
          ) : (
            data.experiences.map((exp, expIdx) => (
              <div
                key={expIdx}
                className={`p-4 bg-emerald-50/40 border border-emerald-300 rounded-xl space-y-3 ${closed['e' + expIdx] ? COLLAPSE_CLASS : ''}`}
              >
                <div className="flex justify-between items-center border-b border-emerald-200 pb-2">
                  <span className="text-xs font-bold text-emerald-900">
                    Experience Block {toRoman(expIdx + 1)}.
                  </span>
                  {tools(['experiences'], expIdx, data.experiences.length, 'e'+expIdx)}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <FormInput
                    label="Name of Employing Agency"
                    value={exp.employingAgency}
                    onChange={(v) => updExp(expIdx, 'employingAgency', v)}
                  />
                  <FormInput
                    label="Title of Position"
                    value={exp.titleOfPosition}
                    onChange={(v) => updExp(expIdx, 'titleOfPosition', v)}
                  />
                  <FormInput
                    label="Location of Assignment"
                    value={exp.location}
                    onChange={(v) => updExp(expIdx, 'location', v)}
                  />
                  <FormInput
                    label="Period of Assignment"
                    value={exp.period}
                    onChange={(v) => updExp(expIdx, 'period', v)}
                  />
                  <div className="sm:col-span-2">
                    <FormInput
                      label="Role Progression Sub-Heading (Optional, e.g. Chief Structural Engineer from 2022 onward)"
                      value={exp.roleProgressionHeader || ''}
                      onChange={(v) => updExp(expIdx, 'roleProgressionHeader', v)}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-950 mb-1">
                    Activities Narrative
                  </label>
                  <textarea
                    rows={2}
                    value={exp.summary}
                    onChange={(e) => updExp(expIdx, 'summary', e.target.value)}
                    className="w-full text-sm border border-emerald-200 rounded-lg p-2 bg-white focus:outline-none focus:border-emerald-600"
                  />
                </div>

                {/* Miscellaneous Tasks */}
                <div className="bg-white p-3 rounded-lg border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900">
                      Miscellaneous Tasks ({(exp.miscellaneousTasks || []).length})
                    </span>
                    <button
                      onClick={() => addMiscTask(expIdx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 px-2 py-0.5 rounded cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Task
                    </button>
                  </div>
                  {(exp.miscellaneousTasks || []).map((mt, tIdx) => (
                    <div key={tIdx} className="flex gap-1.5">
                      <input
                        type="text"
                        value={mt}
                        onChange={(e) => updMiscTask(expIdx, tIdx, e.target.value)}
                        className="flex-1 text-xs border border-emerald-200 rounded px-2.5 py-1"
                      />
                      {tools(['experiences',expIdx,'miscellaneousTasks'], tIdx, data.experiences[expIdx].miscellaneousTasks.length)}
                    </div>
                  ))}
                </div>

                {/* Name of Assignment or Projects */}
                <div className="pl-3 border-l-2 border-emerald-600 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-900">
                      Name of Assignment or Projects ({exp.projects.length})
                    </span>
                    <button
                      onClick={() => addProj(expIdx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 px-2 py-1 rounded cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Assignment / Project
                    </button>
                  </div>
                  {exp.projects.map((proj, pIdx) => (
                    <div
                      key={pIdx}
                      className={`p-3 bg-white border border-emerald-200 rounded-lg space-y-2 ${closed['p' + expIdx + '-' + pIdx] ? COLLAPSE_CLASS : ''}`}
                    >
                      <div className="flex justify-between">
                        <span className="text-[11px] font-bold text-emerald-700">
                          Assignment #{pIdx + 1}
                        </span>
                        {tools(['experiences',expIdx,'projects'], pIdx, data.experiences[expIdx].projects.length, 'p'+expIdx+'-'+pIdx)}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <FormInput
                          label="Position"
                          value={proj.position}
                          onChange={(v) => updProj(expIdx, pIdx, 'position', v)}
                        />
                        <FormInput
                          label="Year"
                          value={proj.year}
                          onChange={(v) => updProj(expIdx, pIdx, 'year', v)}
                        />
                        <div className="sm:col-span-2">
                          <FormInput
                            label="Project"
                            value={proj.project}
                            onChange={(v) => updProj(expIdx, pIdx, 'project', v)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <FormInput
                            label="Client"
                            value={proj.client}
                            onChange={(v) => updProj(expIdx, pIdx, 'client', v)}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-semibold text-emerald-950 mb-1">
                            Activities Performed (Summary)
                          </label>
                          <textarea
                            rows={2}
                            value={proj.activitiesIntro}
                            onChange={(e) =>
                              updProj(expIdx, pIdx, 'activitiesIntro', e.target.value)
                            }
                            className="w-full text-sm border border-emerald-200 rounded-lg p-2 focus:outline-none focus:border-emerald-600"
                          />
                        </div>
                      </div>

                      {/* Roman / Bullet Sub-responsibilities */}
                      <div className="pt-1.5 border-t border-emerald-100 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-emerald-800">
                            Detailed Responsibility Sub-Items (I, II, III...)
                          </span>
                          <button
                            onClick={() => addProjSubItem(expIdx, pIdx)}
                            className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                          >
                            + Add Sub-Item
                          </button>
                        </div>
                        {(proj.subItems || []).map((sub, sIdx) => (
                          <div key={sIdx} className="flex gap-1.5">
                            <input
                              type="text"
                              value={sub}
                              onChange={(e) => updProjSubItem(expIdx, pIdx, sIdx, e.target.value)}
                              className="flex-1 text-xs border border-emerald-200 rounded px-2 py-1"
                            />
                            {tools(['experiences',expIdx,'projects',pIdx,'subItems'], sIdx, data.experiences[expIdx].projects[pIdx].subItems.length)}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-bold text-emerald-950">Computer Skills</label>
          <button
            onClick={() => addStr('computerSkills')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Skill
          </button>
        </div>
        {data.computerSkills.length === 0 ? (
          <EmptySectionHint text="No computer skills listed." />
        ) : (
          <div className="space-y-2">
            {data.computerSkills.map((sk, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  type="text"
                  value={sk}
                  onChange={(e) => updStr('computerSkills', idx, e.target.value)}
                  className="flex-1 text-sm border border-emerald-200 rounded-lg px-3 py-1.5 focus:outline-none focus:border-emerald-600"
                />
                {tools(['computerSkills'], idx, data['computerSkills'].length)}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-emerald-100 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-emerald-950">LANGUAGE CAPABILITY</h3>
          <button
            onClick={() =>
              addRow('languages', { language: '', writing: '', reading: '', speaking: '' })
            }
            className="inline-flex items-center gap-1 text-xs font-semibold bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg hover:bg-emerald-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Language
          </button>
        </div>
        {data.languages.length === 0 ? (
          <EmptySectionHint text="No languages added." />
        ) : (
          data.languages.map((lang, idx) => (
            <div
              key={idx}
              className="p-3 bg-emerald-50/40 border border-emerald-200 rounded-xl grid grid-cols-2 sm:grid-cols-4 gap-2 items-end"
            >
              <FormInput
                label="Languages"
                value={lang.language}
                onChange={(v) => updRow('languages', idx, 'language', v)}
              />
              <FormInput
                label="Writing"
                value={lang.writing}
                onChange={(v) => updRow('languages', idx, 'writing', v)}
              />
              <FormInput
                label="Reading"
                value={lang.reading}
                onChange={(v) => updRow('languages', idx, 'reading', v)}
              />
              <div className="flex gap-1.5 items-end">
                <div className="flex-1">
                  <FormInput
                    label="Speaking"
                    value={lang.speaking}
                    onChange={(v) => updRow('languages', idx, 'speaking', v)}
                  />
                </div>
                {tools(['languages'], idx, data['languages'].length)}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="pt-4 border-t border-emerald-100">
        <FormInput
          label="Certification Date (Optional — defaults to DD/MM/YY if blank)"
          value={data.certificationDate}
          onChange={(v) => updateField('certificationDate', v)}
        />
      </div>
    </div>
  );
}

// ============================================================================
// 8. EDITOR 2: ADB / DONOR SHORT PROPOSAL FORM EDITOR
// ============================================================================
