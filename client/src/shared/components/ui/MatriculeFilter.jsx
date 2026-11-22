import { Box, Chip, InputAdornment, TextField } from '@mui/material';
import { Search } from 'lucide-react';

function MatriculeFilter({ value, onChange, id, count, total }) {
   return (
      <Box className="matricule-filter-row" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
         <TextField
            id={id}
            size="small"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            label="Filtrer par matricule"
            placeholder="Ex. ETU-2026-001"
            sx={{ minWidth: 260 }}
            InputProps={{
               startAdornment: (
                  <InputAdornment position="start">
                     <Search size={16} />
                  </InputAdornment>
               ),
            }}
         />
         {Number.isFinite(count) && Number.isFinite(total) && (
            <Chip
               label={`${count} / ${total}`}
               size="small"
               sx={{ bgcolor: '#e7f4ef', color: '#15574f', fontWeight: 700 }}
            />
         )}
      </Box>
   );
}

export { MatriculeFilter };
