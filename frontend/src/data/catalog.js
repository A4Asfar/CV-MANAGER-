import { blankFromSchema, STANDARD_SCHEMA, SAMPLE_ADB_SCHEMA_DATA } from './formSchemas.js';
import { SAMPLE_WORLD_BANK_FULL_DATA, SAMPLE_ADB_DATA, RAW_SAMPLE_PARTIAL_CV } from './samples.js';
import { extractIntoTemplate } from '../lib/extract.js';

const TEMPLATE_CATALOG = {
  world_bank: {
    id: 'world_bank',
    name: 'World Bank Format (Complete 21-Page NESPAK Schema)',
    badge: 'WB / NESPAK Master',
    lockedHeadingsCount: 16,
    lockedTablesCount: 3,
    description:
      'Complete 100% match to the 21-page NESPAK World Bank CV: Biodata, Key Qualification, EDUCATION + Ph.D. Thesis, Trainings, Employment Record, EXPERIENCE (I, II, III + Role Progression + Name of Assignment or Projects + Roman Sub-items + Miscellaneous Tasks), Computer Skills, LANGUAGE CAPABILITY, and CERTIFICATION.',
    lockedSections: [
      'CURRICULUM VITAE (CV) FOR PROPOSED PROFESSIONAL STAFF',
      'Biodata Key-Value Block (11 Locked Fields + Nested Affiliations)',
      'Key Qualification (Summary + Bullet Points)',
      'EDUCATION Table [Degree | Major/Minor | Institution | Date (D/Y.M)]',
      'Ph.D. Thesis (Title + Abstract Sub-section)',
      'Trainings (Multi-column Repeatable Bullet List)',
      'Employment Record Table [Employer | Position | From | To]',
      'EXPERIENCE (Roman Blocks I, II, III + Activities + Role Progression)',
      'Name of Assignment or Projects (Position, Project, Year, Client, Activities Performed I–VI)',
      'Miscellaneous Tasks Sub-section',
      'Computer Skills & LANGUAGE CAPABILITY Table',
      'CERTIFICATION & Signature Block'
    ]
  },
  adb_short: {
    id: 'adb_short',
    name: 'ADB / Donor Short Proposal Format',
    badge: 'TECH-6 Donor Format',
    lockedHeadingsCount: 13,
    lockedTablesCount: 4,
    description:
      'Distinct 2-column task-to-workstream mapping format (Form TECH-6) with citizenship, country experience, and adequacy statement.',
    lockedSections: [
      'FORM TECH-6: CURRICULUM VITAE (CV)',
      'Numbered 1–6 Expert Particulars Table',
      '7. Education & Academic Qualifications Table',
      '8. Membership in Professional Associations',
      '9. Summary of Relevant Experience',
      '10. Employment Record Relevant to Assignment (4 Columns)',
      '11. Languages Skills Matrix',
      '12. Adequacy for the Assignment (2-Column Task Matrix)',
      '13. Certification & Availability Declaration'
    ]
  },
  custom_builder: {
    id: 'custom_builder',
    name: 'Custom Dynamic Template Builder',
    badge: 'Dynamic Blocks',
    lockedHeadingsCount: 0,
    lockedTablesCount: 0,
    description: 'Starts blank. Add, rename, hide, duplicate and reorder key-value, table, project-card, bullet and signature blocks at runtime.',
    lockedSections: ['No locked headings — every block is user defined']
  },
  nespak_standard: {
    id: 'nespak_standard',
    name: 'NESPAK Standard Proposal CV',
    badge: 'Standard Proposal',
    lockedHeadingsCount: 5,
    lockedTablesCount: 1,
    description:
      'Independent lightweight proposal CV template initialized completely blank so you can demonstrate clean empty states without placeholder text.',
    lockedSections: [
      'A. Executive Profile',
      'B. Core Competencies',
      'C. Academic Qualifications Table',
      'D. Key Assignments & Projects',
      'E. Declaration & Authorized Signature'
    ]
  }
};

