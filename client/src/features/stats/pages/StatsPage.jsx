import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { StatsPanel } from '../components/StatsPanel.jsx';

export function StatsPage() {
   const { token, selectedYearId } = useDashboardLayout();

   return <StatsPanel token={token} initialYearId={selectedYearId} />;
}
