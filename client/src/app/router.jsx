import { useEffect } from 'react';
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
import { OverviewPage } from '../features/dashboard/pages/OverviewPage.jsx';
import { ResultsPage } from '../features/results/pages/ResultsPage.jsx';
import { GuidePage } from '../features/guide/pages/GuidePage.jsx';
import { DocumentsPage } from '../features/documents/pages/DocumentsPage.jsx';
import { ClassesPage } from '../features/schooling/pages/ClassesPage.jsx';
import { HeadcountPage } from '../features/schooling/pages/HeadcountPage.jsx';
import { EnrollmentsPage } from '../features/schooling/pages/EnrollmentsPage.jsx';
import { PedagogyPage } from '../features/studies/pages/PedagogyPage.jsx';
import { SetupPage } from '../features/setup/pages/SetupPage.jsx';
import { ExceptionsPage } from '../features/corrections/pages/ExceptionsPage.jsx';
import { UsersPage } from '../features/users/pages/UsersPage.jsx';
import { AuditPage } from '../features/audit/pages/AuditPage.jsx';
import { useAuth } from './providers/auth.hooks.js';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { DashboardLayout } from './layouts/DashboardLayout.jsx';
import { ProtectedRoute } from '../shared/components/ProtectedRoute.jsx';
import { RoleRoute } from '../shared/components/RoleRoute.jsx';
import { LoadingScreen } from '../shared/components/LoadingScreen.jsx';
import { ROUTE_ROLES } from '../shared/constants/navigation.js';

const ROUTE_PAGES = {
   '/resultats': ResultsPage,
   '/guide': GuidePage,
   '/documents': DocumentsPage,
   '/classes': ClassesPage,
   '/effectifs': HeadcountPage,
   '/inscriptions': EnrollmentsPage,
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
      <Routes>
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
         </Route>

         <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
   );
}
