import React from 'react';
import { Plus, ArrowRight } from 'lucide-react';
import { TEMPLATE_CATALOG, STAFF_CV_BANK } from '../data/catalog.js';
import { SavedCvs } from './SavedCvs.jsx';

export function StaffBank({ canEdit, isAdmin, libKey, onOpenSaved, onNewBlank, onResetBlank, onLoadStaff, onChanged }) {
  return (
  <main className="flex-1 overflow-y-auto p-6 max-w-6xl mx-auto w-full space-y-6">
    <SavedCvs canEdit={canEdit} isAdmin={isAdmin} refreshKey={libKey} onOpen={onOpenSaved} onChanged={onChanged} />
    <div className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
      <div>
        <h2 className="text-lg font-bold text-emerald-950">
          Staff CV Repository (Proposal Ready Profiles)
        </h2>
        <p className="text-xs text-emerald-800/80 mt-0.5">
          Compare a full multi-page Senior Engineer CV against a partial Junior Engineer CV where missing fields remain strictly blank.
        </p>
      </div>
      <button
        onClick={onNewBlank}
        className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl transition cursor-pointer"
      >
        <Plus className="w-4 h-4" />
        Start New Blank CV
      </button>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {STAFF_CV_BANK.map((staff) => {
        const tplMeta = TEMPLATE_CATALOG[staff.templateId];
        return (
          <div
            key={staff.id}
            className="bg-white border border-emerald-200 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-2xs hover:border-emerald-500 transition"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full">
                  {tplMeta.badge}
                </span>
                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50/70 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  {staff.status}
                </span>
              </div>

              <h3 className="text-base font-bold text-emerald-950">{staff.staffName}</h3>
              <p className="text-xs font-medium text-emerald-900">{staff.designation}</p>
              <p className="text-xs text-emerald-700">{staff.pec}</p>
            </div>

            <div className="pt-3 border-t border-emerald-100 flex items-center justify-between gap-2">
              <button
                onClick={() => onResetBlank(staff.templateId)}
                className="text-xs font-semibold text-emerald-800 hover:bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200 transition cursor-pointer"
              >
                Reset Blank
              </button>
              <button
                onClick={() => onLoadStaff(staff)}
                className="inline-flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer"
              >
                <span>Load into Studio</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  </main>
  );
}
