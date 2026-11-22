import { Avatar, Box, Button, Typography } from '@mui/material';
import { ArrowRight, CircleHelp, FileSpreadsheet, FileText, GraduationCap, School, SquarePen, UserRound, UsersRound } from 'lucide-react';

function OverviewShortcuts({ role, onNavigate }) {
   const shortcuts =
      {
         ADMIN: [
            {
               label: 'Inscriptions',
               detail: 'Examiner les dossiers',
               panel: 'enrollments',
               icon: FileText,
            },
            {
               label: 'Classes et élèves',
               detail: 'Parcourir les classes',
               panel: 'classes',
               icon: School,
            },
            {
               label: 'Effectifs',
               detail: 'Voir les répartitions',
               panel: 'headcount',
               icon: UsersRound,
            },
            {
               label: 'Utilisateurs',
               detail: 'Gérer les comptes',
               panel: 'users',
               icon: UserRound,
            },
         ],
         DIRECTEUR_ETUDES: [
            {
               label: 'Pédagogie',
               detail: 'Évaluations et notes',
               panel: 'pedagogy',
               icon: GraduationCap,
            },
            {
               label: 'Classes et élèves',
               detail: 'Consulter les classes',
               panel: 'classes',
               icon: School,
            },
            {
               label: 'Documents scolaires',
               detail: 'Rechercher un bulletin',
               panel: 'documents',
               icon: FileText,
            },
            {
               label: 'Effectifs',
               detail: 'Voir les répartitions',
               panel: 'headcount',
               icon: UsersRound,
            },
         ],
         DIRECTEUR_SCOLARITE: [
            {
               label: 'Inscriptions',
               detail: 'Suivre les dossiers',
               panel: 'enrollments',
               icon: FileText,
            },
            {
               label: 'Classes et élèves',
               detail: 'Consulter les classes',
               panel: 'classes',
               icon: School,
            },
            {
               label: 'Effectifs',
               detail: 'Voir les répartitions',
               panel: 'headcount',
               icon: UsersRound,
            },
         ],
         ENSEIGNANT: [
            {
               label: 'Mes évaluations',
               detail: 'Saisir et soumettre les notes',
               target: 'teacher-workspace',
               icon: SquarePen,
            },
            {
               label: 'Guide d’utilisation',
               detail: 'Consulter les étapes de saisie',
               panel: 'guide',
               icon: CircleHelp,
            },
         ],
         ELEVE: [
            {
               label: 'Mes résultats',
               detail: 'Consulter et imprimer mes relevés',
               target: 'student-results',
               icon: FileSpreadsheet,
            },
            {
               label: 'Guide d’utilisation',
               detail: 'Comprendre mes résultats',
               panel: 'guide',
               icon: CircleHelp,
            },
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
      <Box component="section" className="overview-shortcuts">
         <Box className="overview-section-heading">
            <Box>
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  POUR ALLER PLUS VITE
               </Typography>
               <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                  Accès rapides
               </Typography>
            </Box>
         </Box>
         <Box className="overview-shortcut-grid">
            {shortcuts.map((shortcut) => (
               <Button
                  type="button"
                  className="overview-shortcut"
                  key={shortcut.label}
                  onClick={() => activate(shortcut)}
                  sx={{ textTransform: 'none', textAlign: 'left', justifyContent: 'flex-start', p: 1.75, borderRadius: 3 }}>
                  <Avatar
                     variant="rounded"
                     className="overview-shortcut-icon"
                     sx={{ width: 38, height: 38, bgcolor: '#eef5f2', color: '#15574f', mr: 1.5 }}>
                     <shortcut.icon size={18} strokeWidth={1.8} />
                  </Avatar>
                  <Box className="overview-shortcut-copy" sx={{ flex: 1, minWidth: 0 }}>
                     <Typography component="strong" sx={{ display: 'block', fontSize: 14, fontWeight: 700 }}>
                        {shortcut.label}
                     </Typography>
                     <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                        {shortcut.detail}
                     </Typography>
                  </Box>
                  <Box className="overview-shortcut-arrow" sx={{ color: '#15574f', display: 'flex' }}>
                     <ArrowRight size={16} strokeWidth={2} />
                  </Box>
               </Button>
            ))}
         </Box>
      </Box>
   );
}

export { OverviewShortcuts };
