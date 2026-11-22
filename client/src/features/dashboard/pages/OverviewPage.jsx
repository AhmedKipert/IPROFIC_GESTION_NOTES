import { Alert, Box, Chip, LinearProgress, Typography } from '@mui/material';
import { useDashboardLayout } from '../../../app/providers/dashboard.hooks.js';
import { DashboardMetrics } from '../components/DashboardMetrics.jsx';
import { OverviewHero } from '../components/OverviewHero.jsx';
import { OverviewShortcuts } from '../components/OverviewShortcuts.jsx';
import { TeacherOverview } from '../components/TeacherOverview.jsx';
import { StudentResultCard } from '../../results/components/StudentResultCard.jsx';

export function OverviewPage() {
   const {
      user,
      dashboard,
      token,
      roleLabel,
      selectedYearId,
      loadingYear,
      yearError,
      changeOverviewYear,
      refreshOverview,
      navigateToPanel,
   } = useDashboardLayout();

   return (
      <>
         {yearError && (
            <Alert severity="error" className="mb-4">
               {yearError}
            </Alert>
         )}
         {loadingYear && <LinearProgress className="mb-4" />}
         {user.role === 'ENSEIGNANT' ? (
            <TeacherOverview
               user={user}
               dashboard={dashboard}
               token={token}
               selectedYearId={selectedYearId}
               loadingYear={loadingYear}
               onYearChange={changeOverviewYear}
               onRefresh={refreshOverview}
            />
         ) : (
            <OverviewHero
               user={user}
               dashboard={dashboard}
               roleLabel={roleLabel}
               selectedYearId={selectedYearId}
               loadingYear={loadingYear}
               onYearChange={changeOverviewYear}
               onNavigate={navigateToPanel}
            />
         )}
         {user.role !== 'ENSEIGNANT' && (
            <div
               className={`grid gap-5 ${
                  loadingYear
                     ? 'overview-year-data overview-year-data-loading'
                     : 'overview-year-data'
               }`}
               aria-busy={loadingYear}>
               <DashboardMetrics
                  dashboard={dashboard}
                  onNavigate={navigateToPanel}
               />
               <OverviewShortcuts
                  role={user.role}
                  onNavigate={navigateToPanel}
               />
               {user.role === 'ELEVE' && dashboard.student && (
                 <Box component="section" className="panel student-profile">
                    <Box className="panel-heading">
                       <Box>
                          <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                             MON DOSSIER
                          </Typography>
                          <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                             {dashboard.student.firstName}{' '}
                             {dashboard.student.lastName}
                          </Typography>
                       </Box>
                       <Chip
                          className="role-badge"
                          size="small"
                          label={`Matricule ${dashboard.student.matricule}`}
                       />
                    </Box>
                     <div className="student-enrollments">
                        {dashboard.results?.map((result) => (
                           <p key={result.enrollment}>
                              <strong>
                                 {result.academicYear?.label}
                              </strong>
                              <span>
                                 {result.program?.name} · {result.class?.name} (
                                 {result.class?.level})
                              </span>
                           </p>
                        ))}
                     </div>
                  </Box>
               )}
               {user.role === 'ELEVE' &&
                  dashboard.results?.map((result, index) => (
                     <StudentResultCard
                        key={result.enrollment}
                        result={result}
                        index={index}
                     />
                  ))}
            </div>
         )}
      </>
   );
}
