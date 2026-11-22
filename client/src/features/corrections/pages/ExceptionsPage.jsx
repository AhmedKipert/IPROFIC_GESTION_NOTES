import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { ExceptionalGradesPanel } from '../components/ExceptionalGradesPanel.jsx';

export function ExceptionsPage() {
   const { token } = useDashboardLayout();

   return (
      <ExceptionalGradesPanel token={token} />
   );
}
