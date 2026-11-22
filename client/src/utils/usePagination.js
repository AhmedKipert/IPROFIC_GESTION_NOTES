import { useEffect, useMemo, useState } from 'react';

/**
 * Pagination locale d'une liste déjà chargée.
 * `resetKey` permet de revenir à la première page dès que les filtres changent.
 */
export function usePagination(items, { pageSize = 20, resetKey = '' } = {}) {
   const [page, setPage] = useState(1);
   const [size, setSize] = useState(pageSize);

   const total = items.length;
   const pageCount = Math.max(1, Math.ceil(total / size));
   const currentPage = Math.min(page, pageCount);
   const start = total === 0 ? 0 : (currentPage - 1) * size + 1;
   const end = Math.min(currentPage * size, total);

   useEffect(() => {
      setPage(1);
   }, [resetKey]);

   const pageItems = useMemo(
      () => items.slice((currentPage - 1) * size, currentPage * size),
      [items, currentPage, size]
   );

   return {
      page: currentPage,
      setPage,
      size,
      setSize,
      pageCount,
      total,
      start,
      end,
      pageItems,
   };
}
