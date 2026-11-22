import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { EnrollmentHeadcountPanel } from '../components/EnrollmentHeadcountPanel.jsx';

export function HeadcountPage() {
   const { token } = useDashboardLayout();

   return (
      <EnrollmentHeadcountPanel token={token} />
   );
}
