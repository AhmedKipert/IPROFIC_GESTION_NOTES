import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../app/providers/auth.hooks.js';
import { LoadingScreen } from './LoadingScreen.jsx';

export function ProtectedRoute({ children, needsDashboard = true }) {
   const { session, dashboard, loading } = useAuth();
   const location = useLocation();

   if (loading) return <LoadingScreen />;

   if (!session) {
      return (
         <Navigate
            to="/connexion"
            replace
            state={{ from: `${location.pathname}${location.search}` }}
         />
      );
   }

   if (session.user.mustChangePassword && location.pathname !== '/changer-mot-de-passe') {
      return <Navigate to="/changer-mot-de-passe" replace />;
   }

   if (needsDashboard && !dashboard) {
      return <LoadingScreen message="Chargement du tableau de bord…" />;
   }

   return children;
}
