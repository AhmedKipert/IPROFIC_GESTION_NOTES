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
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { login, requestPasswordReset } from '../../../api.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.14em',
};

function LoginForm({ onLogin }) {
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [forgotMode, setForgotMode] = useState(false);
   const [showPassword, setShowPassword] = useState(false);
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [busy, setBusy] = useState(false);

   const submit = async (event) => {
      event.preventDefault();
      setError('');
      setNotice('');
      setBusy(true);
      try {
         if (forgotMode) {
            await requestPasswordReset(email);
            setNotice(
               'Si cette adresse correspond à un compte actif, un lien de réinitialisation sera envoyé. Vérifiez aussi vos courriers indésirables.'
            );
            return;
         }
         const result = await login({ email, password });
         await onLogin(result);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const resetMessages = () => {
      setError('');
      setNotice('');
   };

   return (
      <Box component="main" className="auth-layout">
         <Box component="section" className="auth-aside">
            <UniversityLogo className="login-logo" />
            <Typography className="eyebrow" sx={{ ...eyebrowSx, color: '#7ad3bd' }}>
               ESPACE ACADÉMIQUE
            </Typography>
            <Typography component="h1" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
               IPROFIC Nelson Mandela
            </Typography>
            <Typography className="muted-light" sx={{ maxWidth: 420 }}>
               Un espace sécurisé pour suivre les évaluations et les résultats.
            </Typography>
            <Box component="div" className="aside-foot">
               Gestion des notes · Années, classes et résultats réunis
            </Box>
         </Box>

         <Box component="section" className="auth-main">
            <Box component="form" className="auth-card" onSubmit={submit}>
               <Typography component="p" sx={eyebrowSx}>
                  {forgotMode ? 'RÉCUPÉRATION DU COMPTE' : 'BON RETOUR'}
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  {forgotMode ? 'Mot de passe oublié ?' : 'Connexion'}
               </Typography>
               <Typography className="muted" sx={{ fontSize: 14 }}>
                  {forgotMode
                     ? 'Indiquez l’adresse email liée à votre compte pour recevoir un lien sécurisé.'
                     : 'Connectez-vous avec les identifiants fournis par votre établissement.'}
               </Typography>

               <TextField
                  id="email"
                  fullWidth
                  required
                  size='small'
                  type="email"
                  label="Adresse email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
               />

               {!forgotMode && (
                  <TextField
                     id="password"
                     fullWidth
                     size='small'
                     required
                     label="Mot de passe"
                     type={showPassword ? 'text' : 'password'}
                     autoComplete="current-password"
                     value={password}
                     onChange={(event) => setPassword(event.target.value)}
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
               )}

               {error && (
                  <Alert severity="error" className="mt-4" role="alert">
                     {error}
                  </Alert>
               )}
               {notice && (
                  <Alert severity="success" className="mt-4" role="status">
                     {notice}
                  </Alert>
               )}

               <Button
                  type="submit"
                  variant="contained"
                  fullWidth
                  disabled={busy}
                  endIcon={<ArrowRight size={18} />}
                  sx={{ mt: 1.5, py: 1.1, borderRadius: 2.5, fontWeight: 700 }}>
                  {busy
                     ? 'Veuillez patienter…'
                     : forgotMode
                       ? 'Envoyer le lien'
                       : 'Se connecter'}
               </Button>

               <Box className="auth-switch-actions" sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5, mt: 1 }}>
                  {!forgotMode ? (
                     <Button
                        size="small"
                        onClick={() => {
                           setForgotMode(true);
                           resetMessages();
                        }}>
                        Mot de passe oublié ?
                     </Button>
                  ) : (
                     <Button
                        size="small"
                        onClick={() => {
                           setForgotMode(false);
                           resetMessages();
                        }}>
                        Retour à la connexion
                     </Button>
                  )}
               </Box>
            </Box>
         </Box>
      </Box>
   );
}

export { LoginForm };
