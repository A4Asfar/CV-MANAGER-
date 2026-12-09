// Declarative schemas for donor formats. One editor / preview / extractor renders any of them.
// kinds: fieldset {fields[]} | text | bullets | tags | table {columns[]} | cards {fields[]} | sign {statement}
import { SAMPLE_ADB_DATA } from './samples.js';

const F = (key, label, aliases = []) => ({ key, label, aliases });
const C = (key, label, extra = {}) => ({ key, label, ...extra });

export const ADB_SCHEMA = {
  id: 'adb_short', numbered: true,
  title: 'FORM TECH-6: CURRICULUM VITAE (CV) FOR PROPOSED PROFESSIONAL STAFF',
  footer: 'NESPAK — ADB / Donor Standard (FORM TECH-6)',
  groups: [
    { id: 'sec1', label: '1. Expert Particulars', icon: 'User', sections: [
      { key: 'particulars', kind: 'fieldset', layout: 'rows', fields: [
        F('position', 'Proposed Position', ['assignment role']), F('firm', 'Name of Firm', ['consulting firm', 'firm']),
        F('expertName', 'Name of Expert', ['expert name', 'name']), F('dob', 'Date of Birth'),
        F('citizenship', 'Country of Citizenship', ['nationality'])] }] },
    { id: 'sec2', label: '2. Education & Training', icon: 'GraduationCap', sections: [
      { key: 'education', title: 'Education', aliases: ['education & academic qualifications'], kind: 'table',
        columns: [C('institution', 'Institution'), C('degree', 'Degree Obtained'), C('year', 'Year')] },
      { key: 'associations', title: 'Membership in Professional Associations', aliases: ['membership', 'associations'], kind: 'bullets' },
      { key: 'training', title: 'Other Training', aliases: ['trainings'], kind: 'bullets' }] },
    { id: 'sec3', label: '3. Experience & Languages', icon: 'Briefcase', sections: [
      { key: 'countries', title: 'Countries of Work Experience', aliases: ['countries'], kind: 'tags' },
      { key: 'languages', title: 'Languages', kind: 'table',
        columns: [C('language', 'Language'), C('speaking', 'Speaking'), C('reading', 'Reading'), C('writing', 'Writing')] },
      { key: 'employment', title: 'Employment Record', aliases: ['employment'], kind: 'table',
        columns: [C('period', 'Period'), C('organization', 'Organization & Position'), C('country', 'Country'), C('description', 'Description of Duties', { wide: true })] }] },
    { id: 'sec4', label: '4. Adequacy Matrix', icon: 'FileCheck2', sections: [
      { key: 'matrix', title: 'Adequacy for the Assignment', aliases: ['tasks', 'adequacy matrix'], kind: 'table', twoCol: true,
        columns: [C('task', 'Detailed Tasks Assigned', { wide: true }), C('work', 'Work Undertaken that Best Illustrates Capability', { wide: true })] },
      { key: 'summary', title: 'Summary of Relevant Experience', aliases: ['summary'], kind: 'text' }] },
    { id: 'sec5', label: '5. Certification', icon: 'Award', sections: [
      { key: 'cert', title: 'Certification', kind: 'sign',
        statement: 'I, the undersigned, certify that to the best of my knowledge and belief, these data correctly describe me, my qualifications, and my experience, and I am available to undertake the assignment in case of an award.' }] }
  ]
};

export const STANDARD_SCHEMA = {
  id: 'nespak_standard', numbered: false,
  title: 'NESPAK — PROPOSAL CURRICULUM VITAE',
  footer: 'NESPAK — Standard Proposal CV',
  groups: [
    { id: 'sec1', label: '1. Executive Header', icon: 'User', sections: [
      { key: 'header', kind: 'fieldset', layout: 'rows', fields: [
        F('candidateName', 'Candidate Name', ['name']), F('nominatedRole', 'Nominated Role', ['proposed position', 'assignment role']),
        F('proposalTitle', 'Proposal / Assignment Title')] },
      { key: 'profile', title: 'Executive Profile', aliases: ['profile', 'summary'], kind: 'text' }] },
    { id: 'sec2', label: '2. Credentials & Tenure', icon: 'Award', sections: [
      { key: 'meta', kind: 'fieldset', layout: 'grid', fields: [
        F('pec', 'PEC Registration', ['pec registration', 'pec']), F('designation', 'Designation'), F('division', 'Division / Office'),
        F('joined', 'Year of Joining NESPAK', ['year of joining']), F('experience', 'Total Experience', ['years of experience']), F('contact', 'Contact / Staff ID', ['email'])] }] },
    { id: 'sec3', label: '3. Expertise & Education', icon: 'GraduationCap', sections: [
      { key: 'expertise', title: 'Core Expertise', aliases: ['expertise', 'core competencies'], kind: 'tags' },
      { key: 'education', title: 'Academic Qualifications', aliases: ['education'], kind: 'table',
        columns: [C('degree', 'Degree'), C('institution', 'Institution', { wide: true }), C('year', 'Year')] }] },
    { id: 'sec4', label: '4. Major Projects', icon: 'Briefcase', sections: [
      { key: 'projects', title: 'Major Projects', aliases: ['projects'], kind: 'cards',
        fields: [C('title', 'Project Title'), C('client', 'Client'), C('costScale', 'Cost / Scale'), C('role', 'Role'), C('deliverables', 'Deliverables', { multiline: true })] }] },
    { id: 'sec5', label: '5. Verification', icon: 'FileCheck2', sections: [
      { key: 'verify', title: 'Verification', kind: 'sign',
        statement: 'I confirm that the information in this CV is true and correct to the best of my knowledge.' }] }
  ]
};

