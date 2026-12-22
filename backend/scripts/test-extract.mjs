// Extraction test on an invented CV laid out like the real NESPAK / World Bank Word file:
// wrapped labels, header rows inside tables, "I./II." experience blocks, project cells with glued paragraphs (U+2028).
import assert from 'node:assert/strict';
import { extractIntoTemplate } from '../../frontend/src/lib/extract.js';

const BR = '\u2028'; // paragraph break inside a table cell (see cvParser.htmlToText)
const text = [
  '   CURRICULUM VITAE (CV) FOR PROPOSED PROFESSIONAL STAFF',
  '     Proposed Position:                        :          SENIOR STRUCTURAL ENGINEER',
  'Name of Firm: Example Engineering Services         Pakistan (Pvt.) Limited',
  '\tName of Person\t\t            :          ENGR. TEST PERSON',
  '     Nationality                                     :          Pakistani',
  'Date & Place of Birth: January 01, 1980, Lahore',
  '     Profession                                      :           Civil Engineer',
  '     Position in Firm\t\t\t:          Chief Engineer',
  '     Specialization in Firm\t\t :          Structural Engineer',
  '     Year of Joining Firm as Permanent ',
  '      Member\t\t                          :          2008 (Total Experience: 17 Years)',
  '\t  Registration Number with ',
  '       Pakistan Engineering Council         :         Civil /12345',
  '        Affiliation with\t\t    :          -         Member Pakistan Engineering Council',
  '\t   Professional Institutions                                     (PEC Reg. No. Civil 12345)',
  '\t\t\t\t\t\t\t -    Institution of Engineers Pakistan.',
  '- International Association for Earthquake Engineering.',
  '      Key Qualification:',
  'Practicing as professional engineer since 2004 in structural engineering.',
  '- Structural analysis and design of buildings,',
  '  bridges and culverts.',
  '- Cost estimates and bills of quantities.',
  'Education:',
  'Degree | Major/Minor | Institution | Date (D/Y.M)',
  'Ph.D (Structural Mechanics) | Major | Example University, Moscow | 2004',
  'B.Sc. Civil Engineering | Major | Example University, Moscow | 1998',
  'Ph.D. Thesis',
  'GEOMETRY AND DESIGN OF',
  ' EXAMPLE SHELLS',
  '',
  'The thesis concerns the geometry of example shells.',
  'Trainings:',
  ' | - Advance Project Management',
  ' | - Advance Project Management',
  ' |  |  | ',
  '- Non \uFFFD Destructive Techniques of Concrete',
  'Employment Record:',
  'Employer | Position | From | To',
  'Alpha Engineering (Pvt) Limited | Senior Engineer | September 2004 | July 2005',
  'Example Engineering Services | Structural Engineer | July 2005 | To date',
  'EXPERIENCE',
  'I.\t',
  'Name of Employing Agency: Alpha Engineering (Pvt) Limited',
  'Title of Position: Senior Engineer',
  'Location of Assignment: Cement Project Kallar Kahar',
  'Period of Assignment: September 2004 \uFFFD July 2005',
  'Activities',
  'Responsible for project planning and daily status meetings with client.',
  'II.\t',
  'Name of Employing Agency: Example Engineering Services',
  'Title of Position: Structural Engineer',
  'Location of Assignment: Head Office Lahore',
  'Period of Assignment: July 2005 \uFFFD Present',
  'Activities',
  '- Prepared standard housing designs.',
  'Name of Assignment or Projects',
  [
    'Position:\tPrincipal Engineer (Structures)', 'Project:\tSTRUCTURAL AUDIT OF 29 SCHOOLS', 'Year: \t\tMarch 2020 \uFFFD November 2022',
    'Client:  \tExample Foundation', 'Activities Performed:', 'As team leader prepared the design criteria.',
    'I.\tReview the data collected by the client.', 'II.\tSupervise the structural adequacy checks.'
  ].join(BR),
  [
    'Position:\tSection Head Structures', 'Project : Additional Blocks at Example College', 'Analysis was carried out in ETABS.',
    'a)\tCambridge Section', 'b)\tApartments'
  ].join(BR),
  'Computer Skills | ',
  '- ETABS',
  '- Structural Design Software like PCA Frame, PROKON etc;',
  '    LANGUAGE CAPABILITY',
  'Languages\t\tWriting\t\tReading\t\tSpeaking',
  'Urdu\t\tExcellent\t\tExcellent\t\tExcellent',
  'English\t\tGood\t\tGood\t\tFair',
  'CERTIFICATION: ',
  'I, the undersigned, certify that these data correctly describe me.',
  '______________________\t\t\tDate: ____________',
  'Signature of Staff Member\t\t\t\tDD/MM/YY'
].join('\n');

