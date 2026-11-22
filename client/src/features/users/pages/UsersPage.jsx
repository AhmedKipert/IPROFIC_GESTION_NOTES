import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { UsersPanel } from '../components/UsersPanel.jsx';

export function UsersPage() {
   const { token, user } = useDashboardLayout();

   return (
      <UsersPanel token={token} currentUserId={user._id} />
   );
}
