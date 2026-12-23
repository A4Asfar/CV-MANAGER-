import { useState } from 'react';
import { SavedCvs } from './SavedCvs.jsx';
import { StaffDirectory } from './StaffDirectory.jsx';

export function StaffBank({ canEdit, isAdmin, libKey, onOpenSaved, onNewCvForStaff, onChanged }) {
  const [staffFilter, setStaffFilter] = useState('');
  return (
    <main className="flex-1 overflow-y-auto p-3 sm:p-6 max-w-6xl mx-auto w-full space-y-6">
      <StaffDirectory canEdit={canEdit} refreshKey={libKey} onNewCv={onNewCvForStaff} onChanged={onChanged}
        onViewCvs={(id) => { setStaffFilter(String(id)); document.getElementById('cv-library')?.scrollIntoView({ behavior: 'smooth' }); }} />
      <div id="cv-library">
        <SavedCvs canEdit={canEdit} isAdmin={isAdmin} refreshKey={libKey} onOpen={onOpenSaved} onChanged={onChanged} staff={staffFilter} onStaffChange={setStaffFilter} />
      </div>
    </main>
  );
}
