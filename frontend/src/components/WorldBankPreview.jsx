import React from 'react';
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
import { toRoman } from '../lib/extract.js';

export function WorldBankPreview({ data }) {
  const biodataRows = [
    { label: 'PROPOSED POSITION:', value: data.proposedPosition, boldValue: true, boldLabel: true },
    { label: 'Name of Firm', value: data.nameOfFirm, boldValue: true },
    { label: 'Name of Person', value: data.nameOfPerson, boldValue: true },
    { label: 'Nationality', value: data.nationality },
    { label: 'Date & Place of Birth', value: data.dobAndPlace },
    { label: 'Profession', value: data.profession },
    { label: 'Position in Firm', value: data.positionInFirm },
    { label: 'Specialization in Firm', value: data.specializationInFirm },
    { label: 'Year of Joining Firm as Permanent Member', value: data.yearOfJoining },
    {
      label: 'Registration Number with Pakistan Engineering Council',
      value: data.pecRegistration
    }
  ];

  return (
    <div className="flex flex-col flex-1 justify-between">
      <div>
        {/* Green & White NESPAK Header Emblem + Double Emerald Rule */}
        <div className="flex justify-end mb-2">
          <div className="border-2 border-emerald-800 bg-emerald-50/40 px-2 py-0.5 text-center leading-none">
            <div className="text-emerald-900 font-sans font-black text-[13px] tracking-widest">
              NES
            </div>
            <div className="text-emerald-900 font-sans font-black text-[13px] tracking-widest">
              PAK
            </div>
          </div>
        </div>
        <div className="border-t-[3px] border-emerald-800 mb-[2px]" />
        <div className="border-t border-emerald-800 mb-5" />

        <h1 className="text-center font-bold italic text-[13pt] tracking-wide uppercase mb-5">
          CURRICULUM VITAE (CV) FOR PROPOSED PROFESSIONAL STAFF
        </h1>

        <table className="w-full border-collapse mb-4 text-[10.5pt]">
          <tbody>
            {biodataRows.map((row, idx) => (
              <tr key={idx} className="align-top">
                <td className={`w-[42%] py-1 pr-2 ${row.boldLabel ? 'font-bold' : ''}`}>
                  {row.label}
                </td>
                <td className="w-[4%] py-1 text-center font-bold">:</td>
                <td className={`w-[54%] py-1 ${row.boldValue ? 'font-bold' : ''}`}>
                  {row.value || <span>&nbsp;</span>}
                </td>
              </tr>
            ))}
            <tr className="align-top">
              <td className="w-[42%] py-1 pr-2">Affiliation with Professional Institutions</td>
              <td className="w-[4%] py-1 text-center font-bold">:</td>
              <td className="w-[54%] py-1">
                {data.affiliations.length > 0 ? (
                  <ul className="space-y-0.5">
                    {data.affiliations.map((aff, i) => (
                      <li key={i} className={i === 0 ? 'font-bold' : ''}>
                        {i > 0 ? `- ${aff}` : aff}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span>&nbsp;</span>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Key Qualification */}
        <div className="mb-4">
          <h2 className="font-bold text-[12pt] mb-1">Key Qualification:</h2>
          {data.keyQualificationSummary && (
            <p className="text-justify mb-1.5">{data.keyQualificationSummary}</p>
          )}
          {data.keyQualifications.length > 0 ? (
            <ul className="list-disc pl-6 space-y-0.5">
              {data.keyQualifications.map((item, idx) => (
                <li key={idx} className="text-justify">
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            !data.keyQualificationSummary && <div className="h-6" />
          )}
        </div>

        {/* EDUCATION */}
        <div className="mb-4">
          <h2 className="font-bold text-[11.5pt] uppercase mb-1.5">EDUCATION:</h2>
          <table className="w-full border border-black border-collapse text-[10.5pt]">
            <thead>
              <tr className="font-bold italic text-center bg-emerald-50/70">
                <th className="border border-black px-2 py-1.5 w-[26%]">Degree</th>
                <th className="border border-black px-2 py-1.5 w-[16%]">Major/Minor</th>
                <th className="border border-black px-2 py-1.5 w-[42%]">Institution</th>
                <th className="border border-black px-2 py-1.5 w-[16%]">Date (D/Y.M)</th>
              </tr>
            </thead>
            <tbody>
              {data.education.length > 0 ? (
                data.education.map((edu, idx) => (
                  <tr key={idx} className="align-top">
                    <td className="border border-black px-2 py-1.5">{edu.degree || '\u00A0'}</td>
                    <td className="border border-black px-2 py-1.5 text-center">
                      {edu.majorMinor || '\u00A0'}
                    </td>
                    <td className="border border-black px-2 py-1.5 font-semibold">
                      {edu.institution || '\u00A0'}
                    </td>
                    <td className="border border-black px-2 py-1.5 text-center">
                      {edu.date || '\u00A0'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Ph.D. Thesis Sub-section */}
          {(data.thesisTitle || data.thesisAbstract) && (
            <div className="mt-3">
              <div className="text-center font-bold italic text-[11.5pt]">Ph.D. Thesis</div>
              {data.thesisTitle && (
                <div className="text-center font-bold italic underline uppercase text-[10.5pt] mt-0.5 mb-1.5">
                  {data.thesisTitle}
                </div>
              )}
              {data.thesisAbstract && <p className="text-justify">{data.thesisAbstract}</p>}
            </div>
          )}
        </div>

        {/* Trainings */}
        <div className="mb-4">
          <h2 className="font-bold text-[12pt] mb-1">Trainings:</h2>
          {data.trainings.length > 0 ? (
            <ul className="list-disc pl-6 columns-1 sm:columns-2 gap-6 space-y-0.5">
              {data.trainings.map((tr, idx) => (
                <li key={idx}>{tr}</li>
              ))}
            </ul>
          ) : (
            <div className="h-5" />
          )}
        </div>

        {/* Employment Record */}
        <div className="mb-4">
          <h2 className="font-bold text-[12pt] mb-1.5">Employment Record:</h2>
          <table className="w-full border border-black border-collapse text-[10.5pt]">
            <thead>
              <tr className="font-bold text-center bg-emerald-50/70">
                <th className="border border-black px-2 py-1.5 w-[34%]">Employer</th>
                <th className="border border-black px-2 py-1.5 w-[26%]">Position</th>
                <th className="border border-black px-2 py-1.5 w-[20%]">From</th>
                <th className="border border-black px-2 py-1.5 w-[20%]">To</th>
              </tr>
            </thead>
            <tbody>
              {data.employmentRecord.length > 0 ? (
                data.employmentRecord.map((emp, idx) => (
                  <tr key={idx} className="align-top text-center">
                    <td className="border border-black px-2 py-1.5">{emp.employer || '\u00A0'}</td>
                    <td className="border border-black px-2 py-1.5">{emp.position || '\u00A0'}</td>
                    <td className="border border-black px-2 py-1.5">{emp.from || '\u00A0'}</td>
                    <td className="border border-black px-2 py-1.5">{emp.to || '\u00A0'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                  <td className="border border-black px-2 py-3">&nbsp;</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* EXPERIENCE */}
        <div className="mb-4">
          <h2 className="font-bold underline uppercase text-[11pt] mb-2">EXPERIENCE</h2>
          {data.experiences.length > 0 ? (
            <div className="space-y-5">
              {data.experiences.map((exp, idx) => (
                <div key={idx} className="space-y-1.5">
                  <div className="font-bold">{toRoman(idx + 1)}.</div>
                  <table className="w-full border-collapse text-[10.5pt]">
                    <tbody>
                      <tr className="align-top">
                        <td className="w-[34%] pl-4 py-0.5">Name of Employing Agency</td>
                        <td className="w-[4%] py-0.5 text-center">:</td>
                        <td className="w-[62%] py-0.5">{exp.employingAgency || '\u00A0'}</td>
                      </tr>
                      <tr className="align-top">
                        <td className="w-[34%] pl-4 py-0.5">Title of Position</td>
                        <td className="w-[4%] py-0.5 text-center">:</td>
                        <td className="w-[62%] py-0.5">{exp.titleOfPosition || '\u00A0'}</td>
                      </tr>
                      <tr className="align-top">
                        <td className="w-[34%] pl-4 py-0.5">Location of Assignment</td>
                        <td className="w-[4%] py-0.5 text-center">:</td>
                        <td className="w-[62%] py-0.5">{exp.location || '\u00A0'}</td>
                      </tr>
                      <tr className="align-top">
                        <td className="w-[34%] pl-4 py-0.5">Period of Assignment</td>
                        <td className="w-[4%] py-0.5 text-center">:</td>
                        <td className="w-[62%] py-0.5">{exp.period || '\u00A0'}</td>
                      </tr>
                    </tbody>
                  </table>

                  {exp.roleProgressionHeader && (
                    <div className="font-bold italic underline pt-1">
                      {exp.roleProgressionHeader}
                    </div>
                  )}

                  <div className="font-bold underline mt-1">Activities</div>
                  {exp.summary && <p className="text-justify">{exp.summary}</p>}

                  {exp.miscellaneousTasks && exp.miscellaneousTasks.length > 0 && (
                    <div className="pt-1">
                      <div className="font-bold">Miscellaneous Tasks</div>
                      <ul className="list-disc pl-6 space-y-0.5">
                        {exp.miscellaneousTasks.map((mt, mIdx) => (
                          <li key={mIdx} className="text-justify">
                            {mt}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {exp.projects && exp.projects.length > 0 && (
                    <div className="space-y-3.5 pt-1.5">
                      <div className="font-normal">Name of Assignment or Projects</div>
                      {exp.projects.map((proj, pIdx) => (
                        <div key={pIdx} className="space-y-0.5">
                          <div className="grid grid-cols-[110px_1fr] font-bold">
                            <span>Position:</span>
                            <span>{proj.position || '\u00A0'}</span>
                          </div>
                          <div className="grid grid-cols-[110px_1fr] font-bold">
                            <span>Project:</span>
                            <span>{proj.project || '\u00A0'}</span>
                          </div>
                          {proj.year && (
                            <div className="grid grid-cols-[110px_1fr] font-bold">
                              <span>Year:</span>
                              <span>{proj.year}</span>
                            </div>
                          )}
                          {proj.client && (
                            <div className="grid grid-cols-[110px_1fr] font-bold">
                              <span>Client:</span>
                              <span>{proj.client}</span>
                            </div>
                          )}
                          {(proj.activitiesIntro ||
                            (proj.subItems && proj.subItems.length > 0)) && (
                            <div className="pt-0.5">
                              <span className="font-bold underline">Activities Performed:</span>
                              {proj.activitiesIntro && (
                                <p className="text-justify mt-0.5">{proj.activitiesIntro}</p>
                              )}
                              {proj.subItems && proj.subItems.length > 0 && (
                                <div className="pl-4 space-y-1 mt-1">
                                  {proj.subItems.map((sub, sIdx) => (
                                    <p key={sIdx} className="text-justify">
                                      {sub}
                                    </p>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="h-8" />
          )}
        </div>

        {/* Computer Skills */}
        <div className="mb-4">
          <h2 className="font-bold text-[11pt] mb-1">Computer Skills</h2>
          {data.computerSkills.length > 0 ? (
            <ul className="list-disc pl-6 space-y-0.5">
              {data.computerSkills.map((sk, idx) => (
                <li key={idx}>{sk}</li>
              ))}
            </ul>
          ) : (
            <div className="h-5" />
          )}
        </div>

        {/* LANGUAGE CAPABILITY */}
        <div className="mb-5">
          <h2 className="font-bold uppercase text-[11pt] mb-1.5">LANGUAGE CAPABILITY</h2>
          <table className="w-full border-collapse text-[10.5pt]">
            <thead>
              <tr className="text-left border-b border-black">
                <th className="py-1 w-[28%] font-bold">Languages</th>
                <th className="py-1 w-[24%] font-bold">Writing</th>
                <th className="py-1 w-[24%] font-bold">Reading</th>
                <th className="py-1 w-[24%] font-bold">Speaking</th>
              </tr>
            </thead>
            <tbody>
              {data.languages.length > 0 ? (
                data.languages.map((lang, idx) => (
                  <tr key={idx}>
                    <td className="py-1">{lang.language || '\u00A0'}</td>
                    <td className="py-1">{lang.writing || '\u00A0'}</td>
                    <td className="py-1">{lang.reading || '\u00A0'}</td>
                    <td className="py-1">{lang.speaking || '\u00A0'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td className="py-2">&nbsp;</td>
                  <td className="py-2">&nbsp;</td>
                  <td className="py-2">&nbsp;</td>
                  <td className="py-2">&nbsp;</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* CERTIFICATION */}
        <div className="mb-6">
          <h2 className="font-bold uppercase text-[12pt] mb-1.5">CERTIFICATION:</h2>
          <p className="text-justify mb-10">
            I, the undersigned, certify that to the best of my knowledge and belief, these data
            correctly describe me, my qualifications and my experience.
          </p>

          <div className="flex justify-between items-end pt-4 text-[10.5pt]">
            <div>
              <div className="border-t border-black w-48 pt-1">Signature of Staff Member</div>
            </div>
            <div className="flex items-end gap-2">
              <span>Date:</span>
              <div className="border-t border-black w-32 pt-1 text-center">
                {data.certificationDate || 'DD/MM/YY'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Double Emerald Green Footer Rule */}
      <div className="mt-6">
        <div className="border-t-[3px] border-emerald-800 mb-[2px]" />
        <div className="border-t border-emerald-800 mb-1" />
        <div className="text-center text-[9.5pt] text-emerald-950">
          NESPAK — World Bank Standard Consultancy Format
        </div>
      </div>
    </div>
  );
}

