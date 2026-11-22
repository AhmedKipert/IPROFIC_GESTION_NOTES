import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

function SortableHeader({ label, column, sort, onSort }) {
   const active = sort.column === column;
   return (
      <th
         aria-sort={
            active
               ? sort.direction === 'asc'
                  ? 'ascending'
                  : 'descending'
               : 'none'
         }>
         <button
            type="button"
            className="sortable-header"
            onClick={() => onSort(column)}>
            {label}
            <span aria-hidden="true">
               {active ? (
                  sort.direction === 'asc' ? (
                     <ArrowUp size={13} strokeWidth={2.2} />
                  ) : (
                     <ArrowDown size={13} strokeWidth={2.2} />
                  )
               ) : (
                  <ArrowUpDown size={13} strokeWidth={2} />
               )}
            </span>
         </button>
      </th>
   );
}

export { SortableHeader };
