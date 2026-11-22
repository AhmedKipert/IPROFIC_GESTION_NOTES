export function AuthLayout({ children, error }) {
   return (
      <>
         {children}
         {error && (
            <div className="toast-error" role="alert">
               {error}
            </div>
         )}
      </>
   );
}
