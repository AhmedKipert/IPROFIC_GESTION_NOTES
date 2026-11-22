import {
   Box,
   MenuItem,
   Pagination as MuiPagination,
   Select,
   Typography,
} from '@mui/material';

const PAGE_SIZES = [10, 20, 50, 100];

export function Pagination({ pagination, label = 'éléments' }) {
   const { page, setPage, size, setSize, pageCount, total, start, end } = pagination;
   if (total === 0) return null;

   return (
      <Box
         className="pagination"
         sx={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
         }}>
         <Typography className="pagination-summary" sx={{ fontSize: 13, color: 'text.secondary' }}>
            <Box component="strong" sx={{ color: 'text.primary' }}>
               {start}–{end}
            </Box>{' '}
            sur {total} {label}
         </Typography>

         <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Par page</Typography>
            <Select
               size="small"
               value={size}
               inputProps={{ 'aria-label': "Nombre d'éléments par page" }}
               onChange={(event) => {
                  setSize(Number(event.target.value));
                  setPage(1);
               }}
               sx={{ height: 34, fontSize: 13 }}>
               {PAGE_SIZES.map((value) => (
                  <MenuItem key={value} value={value}>
                     {value}
                  </MenuItem>
               ))}
            </Select>
         </Box>

         <MuiPagination
            count={pageCount}
            page={page}
            onChange={(_, value) => setPage(value)}
            color="primary"
            shape="rounded"
            size="small"
            showFirstButton
            showLastButton
            aria-label="Navigation entre les pages"
         />
      </Box>
   );
}
