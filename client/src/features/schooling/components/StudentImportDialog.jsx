import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Checkbox,
   Chip,
   FormControlLabel,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';
import { apiRequest } from '../../../api.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog.jsx';
import { ImportReport } from '../../../shared/components/ui/ImportReport.jsx';
import {
   IMPORT_FIELDS,
   IMPORT_TEMPLATE,
} from '../../../shared/constants/import.js';
import {
   detectImportMapping,
   downloadCsv,
   normalizeImportRecord,
   parseImportText,
} from '../../../shared/utils/import.js';

const compactImportButtonSx = {
   textTransform: 'none',
   minWidth: 0,
   minHeight: 30,
   height: 30,
   lineHeight: 1,
   px: 1.25,
   py: 0,
   fontSize: 13,
   whiteSpace: 'nowrap',
};

const initialOptions = {
   academicYear: '',
   program: '',
   className: '',
   createAccounts: true,
   updateExisting: true,
   defaultPassword: '',
};

function StudentImportDialog({
   open,
   onClose,
   token,
   years = [],
   programs = [],
   classes = [],
   onImported,
}) {
   const [fileName, setFileName] = useState('');
   const [headers, setHeaders] = useState([]);
   const [rows, setRows] = useState([]);
   const [mapping, setMapping] = useState({});
   const [options, setOptions] = useState(initialOptions);
   const [preview, setPreview] = useState(null);
   const [report, setReport] = useState(null);
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);
   const [previewing, setPreviewing] = useState(false);
   const [confirmOpen, setConfirmOpen] = useState(false);
   const previewRequestRef = useRef(0);

   const mappedRows = useMemo(
      () =>
         rows.map((row) => {
            const mapped = {};
            for (const [field, header] of Object.entries(mapping)) {
               if (header) mapped[field] = row[header];
            }
            return mapped;
         }),
      [rows, mapping]
   );

   const reset = () => {
      previewRequestRef.current += 1;
      setFileName('');
      setHeaders([]);
      setRows([]);
      setMapping({});
      setOptions(initialOptions);
      setPreview(null);
      setReport(null);
      setError('');
      setPreviewing(false);
      setConfirmOpen(false);
      onClose();
   };

   const handleFile = async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      previewRequestRef.current += 1;
      setError('');
      setPreview(null);
      setReport(null);
      try {
         const extension = file.name.split('.').pop()?.toLowerCase();
         const isExcel = ['xlsx', 'xls'].includes(extension);
         const workbook = isExcel
            ? XLSX.read(await file.arrayBuffer(), {
                 type: 'array',
                 cellDates: true,
              })
            : parseImportText(await file.arrayBuffer());
         const sheet = workbook.Sheets[workbook.SheetNames[0]];
         const rawRecords = XLSX.utils.sheet_to_json(sheet, {
            defval: '',
            raw: false,
         });
         const records = rawRecords.map(normalizeImportRecord);
         if (!records.length) throw new Error('La feuille est vide.');
         setHeaders(Object.keys(records[0]));
         setRows(records);
         setMapping(detectImportMapping(Object.keys(records[0])));
         setFileName(file.name);
      } catch (fileError) {
         setError(`Lecture du fichier impossible : ${fileError.message}`);
      }
      event.target.value = '';
   };

   const previewImport = useCallback(async () => {
      if (!rows.length) return;
      const requestId = previewRequestRef.current + 1;
      previewRequestRef.current = requestId;
      setPreviewing(true);
      setError('');
      setReport(null);
      try {
         const result = await apiRequest('/import/students', {
            token,
            method: 'POST',
            body: {
               rows: mappedRows,
               options: { ...options, dryRun: true },
            },
         });
         if (requestId === previewRequestRef.current) setPreview(result);
      } catch (requestError) {
         if (requestId === previewRequestRef.current) setError(requestError.message);
      } finally {
         if (requestId === previewRequestRef.current) setPreviewing(false);
      }
   }, [mappedRows, options, rows.length, token]);

   useEffect(() => {
      if (!rows.length) return undefined;
      const timer = setTimeout(previewImport, 350);
      return () => clearTimeout(timer);
   }, [previewImport, rows.length]);

   const executeImport = async () => {
      setBusy(true);
      setError('');
      try {
         const result = await apiRequest('/import/students', {
            token,
            method: 'POST',
            body: {
               rows: mappedRows,
               options: { ...options, dryRun: false },
            },
         });
         setReport(result);
         setPreview(null);
         setConfirmOpen(false);
         onImported?.(result);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const previewCounts = preview
      ? {
           create: preview.results.filter((item) => item.status === 'WOULD_CREATE').length,
           update: preview.results.filter((item) => item.status === 'WOULD_UPDATE').length,
           failed: preview.results.filter((item) => item.status === 'FAILED').length,
        }
      : null;

   if (!open) return null;

   return (
      <ModalDialog
         eyebrow="IMPORT EN LOT"
         title="Importer des élèves"
         onClose={reset}
         expandable>
         <div className="import-wizard">
            <Box className="import-step">
               <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                  1. Fichier source
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                  Excel (.xlsx, .xls), CSV ou TXT — la première feuille est utilisée.
               </Typography>
               <Box
                  className="import-file-row"
                  sx={{ display: 'flex', flexWrap: 'nowrap', alignItems: 'center', gap: 1.5, mt: 1.5 }}>
                  <Button
                     component="label"
                     size="small"
                     variant="outlined"
                     sx={compactImportButtonSx}>
                     Parcourir…
                     <input
                        hidden
                        type="file"
                        accept=".xlsx,.xls,.csv,.txt"
                        onChange={handleFile}
                     />
                  </Button>
                  <Button
                      size="small"
                      variant="outlined"
                      onClick={() =>
                         downloadCsv('modele-import-eleves.csv', IMPORT_TEMPLATE)
                      }
                      sx={compactImportButtonSx}>
                      Télécharger le modèle
                  </Button>
               </Box>
               {fileName && (
                  <Chip
                     className="import-file-name"
                     size="small"
                     label={`${fileName} — ${rows.length} ligne(s)`}
                     sx={{ mt: 1.5 }}
                  />
               )}
            </Box>

            {headers.length > 0 && (
               <>
                  <Box className="import-step">
                     <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                        2. Correspondance des colonnes
                     </Typography>
                     <Box
                        className="import-mapping-grid"
                        sx={{
                           display: 'grid',
                           gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                           gap: 1.5,
                        }}>
                        {IMPORT_FIELDS.map((field) => (
                           <TextField
                              key={field.key}
                              select
                              size="small"
                              fullWidth
                              label={field.label}
                              value={mapping[field.key] || ''}
                              onChange={(event) =>
                                 setMapping((current) => ({
                                    ...current,
                                    [field.key]: event.target.value,
                                 }))
                              }>
                              <MenuItem value="">— Non utilisé —</MenuItem>
                              {headers.map((header) => (
                                 <MenuItem key={header} value={header}>
                                    {header}
                                 </MenuItem>
                              ))}
                           </TextField>
                        ))}
                     </Box>
                  </Box>

                  <Box className="import-step">
                     <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                        3. Valeurs par défaut
                     </Typography>
                     <Box
                        className="import-options-grid"
                        sx={{
                           display: 'grid',
                           gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                           gap: 1.5,
                        }}>
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Année scolaire"
                           value={options.academicYear}
                           onChange={(event) =>
                              setOptions((current) => ({
                                 ...current,
                                 academicYear: event.target.value,
                              }))
                           }>
                           <MenuItem value="">— Selon la colonne —</MenuItem>
                           {years.map((year) => (
                              <MenuItem key={year._id} value={year._id}>
                                 {year.label}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Filière"
                           value={options.program}
                           onChange={(event) =>
                              setOptions((current) => ({
                                 ...current,
                                 program: event.target.value,
                              }))
                           }>
                           <MenuItem value="">— Selon la colonne —</MenuItem>
                           {programs.map((program) => (
                              <MenuItem key={program._id} value={program._id}>
                                 {program.name}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Classe"
                           value={options.className}
                           onChange={(event) =>
                              setOptions((current) => ({
                                 ...current,
                                 className: event.target.value,
                              }))
                           }>
                           <MenuItem value="">— Selon la colonne —</MenuItem>
                           {classes.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.name}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           size="small"
                           fullWidth
                           label="Mot de passe initial"
                           placeholder="Changer1234"
                           value={options.defaultPassword}
                           onChange={(event) =>
                              setOptions((current) => ({
                                 ...current,
                                 defaultPassword: event.target.value,
                              }))
                           }
                        />
                     </Box>
                     <Box
                        className="import-checks"
                        sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                        <FormControlLabel
                           control={
                              <Checkbox
                                 checked={options.createAccounts}
                                 onChange={(event) =>
                                    setOptions((current) => ({
                                       ...current,
                                       createAccounts: event.target.checked,
                                    }))
                                 }
                              />
                           }
                           label="Créer les comptes de connexion"
                        />
                        <FormControlLabel
                           control={
                              <Checkbox
                                 checked={options.updateExisting}
                                 onChange={(event) =>
                                    setOptions((current) => ({
                                       ...current,
                                       updateExisting: event.target.checked,
                                    }))
                                 }
                              />
                           }
                           label="Mettre à jour les élèves existants"
                        />
                     </Box>
                  </Box>

                  <Box
                     className="import-actions"
                     sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1 }}>
                     <Button
                        variant="outlined"
                        disabled={busy || previewing || !mappedRows.length}
                        onClick={previewImport}>
                        Actualiser la prévision
                     </Button>
                     <Button
                        variant="contained"
                        startIcon={<FileSpreadsheet size={17} />}
                        disabled={busy || previewing || !mappedRows.length}
                        onClick={() => setConfirmOpen(true)}>
                        Valider l’import de {mappedRows.length} élève(s)
                     </Button>
                  </Box>
                  <Typography sx={{ color: 'text.secondary', fontSize: 12, mt: 1 }}>
                     Aucune écriture en base tant que vous n’avez pas validé. La prévision
                     se met à jour automatiquement{previewing ? ' (calcul en cours…)' : ''}.
                  </Typography>
               </>
            )}

            {error && (
               <Alert severity="error" className="mb-4">
                  {error}
               </Alert>
            )}
            {preview && <ImportReport report={preview} title="Simulation" />}
            {report && (
               <ImportReport report={report} title="Résultat de l’import" />
            )}
            <ConfirmDialog
               open={confirmOpen}
               title="Valider l’import des élèves ?"
               description={
                  previewCounts
                     ? `${previewCounts.create} élève(s) à créer, ${previewCounts.update} à mettre à jour, ${previewCounts.failed} à rejeter. Les écritures en base seront appliquées immédiatement après validation.`
                     : 'Les écritures en base seront appliquées immédiatement après validation.'
               }
               severity="warning"
               confirmLabel="Valider et importer"
               busy={busy}
               onConfirm={executeImport}
               onClose={() => setConfirmOpen(false)}
            />
         </div>
      </ModalDialog>
   );
}

export { StudentImportDialog };
