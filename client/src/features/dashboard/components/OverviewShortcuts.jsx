import { Box, Button } from '@mui/material';
import {
   BarChart3,
   ChartNoAxesCombined,
   CircleHelp,
   FileSpreadsheet,
   FileText,
   GraduationCap,
   School,
   ScrollText,
   SquarePen,
   UserRound,
} from 'lucide-react';

function OverviewShortcuts({ role, onNavigate }) {
   const shortcuts =
      {
         ADMIN: [
            { label: 'Statistiques', panel: 'stats', icon: ChartNoAxesCombined },
            { label: 'Résultats', panel: 'results', icon: BarChart3 },
            { label: 'Classes et élèves', panel: 'classes', icon: School },
            { label: 'Utilisateurs', panel: 'users', icon: UserRound },
            { label: 'Journal d’audit', panel: 'audit', icon: ScrollText },
         ],
         DIRECTEUR_ETUDES: [
            { label: 'Statistiques', panel: 'stats', icon: ChartNoAxesCombined },
            { label: 'Pédagogie', panel: 'pedagogy', icon: GraduationCap },
            { label: 'Classes et élèves', panel: 'classes', icon: School },
            { label: 'Documents', panel: 'documents', icon: FileText },
            { label: 'Résultats', panel: 'results', icon: BarChart3 },
         ],
         DIRECTEUR_SCOLARITE: [
            { label: 'Statistiques', panel: 'stats', icon: ChartNoAxesCombined },
            { label: 'Classes et élèves', panel: 'classes', icon: School },
            { label: 'Importer des élèves', panel: 'classes', icon: FileSpreadsheet },
            { label: 'Résultats', panel: 'results', icon: BarChart3 },
            { label: 'Guide', panel: 'guide', icon: CircleHelp },
         ],
         ENSEIGNANT: [
            {
               label: 'Mes évaluations',
               target: 'teacher-workspace',
               icon: SquarePen,
            },
            { label: 'Statistiques', panel: 'stats', icon: ChartNoAxesCombined },
            { label: 'Guide', panel: 'guide', icon: CircleHelp },
         ],
         ELEVE: [
            {
               label: 'Mes résultats',
               target: 'student-results',
               icon: FileSpreadsheet,
            },
            { label: 'Guide', panel: 'guide', icon: CircleHelp },
         ],
      }[role] || [];

   const activate = (shortcut) => {
      if (shortcut.target)
         document
            .getElementById(shortcut.target)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else onNavigate(shortcut.panel);
   };

   return (
      <Box component="section" className="overview-shortcuts" aria-label="Accès rapides">
         <Box className="overview-shortcut-grid">
            {shortcuts.map((shortcut) => {
               const Icon = shortcut.icon;
               return (
                  <Button
                     type="button"
                     className="overview-shortcut"
                     key={shortcut.label}
                     onClick={() => activate(shortcut)}
                     startIcon={<Icon size={16} />}>
                     {shortcut.label}
                  </Button>
               );
            })}
         </Box>
      </Box>
   );
}

export { OverviewShortcuts };
