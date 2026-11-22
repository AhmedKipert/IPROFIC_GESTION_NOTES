import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './providers/AuthProvider.jsx';
import { ThemeProvider } from './providers/ThemeProvider.jsx';
import { AppRoutes } from './router.jsx';

export default function App() {
   return (
      <BrowserRouter>
         <ThemeProvider>
            <AuthProvider>
               <AppRoutes />
            </AuthProvider>
         </ThemeProvider>
      </BrowserRouter>
   );
}
