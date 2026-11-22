import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { AdminSetupPanel } from '../components/AdminSetupPanel.jsx';

export function SetupPage() {
   const { token, user } = useDashboardLayout();

   return (
      <AdminSetupPanel token={token} role={user.role} />
   );
}
