import React from 'react';

// Keeps a render crash from blanking the whole app; the draft autosave means little is lost.
export class ErrorBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error(error, info.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8 max-w-md space-y-3 text-center">
          <h1 className="text-lg font-semibold text-slate-900">Something went wrong</h1>
          <p className="text-sm text-slate-600">The page hit an unexpected error. Your latest edits are kept as a local draft and will be offered for restore after reloading.</p>
          <pre className="text-xs text-left bg-slate-50 border border-slate-200 rounded p-2 overflow-auto max-h-32">{String(this.state.error?.message || this.state.error)}</pre>
          <button onClick={() => location.reload()} className="bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold px-4 py-2 rounded-md cursor-pointer">Reload</button>
        </div>
      </div>
    );
  }
}
