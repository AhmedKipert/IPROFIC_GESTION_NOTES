import { useContext } from 'react';
import { useOutletContext } from 'react-router-dom';
import { DashboardContext } from './dashboard.context.js';

/** Données partagées du tableau de bord (fournies par le layout ou l'Outlet). */
export function useDashboardLayout() {
   const outletContext = useOutletContext();
   const providerContext = useContext(DashboardContext);
   const value = outletContext || providerContext;
   if (!value) {
      throw new Error(
         'useDashboardLayout doit être utilisé dans une page du DashboardLayout'
      );
   }
   return value;
}
