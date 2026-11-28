import { useState } from 'react';
import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { AttestationPanel } from '../components/AttestationPanel.jsx';
import { BulletinPanel } from '../components/BulletinPanel.jsx';

const TABS = [
   { id: 'bulletin', label: 'Bulletin individuel', count: '' },
   { id: 'attestations', label: 'Attestations', count: 4 },
];

export function DocumentsPage() {
   const { token } = useDashboardLayout();
   const [activeTab, setActiveTab] = useState('bulletin');

   return (
      <>
         <ManagementTabs
            label="Documents scolaires"
            tabs={TABS}
            active={activeTab}
            onChange={setActiveTab}
         />
         {activeTab === 'bulletin' ? (
            <BulletinPanel token={token} />
         ) : (
            <AttestationPanel token={token} />
         )}
      </>
   );
}
