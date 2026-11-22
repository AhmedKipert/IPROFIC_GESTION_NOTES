export function LoadingScreen({
   message = 'Chargement de votre espace…',
}) {
   return (
      <div className="loading-screen" role="status" aria-live="polite">
         {message}
      </div>
   );
}