const d = extractIntoTemplate('world_bank', text);
assert.equal(d.proposedPosition, 'SENIOR STRUCTURAL ENGINEER', 'label ": value" noise stripped');
assert.equal(d.nameOfFirm, 'Example Engineering Services Pakistan (Pvt.) Limited', 'inner spaces collapsed');
assert.equal(d.nameOfPerson, 'ENGR. TEST PERSON');
assert.equal(d.yearOfJoining, '2008 (Total Experience: 17 Years)', 'label wrapped over two lines');
assert.equal(d.pecRegistration, 'Civil /12345', 'label wrapped over two lines');
assert.deepEqual(d.affiliations, ['Member Pakistan Engineering Council (PEC Reg. No. Civil 12345)', 'Institution of Engineers Pakistan.', 'International Association for Earthquake Engineering.']);
assert.match(d.keyQualificationSummary, /^Practicing as professional engineer/);
assert.deepEqual(d.keyQualifications, ['Structural analysis and design of buildings, bridges and culverts.', 'Cost estimates and bills of quantities.']);
assert.equal(d.education.length, 2, 'table header row is not data');
assert.deepEqual(d.education[0], { degree: 'Ph.D (Structural Mechanics)', majorMinor: 'Major', institution: 'Example University, Moscow', date: '2004' });
assert.equal(d.thesisTitle, 'GEOMETRY AND DESIGN OF EXAMPLE SHELLS'); assert.match(d.thesisAbstract, /^The thesis concerns/);
assert.deepEqual(d.trainings, ['Advance Project Management', 'Non \u2013 Destructive Techniques of Concrete'], 'duplicates, empty cells and encoding glitches cleaned');
assert.equal(d.employmentRecord.length, 2); assert.equal(d.employmentRecord[1].to, 'To date');
assert.equal(d.experiences.length, 2);
assert.equal(d.experiences[0].period, 'September 2004 \u2013 July 2005'); assert.match(d.experiences[0].summary, /^Responsible for project planning/);
const [p1, p2] = d.experiences[1].projects;
assert.equal(d.experiences[1].miscellaneousTasks[0], 'Prepared standard housing designs.');
assert.equal(d.experiences[1].projects.length, 2, 'glued project cells are split back into projects');
assert.deepEqual([p1.position, p1.project, p1.year, p1.client], ['Principal Engineer (Structures)', 'STRUCTURAL AUDIT OF 29 SCHOOLS', 'March 2020 \u2013 November 2022', 'Example Foundation']);
assert.equal(p1.activitiesIntro, 'As team leader prepared the design criteria.');
assert.deepEqual(p1.subItems, ['Review the data collected by the client.', 'Supervise the structural adequacy checks.']);
assert.equal(p2.project, 'Additional Blocks at Example College'); assert.deepEqual(p2.subItems, ['Cambridge Section', 'Apartments']);
assert.deepEqual(d.computerSkills, ['ETABS', 'Structural Design Software like PCA Frame, PROKON etc;']);
assert.deepEqual(d.languages[1], { language: 'English', writing: 'Good', reading: 'Good', speaking: 'Fair' });
assert.equal(d.certificationDate, '', 'an unfilled "Date: ____" stays blank');

// The same source feeds the other templates through the master mapping.
const adb = extractIntoTemplate('adb_short', text);
assert.equal(adb.expertName, 'ENGR. TEST PERSON'); assert.equal(adb.education.length, 2); assert.equal(adb.employment.length, 2);
const std = extractIntoTemplate('nespak_standard', text);
assert.equal(std.candidateName, 'ENGR. TEST PERSON'); assert.equal(std.pec, 'Civil /12345'); assert.equal(std.projects.length, 2);

// Text that is not in that layout still goes through the generic extractor, and empty text stays blank.
assert.equal(extractIntoTemplate('world_bank', 'Name of Person: Someone Else\nNationality: Pakistani').nameOfPerson, 'Someone Else');
assert.equal(extractIntoTemplate('world_bank', '').nameOfPerson, '');
console.log('Extraction tests passed');

// A cell that glues "Position ... Project : TITLE Narrative" into one line still yields a title.
{
  const glued = ['Key Qualification:', 'Engineer.', '', 'EXPERIENCE', 'Name of Employing Agency: Acme Ltd', 'Title of Position: Engineer',
    'Position: Section Head Project : CONSTRUCTION OF A TEST HOSTEL AT NOWHERE Worked as team leader of the design.'].join('\n');
  const p = extractIntoTemplate('world_bank', glued).experiences[0].projects[0];
  assert.equal(p.position, 'Section Head');
  assert.equal(p.project, 'CONSTRUCTION OF A TEST HOSTEL AT NOWHERE');
  assert.match(p.activitiesIntro, /^Worked as team leader/);
}