const STAFF_CV_BANK = [
  {
    id: 'staff_sample',
    staffName: 'Dr. Sample Person (Full Schema)',
    designation: 'Chief Engineer (Structures)',
    pec: 'PEC: Civil / 00000',
    templateId: 'world_bank',
    status: 'Complete Master CV',
    data: SAMPLE_WORLD_BANK_FULL_DATA
  },
  {
    id: 'staff_ayesha',
    staffName: 'Engr. Ayesha Siddiqui (Partial Data — Blank Test)',
    designation: 'Junior Structural Engineer • Lahore Office',
    pec: 'PEC: Civil / 54892',
    templateId: 'world_bank',
    status: 'Missing Fields Kept Blank ("")',
    data: extractIntoTemplate('world_bank', RAW_SAMPLE_PARTIAL_CV)
  },
  {
    id: 'staff_kamran',
    staffName: 'Engr. Kamran Tariq Mahmood',
    designation: 'Principal Engineer • Geotechnical & Tunnels',
    pec: 'PEC: Civil / 26410',
    templateId: 'adb_short',
    status: 'ADB TECH-6 Ready',
    data: SAMPLE_ADB_SCHEMA_DATA
  },
  {
    id: 'staff_blank',
    staffName: 'New Candidate (100% Blank Sheet)',
    designation: 'Unassigned Role • Empty Template',
    pec: 'PEC: Not Entered',
    templateId: 'nespak_standard',
    status: '100% Blank State',
    data: blankFromSchema(STANDARD_SCHEMA)
  }
];

const API_ENDPOINTS = [
  {
    id: 'extract',
    method: 'POST',
    path: '/api/cv/extract',
    summary: 'Parse raw .docx/.pdf text into active template JSON; missing keys stay ""',
    latency: '142 ms'
  },
  {
    id: 'generate_docx',
    method: 'POST',
    path: '/api/cv/generate-docx',
    summary: 'Inject locked template JSON into NESPAK master .docx via docxtemplater',
    latency: '98 ms'
  },
  {
    id: 'templates',
    method: 'GET',
    path: '/api/templates',
    summary: 'Fetch locked headings, table columns, and certification clauses',
    latency: '18 ms'
  }
];

const GALLERY = [
  { id: 'g_wb', templateId: 'world_bank', layout: 'classic', category: 'official', name: 'World Bank (NESPAK Master)', desc: 'Official 21-page NESPAK World Bank CV.', thumb: 'doc' },
  { id: 'g_adb', templateId: 'adb_short', layout: 'classic', category: 'official', name: 'ADB / Donor FORM TECH-6', desc: 'Numbered donor form with adequacy matrix.', thumb: 'form' },
  { id: 'g_std', templateId: 'nespak_standard', layout: 'classic', category: 'official', name: 'NESPAK Standard Proposal CV', desc: 'Lightweight proposal CV, rules + tables.', thumb: 'doc' },
  { id: 'g_two', templateId: 'nespak_standard', layout: 'two_col', category: 'modern', name: 'Modern Two-Column Executive', desc: 'Green sidebar with profile; main column for experience.', thumb: 'two' },
  { id: 'g_min', templateId: 'nespak_standard', layout: 'minimal', category: 'modern', name: 'Clean Minimalist White & Green', desc: 'Airy single column, green accents.', thumb: 'min' },
  { id: 'g_cmp', templateId: 'nespak_standard', layout: 'compact', category: 'modern', name: 'Compact Executive Summary', desc: 'One-page dense summary for quick submissions.', thumb: 'cmp' },
  { id: 'g_cus', templateId: 'custom_builder', layout: 'classic', category: 'custom', name: 'Custom Dynamic Builder', desc: 'Build your own blocks from scratch.', thumb: 'blocks' }
];
export { GALLERY, TEMPLATE_CATALOG, STAFF_CV_BANK, API_ENDPOINTS };

// Short names for dropdowns, filters and charts (single source of truth).
export const TEMPLATE_LABELS = { world_bank: 'World Bank', adb_short: 'ADB / Donor', nespak_standard: 'NESPAK Standard', custom_builder: 'Custom' };

// CV lifecycle. Only admins can approve (enforced by the server).
export const STATUS_META = {
  draft: { label: 'Draft', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
  review: { label: 'In review', cls: 'bg-amber-50 text-amber-800 border-amber-300' },
  approved: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-800 border-emerald-300' }
};
