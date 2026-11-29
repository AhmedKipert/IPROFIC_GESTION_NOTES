import { useCallback, useEffect, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Checkbox,
   FormControlLabel,
   Typography,
} from '@mui/material';
import { Trash2 } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import {
   normalizeDocumentAssets,
   readDocumentImage,
} from '../../../shared/utils/documentAssets.js';

const ASSET_FIELDS = [
   { key: 'cachet', label: 'Cachet officiel' },
   { key: 'signature', label: 'Signature autorisée' },
];

const previewStyle = {
   width: 44,
   height: 44,
   flexShrink: 0,
   objectFit: 'contain',
   border: '1px solid #d6e3de',
   borderRadius: '3px',
   background: '#fff',
};

function DocumentAssetsPanel({ token }) {
   const [saved, setSaved] = useState(null);
   const [draft, setDraft] = useState(null);
   const [busy, setBusy] = useState(false);
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');

   const load = useCallback(async () => {
      setBusy(true);
      setError('');
      try {
         const data = await apiRequest('/document-assets', { token });
         const normalized = normalizeDocumentAssets(data);
         setSaved(normalized);
         setDraft(normalized);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   }, [token]);

   useEffect(() => {
      load();
   }, [load]);

   const updateEntry = (key, patch) => {
      setDraft((current) => ({
         ...current,
         [key]: { ...current[key], ...patch },
      }));
      setNotice('');
   };

   const handleFile = async (key, event) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      setError('');
      try {
         const dataUrl = await readDocumentImage(file);
         updateEntry(key, { dataUrl, isActive: true });
      } catch (fileError) {
         setError(fileError.message);
      }
   };

   const dirty = Boolean(
      saved &&
         draft &&
         ASSET_FIELDS.some(
            ({ key }) =>
               draft[key].dataUrl !== saved[key].dataUrl ||
               draft[key].isActive !== saved[key].isActive
         )
   );

   const save = async () => {
      if (!draft) return;
      const missingImage = ASSET_FIELDS.find(
         ({ key }) => draft[key].isActive && !draft[key].dataUrl
      );
      if (missingImage) {
         setError(
            `Chargez une image pour ${missingImage.label.toLowerCase()} avant de l’activer.`
         );
         return;
      }

      setBusy(true);
      setError('');
      setNotice('');
      try {
         const data = await apiRequest('/document-assets', {
            token,
            method: 'PUT',
            body: {
               cachet: {
                  dataUrl: draft.cachet.dataUrl,
                  isActive: draft.cachet.isActive,
               },
               signature: {
                  dataUrl: draft.signature.dataUrl,
                  isActive: draft.signature.isActive,
               },
            },
         });
         const normalized = normalizeDocumentAssets(data);
         setSaved(normalized);
         setDraft(normalized);
         setNotice(
            'Cachet et signature enregistrés. Les cases cochées s’appliquent désormais aux résultats.'
         );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   return (
      <div className="panel">
         <Box className="panel-heading">
            <Box>
               <Typography
                  component="p"
                  sx={{
                     color: 'primary.main',
                     fontSize: 11,
                     fontWeight: 800,
                     letterSpacing: '.12em',
                  }}>
                  DOCUMENTS
               </Typography>
               <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                  Cachet et signature des résultats
               </Typography>
            </Box>
         </Box>

         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         {notice && (
            <Alert severity="success" className="mb-4">
               {notice}
            </Alert>
         )}

         <Typography component="p" className="muted" sx={{ mb: 1.5, fontSize: 13 }}>
            Les images sont enregistrées sur le serveur. Cochez le cachet et/ou la
            signature pour les afficher sur les résultats (impression et XLSX) ;
            décochez pour les masquer sans supprimer l’image.
         </Typography>

         {!draft ? (
            <Typography component="p" className="muted">
               Chargement du cachet et de la signature…
            </Typography>
         ) : (
            <>
               <Box
                  sx={{
                     border: '1px solid #d6e3de',
                     borderRadius: '3px',
                     px: 1.25,
                     py: 0.5,
                  }}>
                  {ASSET_FIELDS.map(({ key, label }, index) => (
                     <Box
                        key={key}
                        sx={{
                           display: 'flex',
                           alignItems: 'center',
                           flexWrap: 'wrap',
                           gap: 0.5,
                           py: 0.5,
                           borderTop: index ? '1px solid #edf2f0' : 0,
                           }}>
                        <FormControlLabel
                           sx={{ ml: 0, mr: 0, gap: 0.25, minWidth: 0 }}
                           control={
                              <Checkbox
                                 size="small"
                                 disabled={busy}
                                 checked={draft[key].isActive}
                                 inputProps={{
                                    'aria-label': `Afficher ${label.toLowerCase()} sur les résultats`,
                                 }}
                                 onChange={(event) =>
                                    updateEntry(key, {
                                       isActive: event.target.checked,
                                    })
                                 }
                              />
                           }
                           label={
                              <Typography
                                 component="span"
                                 sx={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap' }}>
                                 {label}
                              </Typography>
                           }
                        />

                        {draft[key].dataUrl ? (
                           <Box
                              component="img"
                              src={draft[key].dataUrl}
                              alt={`Aperçu ${label.toLowerCase()}`}
                              sx={previewStyle}
                           />
                        ) : (
                           <Box
                              sx={{
                                 ...previewStyle,
                                 display: 'grid',
                                 placeItems: 'center',
                                 color: '#9bb0a9',
                                 fontSize: 11,
                              }}>
                              —
                           </Box>
                        )}

                        <Button
                           component="label"
                           size="small"
                           variant="outlined"
                           disabled={busy}
                           sx={{
                              ml: 'auto',
                              minWidth: 0,
                              px: 1,
                              py: 0.25,
                              borderRadius: '3px',
                              fontSize: 12,
                           }}>
                           Choisir
                           <input
                              hidden
                              type="file"
                              accept="image/png,image/jpeg"
                              onChange={(event) => handleFile(key, event)}
                           />
                        </Button>
                        <Button
                           size="small"
                           variant="text"
                           color="inherit"
                           disabled={busy || !draft[key].dataUrl}
                           aria-label={`Retirer ${label.toLowerCase()}`}
                           onClick={() =>
                              updateEntry(key, { dataUrl: '', isActive: false })
                           }
                           sx={{ minWidth: 0, px: 0.75, py: 0.25 }}>
                           <Trash2 size={15} />
                        </Button>
                     </Box>
                  ))}
               </Box>

               <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1.5 }}>
                  <Button
                     variant="contained"
                     size="small"
                     disabled={busy || !dirty}
                     onClick={save}>
                     Enregistrer le cachet et la signature
                  </Button>
                  <Button
                     variant="outlined"
                     size="small"
                     color="inherit"
                     disabled={busy || !dirty}
                     onClick={() => {
                        setDraft(saved);
                        setError('');
                        setNotice('');
                     }}>
                     Annuler les modifications
                  </Button>
               </Box>
            </>
         )}
      </div>
   );
}

export { DocumentAssetsPanel };
