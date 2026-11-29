import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api.js';
import { AuthContext } from './auth.context.js';

const TOKEN_KEY = 'gestion-notes-token';
const USER_KEY = 'gestion-notes-user';

function persistSession(token, user) {
   localStorage.setItem(TOKEN_KEY, token);
   localStorage.setItem(USER_KEY, JSON.stringify(user));
   sessionStorage.removeItem(TOKEN_KEY);
   sessionStorage.removeItem(USER_KEY);
}

function clearPersistedSession() {
   localStorage.removeItem(TOKEN_KEY);
   localStorage.removeItem(USER_KEY);
   sessionStorage.removeItem(TOKEN_KEY);
   sessionStorage.removeItem(USER_KEY);
}

function readPersistedSession() {
   const token =
      localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
   const rawUser =
      localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
   if (!token || !rawUser) return null;

   try {
      return { token, user: JSON.parse(rawUser) };
   } catch {
      clearPersistedSession();
      return null;
   }
}

export function AuthProvider({ children }) {
   const [session, setSession] = useState(null);
   const [dashboard, setDashboard] = useState(null);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState('');

   const loadDashboard = useCallback(async (token, user) => {
      const data = await apiRequest('/dashboard/me', { token });
      persistSession(token, user);
      setSession({ token, user });
      setDashboard(data);
      setError('');
      return data;
   }, []);

   const logout = useCallback(async () => {
      const token =
         localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
      if (token) {
         try {
            await apiRequest('/auth/logout', { token, method: 'POST' });
         } catch {
            // La déconnexion locale reste prioritaire même si l'audit échoue.
         }
      }
      clearPersistedSession();
      setSession(null);
      setDashboard(null);
      setError('');
   }, []);

   useEffect(() => {
      const stored = readPersistedSession();
      if (!stored) {
         setLoading(false);
         return;
      }

      if (stored.user.mustChangePassword) {
         persistSession(stored.token, stored.user);
         setSession(stored);
         setLoading(false);
         return;
      }

      loadDashboard(stored.token, stored.user)
         .catch((requestError) => {
            setError(requestError.message);
            logout();
         })
         .finally(() => setLoading(false));
   }, [loadDashboard, logout]);

   const login = useCallback(
      async ({ token, user }) => {
         persistSession(token, user);
         if (user.mustChangePassword) {
            setSession({ token, user });
            return;
         }
         await loadDashboard(token, user);
      },
      [loadDashboard]
   );

   const completePasswordChange = useCallback(
      async ({ token, user }) => {
         await loadDashboard(token, user);
      },
      [loadDashboard]
   );

   const value = useMemo(
      () => ({
         session,
         user: session?.user || null,
         dashboard,
         loading,
         error,
         login,
         logout,
         completePasswordChange,
         clearError: () => setError(''),
      }),
      [session, dashboard, loading, error, login, logout, completePasswordChange]
   );

   return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
