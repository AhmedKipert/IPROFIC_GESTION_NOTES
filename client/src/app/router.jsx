import { useEffect } from 'react';
import {
   Navigate,
   Route,
   Routes,
   useLocation,
   useNavigate,
} from 'react-router-dom';
import {
   ChangePasswordForm,
   Dashboard,
   LoginForm,
   ResetPasswordForm,
} from '../App.jsx';
import { useAuth } from './providers/auth.hooks.js';
import { AuthLayout } from './layouts/AuthLayout.jsx';
import { ProtectedRoute } from '../shared/components/ProtectedRoute.jsx';
import { RoleRoute } from '../shared/components/RoleRoute.jsx';
import { LoadingScreen } from '../shared/components/LoadingScreen.jsx';
import { ROUTE_PANELS, ROUTE_ROLES } from '../shared/constants/navigation.js';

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

function DashboardScreen() {
   const { session, dashboard, logout } = useAuth();
   const location = useLocation();
   const panel = ROUTE_PANELS[location.pathname] || 'overview';
   const studyView =
      new URLSearchParams(location.search).get('vue') || 'evaluations';

   return (
      <Dashboard
         user={session.user}
         dashboard={dashboard}
         token={session.token}
         onLogout={logout}
         routePanel={panel}
         routeStudyView={studyView}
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

         {Object.entries(ROUTE_ROLES).map(([path, allow]) => (
            <Route
               key={path}
               path={path}
               element={
                  <ProtectedRoute>
                     <RoleRoute allow={allow}>
                        <DashboardScreen />
                     </RoleRoute>
                  </ProtectedRoute>
               }
            />
         ))}

         <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
   );
}
