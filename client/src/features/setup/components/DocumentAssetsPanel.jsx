import { useCallback, useEffect, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Checkbox,
   FormControlLabel,
   Typography,
} from '@mui/material';
import { ImagePlus, Trash2 } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import {
   normalizeDocumentAssets,
   readDocumentImage,
} from '../../../shared/utils/documentAssets.js';

const ASSET_FIELDS = [
   {
      key: 'cachet',
      label: 'Cachet officiel',
      description: 'Apposé sur les résultats générés, en impression et en XLSX.',
   },
   {
      key: 'signature',
      label: 'Signature autorisée',
      description: 'Ajoutée à côté du cachet sur les documents de résultats.',
   },
];

const previewStyle = {
   width: 72,
   height: 72,
   objectFit: 'contain',
   border: '1px solid #d6e3de',
   borderRadius: 8,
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
      } catch (assetError) {
         setError(assetError.message);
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
         setError(`Chargez une image pour ${missingImage.label.toLowerCase()} avant de l’activer.`);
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
         setNotice('Assets enregistrés. Les cases cochées s’appliquent désormais aux résultats.');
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
                  sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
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

         <Typography component="p" className="muted" sx={{ mb: 2 }}>
            Les images sont enregistrées sur le serveur. Une case cochée rend l’asset
            permanent sur les résultats (impression et export XLSX) ; une case décochée
            le retire, sans supprimer l’image enregistrée.
         </Typography>

         {!draft ? (
            <Typography component="p" className="muted">
               Chargement des assets…
            </Typography>
         ) : (
            <>
               <Box
                  sx={{
                     display: 'grid',
                     gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                     gap: 2,
                  }}>
                  {ASSET_FIELDS.map(({ key, label, description }) => (
                     <Box
                        key={key}
                        sx={{
                           border: '1px solid #d6e3de',
                           borderRadius: 2,
                           p: 2,
                           minWidth: 0,
                        }}>
                        <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                           {label}
                        </Typography>
                        <Typography component="p" className="muted" sx={{ fontSize: 12, mt: 0.5 }}>
                           {description}
                        </Typography>

                        <FormControlLabel
                           sx={{ mt: 1.5 }}
                           control={
                              <Checkbox
                                 size="small"
                                 checked={draft[key].isActive}
                                 onChange={(event) =>
                                    updateEntry(key, { isActive: event.target.checked })
                                 }
                              />
                           }
                           label="Toujours afficher sur les résultats"
                        />

                        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                           <Button
                              component="label"
                              variant="outlined"
                              size="small"
                              startIcon={<ImagePlus size={16} />}>
                              Choisir l’image
                              <input
                                 hidden
                                 type="file"
                                 accept="image/png,image/jpeg"
                                 onChange={(event) => handleFile(key, event)}
                              />
                           </Button>
                           <Button
                              size="small"
                              color="inherit"
                              startIcon={<Trash2 size={16} />}
                              disabled={!draft[key].dataUrl}
                              onClick={() => updateEntry(key, { dataUrl: '', isActive: false })}>
                              Retirer
                           </Button>
                        </Box>

                        {draft[key].dataUrl && (
                           <Box sx={{ mt: 1.5 }}>
                              <Box
                                 component="img"
                                 src={draft[key].dataUrl}
                                 alt={`Aperçu ${label.toLowerCase()}`}
                                 sx={previewStyle}
                              />
                           </Box>
                        )}
                     </Box>
                  ))}
               </Box>

               <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 2 }}>
                  <Button
                     variant="contained"
                     disabled={busy || !dirty}
                     onClick={save}>
                     Enregistrer les assets
                  </Button>
                  <Button
                     variant="outlined"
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
