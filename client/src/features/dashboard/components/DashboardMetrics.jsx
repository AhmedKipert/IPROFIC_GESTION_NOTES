import {
   ArrowUp,
   BarChart3,
   Check,
   Clock,
   FileText,
   RotateCcw,
   School,
   Sigma,
   SquarePen,
   UserRound,
} from 'lucide-react';
import { MetricCard } from '../../../shared/components/ui/MetricCard.jsx';
import { formatDecimal } from '../../../shared/utils/format.js';

function DashboardMetrics({ dashboard, onNavigate }) {
   const role = dashboard.role;
   let metrics = [];

   if (role === 'ADMIN') {
      metrics = [
         ['Élèves', dashboard.students, 'classes', UserRound],
         ['Classes actives', dashboard.classes, 'classes', School],
         [
            'Notes à contrôler',
            dashboard.gradeStatuses?.SUBMITTED ?? 0,
            'results',
            SquarePen,
         ],
         ['Comptes utilisateurs', dashboard.users, 'users', UserRound],
      ];
   } else if (role === 'DIRECTEUR_SCOLARITE') {
      metrics = [
         ['Élèves', dashboard.students, 'classes', UserRound],
         ['Classes actives', dashboard.classes, 'classes', School],
         [
            'Résultats consultables',
            dashboard.resultsCount,
            'results',
            BarChart3,
         ],
         ['Bulletins', dashboard.resultsCount, 'documents', FileText],
      ];
   } else if (role === 'DIRECTEUR_ETUDES') {
      metrics = [
         ['Classes actives', dashboard.classes, 'classes', School],
         ['Enseignants', dashboard.teachers, null, UserRound],
         [
            'Notes à contrôler',
            dashboard.gradeStatuses?.SUBMITTED ?? 0,
            'pedagogy',
            SquarePen,
            'grades',
         ],
         ['Évaluations', dashboard.evaluations, 'pedagogy', Check, 'evaluations'],
      ];
   } else if (role === 'ENSEIGNANT') {
      metrics = [
         ['Affectations', dashboard.assignments?.length, null, School],
         ['Évaluations', dashboard.evaluations?.length, null, Check],
         ['Soumises', dashboard.grades?.SUBMITTED ?? 0, null, ArrowUp],
         ['À corriger', dashboard.grades?.NEEDS_CORRECTION ?? 0, null, RotateCcw],
      ];
   } else {
      const results = dashboard.results || [];
      const latest = results[0];
      metrics = [
         ['Années consultables', results.length, null, FileText],
         [
            'Moyenne récente',
            latest?.average == null ? '—' : formatDecimal(latest.average),
            null,
            Sigma,
         ],
         ['Résultat', latest?.decision || 'Provisoire', null, Check],
         [
            'Statut du relevé',
            latest?.status === 'FINAL' ? 'Définitif' : 'Provisoire',
            null,
            Clock,
         ],
      ];
   }

   return (
      <div className="metric-grid">
         {metrics.map(([label, value, panel, icon, view]) => (
            <MetricCard
               key={label}
               label={label}
               value={value}
               icon={icon}
               onClick={panel ? () => onNavigate(panel, view) : undefined}
            />
         ))}
      </div>
   );
}

export { DashboardMetrics };
