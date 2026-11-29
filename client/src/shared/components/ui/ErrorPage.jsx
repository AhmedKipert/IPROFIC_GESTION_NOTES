import { Box, Button, Chip, Typography } from '@mui/material';
import { AlertTriangle, House, LogOut, RotateCcw, SearchX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../app/providers/auth.hooks.js';

const VARIANTS = {
   404: {
      code: '404',
      title: 'Page introuvable',
      description:
         'La page demandée n’existe pas, a été déplacée ou n’est plus disponible.',
      icon: SearchX,
   },
   500: {
      code: '500',
      title: 'Erreur serveur',
      description:
         'Le service est momentanément indisponible. Réessayez dans quelques instants.',
      icon: AlertTriangle,
   },
   default: {
      code: 'Erreur',
      title: 'Une erreur est survenue',
      description:
         'Cette page n’a pas pu être affichée. Vous pouvez réessayer ou revenir à l’accueil.',
      icon: AlertTriangle,
   },
};

/** Page d’erreur autonome utilisée pour les 404, les 500 et les crashs React. */
export function ErrorPage({
   status = 'default',
   title,
   message,
   onRetry,
   compact = false,
}) {
   const navigate = useNavigate();
   const { session, logout } = useAuth();

   const variant = VARIANTS[status] || VARIANTS.default;
   const Icon = variant.icon;

   const handleRetry = () => {
      if (onRetry) onRetry();
      else window.location.reload();
   };

   const handleLogout = () => {
      logout();
      navigate('/connexion', { replace: true });
   };

   return (
      <Box
         className="error-page"
         role="alert"
         sx={{
            minHeight: compact ? 420 : '100vh',
            px: 2,
            py: 6,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2,
            textAlign: 'center',
            background:
               'radial-gradient(circle at 50% 18%, rgba(47,139,120,.14), transparent 42%), linear-gradient(160deg, #f8fbfa, #eef5f2)',
         }}>
         <Box
            sx={{
               width: 88,
               height: 88,
               display: 'grid',
               placeItems: 'center',
               borderRadius: '50%',
               color: '#176b5b',
               bgcolor: 'rgba(47,139,120,.10)',
               boxShadow: 'inset 0 0 0 1px rgba(23,107,91,.10)',
            }}>
            <Icon size={42} strokeWidth={1.6} />
         </Box>
         <Chip
            label={variant.code}
            size="small"
            sx={{
               bgcolor: 'rgba(23,107,91,.10)',
               color: 'primary.main',
               fontWeight: 800,
               letterSpacing: '.08em',
            }}
         />
         <Box sx={{ maxWidth: 520 }}>
            <Typography
               component="h1"
               sx={{ fontSize: { xs: 24, sm: 30 }, fontWeight: 800, letterSpacing: '-.02em' }}>
               {title || variant.title}
            </Typography>
            <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 1 }}>
               {message || variant.description}
            </Typography>
         </Box>
         <Box
            sx={{
               display: 'flex',
               flexWrap: 'wrap',
               justifyContent: 'center',
               gap: 1.25,
               mt: 1,
            }}>
            <Button
               variant="contained"
               startIcon={<House size={17} />}
               onClick={() => navigate('/', { replace: true })}>
               Retour à l’accueil
            </Button>
            <Button
               variant="outlined"
               startIcon={<RotateCcw size={17} />}
               onClick={handleRetry}>
               Réessayer
            </Button>
            {session && (
               <Button
                  variant="text"
                  startIcon={<LogOut size={17} />}
                  onClick={handleLogout}>
                  Se déconnecter
               </Button>
            )}
         </Box>
      </Box>
   );
}
