import {
   Alert,
   Box,
   Button,
   Dialog,
   DialogActions,
   DialogContent,
   DialogTitle,
   Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useTheme } from '@mui/material/styles';
import {
   AlertTriangle,
   CheckCircle2,
   Info,
   LogOut,
} from 'lucide-react';

const SEVERITY_ALIASES = {
   danger: 'error',
   logout: 'error',
   warning: 'warning',
   info: 'info',
   success: 'success',
   error: 'error',
};

const SEVERITIES = {
   error: { palette: 'error', Icon: AlertTriangle },
   warning: { palette: 'warning', Icon: AlertTriangle },
   info: { palette: 'info', Icon: Info },
   success: { palette: 'success', Icon: CheckCircle2 },
};

/** Dialogue de confirmation partagé, coloré selon la sévérité de l’action. */
export function ConfirmDialog({
   open = false,
   title = 'Confirmer cette action ?',
   description,
   confirmLabel = 'Confirmer',
   cancelLabel = 'Annuler',
   severity = 'warning',
   tone,
   busy = false,
   error = '',
   onConfirm,
   onClose,
}) {
   const theme = useTheme();
   const requested = tone || severity;
   const resolved =
      SEVERITY_ALIASES[requested] ||
      (SEVERITIES[requested] ? requested : 'warning');
   const { palette: paletteKey, Icon } = SEVERITIES[resolved];
   const palette = theme.palette[paletteKey] || theme.palette.primary;

   return (
      <Dialog
         open={open}
         onClose={busy ? undefined : onClose}
         maxWidth="xs"
         fullWidth
         aria-labelledby="confirm-dialog-title"
         aria-describedby="confirm-dialog-description"
         PaperProps={{
            sx: {
               borderRadius: 3,
               background: 'linear-gradient(180deg, #fff, #f7fbf9)',
               boxShadow: '0 32px 80px -30px rgba(16,58,67,.6)',
               borderTop: `4px solid ${palette.main}`,
            },
         }}>
         <DialogTitle
            id="confirm-dialog-title"
            sx={{ px: 3, pt: 3, pb: 1.25, fontSize: 19, fontWeight: 800 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
               <Box
                  sx={{
                     width: 40,
                     height: 40,
                     flex: '0 0 auto',
                     display: 'grid',
                     placeItems: 'center',
                     borderRadius: '12px',
                     bgcolor: alpha(palette.main, 0.13),
                     color: palette.dark || palette.main,
                  }}>
                  {resolved === 'error' && requested === 'logout' ? (
                     <LogOut size={21} />
                  ) : (
                     <Icon size={21} />
                  )}
               </Box>
               <Box sx={{ minWidth: 0 }}>{title}</Box>
            </Box>
         </DialogTitle>
         <DialogContent sx={{ px: 3, pb: 1 }}>
            {error && (
               <Alert severity="error" role="alert" sx={{ mb: 2 }}>
                  {error}
               </Alert>
            )}
            {typeof description === 'string' ? (
               <Typography
                  id="confirm-dialog-description"
                  sx={{ color: 'text.secondary', fontSize: 14, lineHeight: 1.6 }}>
                  {description}
               </Typography>
            ) : (
               <Box id="confirm-dialog-description">{description}</Box>
            )}
         </DialogContent>
         <DialogActions sx={{ px: 3, pb: 2.5, pt: 1.5, gap: 1 }}>
            <Button
               onClick={onClose}
               disabled={busy}
               variant="outlined"
               color="inherit">
               {cancelLabel}
            </Button>
            <Button
               onClick={onConfirm}
               disabled={busy}
               variant="contained"
               color={resolved}
               autoFocus>
               {busy ? 'Traitement…' : confirmLabel}
            </Button>
         </DialogActions>
      </Dialog>
   );
}
