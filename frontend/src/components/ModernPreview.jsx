
// Modern print layouts fed by the NESPAK Standard data (same fields, different look). Blank stays blank.
const Blank = () => <span>&nbsp;</span>;
const meta = (d) => [['PEC', d.pec], ['Designation', d.designation], ['Division', d.division], ['Joined', d.joined], ['Experience', d.experience], ['Contact', d.contact]].filter(([, v]) => v);

function Projects({ d, compact }) {
  return d.projects.map((r, i) => (
    <div key={i} className="mb-2" style={{ breakInside: 'avoid' }}>
      <div className="font-bold">{r.title || <Blank />}</div>
      <div className="text-[9.5pt] text-emerald-900">{[r.client, r.costScale, r.role].filter(Boolean).join(' • ')}</div>
      {!compact && r.deliverables && <p className="text-[10pt] text-justify">{r.deliverables}</p>}
    </div>
  ));
}
const Edu = ({ d }) => d.education.map((e, i) => (
  <div key={i} className="mb-1 text-[10pt]"><b>{e.degree}</b>{e.institution ? `, ${e.institution}` : ''}{e.year ? ` (${e.year})` : ''}</div>
));
const H = ({ children, cls = '' }) => <h2 className={`font-bold uppercase tracking-wide text-[10.5pt] text-emerald-800 mb-1.5 ${cls}`}>{children}</h2>;

export function ModernPreview({ layout, data: d }) {
  const name = d.candidateName || <Blank />;
  if (layout === 'two_col')
    return (
      <div className="flex -mx-[16mm] -my-[14mm] flex-1 min-h-[297mm] print:m-0 print:min-h-0"> {/* bleeds to the sheet edge on screen; inside the page margins on paper */}
        <aside className="w-[34%] bg-emerald-800 text-white px-5 py-8 text-[10pt] space-y-4">
          <div><div className="text-lg font-bold leading-tight">{name}</div><div className="text-emerald-100">{d.nominatedRole}</div></div>
          <div className="space-y-1">{meta(d).map(([l, v]) => <div key={l}><div className="text-[8.5pt] uppercase text-emerald-200">{l}</div>{v}</div>)}</div>
          {d.expertise.length > 0 && <div><div className="font-bold uppercase text-[9pt] mb-1 text-emerald-200">Core Expertise</div>{d.expertise.map((t, i) => <div key={i} className="mb-0.5">• {t}</div>)}</div>}
        </aside>
        <div className="flex-1 px-6 py-8 text-[10.5pt]">
          {d.proposalTitle && <div className="text-xs italic text-emerald-900 mb-2">{d.proposalTitle}</div>}
          <H>Executive Profile</H>{d.profile ? <p className="text-justify mb-3">{d.profile}</p> : <div className="h-5" />}
          <H>Education</H><Edu d={d} />
          <H cls="mt-3">Major Projects</H><Projects d={d} />
          {(d.verifyName || d.verifyDate) && <div className="mt-6 text-[10pt]">Signed: {d.verifyName} &nbsp; Date: {d.verifyDate}</div>}
        </div>
      </div>
    );
  if (layout === 'compact')
    return (
      <div className="text-[9.5pt] leading-snug">
        <div className="flex justify-between items-end border-b-2 border-emerald-700 pb-1 mb-2">
          <div><div className="text-[15pt] font-bold">{name}</div><div className="text-emerald-800">{d.nominatedRole}</div></div>
          <div className="text-right text-[8.5pt]">{meta(d).map(([l, v]) => <div key={l}>{l}: {v}</div>)}</div>
        </div>
        {d.profile && <p className="text-justify mb-2">{d.profile}</p>}
        {d.expertise.length > 0 && <p className="mb-2"><b className="text-emerald-800">Expertise: </b>{d.expertise.join(' · ')}</p>}
        <H>Education</H><Edu d={d} />
        <H cls="mt-2">Projects</H><Projects d={d} compact />
      </div>
    );
  // minimal
  return (
    <div className="text-[10.5pt]">
      <div className="mb-5"><div className="text-[22pt] font-light tracking-wide">{name}</div>
        <div className="text-emerald-700 font-semibold">{d.nominatedRole}</div><div className="h-[3px] w-16 bg-emerald-600 mt-2" /></div>
      <div className="text-[9.5pt] text-gray-600 mb-4">{meta(d).map(([l, v]) => `${l}: ${v}`).join('   |   ')}</div>
      <H>Profile</H>{d.profile ? <p className="text-justify mb-4">{d.profile}</p> : <div className="h-5" />}
      {d.expertise.length > 0 && <><H>Expertise</H><div className="flex flex-wrap gap-1.5 mb-4">{d.expertise.map((t, i) => <span key={i} className="bg-emerald-50 text-emerald-900 px-2 py-0.5 rounded-full text-[9.5pt]">{t}</span>)}</div></>}
      <H>Education</H><div className="mb-4"><Edu d={d} /></div>
      <H>Projects</H><Projects d={d} />
    </div>
  );
}
