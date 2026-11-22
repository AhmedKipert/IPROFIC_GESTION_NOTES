import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { UserGuidePanel } from '../components/UserGuidePanel.jsx';

export function GuidePage() {
   const { user, dashboard, navigateToPanel } = useDashboardLayout();

   return (
      <UserGuidePanel
         role={user.role}
         dashboard={dashboard}
         onNavigate={navigateToPanel}
      />
   );
}
