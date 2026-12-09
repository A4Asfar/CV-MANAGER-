const createBlankWorldBankData = () => ({
  proposedPosition: '',
  nameOfFirm: '',
  nameOfPerson: '',
  nationality: '',
  dobAndPlace: '',
  profession: '',
  positionInFirm: '',
  specializationInFirm: '',
  yearOfJoining: '',
  pecRegistration: '',
  affiliations: [], // string[]
  keyQualificationSummary: '',
  keyQualifications: [], // string[]
  education: [], // { degree, majorMinor, institution, date }[]
  thesisTitle: '',
  thesisAbstract: '',
  trainings: [], // string[]
  employmentRecord: [], // { employer, position, from, to }[]
  experiences: [], // { employingAgency, titleOfPosition, location, period, roleProgressionHeader, summary, miscellaneousTasks: string[], projects: { position, project, year, client, activitiesIntro, subItems: string[] }[] }[]
  computerSkills: [], // string[]
  languages: [], // { language, writing, reading, speaking }[]
  certificationDate: ''
});

const createBlankADBData = () => ({
  assignmentRole: '',
  consultingFirm: '',
  expertName: '',
  countryOfCitizenship: '',
  dateOfBirth: '',
  areaOfExpertise: '',
  professionalAssociations: [],
  summaryOfRelevantExperience: '',
  academicQualifications: [],
  relevantEmployment: [],
  assignedTasksAndWork: [],
  adbLanguages: [],
  adequacyReference: '',
  expertSignatureDate: ''
});

const createBlankCustomData = () => ({
  proposalTitle: '',
  nominatedRole: '',
  candidateFullName: '',
  organizationName: '',
  contactEmailOrId: '',
  licenseOrRegistration: '',
  executiveProfile: '',
  coreCompetencies: [],
  qualificationsList: [],
  keyProjects: [],
  declarationDate: ''
});

export { createBlankWorldBankData, createBlankADBData, createBlankCustomData };
