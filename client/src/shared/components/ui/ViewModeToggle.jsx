import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { LayoutGrid, List as ListIcon } from 'lucide-react';

/** Bascule Grille / Liste partagée par les annuaires. */
function ViewModeToggle({
   value,
   onChange,
   label = "Mode d'affichage",
   size = 'small',
}) {
   return (
      <ToggleButtonGroup
         exclusive
         size={size}
         value={value}
         aria-label={label}
         onChange={(_, next) => {
            if (next) onChange(next);
         }}
         sx={{
            p: 0.25,
            borderRadius: 2,
            bgcolor: '#eef5f2',
            '& .MuiToggleButton-root': {
               border: 0,
               borderRadius: '7px !important',
               color: '#5f736c',
               p: 0.6,
               '&.Mui-selected': {
                  bgcolor: '#fff',
                  color: '#15574f',
                  boxShadow: '0 2px 8px -4px rgba(16,58,67,.6)',
               },
            },
         }}>
         <ToggleButton value="grid" aria-label="Vue grille">
            <Tooltip title="Vue grille">
               <LayoutGrid size={16} />
            </Tooltip>
         </ToggleButton>
         <ToggleButton value="list" aria-label="Vue liste">
            <Tooltip title="Vue liste">
               <ListIcon size={16} />
            </Tooltip>
         </ToggleButton>
      </ToggleButtonGroup>
   );
}

export { ViewModeToggle };
