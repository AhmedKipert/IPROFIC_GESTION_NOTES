import { useLocation } from 'react-router-dom';
import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { StudiesPanel } from '../components/StudiesPanel.jsx';

export function PedagogyPage() {
   const { token } = useDashboardLayout();
   const location = useLocation();
   const initialDataView =
      new URLSearchParams(location.search).get('vue') || 'evaluations';

   return (
      <StudiesPanel key={initialDataView} token={token} initialDataView={initialDataView} />
   );
}
