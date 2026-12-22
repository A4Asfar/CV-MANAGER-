import { extractIntoBuilder } from './builder.js';
import { SCHEMAS } from '../data/formSchemas.js';
import { extractBySchema } from './schemaExtract.js';
import { extractWorldBank } from './extractWorldBank.js';
import { mapFromMaster, mergeBlank, overlay } from './master.js';
import { createBlankWorldBankData, createBlankADBData, createBlankCustomData } from '../data/schemas.js';

// Entry point. A CV in the NESPAK / World Bank layout is read structurally once, then poured into whichever template
// was chosen (via the shared master mapping); anything else falls back to the label/section based extractors.
function extractIntoTemplate(templateId, rawText) {
  const flat = (rawText ?? '').replace(/\u2028/g, ' ');
  const base = extractGeneric(templateId, flat);
  if (templateId === 'custom_builder') return base;
  const wb = extractWorldBank(rawText);
  if (!wb) return base;
  return templateId === 'world_bank' ? mergeBlank(wb, base) : overlay(base, mapFromMaster(templateId, wb));
}

function extractGeneric(templateId, rawText) {
  if (SCHEMAS[templateId]) return extractBySchema(SCHEMAS[templateId], rawText);
  if (templateId === 'custom_builder') return extractIntoBuilder(rawText);
  if (!rawText || !rawText.trim()) {
    if (templateId === 'world_bank') return createBlankWorldBankData();
    if (templateId === 'adb_short') return createBlankADBData();
    return createBlankCustomData();
  }

  const lines = rawText.split(/\r?\n/).map((l) => l.trim());
  const extractField = (patterns) => {
    for (const line of lines) {
      for (const regex of patterns) {
        const match = line.match(regex);
        if (match && match[1]) return match[1].trim();
      }
    }
    return '';
  };

  if (templateId === 'world_bank') {
    const res = createBlankWorldBankData();
    res.nameOfPerson = extractField([/^(?:full\s*)?name(?:\s*of\s*person)?\s*[:\-]\s*(.+)$/i]);
    res.proposedPosition = extractField([
      /^proposed\s*position\s*[:\-]\s*(.+)$/i,
      /^assignment\s*role\s*[:\-]\s*(.+)$/i
    ]);
    res.nameOfFirm = extractField([/^(?:name\s*of\s*)?(?:consulting\s*)?firm\s*[:\-]\s*(.+)$/i]);
    res.nationality = extractField([
      /^nationality\s*[:\-]\s*(.+)$/i,
      /^country\s*of\s*citizenship\s*[:\-]\s*(.+)$/i
    ]);
    res.dobAndPlace = extractField([
      /^date\s*(?:&|and)?\s*place\s*of\s*birth\s*[:\-]\s*(.+)$/i,
      /^date\s*of\s*birth\s*[:\-]\s*(.+)$/i
    ]);
    res.profession = extractField([/^profession\s*[:\-]\s*(.+)$/i]);
    res.positionInFirm = extractField([/^position\s*in\s*firm\s*[:\-]\s*(.+)$/i]);
    res.specializationInFirm = extractField([
      /^specialization(?:\s*in\s*firm)?\s*[:\-]\s*(.+)$/i,
      /^area\s*of\s*expertise\s*[:\-]\s*(.+)$/i
    ]);
    res.yearOfJoining = extractField([/^year\s*of\s*joining.*?\s*[:\-]\s*(.+)$/i]);
    res.pecRegistration = extractField([
      /^(?:pec\s*reg(?:istration)?(?:\s*no\.?)?|registration\s*number.*?)\s*[:\-]\s*(.+)$/i
    ]);

    let section = null;
    const buckets = {
      affiliations: [],
      keyQual: [],
      education: [],
      trainings: [],
      employment: [],
      experience: [],
      skills: [],
      languages: []
    };

    const headers = {
      affiliations: /^(?:affiliations?|professional\s*institutions?)\s*[:\-]?$/i,
      keyQual: /^(?:key\s*qualifications?|summary(?:\s*of\s*relevant\s*experience)?)\s*[:\-]?$/i,
      education: /^education(?:al\s*qualifications?)?\s*[:\-]?$/i,
      trainings: /^(?:trainings?|courses?)\s*[:\-]?$/i,
      employment: /^employment(?:\s*record)?\s*[:\-]?$/i,
      experience: /^(?:detailed\s*)?experience(?:\s*&\s*projects)?\s*[:\-]?$/i,
      skills: /^(?:computer\s*skills?|software|technical\s*skills?)\s*[:\-]?$/i,
      languages: /^languages?(?:\s*capability)?\s*[:\-]?$/i
    };

    for (const line of lines) {
      if (!line) continue;
      let hit = false;
      for (const [k, rx] of Object.entries(headers)) {
        if (rx.test(line)) {
          section = k;
          hit = true;
          break;
        }
      }
      if (!hit && section) buckets[section].push(line);
    }

    res.affiliations = buckets.affiliations.map((l) => l.replace(/^[-•*]\s*/, ''));

    if (buckets.keyQual.length) {
      const paras = [];
      const bullets = [];
      buckets.keyQual.forEach((item) => {
        if (/^[-•*]\s+/.test(item)) bullets.push(item.replace(/^[-•*]\s+/, ''));
        else paras.push(item);
      });
      res.keyQualificationSummary = paras.join(' ');
      res.keyQualifications = bullets;
    }

    res.education = buckets.education.map((raw) => {
      const parts = raw
        .replace(/^[-•*]\s*/, '')
        .split('|')
        .map((p) => p.trim());
      return {
        degree: parts[0] || '',
        majorMinor: parts[1] || '',
        institution: parts[2] || '',
        date: parts[3] || ''
      };
    });

    res.trainings = buckets.trainings.map((l) => l.replace(/^[-•*]\s*/, ''));

    res.employmentRecord = buckets.employment.map((raw) => {
      const parts = raw
        .replace(/^[-•*]\s*/, '')
        .split('|')
        .map((p) => p.trim());
      return {
        employer: parts[0] || '',
        position: parts[1] || '',
        from: parts[2] || '',
        to: parts[3] || ''
      };
    });

    let curExp = null;
    let curProj = null;
    const ensureExp = () => {
      if (!curExp) {
        curExp = {
          employingAgency: '',
          titleOfPosition: '',
          location: '',
          period: '',
          roleProgressionHeader: '',
          summary: '',
          miscellaneousTasks: [],
          projects: []
        };
      }
    };

    for (const line of buckets.experience) {
      if (/^agency\s*[:\-]/i.test(line)) {
        if (curExp) {
          if (curProj) curExp.projects.push(curProj);
          curProj = null;
          res.experiences.push(curExp);
        }
        curExp = {
          employingAgency: line.replace(/^agency\s*[:\-]\s*/i, '').trim(),
          titleOfPosition: '',
          location: '',
          period: '',
          roleProgressionHeader: '',
          summary: '',
          miscellaneousTasks: [],
          projects: []
        };
      } else if (/^position\s*[:\-]/i.test(line)) {
        ensureExp();
        const v = line.replace(/^position\s*[:\-]\s*/i, '').trim();
        if (curProj) curProj.position = v;
        else curExp.titleOfPosition = v;
      } else if (/^location\s*[:\-]/i.test(line)) {
        ensureExp();
        curExp.location = line.replace(/^location\s*[:\-]\s*/i, '').trim();
      } else if (/^period\s*[:\-]/i.test(line)) {
        ensureExp();
        curExp.period = line.replace(/^period\s*[:\-]\s*/i, '').trim();
      } else if (/^summary\s*[:\-]/i.test(line)) {
        ensureExp();
        curExp.summary = line.replace(/^summary\s*[:\-]\s*/i, '').trim();
      } else if (/^project\s*[:\-]/i.test(line)) {
        ensureExp();
        if (curProj) curExp.projects.push(curProj);
        curProj = {
          position: curExp.titleOfPosition || '',
          project: line.replace(/^project\s*[:\-]\s*/i, '').trim(),
          year: '',
          client: '',
          activitiesIntro: '',
          subItems: []
        };
      } else if (/^client\s*[:\-]/i.test(line)) {
        if (curProj) curProj.client = line.replace(/^client\s*[:\-]\s*/i, '').trim();
      } else if (/^year\s*[:\-]/i.test(line)) {
        if (curProj) curProj.year = line.replace(/^year\s*[:\-]\s*/i, '').trim();
      } else if (/^activities\s*[:\-]/i.test(line)) {
        if (curProj) {
          curProj.activitiesIntro = line.replace(/^activities\s*[:\-]\s*/i, '').trim();
        }
      } else {
        ensureExp();
        if (curProj) {
          curProj.activitiesIntro = curProj.activitiesIntro
            ? `${curProj.activitiesIntro} ${line}`
            : line;
        } else {
          curExp.summary = curExp.summary ? `${curExp.summary} ${line}` : line;
        }
      }
    }
    if (curExp) {
      if (curProj) curExp.projects.push(curProj);
      res.experiences.push(curExp);
    }

    buckets.skills.forEach((line) => {
      const cleaned = line.replace(/^[-•*]\s*/, '');
      if (cleaned.includes(',') && cleaned.length < 120) {
        cleaned.split(',').forEach((s) => s.trim() && res.computerSkills.push(s.trim()));
      } else {
        res.computerSkills.push(cleaned);
      }
    });

    res.languages = buckets.languages.map((raw) => {
      const parts = raw
        .replace(/^[-•*]\s*/, '')
        .split('|')
        .map((p) => p.trim());
      return {
        language: parts[0] || '',
        writing: parts[1] || '',
        reading: parts[2] || '',
        speaking: parts[3] || ''
      };
    });

    return res;
  }

  return {};
}

const toRoman = (num) => {
  const map = [
    ['X', 10],
    ['IX', 9],
    ['V', 5],
    ['IV', 4],
    ['I', 1]
  ];
  let n = num;
  let str = '';
  for (const [roman, val] of map) {
    while (n >= val) {
      str += roman;
      n -= val;
    }
  }
  return str;
};

export { extractIntoTemplate, toRoman };
