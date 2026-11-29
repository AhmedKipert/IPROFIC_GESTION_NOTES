import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
   AppBar,
   Avatar,
   Box,
   Chip,
   Divider,
   Drawer,
   IconButton,
   InputBase,
   List,
   ListItemButton,
   ListItemIcon,
   ListItemText,
   Toolbar,
   Tooltip,
   Typography,
   useMediaQuery,
   useTheme,
} from '@mui/material';
import {
   LogOut,
   Menu as MenuIcon,
   PanelLeftClose,
   PanelLeftOpen,
   Search,
   X,
} from 'lucide-react';
import { apiRequest } from '../../api.js';
import { ROLE_LABELS } from '../../shared/constants/roles.js';
import {
   findNavigationItem,
   getNavigationGroups,
   PANEL_ROUTES,
   ROUTE_PANELS,
} from '../../shared/constants/navigation.js';
import { UniversityLogo } from '../../shared/components/ui/UniversityLogo.jsx';
import { MobileTableCards } from '../../shared/components/ui/MobileTableCards.jsx';
import { ErrorBoundary } from '../../shared/components/ui/ErrorBoundary.jsx';
import { ConfirmDialog } from '../../shared/components/ui/ConfirmDialog.jsx';
import brandBanner from '../../IPROFIC_LOGO.jpg';

const EXPANDED_DRAWER_WIDTH = 268;
const COLLAPSED_DRAWER_WIDTH = 80;

const getDrawerPaperSx = (width) => ({
   width,
   boxSizing: 'border-box',
   border: 0,
   borderRadius: 0,
   background: 'linear-gradient(165deg, #103a43, #15574f 70%, #1d6a5c)',
   overflowX: 'hidden',
   transition: 'width .2s ease',
});

