import { useState } from 'react';
import { apiRequest } from './api.js';
import { Pagination } from './components/Pagination.jsx';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROLE_LABELS } from './shared/constants/roles.js';
import {
   findNavigationItem,
   getNavigationGroups,
   PANEL_ROUTES,
   ROUTE_PANELS,
} from './shared/constants/navigation.js';
import * as XLSX from 'xlsx';
import {
   ArrowDown,
   ArrowLeft,
   ArrowLeftRight,
   ArrowRight,
   ArrowUp,
   ArrowUpDown,
   ArrowUpRight,
   BarChart3,
   BookOpen,
   Check,
   CircleHelp,
   ClipboardList,
   Clock,
   Ellipsis,
   FileSpreadsheet,
   FileText,
   GraduationCap,
   History,
   LayoutDashboard,
   LogOut,
   Minus,
   Plus,
   RotateCcw,
   School,
   ScrollText,
   Search,
   Settings,
   Sigma,
   SlidersHorizontal,
   Sparkles,
   SquarePen,
   TriangleAlert,
   UserCog,
   UserRound,
   UsersRound,
   X,
} from 'lucide-react';

import { USER_STATUS_LABELS } from './shared/constants/labels.js';
import { ENROLLMENT_STATUS_LABELS } from './shared/constants/labels.js';
import { ACADEMIC_YEAR_STATUS_LABELS } from './shared/constants/labels.js';
import { GRADE_STATUS_LABELS } from './shared/constants/labels.js';
import { AUDIT_ACTION_LABELS } from './shared/constants/labels.js';
import { AUDIT_ENTITY_LABELS } from './shared/constants/labels.js';
import { IMPORT_FIELDS } from './shared/constants/import.js';
import { IMPORT_ALIASES } from './shared/constants/import.js';
import { IMPORT_TEMPLATE } from './shared/constants/import.js';
import { ROLE_GUIDES } from './shared/constants/roleGuides.js';
import { STAFF_ROLES } from './shared/constants/domain.js';
import { EVALUATION_PERIOD_LABELS } from './shared/constants/domain.js';
import { EVALUATION_TYPE_LABELS } from './shared/constants/domain.js';
import { UniversityLogo } from './shared/components/ui/UniversityLogo.jsx';
import { DisclosureIcon } from './shared/components/ui/DisclosureIcon.jsx';
import { ModalDialog } from './shared/components/ui/ModalDialog.jsx';
import { MetricCard } from './shared/components/ui/MetricCard.jsx';
import { ManagementTabs } from './shared/components/ui/ManagementTabs.jsx';
import { MatriculeFilter } from './shared/components/ui/MatriculeFilter.jsx';
import { SortableHeader } from './shared/components/ui/SortableHeader.jsx';
import { ImportReport } from './shared/components/ui/ImportReport.jsx';
import { LoginForm } from './features/auth/components/LoginForm.jsx';
import { ResetPasswordForm } from './features/auth/components/ResetPasswordForm.jsx';
import { ChangePasswordForm } from './features/auth/components/ChangePasswordForm.jsx';
import { DashboardMetrics } from './features/dashboard/components/DashboardMetrics.jsx';
import { OverviewHero } from './features/dashboard/components/OverviewHero.jsx';
import { OverviewShortcuts } from './features/dashboard/components/OverviewShortcuts.jsx';
import { TeacherOverview } from './features/dashboard/components/TeacherOverview.jsx';
import { UsersPanel } from './features/users/components/UsersPanel.jsx';
import { ExceptionalGradesPanel } from './features/corrections/components/ExceptionalGradesPanel.jsx';
import { AuditPanel } from './features/audit/components/AuditPanel.jsx';
import { TeacherWorkspace } from './features/studies/components/TeacherWorkspace.jsx';
import { ClassRosterPanel } from './features/schooling/components/ClassRosterPanel.jsx';
import { EnrollmentHeadcountPanel } from './features/schooling/components/EnrollmentHeadcountPanel.jsx';
import { UserGuidePanel } from './features/guide/components/UserGuidePanel.jsx';
import { AdminSetupPanel } from './features/setup/components/AdminSetupPanel.jsx';
import { SchoolingPanel } from './features/schooling/components/SchoolingPanel.jsx';
import { StudiesPanel } from './features/studies/components/StudiesPanel.jsx';
import { StudentResultCard } from './features/results/components/StudentResultCard.jsx';
import { ResultsBoardPanel } from './features/results/components/ResultsBoardPanel.jsx';
import { BulletinPanel } from './features/documents/components/BulletinPanel.jsx';
function Dashboard({
   user,
   dashboard,
   token,
   onLogout,
   routePanel = 'overview',
   routeStudyView = 'evaluations',
}) {
   const navigate = useNavigate();
   const location = useLocation();
   const activePanel = ROUTE_PANELS[location.pathname] || routePanel;
   const [initialStudyView, setInitialStudyView] = useState(routeStudyView);
   const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
   const [navigationQuery, setNavigationQuery] = useState('');
   const [overviewData, setOverviewData] = useState(dashboard);
   const [selectedYearId, setSelectedYearId] = useState(
      dashboard.selectedAcademicYearId || ''
   );
   const [loadingYear, setLoadingYear] = useState(false);
   const [yearError, setYearError] = useState('');
   const roleLabel = ROLE_LABELS[user.role] || user.role;

   const navigateToPanel = (panel, studyView) => {
      if (panel === 'pedagogy') {
         const view = studyView || 'evaluations';
         setInitialStudyView(view);
         navigate(`${PANEL_ROUTES[panel]}?vue=${encodeURIComponent(view)}`);
         return;
      }
      navigate(PANEL_ROUTES[panel] || '/');
   };

   const changeOverviewYear = async (academicYearId) => {
      if (!academicYearId || academicYearId === selectedYearId || loadingYear)
         return;
      const previousYearId = selectedYearId;
      setSelectedYearId(academicYearId);
      setLoadingYear(true);
      setYearError('');
      try {
         const data = await apiRequest(
            `/dashboard/me?academicYear=${encodeURIComponent(academicYearId)}`,
            { token }
         );
         setOverviewData(data);
         setSelectedYearId(data.selectedAcademicYearId || academicYearId);
      } catch (requestError) {
         setSelectedYearId(previousYearId);
         setYearError(requestError.message);
      } finally {
         setLoadingYear(false);
      }
   };

   const navigationGroups = getNavigationGroups(user.role);

   const activeNavigationItem = findNavigationItem(activePanel);
   const normalizedNavigationQuery = navigationQuery
      .trim()
      .toLocaleLowerCase('fr');
   const renderNavigationItem = (item) => {
      const Icon = item.icon;
      const isActive = activePanel === item.panel;
      return (
         <Link
            key={item.panel}
            to={PANEL_ROUTES[item.panel] || '/'}
            className={`nav-item ${item.primary ? 'nav-primary' : ''} ${isActive ? 'nav-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => {
               setMobileNavigationOpen(false);
               setNavigationQuery('');
            }}>
            <span className="nav-icon" aria-hidden="true">
               <Icon size={17} strokeWidth={1.8} />
            </span>
            {item.label}
         </Link>
      );
   };

   const refreshOverview = async () => {
      try {
         const data = await apiRequest(
            `/dashboard/me?academicYear=${encodeURIComponent(selectedYearId)}`,
            { token }
         );
         setOverviewData(data);
      } catch (requestError) {
         setYearError(requestError.message);
      }
   };

   return (
      <div className="app-shell">
         <aside className="sidebar">
            <div className="brand-lockup">
               <UniversityLogo className="small-mark" />
               <span>
                  IPROFIC
                  <br />
                  Nelson Mandela
               </span>
            </div>
            <nav
               className="sidebar-navigation"
               aria-label="Navigation principale">
               {navigationGroups.map((group) => (
                  <section className="sidebar-nav-group" key={group.label}>
                     <p className="nav-caption">{group.label}</p>
                     {group.items.map(renderNavigationItem)}
                  </section>
               ))}
            </nav>
            <button
               type="button"
               className="nav-item mobile-nav-more"
               aria-expanded={mobileNavigationOpen}
               onClick={() => setMobileNavigationOpen((open) => !open)}>
               <span className="nav-icon" aria-hidden="true">
                  <Ellipsis size={18} strokeWidth={1.8} />
               </span>
               Plus
            </button>
            {mobileNavigationOpen && (
               <section
                  className="mobile-nav-panel"
                  aria-label="Toutes les rubriques">
                  <div className="mobile-nav-panel-heading">
                     <strong>Accéder à une rubrique</strong>
                     <button
                        type="button"
                        className="mobile-nav-close"
                        aria-label="Fermer le menu"
                        onClick={() => setMobileNavigationOpen(false)}>
                        <X size={18} strokeWidth={2} />
                     </button>
                  </div>
                  <input
                     type="search"
                     aria-label="Rechercher une rubrique"
                     placeholder="Rechercher une rubrique…"
                     value={navigationQuery}
                     onChange={(event) =>
                        setNavigationQuery(event.target.value)
                     }
                  />
                  {navigationGroups.map((group) => {
                     const matchingItems = group.items.filter(
                        (item) =>
                           !item.primary &&
                           `${item.label} ${group.label}`
                              .toLocaleLowerCase('fr')
                              .includes(normalizedNavigationQuery)
                     );
                     return matchingItems.length ? (
                        <div className="mobile-nav-group" key={group.label}>
                           <p className="nav-caption">{group.label}</p>
                           {matchingItems.map(renderNavigationItem)}
                        </div>
                     ) : null;
                  })}
                  {!navigationGroups.some((group) =>
                     group.items.some(
                        (item) =>
                           !item.primary &&
                           `${item.label} ${group.label}`
                              .toLocaleLowerCase('fr')
                              .includes(normalizedNavigationQuery)
                     )
                  ) && (
                     <p className="mobile-nav-empty">
                        Aucune rubrique trouvée.
                     </p>
                  )}
               </section>
            )}
            <div className="sidebar-bottom">
               <button className="nav-item logout-button" onClick={onLogout}>
                  <span className="nav-icon" aria-hidden="true">
                     <LogOut size={17} strokeWidth={1.8} />
                  </span>
                  Déconnexion
               </button>
            </div>
         </aside>

         <main className="main-area">
            <header
               className={
                  activePanel === 'overview'
                     ? 'topbar topbar-overview'
                     : 'topbar'
               }>
               <div>
                  <p className="eyebrow">
                     {activeNavigationItem?.group?.toLocaleUpperCase('fr') ||
                        'ESPACE DE TRAVAIL'}
                  </p>
                  <h1>
                     {activePanel === 'overview'
                        ? 'Tableau de bord'
                        : activePanel === 'results'
                          ? 'Résultats par classe'
                          : activeNavigationItem?.label || 'Espace de travail'}
                  </h1>
               </div>
               <div className="topbar-meta">
                  <div className="topbar-date">
                     {new Intl.DateTimeFormat('fr-FR', {
                        dateStyle: 'long',
                     }).format(new Date())}
                  </div>
                  <div className="topbar-account">
                     <div className="topbar-account-avatar" aria-hidden="true">
                        {user.firstName?.[0]}
                        {user.lastName?.[0]}
                     </div>
                     <div className="topbar-account-copy">
                        <strong>
                           {user.firstName} {user.lastName}
                        </strong>
                        <span>{roleLabel}</span>
                     </div>
                  </div>
               </div>
            </header>

            {activePanel === 'users' && user.role === 'ADMIN' ? (
               <UsersPanel token={token} currentUserId={user._id} />
            ) : activePanel === 'exceptions' && user.role === 'ADMIN' ? (
               <ExceptionalGradesPanel token={token} />
            ) : activePanel === 'audit' && user.role === 'ADMIN' ? (
               <AuditPanel token={token} />
            ) : activePanel === 'documents' &&
              ['ADMIN', 'DIRECTEUR_ETUDES'].includes(user.role) ? (
               <BulletinPanel token={token} />
            ) : activePanel === 'results' &&
              [
                 'ADMIN',
                 'DIRECTEUR_ETUDES',
                 'DIRECTEUR_SCOLARITE',
                 'ENSEIGNANT',
              ].includes(user.role) ? (
               <ResultsBoardPanel
                  token={token}
                  role={user.role}
                  assignments={overviewData.assignments || []}
                  academicYears={overviewData.academicYears || []}
               />
            ) : activePanel === 'headcount' &&
              ['ADMIN', 'DIRECTEUR_ETUDES', 'DIRECTEUR_SCOLARITE'].includes(
                 user.role
              ) ? (
               <EnrollmentHeadcountPanel token={token} />
            ) : activePanel === 'classes' &&
              ['ADMIN', 'DIRECTEUR_ETUDES', 'DIRECTEUR_SCOLARITE'].includes(
                 user.role
              ) ? (
               <ClassRosterPanel token={token} />
            ) : activePanel === 'guide' ? (
               <UserGuidePanel
                  role={user.role}
                  dashboard={overviewData}
                  onNavigate={navigateToPanel}
               />
            ) : activePanel === 'setup' &&
              ['ADMIN', 'DIRECTEUR_ETUDES'].includes(user.role) ? (
               <AdminSetupPanel token={token} role={user.role} />
            ) : activePanel === 'enrollments' &&
              ['ADMIN', 'DIRECTEUR_SCOLARITE'].includes(user.role) ? (
               <SchoolingPanel token={token} role={user.role} />
            ) : activePanel === 'pedagogy' &&
              user.role === 'DIRECTEUR_ETUDES' ? (
               <StudiesPanel
                  key={initialStudyView}
                  token={token}
                  initialDataView={initialStudyView}
               />
            ) : (
               <>
                  {yearError && (
                     <p className="alert alert-error">{yearError}</p>
                  )}
                  {user.role === 'ENSEIGNANT' ? (
                     <TeacherOverview
                        user={user}
                        dashboard={overviewData}
                        token={token}
                        selectedYearId={selectedYearId}
                        loadingYear={loadingYear}
                        onYearChange={changeOverviewYear}
                        onRefresh={refreshOverview}
                     />
                  ) : (
                     <OverviewHero
                        user={user}
                        dashboard={overviewData}
                        roleLabel={roleLabel}
                        selectedYearId={selectedYearId}
                        loadingYear={loadingYear}
                        onYearChange={changeOverviewYear}
                        onNavigate={navigateToPanel}
                     />
                  )}
                  {user.role !== 'ENSEIGNANT' && (
                     <div
                        className={
                           loadingYear
                              ? 'overview-year-data overview-year-data-loading'
                              : 'overview-year-data'
                        }
                        aria-busy={loadingYear}>
                        <DashboardMetrics
                           dashboard={overviewData}
                           onNavigate={navigateToPanel}
                        />
                        <OverviewShortcuts
                           role={user.role}
                           onNavigate={navigateToPanel}
                        />
                        {user.role === 'ELEVE' && overviewData.student && (
                           <section className="panel student-profile">
                              <div className="panel-heading">
                                 <div>
                                    <p className="eyebrow">MON DOSSIER</p>
                                    <h3>
                                       {overviewData.student.firstName}{' '}
                                       {overviewData.student.lastName}
                                    </h3>
                                 </div>
                                 <span className="role-badge">
                                    Matricule {overviewData.student.matricule}
                                 </span>
                              </div>
                              <div className="student-enrollments">
                                 {overviewData.results?.map((result) => (
                                    <p key={result.enrollment}>
                                       <strong>
                                          {result.academicYear?.label}
                                       </strong>
                                       <span>
                                          {result.program?.name} ·{' '}
                                          {result.class?.name} (
                                          {result.class?.level})
                                       </span>
                                    </p>
                                 ))}
                              </div>
                           </section>
                        )}
                        {user.role === 'ELEVE' &&
                           overviewData.results?.map((result, index) => (
                              <StudentResultCard
                                 key={result.enrollment}
                                 result={result}
                                 index={index}
                              />
                           ))}
                     </div>
                  )}
               </>
            )}
         </main>
      </div>
   );
}

// Les écrans ci-dessous sont progressivement extraits vers src/features/.
export { LoginForm, ResetPasswordForm, ChangePasswordForm, Dashboard };


