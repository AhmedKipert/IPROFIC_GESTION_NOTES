import { Avatar, Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { ArrowRight, Check, FileSpreadsheet, FileText, GraduationCap, SquarePen } from 'lucide-react';

function OverviewHero({
   user,
   dashboard,
   roleLabel,
   selectedYearId,
   loadingYear,
   onYearChange,
   onNavigate,
}) {
   const settings = {
      ADMIN: {
         text: 'Gardez une vue claire sur les inscriptions et le fonctionnement de l’établissement.',
         action: 'Traiter les inscriptions',
         panel: 'enrollments',
         icon: Check,
      },
      DIRECTEUR_ETUDES: {
         text: 'Pilotez les classes, les évaluations et la progression pédagogique.',
         action: 'Ouvrir la pédagogie',
         panel: 'pedagogy',
         icon: GraduationCap,
      },
      DIRECTEUR_SCOLARITE: {
         text: 'Suivez les dossiers d’inscription et l’organisation des élèves.',
         action: 'Gérer les inscriptions',
         panel: 'enrollments',
         icon: FileText,
      },
      ENSEIGNANT: {
         text: 'Retrouvez vos évaluations et poursuivez la saisie des notes.',
         action: 'Accéder à mes évaluations',
         target: 'teacher-workspace',
         icon: SquarePen,
      },
      ELEVE: {
         text: 'Consultez vos résultats et retrouvez rapidement votre relevé scolaire.',
         action: 'Voir mes résultats',
         target: 'student-results',
         icon: FileSpreadsheet,
      },
   }[user.role];
   const pendingCount =
      user.role === 'ADMIN'
         ? dashboard.enrollments?.pending
         : user.role === 'DIRECTEUR_SCOLARITE'
           ? dashboard.enrollmentStatuses?.pending
           : user.role === 'DIRECTEUR_ETUDES'
             ? dashboard.gradeStatuses?.SUBMITTED
             : null;
   const action = () =>
      settings.target
         ? document
              .getElementById(settings.target)
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
         : onNavigate(settings.panel);

   return (
      <Box
         component="section"
         className="overview-hero"
         sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
         <Box className="overview-hero-copy">
            <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
               VOTRE ESPACE · {roleLabel.toUpperCase()}
            </Typography>
            <Typography component="h2" sx={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em' }}>
               Bonjour {user.firstName || 'et bienvenue'}.
            </Typography>
            <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
               {settings.text}
            </Typography>
         </Box>
         <Box className="overview-hero-side" sx={{ display: 'grid', gap: 1.5, minWidth: { sm: 260 } }}>
            {dashboard.academicYears?.length > 0 && (
               <TextField
                  className="overview-year-picker"
                  select
                  size="small"
                  label="Année scolaire"
                  value={selectedYearId}
                  disabled={loadingYear}
                  onChange={(event) => onYearChange(event.target.value)}>
                  {dashboard.academicYears.map((year) => (
                     <MenuItem key={year._id} value={year._id}>
                        {year.label}
                        {year.status === 'ACTIVE' ? ' · En cours' : ''}
                     </MenuItem>
                  ))}
               </TextField>
            )}
            <Box className="overview-hero-action" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
               <Avatar
                  variant="rounded"
                  sx={{ width: 40, height: 40, bgcolor: '#d6eee7', color: '#15574f', flexShrink: 0 }}>
                  <settings.icon size={18} strokeWidth={1.8} />
               </Avatar>
               <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography component="small" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.08em' }}>
                     {pendingCount == null
                        ? 'ACCÈS RAPIDE'
                        : `${pendingCount} À SUIVRE`}
                  </Typography>
                  <Typography component="strong" sx={{ display: 'block', fontSize: 13, fontWeight: 700 }}>
                     {loadingYear
                        ? 'Actualisation…'
                        : pendingCount == null
                          ? settings.action
                          : pendingCount
                            ? 'Une action vous attend'
                            : 'Tout est à jour'}
                  </Typography>
               </Box>
               <Button
                  type="button"
                  aria-label={settings.action}
                  onClick={action}
                  sx={{ minWidth: 40, width: 40, height: 40, borderRadius: '50%' }}>
                  <ArrowRight size={17} strokeWidth={2} />
               </Button>
            </Box>
         </Box>
      </Box>
   );
}

export { OverviewHero };
