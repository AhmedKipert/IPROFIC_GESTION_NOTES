import { useEffect } from 'react';
import { isMobileViewport } from '../../utils/viewMode.js';

/**
 * Applique automatiquement une présentation « cartes » sur mobile aux tableaux
 * qui ne disposent pas encore de leur propre bascule tableau/cartes.
 *
 * Les tableaux équipés de `ResponsiveTableView` sont ignorés : leur rendu est
 * déjà piloté par React et doit rester identique sur tous les écrans.
 */
function MobileTableCards() {
   useEffect(() => {
      let frame = 0;

      const apply = () => {
         cancelAnimationFrame(frame);
         frame = requestAnimationFrame(() => {
            const mobile = isMobileViewport();

            document.querySelectorAll('.table-wrap').forEach((wrap) => {
               if (wrap.closest('.responsive-table')) return;

               wrap.classList.toggle('auto-card-table', mobile);
               if (!mobile) return;

               const table = wrap.querySelector('table');
               if (!table) return;

               const headers = Array.from(
                  table.querySelectorAll('thead th')
               ).map((cell) => cell.textContent.trim());

               table.querySelectorAll('tbody tr').forEach((row) => {
                  Array.from(row.children).forEach((cell, index) => {
                     if (headers[index]) cell.dataset.label = headers[index];
                  });
               });
            });
         });
      };

      apply();
      window.addEventListener('resize', apply);

      const observer = new MutationObserver(apply);
      observer.observe(document.body, { childList: true, subtree: true });

      return () => {
         cancelAnimationFrame(frame);
         window.removeEventListener('resize', apply);
         observer.disconnect();
      };
   }, []);

   return null;
}

export { MobileTableCards };
