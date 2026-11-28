import { Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import {
   ArrowRight,
   BarChart3,
   FileSpreadsheet,
   GraduationCap,
   SquarePen,
} from 'lucide-react';

function OverviewHero({
   user,
   dashboard,
   selectedYearId,
   loadingYear,
   onYearChange,
   onNavigate,
}) {
   const settings = {
      ADMIN: {
         action: 'Consulter les résultats',
         panel: 'results',
         icon: BarChart3,
      },
      DIRECTEUR_ETUDES: {
         action: 'Ouvrir la pédagogie',
         panel: 'pedagogy',
         icon: GraduationCap,
      },
      DIRECTEUR_SCOLARITE: {
         action: 'Importer des élèves',
         panel: 'classes',
         icon: FileSpreadsheet,
      },
      ENSEIGNANT: {
         action: 'Accéder à mes évaluations',
         target: 'teacher-workspace',
         icon: SquarePen,
      },
      ELEVE: {
         action: 'Voir mes résultats',
         target: 'student-results',
         icon: FileSpreadsheet,
      },
   }[user.role];

   const pendingCount =
      user.role === 'DIRECTEUR_ETUDES'
         ? dashboard.gradeStatuses?.SUBMITTED || 0
         : 0;
   const Icon = settings.icon;
   const action = () =>
      settings.target
         ? document
              .getElementById(settings.target)
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
         : onNavigate(settings.panel);
   const actionLabel = loadingYear
      ? 'Actualisation…'
      : pendingCount
        ? `${settings.action} · ${pendingCount}`
        : settings.action;

   return (
      <Box component="section" className="overview-hero">
         <Typography component="h2" className="overview-hero-title">
            Bonjour{user.firstName ? ` ${user.firstName}` : ''}.
         </Typography>
         <Box className="overview-hero-controls">
            {dashboard.academicYears?.length > 0 && (
               <TextField
                  className="overview-year-picker"
                  select
                  size="small"
                  label="Année scolaire"
                  value={selectedYearId}
                  disabled={loadingYear}
                  onChange={(event) => onYearChange(event.target.value)}
                  sx={{ minWidth: 170 }}>
                  {dashboard.academicYears.map((year) => (
                     <MenuItem key={year._id} value={year._id}>
                        {year.label}
                        {year.status === 'ACTIVE' ? ' · En cours' : ''}
                     </MenuItem>
                  ))}
               </TextField>
            )}
            <Button
               type="button"
               className="overview-hero-cta"
               onClick={action}
               startIcon={<Icon size={16} />}
               endIcon={<ArrowRight size={15} />}
               sx={{
                  minHeight: 34,
                  px: 1.25,
                  borderRadius: '9px',
                  bgcolor: '#fff',
                  color: '#15574f',
                  fontWeight: 700,
                  textTransform: 'none',
                  whiteSpace: 'nowrap',
                  '&:hover': { bgcolor: '#e7f4ef' },
               }}>
               {actionLabel}
            </Button>
         </Box>
      </Box>
   );
}

export { OverviewHero };
