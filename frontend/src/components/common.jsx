function FormInput({ label, value, onChange }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-emerald-950 mb-1">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full text-sm border border-emerald-200 rounded-lg px-3 py-1.5 bg-white text-emerald-950 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15"
      />
    </div>
  );
}

function EmptySectionHint({ text }) {
  return (
    <div className="text-xs text-emerald-800/80 italic bg-emerald-50/50 border border-dashed border-emerald-300 rounded-lg px-3 py-2.5">
      {text}
    </div>
  );
}

export { FormInput, EmptySectionHint };
