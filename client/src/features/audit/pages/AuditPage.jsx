import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { AuditPanel } from '../components/AuditPanel.jsx';

export function AuditPage() {
   const { token } = useDashboardLayout();

   return (
      <AuditPanel token={token} />
   );
}
