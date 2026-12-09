import React from 'react';
import { Lock, Layers } from 'lucide-react';
import { SCHEMAS, allSections } from '../data/formSchemas.js';

const LISTS = ['affiliations', 'keyQualifications', 'trainings', 'education', 'employmentRecord', 'experiences', 'computerSkills', 'languages'];

// Locked headings vs. dynamic repeating items for the active template.
export function structureStats(templateId, data, lockedWB = 16) {
  if (templateId === 'custom_builder') {
    const v = data.blocks.filter((b) => b.isVisible).length;
    return { locked: 0, sections: [['Blocks', data.blocks.length], ['Visible', v]] };
  }
  if (SCHEMAS[templateId]) {
    const secs = allSections(SCHEMAS[templateId]);
    return {
      locked: secs.length,
      sections: secs.filter((s) => Array.isArray(data[s.key])).map((s) => [s.title, data[s.key].length])
    };
  }
  const projects = data.experiences.reduce((n, e) => n + (e.projects || []).length, 0);
  return { locked: lockedWB, sections: [...LISTS.map((k) => [k, data[k].length]), ['projects', projects]] };
}

export function StructureMap({ templateId, data }) {
  const { locked, sections } = structureStats(templateId, data);
  return (
    <div className="px-4 py-1.5 border-b border-emerald-200 bg-white text-[11px] flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 font-bold text-emerald-900"><Lock className="w-3 h-3 text-emerald-700" />{locked} locked headings</span>
      <span className="inline-flex items-center gap-1 font-bold text-emerald-900"><Layers className="w-3 h-3 text-emerald-700" />Dynamic:</span>
      {sections.map(([name, n]) => (
        <span key={name} className={`px-1.5 py-0.5 rounded-full border ${n ? 'bg-emerald-700 text-white border-emerald-700' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>{name} · {n}</span>
      ))}
    </div>
  );
}
