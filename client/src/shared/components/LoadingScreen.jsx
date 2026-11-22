import { Box, CircularProgress, Typography } from '@mui/material';
import { UniversityLogo } from './ui/UniversityLogo.jsx';

export function LoadingScreen({
   message = 'Chargement de votre espace…',
}) {
   return (
      <Box
         className="loading-screen"
         role="status"
         aria-live="polite"
         sx={{
            minHeight: '100vh',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 2.5,
            background:
               'radial-gradient(circle at 50% 20%, rgba(47,139,120,.16), transparent 45%), linear-gradient(160deg, #f7fbfa, #eef6f3)',
         }}>
         <Box
            sx={{
               position: 'relative',
               width: 96,
               height: 96,
               display: 'grid',
               placeItems: 'center',
            }}>
            <Box
               sx={{
                  position: 'absolute',
                  inset: 0,
                  borderRadius: '50%',
                  bgcolor: 'rgba(47,139,120,.08)',
               }}
            />
            <CircularProgress size={96} thickness={3} sx={{ position: 'absolute', color: '#2f8b78' }} />
            <UniversityLogo className="small-mark" />
         </Box>
         <Box sx={{ textAlign: 'center' }}>
            <Typography sx={{ fontWeight: 800, fontSize: 18, letterSpacing: '-.01em' }}>
               IPROFIC Nelson Mandela
            </Typography>
            <Typography sx={{ color: 'text.secondary', fontSize: 13, mt: 0.5 }}>
               {message}
            </Typography>
         </Box>
      </Box>
   );
}
