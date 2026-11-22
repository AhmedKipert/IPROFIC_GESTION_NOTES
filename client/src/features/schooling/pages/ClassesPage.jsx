import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { ClassRosterPanel } from '../components/ClassRosterPanel.jsx';

export function ClassesPage() {
   const { token } = useDashboardLayout();

   return (
      <ClassRosterPanel token={token} />
   );
}
