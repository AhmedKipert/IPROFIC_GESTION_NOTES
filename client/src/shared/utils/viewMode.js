import { useEffect, useState } from 'react';

const MOBILE_VIEWPORT = '(max-width: 640px)';

const isMobileViewport = () =>
   typeof window !== 'undefined' &&
   typeof window.matchMedia === 'function' &&
   window.matchMedia(MOBILE_VIEWPORT).matches;

/** Sur mobile, on démarre en cartes ; sur grand écran, on garde le tableau. */
const defaultTableViewMode = () => (isMobileViewport() ? 'cards' : 'table');

/**
 * Mode d’affichage responsive : cartes sur mobile, tableau sur desktop.
 * Le choix manuel de l’utilisateur est conservé jusqu’à un nouveau choix.
 */
function useResponsiveTableViewMode() {
   const [viewMode, setViewMode] = useState(defaultTableViewMode);
   const [manuallySet, setManuallySet] = useState(false);

   useEffect(() => {
      if (typeof window === 'undefined' || !window.matchMedia) return undefined;
      const query = window.matchMedia(MOBILE_VIEWPORT);
      const sync = () => {
         if (!manuallySet) setViewMode(query.matches ? 'cards' : 'table');
      };

      sync();
      if (query.addEventListener) query.addEventListener('change', sync);
      else query.addListener(sync);

      return () => {
         if (query.removeEventListener) query.removeEventListener('change', sync);
         else query.removeListener(sync);
      };
   }, [manuallySet]);

   const changeViewMode = (nextMode) => {
      setManuallySet(true);
      setViewMode(nextMode);
   };

   return [viewMode, changeViewMode];
}

export {
   defaultTableViewMode,
   isMobileViewport,
   useResponsiveTableViewMode,
};
