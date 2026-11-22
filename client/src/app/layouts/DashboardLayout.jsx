import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
   AppBar,
   Avatar,
   Box,
   Chip,
   Divider,
   Drawer,
   IconButton,
   List,
   ListItemButton,
   ListItemIcon,
   ListItemText,
   TextField,
   Toolbar,
   Tooltip,
   Typography,
   useMediaQuery,
   useTheme,
} from '@mui/material';
import { LogOut, Menu as MenuIcon, Search, X } from 'lucide-react';
import { apiRequest } from '../../api.js';
import { ROLE_LABELS } from '../../shared/constants/roles.js';
import {
   findNavigationItem,
   getNavigationGroups,
   PANEL_ROUTES,
   ROUTE_PANELS,
} from '../../shared/constants/navigation.js';
import { UniversityLogo } from '../../shared/components/ui/UniversityLogo.jsx';

const DRAWER_WIDTH = 268;

/** Shell moderne : navigation latérale MUI, en-tête vitré et zone de contenu. */
export function DashboardLayout({ user, dashboard, token, onLogout }) {
   const navigate = useNavigate();
   const location = useLocation();
   const theme = useTheme();
   const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));

   const [mobileOpen, setMobileOpen] = useState(false);
   const [navigationQuery, setNavigationQuery] = useState('');
   const [overviewData, setOverviewData] = useState(dashboard);
   const [selectedYearId, setSelectedYearId] = useState(
      dashboard.selectedAcademicYearId || ''
   );
   const [loadingYear, setLoadingYear] = useState(false);
   const [yearError, setYearError] = useState('');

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

   const drawerContent = (
      <Box className="flex h-full flex-col">
         <Box className="flex items-center gap-3 px-6 py-6">
            <UniversityLogo className="small-mark" />
            <Box>
               <Typography sx={{ fontWeight: 800, letterSpacing: '.04em' }}>
                  IPROFIC
               </Typography>
               <Typography variant="caption" sx={{ color: '#9fc4bc' }}>
                  Nelson Mandela
               </Typography>
            </Box>
            {!isDesktop && (
               <IconButton
                  className="ml-auto"
                  aria-label="Fermer le menu"
                  onClick={closeMobile}
                  sx={{ color: '#fff' }}>
                  <X size={18} />
               </IconButton>
            )}
         </Box>

         <Divider sx={{ borderColor: 'rgba(255,255,255,.14)' }} />

         <Box className="px-4 pt-4">
            <TextField
               size="small"
               fullWidth
               value={navigationQuery}
               onChange={(event) => setNavigationQuery(event.target.value)}
               placeholder="Rechercher une rubrique…"
               inputProps={{ 'aria-label': 'Rechercher une rubrique' }}
               InputProps={{ startAdornment: <Search size={16} /> }}
               sx={{
                  bgcolor: 'rgba(255,255,255,.07)',
                  borderRadius: 2,
                  '& .MuiOutlinedInput-notchedOutline': {
                     borderColor: 'rgba(255,255,255,.18)',
                  },
                  '& input': { color: '#fff', fontSize: 13 },
                  '& input::placeholder': { color: '#9fc4bc' },
               }}
            />
         </Box>

         <Box className="flex-1 overflow-y-auto px-2 py-4">
            {visibleGroups.map((group) => (
               <Box key={group.label} sx={{ mb: 2 }}>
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
                                    '&.Mui-selected': {
                                       bgcolor: 'rgba(255,255,255,.14)',
                                       color: '#fff',
                                       boxShadow: 'inset 3px 0 0 #7ad3bd',
                                    },
                                    '&:hover': {
                                       bgcolor: 'rgba(255,255,255,.09)',
                                    },
                                 }}>
                                 <ListItemIcon
                                    sx={{
                                       minWidth: 36,
                                       color: isActive ? '#7ad3bd' : '#9fc4bc',
                                    }}>
                                    <Icon size={18} strokeWidth={1.9} />
                                 </ListItemIcon>
                                 <ListItemText
                                    primary={item.label}
                                    primaryTypographyProps={{
                                       fontSize: 13,
                                       fontWeight: isActive ? 700 : 500,
                                    }}
                                 />
                              </ListItemButton>
                           </Tooltip>
                        );
                     })}
                  </List>
               </Box>
            ))}
            {!visibleGroups.length && (
               <Typography sx={{ px: 2, color: '#9fc4bc', fontSize: 13 }}>
                  Aucune rubrique trouvée.
               </Typography>
            )}
         </Box>

         <Divider sx={{ borderColor: 'rgba(255,255,255,.14)' }} />
         <Box className="p-3">
            <ListItemButton
               onClick={onLogout}
               sx={{
                  borderRadius: 2.5,
                  color: '#ffd9d2',
                  '&:hover': { bgcolor: 'rgba(255,120,100,.14)' },
               }}>
               <ListItemIcon sx={{ minWidth: 36, color: '#ffb4a8' }}>
                  <LogOut size={18} />
               </ListItemIcon>
               <ListItemText
                  primary="Déconnexion"
                  primaryTypographyProps={{ fontSize: 13, fontWeight: 600 }}
               />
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

   return (
      <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
         <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={closeMobile}
            ModalProps={{ keepMounted: true }}
            sx={{
               display: { xs: 'block', lg: 'none' },
               '& .MuiDrawer-paper': {
                  width: DRAWER_WIDTH,
                  boxSizing: 'border-box',
                  border: 0,
                  background: 'linear-gradient(165deg, #103a43, #15574f 70%, #1d6a5c)',
               },
            }}>
            {drawerContent}
         </Drawer>

         <Drawer
            variant="permanent"
            sx={{
               display: { xs: 'none', lg: 'block' },
               width: DRAWER_WIDTH,
               flexShrink: 0,
               '& .MuiDrawer-paper': {
                  width: DRAWER_WIDTH,
                  boxSizing: 'border-box',
                  border: 0,
                  background: 'linear-gradient(165deg, #103a43, #15574f 70%, #1d6a5c)',
               },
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
               <Toolbar className="gap-3">
                  {!isDesktop && (
                     <IconButton
                        edge="start"
                        aria-label="Ouvrir le menu"
                        onClick={() => setMobileOpen(true)}>
                        <MenuIcon size={20} />
                     </IconButton>
                  )}
                  <Box className="min-w-0 flex-1">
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
                  <Box className="hidden text-right sm:block">
                     <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                        {user.firstName} {user.lastName}
                     </Typography>
                     <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>
                        {new Intl.DateTimeFormat('fr-FR', {
                           dateStyle: 'long',
                        }).format(new Date())}
                     </Typography>
                  </Box>
                  <Avatar
                     sx={{
                        bgcolor: '#d6eee7',
                        color: '#15574f',
                        fontWeight: 800,
                        fontSize: 13,
                     }}>
                     {user.firstName?.[0]}
                     {user.lastName?.[0]}
                  </Avatar>
                  <Tooltip title="Déconnexion">
                     <IconButton
                        aria-label="Déconnexion"
                        onClick={onLogout}
                        sx={{ color: 'text.secondary' }}>
                        <LogOut size={19} />
                     </IconButton>
                  </Tooltip>
               </Toolbar>
            </AppBar>

            <Box className="px-4 py-6 sm:px-6 lg:px-8">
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
            </Box>
         </Box>
      </Box>
   );
}
