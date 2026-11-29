import { useState } from 'react';
import {
   Alert,
   Box,
   Button,
   IconButton,
   InputAdornment,
   TextField,
   Typography,
} from '@mui/material';
import { Eye, EyeOff } from 'lucide-react';
import { updatePassword } from '../../../api.js';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog.jsx';

function ChangePasswordForm({ token, onComplete, onLogout }) {
   const [currentPassword, setCurrentPassword] = useState('');
   const [newPassword, setNewPassword] = useState('');
   const [showPassword, setShowPassword] = useState(false);
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);
   const [logoutOpen, setLogoutOpen] = useState(false);

   const submit = async (event) => {
      event.preventDefault();
      setError('');
      setBusy(true);
      try {
         await onComplete(
            await updatePassword(token, currentPassword, newPassword)
         );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   return (
      <Box component="main" className="auth-layout single-layout">
         <Box component="form" className="auth-card" onSubmit={submit}>
            <Typography
               component="p"
               sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.14em' }}>
               ACTION REQUISE
            </Typography>
            <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
               Choisissez un nouveau mot de passe
            </Typography>
            <Typography className="muted" sx={{ fontSize: 14 }}>
               Votre compte utilise un mot de passe temporaire. Modifiez-le pour
               continuer.
            </Typography>
            <TextField
               id="current-password"
               fullWidth
               required
               label="Mot de passe actuel"
               type={showPassword ? 'text' : 'password'}
               autoComplete="current-password"
               value={currentPassword}
               onChange={(event) => setCurrentPassword(event.target.value)}
               InputProps={{
                  endAdornment: (
                     <InputAdornment position="end">
                        <IconButton
                           aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                           onClick={() => setShowPassword((current) => !current)}
                           edge="end">
                           {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </IconButton>
                     </InputAdornment>
                  ),
               }}
            />
            <TextField
               id="new-password"
               fullWidth
               required
               label="Nouveau mot de passe"
               type={showPassword ? 'text' : 'password'}
               autoComplete="new-password"
               inputProps={{ minLength: 8 }}
               value={newPassword}
               onChange={(event) => setNewPassword(event.target.value)}
            />
            {error && (
               <Alert severity="error" className="mt-4" role="alert">
                  {error}
               </Alert>
            )}
            <Button
               type="submit"
               variant="contained"
               fullWidth
               disabled={busy}
               sx={{ mt: 1.5, py: 1.1, borderRadius: 2.5 }}>
               {busy ? 'Enregistrement…' : 'Mettre à jour le mot de passe'}
            </Button>
            <Button
               fullWidth
               color="inherit"
               sx={{ mt: 0.5, borderRadius: 2.5 }}
               onClick={() => setLogoutOpen(true)}>
               Se déconnecter
            </Button>
            <ConfirmDialog
               open={logoutOpen}
               title="Se déconnecter ?"
               description="Votre mot de passe temporaire n’a pas été modifié. Vous pourrez reprendre cette étape lors de la prochaine connexion."
               confirmLabel="Se déconnecter"
               cancelLabel="Continuer"
               severity="error"
               onClose={() => setLogoutOpen(false)}
               onConfirm={() => {
                  setLogoutOpen(false);
                  onLogout();
               }}
            />
         </Box>
      </Box>
   );
}

export { ChangePasswordForm };
