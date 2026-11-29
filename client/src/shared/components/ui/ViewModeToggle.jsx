import { ToggleButton, ToggleButtonGroup, Tooltip } from '@mui/material';
import { LayoutGrid, List as ListIcon, Table2 } from 'lucide-react';

const GRID_LIST_OPTIONS = [
   { value: 'grid', label: 'Vue grille', Icon: LayoutGrid },
   { value: 'list', label: 'Vue liste', Icon: ListIcon },
];

/** Options partagées pour les écrans qui affichent un tableau de données. */
const TABLE_CARD_OPTIONS = [
   { value: 'table', label: 'Vue tableau', Icon: Table2 },
   { value: 'cards', label: 'Vue cartes', Icon: LayoutGrid },
];

/** Bascule d’affichage partagée (grille/liste par défaut, tableau/cartes en option). */
function ViewModeToggle({
   value,
   onChange,
   label = "Mode d'affichage",
   size = 'small',
   options = GRID_LIST_OPTIONS,
   className = '',
}) {
   return (
      <ToggleButtonGroup
         className={`view-mode-toggle ${className}`.trim()}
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
         {options.map(({ value: optionValue, label: optionLabel, Icon }) => (
            <ToggleButton
               key={optionValue}
               value={optionValue}
               aria-label={optionLabel}>
               <Tooltip title={optionLabel}>
                  <Icon size={16} />
               </Tooltip>
            </ToggleButton>
         ))}
      </ToggleButtonGroup>
   );
}

export { TABLE_CARD_OPTIONS, ViewModeToggle };
