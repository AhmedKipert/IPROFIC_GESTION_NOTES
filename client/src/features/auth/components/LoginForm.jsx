import { useState } from 'react';
import { apiRequest, login, requestPasswordReset } from '../../../api.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';

function LoginForm({ onLogin }) {
   const [email, setEmail] = useState('');
   const [password, setPassword] = useState('');
   const [matricule, setMatricule] = useState('');
   const [registerMode, setRegisterMode] = useState(false);
   const [forgotMode, setForgotMode] = useState(false);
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
         const result = registerMode
            ? await apiRequest('/auth/register-student', {
                 method: 'POST',
                 body: { matricule, email, password },
              })
            : await login({ email, password });
         await onLogin(result);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   return (
      <main className="auth-layout">
         <section className="auth-aside">
            <UniversityLogo />
            <p className="eyebrow">ESPACE ACADÉMIQUE</p>
            <h1>IPROFIC Nelson Mandela</h1>
            <p className="muted-light">
               Un espace sécurisé pour suivre la scolarité, les évaluations et
               les résultats.
            </p>
            <div className="aside-foot">
               Gestion des notes · Années, classes et résultats réunis
            </div>
         </section>

         <section className="auth-main">
            <form className="auth-card" onSubmit={submit}>
               <p className="eyebrow">
                  {forgotMode
                     ? 'RÉCUPÉRATION DU COMPTE'
                     : registerMode
                       ? 'ESPACE ÉLÈVE'
                       : 'BON RETOUR'}
               </p>
               <h2>
                  {forgotMode
                     ? 'Mot de passe oublié ?'
                     : registerMode
                       ? 'Créer mon compte'
                       : 'Connexion'}
               </h2>
               <p className="muted">
                  {forgotMode
                     ? 'Indiquez l’adresse email liée à votre compte pour recevoir un lien sécurisé.'
                     : registerMode
                       ? 'Votre inscription doit être approuvée et votre matricule doit être connu.'
                       : 'Connectez-vous avec les identifiants fournis par votre établissement.'}
               </p>

               {registerMode && (
                  <>
                     <label htmlFor="matricule">Matricule</label>
                     <input
                        id="matricule"
                        value={matricule}
                        onChange={(event) => setMatricule(event.target.value)}
                        autoComplete="off"
                        required
                     />
                   </>
               )}

               <label htmlFor="email">Adresse email</label>
               <input
                  id="email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
               />

               {!forgotMode && (
                  <>
                     <label htmlFor="password">Mot de passe</label>
                     <input
                        id="password"
                        type="password"
                        autoComplete={
                           registerMode ? 'new-password' : 'current-password'
                        }
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        minLength={registerMode ? 8 : undefined}
                        required
                     />{' '}
                  </>
               )}

               {error && <p className="alert alert-error">{error}</p>}
               {notice && <p className="alert alert-success">{notice}</p>}
               <button
                  className="button button-primary button-wide"
                  disabled={busy}>
                  {busy
                     ? 'Veuillez patienter…'
                     : forgotMode
                       ? 'Envoyer le lien'
                       : registerMode
                         ? 'Créer mon compte'
                         : 'Se connecter'}
               </button>
               {!forgotMode && registerMode && (
                  <p className="form-note">
                     Un compte ne peut être créé qu’après approbation de votre
                     inscription.
                  </p>
               )}
               {!registerMode && !forgotMode && (
                  <button
                     className="text-button auth-secondary-link"
                     type="button"
                     onClick={() => {
                        setForgotMode(true);
                        setError('');
                        setNotice('');
                     }}>
                     Mot de passe oublié ?
                  </button>
               )}
               {forgotMode && (
                  <button
                     className="text-button auth-secondary-link"
                     type="button"
                     onClick={() => {
                        setForgotMode(false);
                        setError('');
                        setNotice('');
                     }}>
                     Retour à la connexion
                  </button>
               )}
               {!forgotMode && (
                  <button
                     className="text-button"
                     type="button"
                     onClick={() => {
                        setRegisterMode((current) => !current);
                        setError('');
                        setNotice('');
                     }}>
                     {registerMode
                        ? 'J’ai déjà un compte'
                        : 'Créer un compte élève'}
                  </button>
               )}
            </form>
         </section>
      </main>
   );
}

export { LoginForm };
