import { useState } from 'react';
import { apiRequest } from '../../api.js';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Ellipsis, LogOut, X } from 'lucide-react';
import { Avatar, IconButton, Tooltip } from '@mui/material';
import { ROLE_LABELS } from '../../shared/constants/roles.js';
import {
   findNavigationItem,
   getNavigationGroups,
   PANEL_ROUTES,
   ROUTE_PANELS,
} from '../../shared/constants/navigation.js';
import { UniversityLogo } from '../../shared/components/ui/UniversityLogo.jsx';

export function DashboardLayout({
   user,
   dashboard,
   token,
   onLogout,
   routePanel = 'overview',
}) {
   const navigate = useNavigate();
   const location = useLocation();
   const activePanel = ROUTE_PANELS[location.pathname] || routePanel;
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
      if (panel === 'pedagogy' && studyView) {
         navigate(`${PANEL_ROUTES[panel]}?vue=${encodeURIComponent(studyView)}`);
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
      <div className="app-shell min-h-screen">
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
            <Tooltip title="Toutes les rubriques">
               <IconButton
                  type="button"
                  className="nav-item mobile-nav-more"
                  aria-expanded={mobileNavigationOpen}
                  aria-label="Toutes les rubriques"
                  onClick={() => setMobileNavigationOpen((open) => !open)}>
                  <Ellipsis size={18} strokeWidth={1.8} />
               </IconButton>
            </Tooltip>
            {mobileNavigationOpen && (
               <section
                  className="mobile-nav-panel"
                  aria-label="Toutes les rubriques">
                  <div className="mobile-nav-panel-heading">
                     <strong>Accéder à une rubrique</strong>
                     <Tooltip title="Fermer le menu">
   <IconButton
      type="button"
      className="mobile-nav-close"
      aria-label="Fermer le menu"
      onClick={() => setMobileNavigationOpen(false)}>
      <X size={18} strokeWidth={2} />
   </IconButton>
</Tooltip>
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
                     <Avatar
   className="topbar-account-avatar"
   aria-hidden="true"
   sx={{
      bgcolor: '#d6eee7',
      color: '#15574f',
      fontSize: 13,
      fontWeight: 700,
   }}>
   {user.firstName?.[0]}
   {user.lastName?.[0]}
</Avatar>
                     <div className="topbar-account-copy">
                        <strong>
                           {user.firstName} {user.lastName}
                        </strong>
                        <span>{roleLabel}</span>
                     </div>
                  </div>
               </div>
            </header>

            <Outlet
               context={{
                  token,
                  user,
                  dashboard: overviewData,
                  roleLabel,
                  selectedYearId,
                  loadingYear,
                  yearError,
                  changeOverviewYear,
                  refreshOverview,
                  navigateToPanel,
               }}
            />
         </main>
      </div>
   );
}

