import { useState } from 'react';

function UniversityLogo({ className = '' }) {
   const [failed, setFailed] = useState(false);
   if (failed) {
      return <span className={`brand-mark ${className}`.trim()}>IP</span>;
   }
   return (
      <img
         src="/logo.png"
         alt="Logo IPROFIC Nelson Mandela"
         className={`brand-logo ${className}`.trim()}
         onError={() => setFailed(true)}
      />
   );
}

export { UniversityLogo };
