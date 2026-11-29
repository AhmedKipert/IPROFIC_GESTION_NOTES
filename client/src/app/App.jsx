import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './providers/AuthProvider.jsx';
import { ThemeProvider } from './providers/ThemeProvider.jsx';
import { AppRoutes } from './router.jsx';
import { AppErrorBoundary } from '../shared/components/ui/ErrorBoundary.jsx';

export default function App() {
   return (
      <BrowserRouter>
         <ThemeProvider>
            <AuthProvider>
               <AppErrorBoundary>
                  <AppRoutes />
               </AppErrorBoundary>
            </AuthProvider>
         </ThemeProvider>
      </BrowserRouter>
   );
}
