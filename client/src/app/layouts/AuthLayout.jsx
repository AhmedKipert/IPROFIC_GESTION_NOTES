import { Alert, Snackbar } from '@mui/material';

export function AuthLayout({ children, error }) {
   return (
      <>
         {children}
         <Snackbar
            open={Boolean(error)}
            autoHideDuration={8000}
            anchorOrigin={{ vertical: 'top', horizontal: 'center' }}>
            <Alert severity="error" variant="filled" sx={{ width: '100%' }}>
               {error}
            </Alert>
         </Snackbar>
      </>
   );
}
