import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { ResultsBoardPanel } from '../components/ResultsBoardPanel.jsx';

export function ResultsPage() {
   const { token, user, dashboard } = useDashboardLayout();

   return (
      <ResultsBoardPanel
         token={token}
         role={user.role}
         assignments={dashboard.assignments || []}
         academicYears={dashboard.academicYears || []}
      />
   );
}