export const SCHEMAS = { adb_short: ADB_SCHEMA, nespak_standard: STANDARD_SCHEMA };
export const allSections = (schema) => schema.groups.flatMap((g) => g.sections);

export function blankFromSchema(schema) {
  const d = {};
  for (const s of allSections(schema)) {
    if (s.kind === 'fieldset') s.fields.forEach((f) => (d[f.key] = ''));
    else if (s.kind === 'text') d[s.key] = '';
    else if (s.kind === 'sign') { d[s.key + 'Name'] = ''; d[s.key + 'Date'] = ''; }
    else d[s.key] = [];
  }
  return d;
}

// Number of "units" (a field, or one section) and how many hold a value — arrays count too.
export function countFields(schema, d) {
  let filled = 0, total = 0;
  const tick = (ok) => { total++; if (ok) filled++; };
  for (const s of allSections(schema)) {
    if (s.kind === 'fieldset') s.fields.forEach((f) => tick(String(d[f.key] ?? '').trim()));
    else if (s.kind === 'sign') { tick(String(d[s.key + 'Name'] ?? '').trim()); tick(String(d[s.key + 'Date'] ?? '').trim()); }
    else if (s.kind === 'text') tick(String(d[s.key] ?? '').trim());
    else tick((d[s.key] || []).length > 0);
  }
  return { filled, total, blank: total - filled };
}

// --- samples ---
const A = SAMPLE_ADB_DATA;
export const SAMPLE_ADB_SCHEMA_DATA = {
  ...blankFromSchema(ADB_SCHEMA),
  position: A.assignmentRole, firm: A.consultingFirm, expertName: A.expertName, dob: A.dateOfBirth, citizenship: A.countryOfCitizenship,
  education: A.academicQualifications.map((e) => ({ institution: e.institution, degree: e.degreeObtained, year: e.year })),
  associations: A.professionalAssociations,
  countries: ['Pakistan', 'Tajikistan'],
  languages: A.adbLanguages,
  employment: A.relevantEmployment.map((e) => ({ period: e.period, organization: e.organizationAndRole, country: e.country, description: e.activitiesSummary })),
  matrix: A.assignedTasksAndWork.map((t) => ({ task: t.workstreamTask, work: `${t.projectReference} — ${t.keyDeliverables}` })),
  summary: A.summaryOfRelevantExperience
};
export const SAMPLE_STANDARD_DATA = {
  ...blankFromSchema(STANDARD_SCHEMA),
  candidateName: 'ENGR. KAMRAN TARIQ MAHMOOD', nominatedRole: 'Lead Geotechnical Specialist', pec: 'Civil / 26410',
  designation: 'Principal Engineer', division: 'Water & Power Division', expertise: ['Dam Engineering', 'Rock Mechanics', 'Tunnelling'],
  education: [{ degree: 'M.Eng. Geotechnical Engineering', institution: 'Asian Institute of Technology, Bangkok', year: '2006' }],
  projects: [{ title: 'Keyal Khwar Hydropower Project', client: 'WAPDA', costScale: '128 MW', role: 'Head, Geotechnical & Tunnels', deliverables: 'Rock mass classification, NATM support design, lining calculations.' }]
};

export const RAW_SAMPLE_ADB = `Expert Name: Engr. Bilal Ahmed Khan
Assignment Role: Water Supply & Sanitation Specialist
Consulting Firm: National Engineering Services Pakistan (Pvt.) Limited (NESPAK)
Country of Citizenship: Pakistan
Date of Birth: 22 August 1984

Summary:
14 years of experience planning and designing municipal water supply networks and sewage treatment plants for ADB-funded programs.

Education:
- NUST Islamabad | M.Sc. Environmental Engineering | 2011
- UET Taxila | B.Sc. Civil Engineering | 2007

Employment:
- 2016 - Present | NESPAK - Senior Public Health Engineer | Pakistan | Hydraulic modeling and detailed design of urban water supply.

Tasks:
- Hydraulic Network Modeling & DMA Design | PICIIP Sahiwal: WaterGEMS model, SCADA zoning and BOQ preparation.

Languages:
- English | Fluent | Fluent | Fluent
- Urdu | Native | Native | Native`;

// Sequential numbering for numbered schemas: each fieldset field and each other section gets one number.
for (const sc of Object.values(SCHEMAS)) {
  let n = 0;
  for (const s of allSections(sc)) {
    if (s.kind === 'fieldset') s.fields.forEach((f) => (f._n = ++n));
    else s._n = ++n;
  }
}
