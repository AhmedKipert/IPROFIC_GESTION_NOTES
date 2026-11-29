import { useEffect, useRef, useState } from 'react';
import {
   Alert,
   Box,
   Dialog,
   DialogContent,
   DialogTitle,
   IconButton,
   Typography,
} from '@mui/material';
import { Maximize2, Minimize2, X } from 'lucide-react';

function ModalDialog({ eyebrow, title, onClose, children, expandable = false, maxWidth = 'md' }) {
   const contentRef = useRef(null);
   const [validationError, setValidationError] = useState('');
   const [fullScreen, setFullScreen] = useState(false);

   const handleInvalid = (event) => {
      event.preventDefault();
      const field = event.target;
      const label = field.labels?.[0]?.innerText?.trim().replace(/\s+/g, ' ');
      let message = 'Vérifiez la valeur saisie.';
      if (field.validity.valueMissing) message = 'Ce champ est obligatoire.';
      else if (field.validity.typeMismatch) message = 'Le format saisi n’est pas valide.';
      else if (field.validity.patternMismatch) message = 'Le format demandé n’est pas respecté.';
      else if (field.validity.rangeUnderflow) message = `La valeur minimale est ${field.min}.`;
      else if (field.validity.rangeOverflow) message = `La valeur maximale est ${field.max}.`;
      else if (field.validity.stepMismatch) message = 'La valeur ne respecte pas le pas demandé.';
      else if (field.validity.tooShort) message = `Saisissez au moins ${field.minLength} caractères.`;
      else if (field.validity.tooLong) message = `Saisissez au maximum ${field.maxLength} caractères.`;
      setValidationError(`${label ? `${label} : ` : ''}${message}`);
      contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      requestAnimationFrame(() => field.focus());
   };

   const clearValidationError = () => setValidationError('');

   useEffect(() => {
      const content = contentRef.current;
      if (!content) return undefined;
      const observer = new MutationObserver(() => {
         content
            .querySelector('.alert-error, .MuiAlert-root')
            ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      observer.observe(content, { childList: true, subtree: true });
      return () => observer.disconnect();
   }, []);

   return (
      <Dialog
         open
         onClose={onClose}
         fullScreen={fullScreen}
         maxWidth={fullScreen ? undefined : maxWidth}
         fullWidth={!fullScreen}
         aria-labelledby="modal-title"
         PaperProps={{
            sx: {
               borderRadius: fullScreen ? 0 : 3,
               background: 'linear-gradient(180deg, #fff, #f7fbf9)',
               boxShadow: '0 32px 80px -30px rgba(16,58,67,.6)',
            },
         }}>
         <DialogTitle id="modal-title" component="h2" sx={{ p: 0 }}>
            <Box
               sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 2,
                  px: 3,
                  py: 2.25,
                  borderBottom: '1px solid rgba(21,87,79,.1)',
               }}>
               <Box>
                  {eyebrow && (
                     <Typography
                        component="span"
                        sx={{
                           display: 'block',
                           color: 'primary.main',
                           fontSize: 11,
                           fontWeight: 800,
                           letterSpacing: '.12em',
                           textTransform: 'uppercase',
                        }}>
                        {eyebrow}
                     </Typography>
                  )}
                  <Typography component="span" sx={{ fontSize: 20, fontWeight: 800 }}>
                     {title}
                  </Typography>
               </Box>
               <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  {expandable && (
                     <IconButton
                        aria-label={fullScreen ? 'Réduire' : 'Plein écran'}
                        title={fullScreen ? 'Réduire' : 'Plein écran'}
                        onClick={() => setFullScreen((current) => !current)}
                        size="small">
                        {fullScreen ? (
                           <Minimize2 size={19} strokeWidth={2} />
                        ) : (
                           <Maximize2 size={19} strokeWidth={2} />
                        )}
                     </IconButton>
                  )}
                  <IconButton aria-label="Fermer" onClick={onClose} size="small">
                     <X size={19} strokeWidth={2} />
                  </IconButton>
               </Box>
            </Box>
         </DialogTitle>
         <DialogContent
            ref={contentRef}
            dividers
            onInvalidCapture={handleInvalid}
            onInputCapture={clearValidationError}
            onChangeCapture={clearValidationError}
            sx={{ px: 3, py: 2.5, ...(fullScreen ? { flex: 1, overflowY: 'auto' } : {}) }}>
            {validationError && (
               <Alert severity="error" role="alert" aria-live="assertive" sx={{ mb: 2 }}>
                  {validationError}
               </Alert>
            )}
            {children}
         </DialogContent>
      </Dialog>
   );
}

export { ModalDialog };
