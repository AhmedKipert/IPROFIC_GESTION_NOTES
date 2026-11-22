import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

function ModalDialog({ eyebrow, title, onClose, children }) {
   const dialogRef = useRef(null);
   const onCloseRef = useRef(onClose);
   const [validationError, setValidationError] = useState('');

   const handleInvalid = (event) => {
      event.preventDefault();
      const field = event.target;
      const label = field.labels?.[0]?.innerText?.trim().replace(/\s+/g, ' ');
      let message = 'Vérifiez la valeur saisie.';
      if (field.validity.valueMissing) message = 'Ce champ est obligatoire.';
      else if (field.validity.typeMismatch)
         message = 'Le format saisi n’est pas valide.';
      else if (field.validity.patternMismatch)
         message = 'Le format demandé n’est pas respecté.';
      else if (field.validity.rangeUnderflow)
         message = `La valeur minimale est ${field.min}.`;
      else if (field.validity.rangeOverflow)
         message = `La valeur maximale est ${field.max}.`;
      else if (field.validity.stepMismatch)
         message = 'La valeur ne respecte pas le pas demandé.';
      else if (field.validity.tooShort)
         message = `Saisissez au moins ${field.minLength} caractères.`;
      else if (field.validity.tooLong)
         message = `Saisissez au maximum ${field.maxLength} caractères.`;
      setValidationError(`${label ? `${label} : ` : ''}${message}`);
      dialogRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      requestAnimationFrame(() => field.focus());
   };

   useEffect(() => {
      onCloseRef.current = onClose;
   }, [onClose]);

   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return undefined;
      const observer = new MutationObserver(() => {
         dialog
            .querySelector('.alert-error')
            ?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      observer.observe(dialog, { childList: true, subtree: true });
      return () => observer.disconnect();
   }, []);

   useEffect(() => {
      const handleKeyDown = (event) => {
         if (event.key === 'Escape') {
            event.preventDefault();
            onCloseRef.current();
            return;
         }
         if (event.key !== 'Tab' || !dialogRef.current) return;
         const focusable = dialogRef.current.querySelectorAll(
            'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
         );
         if (!focusable.length) {
            event.preventDefault();
            dialogRef.current.focus();
            return;
         }
         const first = focusable[0];
         const last = focusable[focusable.length - 1];
         if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
         } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
         }
      };
      const previousFocus = document.activeElement;
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      requestAnimationFrame(() => {
         const firstFocusable = dialogRef.current?.querySelector(
            'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
         );
         (firstFocusable || dialogRef.current)?.focus();
      });
      return () => {
         document.body.style.overflow = previousOverflow;
         window.removeEventListener('keydown', handleKeyDown);
         if (previousFocus instanceof HTMLElement) previousFocus.focus();
      };
   }, []);

   return (
      <div
         className="modal-backdrop"
         onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
         }}>
         <section
            className="modal-dialog"
            ref={dialogRef}
            tabIndex="-1"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            onInvalidCapture={handleInvalid}
            onInputCapture={() => setValidationError('')}
            onChangeCapture={() => setValidationError('')}>
            <header className="modal-heading">
               <div>
                  <p className="eyebrow">{eyebrow}</p>
                  <h2 id="modal-title">{title}</h2>
               </div>
               <button
                  className="modal-close"
                  type="button"
                  aria-label="Fermer"
                  onClick={onClose}>
                  <X size={19} strokeWidth={2} />
               </button>
            </header>
            {validationError && (
               <p
                  className="alert alert-error modal-validation-error"
                  role="alert"
                  aria-live="assertive">
                  {validationError}
               </p>
            )}
            {children}
         </section>
      </div>
   );
}

export { ModalDialog };
