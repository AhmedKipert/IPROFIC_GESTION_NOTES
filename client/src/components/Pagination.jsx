import {
   ChevronLeft,
   ChevronRight,
   ChevronsLeft,
   ChevronsRight,
} from 'lucide-react';

const PAGE_SIZES = [10, 20, 50, 100];

function buildPages(current, count) {
   const wanted = [1, count, current - 1, current, current + 1];
   if (current <= 4) wanted.push(2, 3, 4, 5);
   if (current >= count - 3) wanted.push(count - 4, count - 3, count - 2, count - 1);

   const pages = [...new Set(wanted.filter((value) => value >= 1 && value <= count))].sort(
      (a, b) => a - b
   );

   return pages.flatMap((value, index) =>
      index > 0 && value - pages[index - 1] > 1 ? ['…', value] : [value]
   );
}

export function Pagination({ pagination, label = 'éléments' }) {
   const { page, setPage, size, setSize, pageCount, total, start, end } = pagination;
   if (total === 0) return null;

   return (
      <div className="pagination">
         <p className="pagination-summary" aria-live="polite">
            <strong>
               {start}–{end}
            </strong>{' '}
            sur {total} {label}
         </p>

         <label className="pagination-size">
            <span>Par page</span>
            <select
               value={size}
               onChange={(event) => {
                  setSize(Number(event.target.value));
                  setPage(1);
               }}
               aria-label="Nombre d'éléments par page"
            >
               {PAGE_SIZES.map((value) => (
                  <option key={value} value={value}>
                     {value}
                  </option>
               ))}
            </select>
         </label>

         <nav className="pagination-controls" aria-label="Navigation entre les pages">
            <button
               type="button"
               className="pagination-button"
               onClick={() => setPage(1)}
               disabled={page === 1}
               aria-label="Première page"
            >
               <ChevronsLeft size={16} aria-hidden="true" />
            </button>
            <button
               type="button"
               className="pagination-button"
               onClick={() => setPage((value) => Math.max(1, value - 1))}
               disabled={page === 1}
               aria-label="Page précédente"
            >
               <ChevronLeft size={16} aria-hidden="true" />
            </button>

            {buildPages(page, pageCount).map((value, index) =>
               value === '…' ? (
                  <span key={`gap-${index}`} className="pagination-gap">
                     …
                  </span>
               ) : (
                  <button
                     key={value}
                     type="button"
                     className={`pagination-button pagination-number${
                        value === page ? ' is-current' : ''
                     }`}
                     onClick={() => setPage(value)}
                     aria-current={value === page ? 'page' : undefined}
                     aria-label={`Page ${value}`}
                  >
                     {value}
                  </button>
               )
            )}

            <button
               type="button"
               className="pagination-button"
               onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
               disabled={page === pageCount}
               aria-label="Page suivante"
            >
               <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button
               type="button"
               className="pagination-button"
               onClick={() => setPage(pageCount)}
               disabled={page === pageCount}
               aria-label="Dernière page"
            >
               <ChevronsRight size={16} aria-hidden="true" />
            </button>
         </nav>
      </div>
   );
}
