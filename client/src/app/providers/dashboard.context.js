import { createContext } from 'react';

/**
 * Contexte fourni par `<DashboardLayout>` via `<Outlet context>`.
 * Les pages de fonctionnalités y accèdent avec `useDashboardLayout()`.
 */
export const DashboardContext = createContext(null);
