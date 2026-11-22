import { useState } from 'react';
import { updatePassword } from '../../../api.js';

function ChangePasswordForm({ token, onComplete, onLogout }) {
   const [currentPassword, setCurrentPassword] = useState('');
   const [newPassword, setNewPassword] = useState('');
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);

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
      <main className="auth-layout single-layout">
         <form className="auth-card" onSubmit={submit}>
            <p className="eyebrow">ACTION REQUISE</p>
            <h2>Choisissez un nouveau mot de passe</h2>
            <p className="muted">
               Votre compte utilise un mot de passe temporaire. Modifiez-le pour
               continuer.
            </p>
            <label htmlFor="current-password">Mot de passe actuel</label>
            <input
               id="current-password"
               type="password"
               autoComplete="current-password"
               value={currentPassword}
               onChange={(event) => setCurrentPassword(event.target.value)}
               required
            />
            <label htmlFor="new-password">Nouveau mot de passe</label>
            <input
               id="new-password"
               type="password"
               autoComplete="new-password"
               minLength={8}
               value={newPassword}
               onChange={(event) => setNewPassword(event.target.value)}
               required
            />
            {error && <p className="alert alert-error">{error}</p>}
            <button
               className="button button-primary button-wide"
               disabled={busy}>
               {busy ? 'Enregistrement…' : 'Mettre à jour le mot de passe'}
            </button>
            <button
               className="button button-quiet button-wide"
               type="button"
               onClick={onLogout}>
               Se déconnecter
            </button>
         </form>
      </main>
   );
}

export { ChangePasswordForm };
