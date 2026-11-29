import { lazy, Suspense, useEffect } from 'react';
import {
   Navigate,
   Route,
   Routes,
   useLocation,
   useNavigate,
} from 'react-router-dom';
import { LoginForm } from '../features/auth/components/LoginForm.jsx';
import { ResetPasswordForm } from '../features/auth/components/ResetPasswordForm.jsx';
import { ChangePasswordForm } from '../features/auth/components/ChangePasswordForm.jsx';
import { useAuth } from './providers/auth.hooks.js';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { ProtectedRoute } from '../shared/components/ProtectedRoute.jsx';
import { RoleRoute } from '../shared/components/RoleRoute.jsx';
import { LoadingScreen } from '../shared/components/LoadingScreen.jsx';
import { ErrorPage } from '../shared/components/ui/ErrorPage.jsx';
import { ROUTE_ROLES } from '../shared/constants/navigation.js';

const named = (loader, name) => loader.then((module) => ({ default: module[name] }));

const OverviewPage = lazy(() =>
   named(import('../features/dashboard/pages/OverviewPage.jsx'), 'OverviewPage')
);
const StatsPage = lazy(() =>
   named(import('../features/stats/pages/StatsPage.jsx'), 'StatsPage')
);
const ResultsPage = lazy(() =>
   named(import('../features/results/pages/ResultsPage.jsx'), 'ResultsPage')
);
const GuidePage = lazy(() =>
   named(import('../features/guide/pages/GuidePage.jsx'), 'GuidePage')
);
const DocumentsPage = lazy(() =>
   named(import('../features/documents/pages/DocumentsPage.jsx'), 'DocumentsPage')
);
const ClassesPage = lazy(() =>
   named(import('../features/schooling/pages/ClassesPage.jsx'), 'ClassesPage')
);
const PedagogyPage = lazy(() =>
   named(import('../features/studies/pages/PedagogyPage.jsx'), 'PedagogyPage')
);
const SetupPage = lazy(() =>
   named(import('../features/setup/pages/SetupPage.jsx'), 'SetupPage')
);
const ExceptionsPage = lazy(() =>
   named(import('../features/corrections/pages/ExceptionsPage.jsx'), 'ExceptionsPage')
);
const UsersPage = lazy(() =>
   named(import('../features/users/pages/UsersPage.jsx'), 'UsersPage')
);
const AuditPage = lazy(() =>
   named(import('../features/audit/pages/AuditPage.jsx'), 'AuditPage')
);

const ROUTE_PAGES = {
   '/statistiques': StatsPage,
   '/resultats': ResultsPage,
   '/guide': GuidePage,
   '/documents': DocumentsPage,
   '/classes': ClassesPage,
   '/pedagogie': PedagogyPage,
   '/parametrage': SetupPage,
   '/corrections': ExceptionsPage,
   '/utilisateurs': UsersPage,
   '/audit': AuditPage,
};

function PublicOnly({ children }) {
   const { user, loading } = useAuth();
   if (loading) return <LoadingScreen />;
   if (user?.mustChangePassword) {
      return <Navigate to="/changer-mot-de-passe" replace />;
   }
   if (user) return <Navigate to="/" replace />;
   return children;
}

function LoginScreen() {
   const { login, error } = useAuth();
   return (
      <AuthLayout error={error}>
         <LoginForm onLogin={login} />
      </AuthLayout>
   );
}

function PasswordResetRoute() {
   const location = useLocation();
   const params = new URLSearchParams(location.search);
   const token = params.get('resetToken') || params.get('token');
   if (!token) return <Navigate to="/connexion" replace />;
   return (
      <AuthLayout>
         <ResetPasswordForm token={token} />
      </AuthLayout>
   );
}

function ChangePasswordScreen() {
   const { session, user, completePasswordChange, logout } = useAuth();
   const navigate = useNavigate();

   useEffect(() => {
      if (user && !user.mustChangePassword) {
         navigate('/', { replace: true });
      }
   }, [user, navigate]);

   return (
      <AuthLayout>
         <ChangePasswordForm
            token={session.token}
            onComplete={completePasswordChange}
            onLogout={logout}
         />
      </AuthLayout>
   );
}

function DashboardRoute() {
   const { session, dashboard, logout } = useAuth();
   return (
      <DashboardLayout
         user={session.user}
         dashboard={dashboard}
         token={session.token}
         onLogout={logout}
      />
   );
}

export function AppRoutes() {
   return (
      <Suspense fallback={<LoadingScreen message="Chargement de la page…" />}>
         <Routes>
            <Route path="/404" element={<ErrorPage status={404} />} />
            <Route path="/erreur-serveur" element={<ErrorPage status={500} />} />
            <Route
               path="/connexion"
               element={
                  <PublicOnly>
                     <LoginScreen />
                  </PublicOnly>
               }
            />
            <Route
               path="/reinitialiser-mot-de-passe"
               element={<PasswordResetRoute />}
            />
            <Route
               path="/changer-mot-de-passe"
               element={
                  <ProtectedRoute needsDashboard={false}>
                     <ChangePasswordScreen />
                  </ProtectedRoute>
               }
            />

            <Route
               element={
                  <ProtectedRoute>
                     <DashboardRoute />
                  </ProtectedRoute>
               }>
               <Route index element={<OverviewPage />} />
               {Object.entries(ROUTE_ROLES)
                  .filter(([path]) => path !== '/')
                  .map(([path, allow]) => {
                     const Page = ROUTE_PAGES[path];
                     return (
                        <Route
                           key={path}
                           path={path.replace(/^\//, '')}
                           element={
                              <RoleRoute allow={allow}>
                                 <Page />
                              </RoleRoute>
                           }
                        />
                     );
                  })}
               <Route
                  path="*"
                  element={<ErrorPage status={404} compact />}
               />
            </Route>

            <Route path="*" element={<ErrorPage status={404} />} />
         </Routes>
      </Suspense>
   );
}
