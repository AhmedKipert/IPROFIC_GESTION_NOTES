import { Box, CircularProgress, Skeleton, Typography } from '@mui/material';

/** État de chargement moderne, accessible et cohérent dans toutes les rubriques. */
export function LoadingState({
   message = 'Chargement…',
   variant = 'inline',
   rows = 5,
   cards = 3,
}) {
   if (variant === 'table') {
      return (
         <Box role="status" aria-live="polite" sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
               <CircularProgress size={18} thickness={5} />
               <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>
                  {message}
               </Typography>
            </Box>
            {Array.from({ length: rows }).map((_, index) => (
               <Box
                  key={index}
                  sx={{
                     display: 'grid',
                     gridTemplateColumns: { xs: '1fr 1fr', sm: '1fr 1.5fr 1fr 1fr' },
                     gap: 1.5,
                     mb: 1.25,
                  }}>
                  <Skeleton variant="rounded" height={36} />
                  <Skeleton variant="rounded" height={36} />
                  <Skeleton variant="rounded" height={36} sx={{ display: { xs: 'none', sm: 'block' } }} />
                  <Skeleton variant="rounded" height={36} sx={{ display: { xs: 'none', sm: 'block' } }} />
               </Box>
            ))}
         </Box>
      );
   }

   if (variant === 'cards') {
      return (
         <Box role="status" aria-live="polite" sx={{ p: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2.5 }}>
               <CircularProgress size={18} thickness={5} />
               <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>
                  {message}
               </Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: `repeat(${cards}, 1fr)` }, gap: 2 }}>
               {Array.from({ length: cards }).map((_, index) => (
                  <Box key={index} sx={{ p: 2.5, borderRadius: 3, bgcolor: '#fff', border: '1px solid rgba(21,87,79,.08)' }}>
                     <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: 2.5 }} />
                     <Skeleton variant="text" width="70%" height={16} sx={{ mt: 2 }} />
                     <Skeleton variant="text" width="40%" height={28} />
                  </Box>
               ))}
            </Box>
         </Box>
      );
   }

   if (variant === 'list') {
      return (
         <Box role="status" aria-live="polite" sx={{ p: 1 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
               <CircularProgress size={18} thickness={5} />
               <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>
                  {message}
               </Typography>
            </Box>
            {Array.from({ length: rows }).map((_, index) => (
               <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.25 }}>
                  <Skeleton variant="circular" width={36} height={36} />
                  <Box sx={{ flex: 1 }}>
                     <Skeleton variant="text" width="55%" height={16} />
                     <Skeleton variant="text" width="30%" height={12} />
                  </Box>
               </Box>
            ))}
         </Box>
      );
   }

   return (
      <Box role="status" aria-live="polite" sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
         <CircularProgress size={18} thickness={5} />
         <Typography sx={{ color: 'text.secondary', fontSize: 13, fontWeight: 600 }}>
            {message}
         </Typography>
      </Box>
   );
}
