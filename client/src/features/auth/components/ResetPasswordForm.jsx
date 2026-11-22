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
import { resetPassword } from '../../../api.js';

function ResetPasswordForm({ token }) {
   const [password, setPassword] = useState('');
   const [confirmation, setConfirmation] = useState('');
   const [showPassword, setShowPassword] = useState(false);
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);
   const [done, setDone] = useState(false);

   const submit = async (event) => {
      event.preventDefault();
      setError('');
      if (password !== confirmation) {
         setError('Les deux mots de passe ne correspondent pas.');
         return;
      }
      setBusy(true);
      try {
         await resetPassword(token, password);
         setDone(true);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const passwordAdornment = (
      <InputAdornment position="end">
         <IconButton
            aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            onClick={() => setShowPassword((current) => !current)}
            edge="end">
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
         </IconButton>
      </InputAdornment>
   );

   return (
      <Box component="main" className="auth-layout single-layout">
         <Box component="section" className="auth-main">
            <Box component="form" className="auth-card" onSubmit={submit}>
               <Typography
                  component="p"
                  sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.14em' }}>
                  RÉCUPÉRATION DU COMPTE
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  {done
                     ? 'Mot de passe modifié'
                     : 'Choisissez un nouveau mot de passe'}
               </Typography>
               {done ? (
                  <>
                     <Typography className="muted" sx={{ fontSize: 14 }}>
                        Votre mot de passe a été réinitialisé. Vous pouvez
                        maintenant vous connecter.
                     </Typography>
                     <Button
                        variant="contained"
                        fullWidth
                        type="button"
                        sx={{ mt: 3, py: 1.4, borderRadius: 2.5 }}
                        onClick={() => window.location.assign(window.location.pathname)}>
                        Retour à la connexion
                     </Button>
                  </>
               ) : (
                  <>
                     <Typography className="muted" sx={{ fontSize: 14 }}>
                        Le lien est valable pendant une heure. Choisissez un mot
                        de passe de 8 caractères minimum.
                     </Typography>
                     <TextField
                        id="reset-password"
                        fullWidth
                        required
                        label="Nouveau mot de passe"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        inputProps={{ minLength: 8, maxLength: 128 }}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        sx={{ mt: 2.5 }}
                        InputProps={{ endAdornment: passwordAdornment }}
                     />
                     <TextField
                        id="reset-password-confirm"
                        fullWidth
                        required
                        label="Confirmer le mot de passe"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        inputProps={{ minLength: 8, maxLength: 128 }}
                        value={confirmation}
                        onChange={(event) => setConfirmation(event.target.value)}
                        sx={{ mt: 2.5 }}
                        InputProps={{ endAdornment: passwordAdornment }}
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
                        sx={{ mt: 3, py: 1.4, borderRadius: 2.5 }}>
                        {busy
                           ? 'Enregistrement…'
                           : 'Réinitialiser le mot de passe'}
                     </Button>
                  </>
               )}
            </Box>
         </Box>
      </Box>
   );
}

export { ResetPasswordForm };
