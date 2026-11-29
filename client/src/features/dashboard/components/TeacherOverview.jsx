import { Box, MenuItem, TextField, Typography } from '@mui/material';
import bannerImage from '../../../../banner.jpg';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { TeacherWorkspace } from '../../studies/components/TeacherWorkspace.jsx';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

function TeacherOverview({
   user,
   dashboard,
   token,
   selectedYearId,
   loadingYear,
   onYearChange,
   onRefresh,
}) {
   const assignments = dashboard.assignments || [];
   const evaluations = dashboard.evaluations || [];
   const classCount = new Set(
      assignments.map((assignment) => assignment.class?._id).filter(Boolean)
   ).size;
   const openCount = evaluations.filter(
      (evaluation) => evaluation.status === 'OPEN'
   ).length;
   const pendingCount =
      (dashboard.grades?.DRAFT || 0) +
      (dashboard.grades?.NEEDS_CORRECTION || 0);

   return (
      <Box className="teacher-overview" aria-busy={loadingYear}>
         <Box
            component="header"
            className="teacher-overview-hero"
            sx={{
               display: 'flex',
               alignItems: 'center',
               justifyContent: 'space-between',
               gap: 3,
               backgroundImage: `linear-gradient(115deg, rgba(16,58,67,.95) 0%, rgba(21,87,79,.86) 52%, rgba(23,98,79,.72) 100%), url(${bannerImage})`,
               backgroundSize: 'cover',
               backgroundPosition: 'center',
            }}>
            <Box className="teacher-overview-copy">
               <Typography component="p" sx={{ ...eyebrowSx, color: '#9fe3cd' }}>
                  ESPACE ENSEIGNANT
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Bonjour {user.firstName || 'et bienvenue'}.
               </Typography>
               <Typography sx={{ color: 'rgba(255,255,255,.84)', fontSize: 14 }}>
                  {classCount
                     ? `${classCount} classe${classCount === 1 ? '' : 's'} affectée${classCount === 1 ? 'e' : 's'} · ${openCount} évaluation${openCount === 1 ? '' : 's'} ouverte${openCount === 1 ? '' : 's'}`
                     : 'Aucune classe affectée pour cette année scolaire.'}
               </Typography>
            </Box>
            <TextField
               className="teacher-year-picker"
               select
               size="small"
               label="Année scolaire"
               value={selectedYearId}
               disabled={loadingYear}
               onChange={(event) => onYearChange(event.target.value)}
               sx={{ minWidth: 220, flexShrink: 0 }}>
               {dashboard.academicYears?.map((year) => (
                  <MenuItem key={year._id} value={year._id}>
                     {year.label}
                     {year.status === 'ACTIVE' ? ' · En cours' : ''}
                  </MenuItem>
               ))}
            </TextField>
         </Box>
         <Box
            className="teacher-overview-stats"
            aria-label="Activité pédagogique">
            <Box component="article">
               <Typography component="span" sx={eyebrowSx}>
                  CLASSES
               </Typography>
               <Typography component="strong" sx={{ fontSize: 24, fontWeight: 800 }}>
                  {classCount}
               </Typography>
               <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                  affectées
               </Typography>
            </Box>
            <Box component="article">
               <Typography component="span" sx={eyebrowSx}>
                  ÉVALUATIONS
               </Typography>
               <Typography component="strong" sx={{ fontSize: 24, fontWeight: 800 }}>
                  {openCount}
               </Typography>
               <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                  ouvertes
               </Typography>
            </Box>
            <Box component="article">
               <Typography component="span" sx={eyebrowSx}>
                  NOTES À TRAITER
               </Typography>
               <Typography component="strong" sx={{ fontSize: 24, fontWeight: 800 }}>
                  {pendingCount}
               </Typography>
               <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                  brouillons ou corrections
               </Typography>
            </Box>
            <Box component="article">
               <Typography component="span" sx={eyebrowSx}>
                  NOTES SOUMISES
               </Typography>
               <Typography component="strong" sx={{ fontSize: 24, fontWeight: 800 }}>
                  {dashboard.grades?.SUBMITTED || 0}
               </Typography>
               <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                  en attente de contrôle
               </Typography>
            </Box>
         </Box>
         {loadingYear && (
            <Box className="teacher-overview-loading">
               <LoadingState message="Actualisation de l’année scolaire…" />
            </Box>
         )}
         <fieldset
            className="teacher-workspace-fieldset"
            disabled={loadingYear}>
            <TeacherWorkspace
               key={selectedYearId}
               token={token}
               assignments={assignments}
               evaluations={evaluations}
               onRefresh={onRefresh}
            />
         </fieldset>
      </Box>
   );
}

export { TeacherOverview };
