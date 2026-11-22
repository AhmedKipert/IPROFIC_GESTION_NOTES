import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { BulletinPanel } from '../components/BulletinPanel.jsx';

export function DocumentsPage() {
   const { token } = useDashboardLayout();

   return (
      <BulletinPanel token={token} />
   );
}
