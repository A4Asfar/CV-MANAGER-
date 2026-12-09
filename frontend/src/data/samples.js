import { createBlankCustomData } from './schemas.js';

const SAMPLE_WORLD_BANK_FULL_DATA = {
  proposedPosition: 'TEAM LEADER',
  nameOfFirm: 'Sample Engineering Consultants (Pvt.) Ltd.',
  nameOfPerson: 'DR. SAMPLE PERSON',
  nationality: 'Pakistani',
  dobAndPlace: 'January 01, 1980, Sample City',
  profession: 'Civil Engineer',
  positionInFirm: 'Chief Engineer',
  specializationInFirm: 'Structural Engineer',
  yearOfJoining: '2008 (Total Experience: 18 Years)',
  pecRegistration: 'Civil /00000',
  affiliations: [
    'Member Pakistan Engineering Council (PEC Reg. No. Civil 00000)',
    'Institution of Engineers Pakistan.'
  ],
  keyQualificationSummary:
    'Practicing as professional engineer since 2006 in the field of structural engineering, with experience in analysis, design and supervision of buildings, bridges and water-retaining structures. (Sample text for demonstration only.)',
  keyQualifications: [
    'Structural analysis and design of RCC and steel structures.',
    'Construction supervision and coordination.',
    'Cost estimates and bills of quantities.',
    'Familiar with international design codes (ACI, AISC, IBC).'
  ],
  education: [
    { degree: 'Ph.D (Structural Mechanics)', majorMinor: 'Major', institution: 'Sample University, Sample Country', date: '2006' },
    { degree: 'M.Sc. Structural Engineering', majorMinor: 'Major', institution: 'Sample University, Sample Country', date: '2002' },
    { degree: 'B.Sc. Civil Engineering', majorMinor: 'Major', institution: 'Sample University, Sample Country', date: '2000' }
  ],
  thesisTitle: 'Sample thesis title for demonstration',
  thesisAbstract: 'Sample abstract text for demonstration only.',
  trainings: [
    'Training on structural analysis software, 2012.',
    'Workshop on project management, 2015.'
  ],
  employmentRecord: [
    { employer: 'Sample Engineering Consultants (Pvt.) Ltd.', position: 'Chief Engineer', from: '2018', to: 'Present' },
    { employer: 'Sample Engineering Consultants (Pvt.) Ltd.', position: 'Senior Engineer', from: '2012', to: '2018' },
    { employer: 'Sample Builders Ltd.', position: 'Design Engineer', from: '2006', to: '2012' }
  ],
  experiences: [
    {
      employingAgency: 'Sample Engineering Consultants (Pvt.) Ltd.',
      titleOfPosition: 'Chief Engineer',
      location: 'Sample City, Pakistan',
      period: '2018 – Present',
      roleProgressionHeader: '',
      summary: 'Leads the structural design team for building and infrastructure projects. (Sample text.)',
      miscellaneousTasks: ['Review of contractor submissions.', 'Preparation of technical proposals.'],
      projects: [
        {
          position: 'Structural Team Leader',
          project: 'Sample Hospital Complex, Sample City',
          year: '2019 – 2021',
          client: 'Sample Health Department',
          activitiesIntro: 'Led structural design and construction drawings for a multi-storey hospital block.',
          subItems: ['i. Structural analysis and design.', 'ii. Preparation of drawings and BOQ.']
        },
        {
          position: 'Structural Engineer',
          project: 'Sample River Bridge',
          year: '2016 – 2018',
          client: 'Sample Highway Authority',
          activitiesIntro: 'Design review of a 200 m river bridge.',
          subItems: []
        }
      ]
    }
  ],
  computerSkills: ['ETABS', 'SAP2000', 'AutoCAD (2D)', 'MS Office'],
  languages: [
    { language: 'Urdu', writing: 'Excellent', reading: 'Excellent', speaking: 'Excellent' },
    { language: 'English', writing: 'Excellent', reading: 'Excellent', speaking: 'Excellent' }
  ],
  certificationDate: ''
};

