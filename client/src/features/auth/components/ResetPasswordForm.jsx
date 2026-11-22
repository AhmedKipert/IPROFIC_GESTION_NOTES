import { useState } from 'react';
import { resetPassword } from '../../../api.js';

function ResetPasswordForm({ token }) {
   const [password, setPassword] = useState('');
   const [confirmation, setConfirmation] = useState('');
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

   return (
      <main className="auth-layout single-layout">
         <section className="auth-main">
            <form className="auth-card" onSubmit={submit}>
               <p className="eyebrow">RÉCUPÉRATION DU COMPTE</p>
               <h2>
                  {done
                     ? 'Mot de passe modifié'
                     : 'Choisissez un nouveau mot de passe'}
               </h2>
               {done ? (
                  <>
                     <p className="muted">
                        Votre mot de passe a été réinitialisé. Vous pouvez
                        maintenant vous connecter.
                     </p>
                     <button
                        className="button button-primary button-wide"
                        type="button"
                        onClick={() =>
                           window.location.assign(window.location.pathname)
                        }>
                        Retour à la connexion
                     </button>
                  </>
               ) : (
                  <>
                     <p className="muted">
                        Le lien est valable pendant une heure. Choisissez un mot
                        de passe de 8 caractères minimum.
                     </p>
                     <label htmlFor="reset-password">
                        Nouveau mot de passe
                     </label>
                     <input
                        id="reset-password"
                        type="password"
                        autoComplete="new-password"
                        minLength="8"
                        maxLength="128"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        required
                     />
                     <label htmlFor="reset-password-confirm">
                        Confirmer le mot de passe
                     </label>
                     <input
                        id="reset-password-confirm"
                        type="password"
                        autoComplete="new-password"
                        minLength="8"
                        maxLength="128"
                        value={confirmation}
                        onChange={(event) =>
                           setConfirmation(event.target.value)
                        }
                        required
                     />
                     {error && <p className="alert alert-error">{error}</p>}
                     <button
                        className="button button-primary button-wide"
                        disabled={busy}>
                        {busy
                           ? 'Enregistrement…'
                           : 'Réinitialiser le mot de passe'}
                     </button>
                  </>
               )}
            </form>
         </section>
      </main>
   );
}

export { ResetPasswordForm };
