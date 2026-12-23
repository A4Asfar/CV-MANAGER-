import { Edit3, BarChart3, LayoutGrid, FolderOpen } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'templates', label: 'New CV', sub: 'Choose a template', icon: LayoutGrid },
  { id: 'studio', label: 'CV Studio', sub: 'Fill in, preview, print', icon: Edit3 },
  { id: 'bank', label: 'Library', sub: 'Staff & saved CVs', icon: FolderOpen },
  { id: 'dashboard', label: 'Dashboard', sub: 'Overview', icon: BarChart3 }
];

export function SideNav({ activeView, onSelect }) {
  return (
    <aside className="no-print w-full md:w-56 md:overflow-y-auto bg-white border-b md:border-b-0 md:border-r border-emerald-200 flex md:flex-col justify-between shrink-0">
      <nav aria-label="Workspace screens" className="p-2.5 flex md:flex-col gap-1.5 overflow-x-auto w-full">
        <div className="hidden md:block px-2.5 pt-1 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-700">
          Workspace Screens
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelect(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition whitespace-nowrap cursor-pointer border ${
                isActive
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-2xs'
                  : 'bg-white text-emerald-950 border-transparent hover:bg-emerald-50 hover:border-emerald-200'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-emerald-700'
                }`}
              />
              <div>
                <div className="text-xs font-bold leading-tight">{item.label}</div>
                <div
                  className={`text-[10px] hidden md:block mt-0.5 ${
                    isActive ? 'text-emerald-100' : 'text-emerald-700/75'
                  }`}
                >
                  {item.sub}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      <div className="hidden md:block [@media(max-height:780px)]:md:hidden p-3 m-2.5 border border-slate-200 rounded-lg text-[11px] text-slate-500 space-y-1">
        <div className="font-semibold text-slate-700">Shortcuts</div>
        <div><kbd className="font-mono">Ctrl+S</kbd> save to library</div>
        <div><kbd className="font-mono">Ctrl+Z</kbd> / <kbd className="font-mono">Ctrl+Y</kbd> undo / redo</div>
        <div><kbd className="font-mono">Esc</kbd> close dialog</div>
      </div>
    </aside>
  );
}