/** Shell moderne : navigation latérale MUI, en-tête vitré et zone de contenu. */
export function DashboardLayout({ user, dashboard, token, onLogout }) {
   const navigate = useNavigate();
   const location = useLocation();
   const theme = useTheme();
   const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));

   const [mobileOpen, setMobileOpen] = useState(false);
   const [collapsed, setCollapsed] = useState(() => {
      try {
         return localStorage.getItem('sidebar-collapsed') === 'true';
      } catch {
         return false;
      }
   });
   const [navigationQuery, setNavigationQuery] = useState('');
   const [overviewData, setOverviewData] = useState(dashboard);
   const [selectedYearId, setSelectedYearId] = useState(
      dashboard.selectedAcademicYearId || ''
   );
   const [loadingYear, setLoadingYear] = useState(false);
   const [yearError, setYearError] = useState('');
   const [logoutOpen, setLogoutOpen] = useState(false);

   useEffect(() => {
      try {
         localStorage.setItem('sidebar-collapsed', String(collapsed));
      } catch {
         // Le mode réduit reste valable pour la session si le stockage est indisponible.
      }
   }, [collapsed]);

   const isCompact = isDesktop && collapsed;
   const drawerWidth = isCompact
      ? COLLAPSED_DRAWER_WIDTH
      : EXPANDED_DRAWER_WIDTH;
   const activePanel = ROUTE_PANELS[location.pathname] || 'overview';
   const roleLabel = ROLE_LABELS[user.role] || user.role;
   const activeNavigationItem = findNavigationItem(activePanel);
   const navigationGroups = getNavigationGroups(user.role);
   const normalizedQuery = navigationQuery.trim().toLocaleLowerCase('fr');

   const visibleGroups = navigationGroups
      .map((group) => ({
         ...group,
         items: group.items.filter((item) =>
            `${item.label} ${group.label}`
               .toLocaleLowerCase('fr')
               .includes(normalizedQuery)
         ),
      }))
      .filter((group) => group.items.length);

   const closeMobile = () => {
      setMobileOpen(false);
      setNavigationQuery('');
   };

   const navigateToPanel = (panel, studyView) => {
      closeMobile();
      if (panel === 'pedagogy' && studyView) {
         navigate(
            `${PANEL_ROUTES[panel]}?vue=${encodeURIComponent(studyView)}`
         );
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

   const confirmLogout = () => {
      setLogoutOpen(false);
      onLogout();
   };

   const drawerContent = (
      <Box className="flex h-full flex-col">
         {isCompact ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', px: 2, py: 2 }}>
               <UniversityLogo className="small-mark" />
            </Box>
         ) : (
            <Box sx={{ px: 2, pt: 1.5 }}>
               <Box
                  sx={{
                     position: 'relative',
                     p: 1,
                     borderRadius: '14px',
                     bgcolor: 'rgba(255,255,255,.96)',
                     boxShadow: '0 14px 30px -20px rgba(3, 24, 20, .95)',
                  }}>
                  <Box
                     component="img"
                     src={brandBanner}
                     alt="IPROFIC Nelson Mandela"
                     sx={{
                        display: 'block',
                        width: '100%',
                        height: 64,
                        objectFit: 'contain',
                     }}
                  />
                  {!isDesktop && (
                     <IconButton
                        aria-label="Fermer le menu"
                        onClick={closeMobile}
                        sx={{
                           position: 'absolute',
                           top: 10,
                           right: 10,
                           color: '#15574f',
                           bgcolor: 'rgba(255,255,255,.78)',
                           '&:hover': { bgcolor: '#e7f4ef' },
                        }}>
                        <X size={18} />
                     </IconButton>
                  )}
               </Box>
            </Box>
         )}

         <Divider sx={{ borderColor: 'rgba(255,255,255,.14)' }} />

         {!isCompact && (
            <Box sx={{ px: 2, pt: 1, pb: 1.5 }}>
               <InputBase
                  className="sidebar-search"
                  fullWidth
                  value={navigationQuery}
                  onChange={(event) => setNavigationQuery(event.target.value)}
                  placeholder="Rechercher…"
                  inputProps={{ 'aria-label': 'Rechercher une rubrique' }}
                  startAdornment={<Search size={14} />}
                  sx={{
                     height: 32,
                     px: 1.25,
                     borderRadius: '999px',
                     bgcolor: 'rgba(255,255,255,.07)',
                     color: '#fff',
                     fontSize: 12,
                     transition: 'background .18s ease',
                     '& input': {
                        p: 0,
                        color: '#fff',
                        fontSize: 12,
                        border: 0,
                        boxShadow: 'none !important',
                     },
                     '& input::placeholder': { color: '#9fc4bc', opacity: 1 },
                     '&.Mui-focused': {
                        bgcolor: 'rgba(255,255,255,.13)',
                        boxShadow: 'none',
                     },
                  }}
               />
            </Box>
         )}

         <Box className="flex-1 overflow-y-auto px-2 py-4">
            {visibleGroups.map((group) => (
               <Box key={group.label} sx={{ mb: 2 }}>
                  {isCompact ? (
                     <Divider
                        sx={{
                           mx: 2,
                           my: 1.5,
                           borderColor: 'rgba(255,255,255,.12)',
                        }}
                     />
                  ) : (
                     <Typography
                        sx={{
                           px: 2,
                           pb: 0.75,
                           color: '#8fb7ad',
                           fontSize: 11,
                           fontWeight: 700,
                           letterSpacing: '.1em',
                           textTransform: 'uppercase',
                        }}>
                        {group.label}
                     </Typography>
                  )}
                  <List dense disablePadding>
                     {group.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = activePanel === item.panel;
                        return (
                           <Tooltip
                              key={item.panel}
                              title={item.label}
                              placement="right">
                              <ListItemButton
                                 component={Link}
                                 to={PANEL_ROUTES[item.panel] || '/'}
                                 selected={isActive}
                                 onClick={closeMobile}
                                 sx={{
                                    mb: 0.5,
                                    borderRadius: 2.5,
                                    color: isActive ? '#fff' : '#c7ded8',
                                    minWidth: 0,
                                    justifyContent: isCompact
                                       ? 'center'
                                       : 'flex-start',
                                    px: isCompact ? 0 : 1,
                                    '&.Mui-selected': {
                                       bgcolor: 'rgba(255,255,255,.14)',
                                       color: '#fff',
                                       boxShadow: isCompact
                                          ? 'none'
                                          : 'inset 3px 0 0 #7ad3bd',
                                    },
                                    '&:hover': {
                                       bgcolor: 'rgba(255,255,255,.09)',
                                    },
                                 }}>
                                 <ListItemIcon
                                    sx={{
                                       minWidth: isCompact ? 0 : 36,
                                       mr: isCompact ? 0 : undefined,
                                       color: isActive ? '#7ad3bd' : '#9fc4bc',
                                    }}>
                                    <Icon size={18} strokeWidth={1.9} />
                                 </ListItemIcon>
                                 {!isCompact && (
                                    <ListItemText
                                       primary={item.label}
                                       primaryTypographyProps={{
                                          fontSize: 13,
                                          fontWeight: isActive ? 700 : 500,
                                       }}
                                    />
                                 )}
                              </ListItemButton>
                           </Tooltip>
                        );
                     })}
                  </List>
               </Box>
            ))}
            {!visibleGroups.length && !isCompact && (
               <Typography sx={{ px: 2, color: '#9fc4bc', fontSize: 13 }}>
                  Aucune rubrique trouvée.
               </Typography>
            )}
         </Box>

         <Divider sx={{ borderColor: 'rgba(255,255,255,.14)' }} />
         <Box className="p-3" sx={{ mt: 'auto' }}>
            <ListItemButton
               onClick={() => setLogoutOpen(true)}
               sx={{
                  borderRadius: 2.5,
                  color: '#ffd9d2',
                  minWidth: 0,
                  justifyContent: isCompact ? 'center' : 'flex-start',
                  px: isCompact ? 0 : 1,
                  '&:hover': { bgcolor: 'rgba(255,120,100,.14)' },
               }}>
               <ListItemIcon
                  sx={{
                     minWidth: isCompact ? 0 : 36,
                     mr: isCompact ? 0 : undefined,
                     color: '#ffb4a8',
                  }}>
                  <LogOut size={18} />
               </ListItemIcon>
               {!isCompact && (
                  <ListItemText
                     primary="Déconnexion"
                     primaryTypographyProps={{ fontSize: 13, fontWeight: 600 }}
                  />
               )}
            </ListItemButton>
         </Box>
      </Box>
   );

   const pageTitle =
      activePanel === 'overview'
         ? 'Tableau de bord'
         : activePanel === 'results'
           ? 'Résultats par classe'
           : activeNavigationItem?.label || 'Espace de travail';
   const ActiveIcon = activeNavigationItem?.icon;
   const todayLabel = new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
   }).format(new Date());

   return (
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
         <MobileTableCards />
         <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={closeMobile}
            ModalProps={{ keepMounted: true }}
            sx={{
               display: { xs: 'block', lg: 'none' },
               '& .MuiDrawer-paper': getDrawerPaperSx(EXPANDED_DRAWER_WIDTH),
            }}>
            {drawerContent}
         </Drawer>

         <Drawer
            variant="permanent"
            sx={{
               display: { xs: 'none', lg: 'block' },
               width: drawerWidth,
               flexShrink: 0,
               transition: 'width .2s ease',
               '& .MuiDrawer-paper': getDrawerPaperSx(drawerWidth),
            }}>
            {drawerContent}
         </Drawer>

         <Box component="main" className="main-area" sx={{ flex: 1, minWidth: 0 }}>
            <AppBar
               position="sticky"
               elevation={0}
               sx={{
                  color: 'text.primary',
                  bgcolor: 'rgba(255,255,255,.82)',
                  backdropFilter: 'blur(16px)',
                  borderBottom: '1px solid rgba(21,87,79,.1)',
               }}>
               <Toolbar sx={{ gap: 1.5, minHeight: 76, px: { xs: 2, sm: 3 } }}>
                  {!isDesktop && (
                     <IconButton
                        edge="start"
                        aria-label="Ouvrir le menu"
                        onClick={() => setMobileOpen(true)}>
                        <MenuIcon size={20} />
                     </IconButton>
                  )}
                  {isDesktop && (
                     <Tooltip
                        title={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}>
                        <IconButton
                           edge="start"
                           aria-label={
                              collapsed ? 'Agrandir le menu' : 'Réduire le menu'
                           }
                           onClick={() => setCollapsed((value) => !value)}
                           sx={{ color: 'text.secondary' }}>
                           {collapsed ? (
                              <PanelLeftOpen size={20} />
                           ) : (
                              <PanelLeftClose size={20} />
                           )}
                        </IconButton>
                     </Tooltip>
                  )}
                  <Box
                     sx={{
                        width: 40,
                        height: 40,
                        borderRadius: 2.5,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: '#e7f4ef',
                        color: '#15574f',
                        flexShrink: 0,
                     }}>
                     {ActiveIcon ? <ActiveIcon size={20} /> : null}
                  </Box>
                  <Box className="min-w-0">
                     <Typography
                        sx={{
                           color: 'text.secondary',
                           fontSize: 11,
                           fontWeight: 700,
                           letterSpacing: '.12em',
                           textTransform: 'uppercase',
                        }}>
                        {activeNavigationItem?.group?.toLocaleUpperCase('fr') ||
                           'Espace de travail'}
                     </Typography>
                     <Typography
                        variant="h6"
                        noWrap
                        sx={{ fontWeight: 800, letterSpacing: '-.02em' }}>
                        {pageTitle}
                     </Typography>
                  </Box>
                  <Box
                     className="topbar-account"
                     sx={{
                        ml: 'auto',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1,
                     }}>
                     <Chip
                        label={roleLabel}
                        size="small"
                        sx={{
                           display: { xs: 'none', md: 'inline-flex' },
                           bgcolor: '#e7f4ef',
                           color: '#15574f',
                           fontWeight: 700,
                        }}
                     />
                     <Tooltip
                        title={`${user.firstName} ${user.lastName}`}
                        placement="bottom">
                        <Box
                           sx={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 1.25,
                              px: { xs: 0, sm: 1.25 },
                              py: 0.5,
                              borderRadius: 999,
                              bgcolor: {
                                 xs: 'transparent',
                                 sm: 'rgba(21,87,79,.05)',
                              },
                              cursor: 'default',
                           }}>
                           <Avatar
                              sx={{
                                 width: 34,
                                 height: 34,
                                 bgcolor: '#d6eee7',
                                 color: '#15574f',
                                 fontWeight: 800,
                                 fontSize: 12,
                              }}>
                              {user.firstName?.[0]}
                              {user.lastName?.[0]}
                           </Avatar>
                           <Box
                              sx={{
                                 display: { xs: 'none', sm: 'block' },
                                 minWidth: 0,
                              }}>
                              <Typography noWrap sx={{ fontSize: 13, fontWeight: 700 }}>
                                 {user.firstName} {user.lastName}
                              </Typography>
                              <Typography
                                 noWrap
                                 sx={{ color: 'text.secondary', fontSize: 11 }}>
                                 {todayLabel}
                              </Typography>
                           </Box>
                        </Box>
                     </Tooltip>
                     <Tooltip title="Déconnexion">
                        <IconButton
                           aria-label="Déconnexion"
                           onClick={() => setLogoutOpen(true)}
                           sx={{ color: 'text.secondary' }}>
                           <LogOut size={19} />
                        </IconButton>
                     </Tooltip>
                  </Box>
               </Toolbar>
            </AppBar>

            <Box className="content-shell">
               <ErrorBoundary key={location.pathname} compact resetKey={location.pathname}>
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
               </ErrorBoundary>
            </Box>
         </Box>
             <ConfirmDialog
                open={logoutOpen}
                title="Se déconnecter ?"
                description="Vous devrez vous connecter à nouveau pour accéder à votre espace."
                confirmLabel="Se déconnecter"
                cancelLabel="Rester connecté"
                severity="error"
                onClose={() => setLogoutOpen(false)}
                onConfirm={confirmLogout}
             />
      </Box>
   );
}
