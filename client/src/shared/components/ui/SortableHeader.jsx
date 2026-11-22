import { TableSortLabel } from '@mui/material';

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
         <TableSortLabel
            active={active}
            direction={active ? sort.direction : 'asc'}
            onClick={() => onSort(column)}
            sx={{ fontSize: 'inherit', fontWeight: 700, '& .MuiTableSortLabel-icon': { fontSize: 14 } }}>
            {label}
         </TableSortLabel>
      </th>
   );
}

export { SortableHeader };
