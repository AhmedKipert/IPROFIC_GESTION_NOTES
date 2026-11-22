import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { SchoolingPanel } from '../components/SchoolingPanel.jsx';

export function EnrollmentsPage() {
   const { token, user } = useDashboardLayout();

   return (
      <SchoolingPanel token={token} role={user.role} />
   );
}
