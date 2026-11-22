import { Navigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/auth.hooks.js';

export function RoleRoute({ allow, children }) {
   const { user } = useAuth();
   if (!allow.includes(user?.role)) return <Navigate to="/" replace />;
   return children;
}