const SAMPLE_ADB_DATA = {
  assignmentRole: 'Lead Hydropower & Geotechnical Specialist (International/National Key Expert)',
  consultingFirm: 'National Engineering Services Pakistan (Pvt.) Limited (NESPAK)',
  expertName: 'ENGR. KAMRAN TARIQ MAHMOOD',
  countryOfCitizenship: 'Islamic Republic of Pakistan',
  dateOfBirth: '19 November 1979',
  areaOfExpertise: 'Dam Engineering, Rock Mechanics, Tunnelling & Hydropower Feasibility Studies',
  professionalAssociations: [
    'Registered Professional Engineer — Pakistan Engineering Council (PEC Reg. No. Civil/26410)',
    'Fellow — Pakistan Geotechnical Engineering Society (PGES)',
    'Member — International Society for Rock Mechanics and Rock Engineering (ISRM)'
  ],
  summaryOfRelevantExperience:
    'Over 20 years of specialized experience in feasibility studies, detailed engineering design, and construction supervision of run-of-river hydropower projects, concrete-faced rockfill dams, headrace tunnels, and slope stabilization works financed by ADB, World Bank, and IsDB across Pakistan and Central Asia.',
  academicQualifications: [
    {
      institution: 'Asian Institute of Technology (AIT), Bangkok, Thailand',
      degreeObtained: 'M.Eng. in Geotechnical and Geoenvironmental Engineering',
      year: '2006'
    },
    {
      institution: 'University of Engineering & Technology (UET), Lahore',
      degreeObtained: 'B.Sc. in Civil Engineering (Honors)',
      year: '2002'
    }
  ],
  relevantEmployment: [
    {
      period: '2014 – Present',
      organizationAndRole: 'NESPAK — Principal Engineer / Head of Geotechnical & Tunnels Section',
      country: 'Pakistan / Tajikistan',
      activitiesSummary:
        'Leading geotechnical site investigations, 3D finite-element tunnel support design, and technical due diligence for multi-donor hydropower and water sector infrastructure.'
    },
    {
      period: '2006 – 2014',
      organizationAndRole: 'NESPAK — Senior Geotechnical Engineer (Water & Power Division)',
      country: 'Pakistan',
      activitiesSummary:
        'Executed dam foundation grouting designs, seismic hazard assessments, and preparation of ADB-compliant bidding documents and technical specifications.'
    }
  ],
  assignedTasksAndWork: [
    {
      workstreamTask: 'Task 1: Geotechnical Investigation Review & Dam Foundation Design',
      projectReference: 'Balakot Hydropower Development Project (300 MW) — ADB Financed',
      clientAndLocation: 'Pakhtunkhwa Energy Development Organization (PEDO), Mansehra, KPK',
      keyDeliverables:
        'Detailed Geotechnical Interpretive Report, dam foundation excavation & consolidation grouting drawings, and slope stability verification.'
    },
    {
      workstreamTask: 'Task 2: Headrace Tunnel Support & Underground Cavern Analysis',
      projectReference: 'Keyal Khwar Hydropower Project (128 MW)',
      clientAndLocation: 'WAPDA, Upper Kohistan, Pakistan',
      keyDeliverables:
        'Rock mass classification (Q-system & RMR), NATM primary support design, and final concrete lining structural calculations.'
    }
  ],
  adbLanguages: [
    { language: 'English', speaking: 'Fluent', reading: 'Fluent', writing: 'Fluent' },
    { language: 'Urdu', speaking: 'Native', reading: 'Native', writing: 'Native' }
  ],
  adequacyReference:
    'Directly led the geotechnical and tunnel engineering teams for the 300 MW Balakot Hydropower Project (ADB Loan) and 128 MW Keyal Khwar HPP, fulfilling all deliverables required under the current Terms of Reference.',
  expertSignatureDate: ''
};

const RAW_SAMPLE_PARTIAL_CV = `Name: Engr. Ayesha Siddiqui
Proposed Position: Junior Structural Engineer
Nationality: Pakistani
Date of Birth: 14 March 1996, Lahore
Profession: Civil Engineer
PEC Registration: Civil / 54892
Firm: National Engineering Services Pakistan (Pvt.) Limited - NESPAK

Key Qualification:
Structural design engineer with 5 years of experience in reinforced concrete buildings, culverts, and seismic modeling using ETABS and SAP2000.
- Seismic analysis and detailing of multi-story RCC frame structures per IBC and ACI 318.
- Preparation of structural BOQs, bar bending schedules, and shop drawing reviews.

Education:
- M.Sc. Structural Engineering | Major | NUST Islamabad | 2021
- B.Sc. Civil Engineering | Major | UET Lahore | 2018

Employment Record:
- NESPAK | Junior Structural Engineer | August 2021 | Present
- Progressive Consultants | Trainee Engineer | July 2018 | July 2019

Experience:
Agency: National Engineering Services Pakistan (Pvt.) Limited - NESPAK
Position: Junior Structural Engineer
Location: Lahore Head Office
Period: August 2021 - Present
Summary: Assisting senior structural engineers in 3D finite element modeling, foundation design, and reinforcement detailing for public sector educational buildings.
Project: Construction of Academic Blocks at University of Okara
Client: Higher Education Commission (HEC)
Year: 2022 - 2024
Activities: Performed ETABS modeling, gravity and lateral load combinations, and prepared structural drawings for 3-story academic blocks.

Computer Skills:
ETABS, SAP2000, AutoCAD, SAFE, MS Office

Languages:
- English | Excellent | Excellent | Good
- Urdu | Excellent | Excellent | Excellent`;

const RAW_SAMPLE_ADB = `Expert Name: Engr. Bilal Ahmed Khan
Assignment Role: Water Supply & Sanitation Specialist
Consulting Firm: National Engineering Services Pakistan (Pvt.) Limited (NESPAK)
Country of Citizenship: Pakistan
Date of Birth: 22 August 1984
Area of Expertise: Urban Water Supply Networks, Wastewater Treatment Plants & Hydraulic Modeling (WaterGEMS)

Summary of Relevant Experience:
14 years of experience planning and designing municipal water supply distribution networks, trunk sewers, and sewage treatment plants for ADB-funded urban improvement programs in Punjab and KPK.

Education:
- NUST Islamabad | M.Sc. Environmental Engineering | 2011
- UET Taxila | B.Sc. Civil Engineering | 2007

Employment:
- 2016 - Present | NESPAK - Senior Public Health Engineer | Pakistan | Leading hydraulic modeling and detailed design of urban water supply and sewerage infrastructure.

Tasks:
- Task 1: Hydraulic Network Modeling & DMA Design | Punjab Intermediate Cities Improvement Investment Program (PICIIP) | Local Government Punjab, Sahiwal | WaterGEMS model, SCADA zoning, and BOQ preparation.

Languages:
- English | Fluent | Fluent | Fluent
- Urdu | Native | Native | Native`;

export { SAMPLE_WORLD_BANK_FULL_DATA, SAMPLE_ADB_DATA, RAW_SAMPLE_PARTIAL_CV, RAW_SAMPLE_ADB };
