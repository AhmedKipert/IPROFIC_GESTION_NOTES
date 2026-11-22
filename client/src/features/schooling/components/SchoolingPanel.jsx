import { useCallback, useEffect, useMemo, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Checkbox,
   Chip,
   FormControlLabel,
   InputAdornment,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import {
   Check,
   FileSpreadsheet,
   RefreshCw,
   RotateCcw,
   Trash2,
   UserPlus,
   X,
} from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import * as XLSX from 'xlsx';
import { IMPORT_FIELDS } from '../../../shared/constants/import.js';
import { IMPORT_TEMPLATE } from '../../../shared/constants/import.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { ImportReport } from '../../../shared/components/ui/ImportReport.jsx';
import { formatEnrollmentStatus } from '../../../shared/utils/format.js';
import { formatAcademicYearStatus } from '../../../shared/utils/format.js';
import { detectImportMapping } from '../../../shared/utils/import.js';
import { downloadCsv } from '../../../shared/utils/import.js';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

/** Champs partagés entre la création d'inscription et la correction après rejet. */
function EnrollmentFields({
   form,
   onChange,
   students,
   years,
   programs,
   classes,
   matricule,
   matriculeId,
   onMatriculeChange,
}) {
   const update = (patch) => onChange({ ...form, ...patch });

   return (
      <>
         <MatriculeFilter
            id={matriculeId}
            value={matricule}
            onChange={onMatriculeChange}
         />
         <TextField
            select
            required
            size="small"
            fullWidth
            label="Élève"
            value={form.student}
            onChange={(event) => update({ student: event.target.value })}>
            <MenuItem value="">Choisir un élève</MenuItem>
            {students.map((student) => (
               <MenuItem key={student._id} value={student._id}>
                  {student.matricule} · {student.firstName} {student.lastName}
               </MenuItem>
            ))}
         </TextField>
         <TextField
            select
            required
            size="small"
            fullWidth
            label="Année scolaire"
            value={form.academicYear}
            onChange={(event) =>
               update({ academicYear: event.target.value, class: '' })
            }>
            <MenuItem value="">Choisir une année</MenuItem>
            {years
               .filter((year) => year.status !== 'CLOSED')
               .map((year) => (
                  <MenuItem key={year._id} value={year._id}>
                     {year.label} · {formatAcademicYearStatus(year.status)}
                  </MenuItem>
               ))}
         </TextField>
         <TextField
            select
            required
            size="small"
            fullWidth
            label="Programme"
            value={form.program}
            onChange={(event) =>
               update({ program: event.target.value, class: '' })
            }>
            <MenuItem value="">Choisir un programme</MenuItem>
            {programs.map((program) => (
               <MenuItem key={program._id} value={program._id}>
                  {program.name}
               </MenuItem>
            ))}
         </TextField>
         <TextField
            select
            required
            size="small"
            fullWidth
            label="Classe"
            value={form.class}
            onChange={(event) => update({ class: event.target.value })}>
            <MenuItem value="">Choisir une classe</MenuItem>
            {classes.map((schoolClass) => (
               <MenuItem key={schoolClass._id} value={schoolClass._id}>
                  {schoolClass.name} · {schoolClass.level}
               </MenuItem>
            ))}
         </TextField>
         <TextField
            size="small"
            fullWidth
            label="Date d’inscription"
            type="date"
            value={form.administrativeInfo.registrationDate}
            onChange={(event) =>
               update({
                  administrativeInfo: {
                     ...form.administrativeInfo,
                     registrationDate: event.target.value,
                  },
               })
            }
            InputLabelProps={{ shrink: true }}
         />
         <TextField
            size="small"
            fullWidth
            label="Numéro d’inscription"
            value={form.administrativeInfo.registrationNumber}
            onChange={(event) =>
               update({
                  administrativeInfo: {
                     ...form.administrativeInfo,
                     registrationNumber: event.target.value,
                  },
               })
            }
         />
         <TextField
            size="small"
            fullWidth
            multiline
            minRows={2}
            label="Observation administrative"
            value={form.administrativeInfo.observation}
            onChange={(event) =>
               update({
                  administrativeInfo: {
                     ...form.administrativeInfo,
                     observation: event.target.value,
                  },
               })
            }
            sx={{ gridColumn: { sm: '1 / -1' } }}
         />
      </>
   );
}

function SchoolingPanel({ token, role }) {
   const [students, setStudents] = useState([]);
   const [years, setYears] = useState([]);
   const [programs, setPrograms] = useState([]);
   const [classes, setClasses] = useState([]);
   const [enrollments, setEnrollments] = useState([]);
   const [studentSearch, setStudentSearch] = useState('');
   const [studentOptionSearch, setStudentOptionSearch] = useState('');
   const [enrollmentMatricule, setEnrollmentMatricule] = useState('');
   const [recordView, setRecordView] = useState('enrollments');
   const [activeCreation, setActiveCreation] = useState('');
   const [enrollmentFilters, setEnrollmentFilters] = useState({
      academicYear: '',
      program: '',
      status: '',
   });
   const [studentForm, setStudentForm] = useState({
      matricule: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      placeOfBirth: '',
      gender: '',
      email: '',
      phone: '',
      photo: '',
   });
   const [enrollmentForm, setEnrollmentForm] = useState({
      student: '',
      academicYear: '',
      program: '',
      class: '',
      administrativeInfo: {
         registrationDate: '',
         registrationNumber: '',
         observation: '',
      },
   });
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [busy, setBusy] = useState(false);
   const [correctionTarget, setCorrectionTarget] = useState(null);
   const [reviewTarget, setReviewTarget] = useState(null);
   const [deleteStudentTarget, setDeleteStudentTarget] = useState(null);
   const [deleteStudentBusy, setDeleteStudentBusy] = useState(false);
   const [rejectionReason, setRejectionReason] = useState('');
   const [importOpen, setImportOpen] = useState(false);
   const [importFileName, setImportFileName] = useState('');
   const [importHeaders, setImportHeaders] = useState([]);
   const [importRows, setImportRows] = useState([]);
   const [importMapping, setImportMapping] = useState({});
   const [importOptions, setImportOptions] = useState({
      academicYear: '',
      program: '',
      className: '',
      createAccounts: true,
      updateExisting: true,
      enrollmentStatus: 'PENDING',
      defaultPassword: '',
   });
   const [importPreview, setImportPreview] = useState(null);
   const [importReport, setImportReport] = useState(null);
   const [importError, setImportError] = useState('');
   const [importBusy, setImportBusy] = useState(false);

   const refresh = useCallback(async () => {
      const [studentData, yearData, programData, classData, enrollmentData] =
         await Promise.all([
            apiRequest('/students', { token }),
            apiRequest('/academic-years', { token }),
            apiRequest('/programs', { token }),
            apiRequest('/classes', { token }),
            apiRequest('/enrollments', { token }),
         ]);
      setStudents(studentData);
      setYears(yearData);
      setPrograms(programData);
      setClasses(classData);
      setEnrollments(enrollmentData);
   }, [token]);

   useEffect(() => {
      refresh().catch((requestError) => setError(requestError.message));
   }, [refresh]);

   const createStudent = async (event) => {
      event.preventDefault();
      setError('');
      setNotice('');
      setBusy(true);
      try {
         await apiRequest('/students', {
            token,
            method: 'POST',
            body: studentForm,
         });
         setStudentForm({
            matricule: '',
            firstName: '',
            lastName: '',
            dateOfBirth: '',
            placeOfBirth: '',
            gender: '',
            email: '',
            phone: '',
            photo: '',
         });
         setNotice(
            'Élève enregistré. Vous pouvez maintenant créer son inscription.'
         );
         setRecordView('students');
         await refresh();
         setActiveCreation('');
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const createEnrollment = async (event) => {
      event.preventDefault();
      setError('');
      setNotice('');
      setBusy(true);
      try {
         await apiRequest('/enrollments', {
            token,
            method: 'POST',
            body: enrollmentForm,
         });
         setNotice('Inscription créée et envoyée pour validation.');
         setRecordView('enrollments');
         setEnrollmentForm({ ...enrollmentForm, student: '' });
         setStudentOptionSearch('');
         await refresh();
         setActiveCreation('');
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const mappedImportRows = useMemo(
      () =>
         importRows.map((row) => {
            const mapped = {};
            for (const [field, header] of Object.entries(importMapping)) {
               if (header) mapped[field] = row[header];
            }
            return mapped;
         }),
      [importRows, importMapping]
   );

   const resetImport = () => {
      setImportOpen(false);
      setImportFileName('');
      setImportHeaders([]);
      setImportRows([]);
      setImportMapping({});
      setImportPreview(null);
      setImportReport(null);
      setImportError('');
   };

   const handleImportFile = async (event) => {
      const file = event.target.files?.[0];
      if (!file) return;
      setImportError('');
      setImportPreview(null);
      setImportReport(null);
      try {
         const workbook = XLSX.read(await file.arrayBuffer(), {
            type: 'array',
            cellDates: true,
         });
         const sheet = workbook.Sheets[workbook.SheetNames[0]];
         const records = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
         if (!records.length) throw new Error('La feuille est vide.');
         const headers = Object.keys(records[0]);
         setImportHeaders(headers);
         setImportRows(records);
         setImportMapping(detectImportMapping(headers));
         setImportFileName(file.name);
      } catch (fileError) {
         setImportError(`Lecture du fichier impossible : ${fileError.message}`);
      }
      event.target.value = '';
   };

   const buildImportPayload = (dryRun) => ({
      rows: mappedImportRows,
      options: {
         ...importOptions,
         enrollmentStatus:
            role === 'ADMIN' ? importOptions.enrollmentStatus : 'PENDING',
         dryRun,
      },
   });

   const previewImport = async () => {
      setImportBusy(true);
      setImportError('');
      setImportReport(null);
      try {
         setImportPreview(
            await apiRequest('/import/students', {
               token,
               method: 'POST',
               body: buildImportPayload(true),
            })
         );
      } catch (requestError) {
         setImportError(requestError.message);
      } finally {
         setImportBusy(false);
      }
   };

   const runImport = async () => {
      setImportBusy(true);
      setImportError('');
      try {
         const report = await apiRequest('/import/students', {
            token,
            method: 'POST',
            body: buildImportPayload(false),
         });
         setImportReport(report);
         setImportPreview(null);
         setNotice(
            `Import terminé : ${report.created} créé(s), ${report.updated} mis à jour, ${report.failed} en échec.`
         );
         await refresh();
      } catch (requestError) {
         setImportError(requestError.message);
      } finally {
         setImportBusy(false);
      }
   };

   const deleteStudent = async () => {
      if (!deleteStudentTarget) return;
      setError('');
      setDeleteStudentBusy(true);
      try {
         const removed = await apiRequest(
            `/students/${deleteStudentTarget._id}`,
            { token, method: 'DELETE' }
         );
         const details = [
            `${removed.enrollmentCount} inscription(s)`,
            `${removed.gradeCount} note(s)`,
            ...(removed.linkedAccountRemoved ? ['compte eleve'] : []),
         ];
         setNotice(
            `Dossier ${deleteStudentTarget.matricule} supprime avec ses donnees : ${details.join(', ')}.`
         );
         setDeleteStudentTarget(null);
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setDeleteStudentBusy(false);
      }
   };

   const reviewEnrollment = async (enrollment, decision, reason = '') => {
      if (decision === 'REJECTED' && !reason.trim()) {
         setReviewTarget(enrollment);
         setRejectionReason('');
         return;
      }
      setError('');
      try {
         await apiRequest(`/enrollments/${enrollment._id}/review`, {
            token,
            method: 'PATCH',
            body: { decision, rejectionReason: reason },
         });
         setNotice(
            decision === 'APPROVED'
               ? 'Inscription approuvée.'
               : 'Inscription rejetée avec son motif.'
         );
         setReviewTarget(null);
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      }
   };

   const startCorrection = (enrollment) => {
      setCorrectionTarget(enrollment);
      setStudentOptionSearch('');
      setEnrollmentForm({
         student: enrollment.student?._id || '',
         academicYear: enrollment.academicYear?._id || '',
         program: enrollment.program?._id || '',
         class: enrollment.class?._id || '',
         administrativeInfo: {
            registrationDate: enrollment.administrativeInfo?.registrationDate
               ? new Date(enrollment.administrativeInfo.registrationDate)
                    .toISOString()
                    .slice(0, 10)
               : '',
            registrationNumber:
               enrollment.administrativeInfo?.registrationNumber || '',
            observation: enrollment.administrativeInfo?.observation || '',
         },
      });
   };

   const resubmitEnrollment = async (event) => {
      event.preventDefault();
      if (!correctionTarget) return;
      setError('');
      try {
         await apiRequest(`/enrollments/${correctionTarget._id}/resubmit`, {
            token,
            method: 'PATCH',
            body: enrollmentForm,
         });
         setNotice('Inscription renvoyée pour validation.');
         setCorrectionTarget(null);
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      }
   };

   const availablePrograms = programs.filter((program) => program.isActive);
   const availableClasses = classes.filter(
      (schoolClass) =>
         schoolClass.isActive &&
         (!enrollmentForm.academicYear ||
            schoolClass.academicYear?._id === enrollmentForm.academicYear) &&
         (!enrollmentForm.program ||
            schoolClass.program?._id === enrollmentForm.program)
   );
   const filteredEnrollments = enrollments.filter(
      (enrollment) =>
         (!enrollmentFilters.academicYear ||
            enrollment.academicYear?._id === enrollmentFilters.academicYear) &&
         (!enrollmentFilters.program ||
            enrollment.program?._id === enrollmentFilters.program) &&
         (!enrollmentFilters.status ||
            enrollment.status === enrollmentFilters.status) &&
         (!enrollmentMatricule.trim() ||
            enrollment.student?.matricule
               ?.toLocaleUpperCase('fr')
               .includes(enrollmentMatricule.trim().toLocaleUpperCase('fr')))
   );
   const normalizedStudentSearch = studentSearch.trim().toLocaleUpperCase('fr');
   const filteredStudents = students.filter(
      (student) =>
         !normalizedStudentSearch ||
         student.matricule
            ?.toLocaleUpperCase('fr')
            .includes(normalizedStudentSearch)
   );
   const normalizedStudentOptionSearch = studentOptionSearch
      .trim()
      .toLocaleUpperCase('fr');
   const matchingStudentOptions = students.filter(
      (student) =>
         student._id === enrollmentForm.student ||
         !normalizedStudentOptionSearch ||
         student.matricule
            ?.toLocaleUpperCase('fr')
            .includes(normalizedStudentOptionSearch)
   );

   const studentsPagination = usePagination(filteredStudents, {
      pageSize: 20,
      resetKey: normalizedStudentSearch,
   });

   const enrollmentsPagination = usePagination(filteredEnrollments, {
      pageSize: 20,
      resetKey: JSON.stringify(enrollmentFilters),
   });

   return (
      <Box component="section" className="schooling-workspace">
         {error &&
            !activeCreation &&
            !correctionTarget &&
            !reviewTarget &&
            !deleteStudentTarget && (
               <Alert severity="error" className="mb-4">
                  {error}
               </Alert>
            )}
         {notice && (
            <Alert severity="success" className="mb-4">
               {notice}
            </Alert>
         )}
         {(role === 'DIRECTEUR_SCOLARITE' || role === 'ADMIN') && (
            <Box className="panel action-launcher">
               <Box>
                  <Typography component="p" sx={eyebrowSx}>
                     SCOLARITÉ
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                     {role === 'ADMIN' ? 'Imports en lot' : 'Créer un dossier'}
                  </Typography>
               </Box>
               <Box className="launcher-actions">
                  {role === 'DIRECTEUR_SCOLARITE' && (
                     <>
                        <Button
                           variant="outlined"
                           startIcon={<UserPlus size={17} />}
                           onClick={() => {
                              setError('');
                              setActiveCreation('student');
                           }}>
                           Nouvel élève
                        </Button>
                        <Button
                           variant="contained"
                           onClick={() => {
                              setError('');
                              setStudentOptionSearch('');
                              setActiveCreation('enrollment');
                           }}>
                           Nouvelle inscription
                        </Button>
                     </>
                  )}
                  <Button
                     variant={role === 'ADMIN' ? 'contained' : 'outlined'}
                     startIcon={<FileSpreadsheet size={17} />}
                     onClick={() => {
                        setError('');
                        setImportError('');
                        setImportOpen(true);
                     }}>
                     Importer un fichier Excel
                  </Button>
               </Box>
            </Box>
         )}
         {role === 'DIRECTEUR_SCOLARITE' && activeCreation && (
            <ModalDialog
               eyebrow="GESTION DE LA SCOLARITÉ"
               title={
                  activeCreation === 'student'
                     ? 'Enregistrer un élève'
                     : 'Créer une inscription'
               }
               onClose={() => setActiveCreation('')}>
               {error && (
                  <Alert severity="error" className="mb-4">
                     {error}
                  </Alert>
               )}
               <Box className="content-grid">
                  {activeCreation === 'student' && (
                     <Box className="panel">
                        <Box className="panel-heading">
                           <Box>
                              <Typography component="p" sx={eyebrowSx}>
                                 SCOLARITÉ
                              </Typography>
                              <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                                 Enregistrer un élève
                              </Typography>
                           </Box>
                        </Box>
                        <Box
                           component="form"
                           onSubmit={createStudent}
                           sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                           <TextField
                              required
                              size="small"
                              label="Matricule"
                              value={studentForm.matricule}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    matricule: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              required
                              size="small"
                              label="Prénom"
                              value={studentForm.firstName}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    firstName: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              required
                              size="small"
                              label="Nom"
                              value={studentForm.lastName}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    lastName: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              size="small"
                              label="Date de naissance"
                              type="date"
                              value={studentForm.dateOfBirth}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    dateOfBirth: event.target.value,
                                 })
                              }
                              InputLabelProps={{ shrink: true }}
                           />
                           <TextField
                              size="small"
                              label="Lieu de naissance"
                              value={studentForm.placeOfBirth}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    placeOfBirth: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              select
                              size="small"
                              label="Sexe"
                              value={studentForm.gender}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    gender: event.target.value,
                                 })
                              }>
                              <MenuItem value="">Non précisé</MenuItem>
                              <MenuItem value="F">Féminin</MenuItem>
                              <MenuItem value="M">Masculin</MenuItem>
                              <MenuItem value="OTHER">Autre</MenuItem>
                           </TextField>
                           <TextField
                              required
                              size="small"
                              type="email"
                              label="Email"
                              value={studentForm.email}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    email: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              size="small"
                              label="Téléphone"
                              value={studentForm.phone}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    phone: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              size="small"
                              type="url"
                              label="Photo (URL)"
                              value={studentForm.photo}
                              onChange={(event) =>
                                 setStudentForm({
                                    ...studentForm,
                                    photo: event.target.value,
                                 })
                              }
                              sx={{ gridColumn: { sm: '1 / -1' } }}
                           />
                           <Button
                              type="submit"
                              variant="contained"
                              disabled={busy}
                              sx={{ gridColumn: { sm: '1 / -1' }, py: 1.2, borderRadius: 2.5 }}>
                              Enregistrer l’élève
                           </Button>
                        </Box>
                     </Box>
                  )}
                  {activeCreation === 'enrollment' && (
                     <Box className="panel">
                        <Box className="panel-heading">
                           <Box>
                              <Typography component="p" sx={eyebrowSx}>
                                 INSCRIPTION
                              </Typography>
                              <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                                 Créer une inscription
                              </Typography>
                           </Box>
                        </Box>
                        <Box
                           component="form"
                           onSubmit={createEnrollment}
                           sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                           <EnrollmentFields
                              form={enrollmentForm}
                              onChange={setEnrollmentForm}
                              students={matchingStudentOptions}
                              years={years}
                              programs={availablePrograms}
                              classes={availableClasses}
                              matricule={studentOptionSearch}
                              matriculeId="new-enrollment-student-matricule"
                              onMatriculeChange={setStudentOptionSearch}
                           />
                           <Button
                              type="submit"
                              variant="contained"
                              disabled={busy}
                              sx={{ gridColumn: { sm: '1 / -1' }, py: 1.2, borderRadius: 2.5 }}>
                              Créer l’inscription
                           </Button>
                        </Box>
                     </Box>
                  )}
               </Box>
            </ModalDialog>
         )}

         {(role === 'DIRECTEUR_SCOLARITE' || role === 'ADMIN') && importOpen && (
            <ModalDialog
               eyebrow="IMPORT EN LOT"
               title="Importer des élèves"
               onClose={resetImport}>
               <div className="import-wizard">
                  <Box className="import-step">
                     <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                        1. Fichier source
                     </Typography>
                     <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                        Excel (.xlsx, .xls) ou CSV — la première feuille est utilisée.
                     </Typography>
                     <Box className="import-file-row" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1.5 }}>
                        <Button
                           component="label"
                           variant="outlined"
                           startIcon={<FileSpreadsheet size={17} />}>
                           Choisir un fichier
                           <input
                              hidden
                              type="file"
                              accept=".xlsx,.xls,.csv"
                              onChange={handleImportFile}
                           />
                        </Button>
                        <Button
                           variant="outlined"
                           onClick={() =>
                              downloadCsv('modele-import-eleves.csv', IMPORT_TEMPLATE)
                           }>
                           Télécharger le modèle
                        </Button>
                     </Box>
                     {importFileName && (
                        <Chip
                           className="import-file-name"
                           size="small"
                           label={`${importFileName} — ${importRows.length} ligne(s)`}
                           sx={{ mt: 1.5 }}
                        />
                     )}
                  </Box>

                  {importHeaders.length > 0 && (
                     <>
                        <Box className="import-step">
                           <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                              2. Correspondance des colonnes
                           </Typography>
                           <Box className="import-mapping-grid" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                              {IMPORT_FIELDS.map((field) => (
                                 <TextField
                                    key={field.key}
                                    select
                                    size="small"
                                    fullWidth
                                    label={field.label}
                                    value={importMapping[field.key] || ''}
                                    onChange={(event) =>
                                       setImportMapping((current) => ({
                                          ...current,
                                          [field.key]: event.target.value,
                                       }))
                                    }>
                                    <MenuItem value="">— Non utilisé —</MenuItem>
                                    {importHeaders.map((header) => (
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
                              3. Valeurs par défaut et options
                           </Typography>
                           <Box className="import-options-grid" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 1.5 }}>
                              <TextField
                                 select
                                 size="small"
                                 fullWidth
                                 label="Année scolaire"
                                 value={importOptions.academicYear}
                                 onChange={(event) =>
                                    setImportOptions((current) => ({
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
                                 value={importOptions.program}
                                 onChange={(event) =>
                                    setImportOptions((current) => ({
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
                                 value={importOptions.className}
                                 onChange={(event) =>
                                    setImportOptions((current) => ({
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
                                 value={importOptions.defaultPassword}
                                 onChange={(event) =>
                                    setImportOptions((current) => ({
                                       ...current,
                                       defaultPassword: event.target.value,
                                    }))
                                 }
                              />
                           </Box>
                           <Box className="import-checks" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1 }}>
                              <FormControlLabel
                                 control={
                                    <Checkbox
                                       checked={importOptions.createAccounts}
                                       onChange={(event) =>
                                          setImportOptions((current) => ({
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
                                       checked={importOptions.updateExisting}
                                       onChange={(event) =>
                                          setImportOptions((current) => ({
                                             ...current,
                                             updateExisting: event.target.checked,
                                          }))
                                       }
                                    />
                                 }
                                 label="Mettre à jour les élèves existants"
                              />
                              {role === 'ADMIN' && (
                                 <TextField
                                    select
                                    size="small"
                                    label="Statut d’inscription"
                                    value={importOptions.enrollmentStatus}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          enrollmentStatus: event.target.value,
                                       }))
                                    }
                                    sx={{ minWidth: 180 }}>
                                    <MenuItem value="PENDING">En attente</MenuItem>
                                    <MenuItem value="APPROVED">Approuvée</MenuItem>
                                 </TextField>
                              )}
                           </Box>
                        </Box>

                        <Box className="import-actions" sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, mt: 1 }}>
                           <Button
                              variant="outlined"
                              disabled={importBusy || !mappedImportRows.length}
                              onClick={previewImport}>
                              Vérifier le fichier
                           </Button>
                           <Button
                              variant="contained"
                              startIcon={<FileSpreadsheet size={17} />}
                              disabled={importBusy || !mappedImportRows.length}
                              onClick={runImport}>
                              Importer {mappedImportRows.length} élève(s)
                           </Button>
                        </Box>
                     </>
                  )}

                  {importError && (
                     <Alert severity="error" className="mb-4">
                        {importError}
                     </Alert>
                  )}
                  {importPreview && (
                     <ImportReport report={importPreview} title="Simulation" />
                  )}
                  {importReport && (
                     <ImportReport report={importReport} title="Résultat de l’import" />
                  )}
               </div>
            </ModalDialog>
         )}

         <ManagementTabs
            label="Dossiers de scolarité"
            active={recordView}
            onChange={setRecordView}
            tabs={[
               {
                  id: 'enrollments',
                  label: 'Inscriptions',
                  count: enrollments.length,
               },
               {
                  id: 'students',
                  label: 'Répertoire des élèves',
                  count: students.length,
               },
            ]}
         />

         {recordView === 'students' && (
            <>
               <div className="panel">
                  <Box className="panel-heading">
                     <Box>
                        <Typography component="p" sx={eyebrowSx}>
                           CATALOGUE
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                           Répertoire des élèves
                        </Typography>
                     </Box>
                     <Chip
                        size="small"
                        variant="outlined"
                        label={`${filteredStudents.length} / ${students.length}`}
                     />
                  </Box>
                  <MatriculeFilter
                     id="student-directory-matricule"
                     value={studentSearch}
                     onChange={setStudentSearch}
                     count={filteredStudents.length}
                     total={students.length}
                  />
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
                              <th>Matricule</th>
                              <th>Nom</th>
                              <th>Email</th>
                              <th>Telephone</th>
                              {role === 'ADMIN' && <th>Actions</th>}
                           </tr>
                        </thead>
                        <tbody>
                           {studentsPagination.pageItems.map((student) => (
                              <tr key={student._id}>
                                 <td>{student.matricule}</td>
                                 <td>
                                    {student.firstName} {student.lastName}
                                 </td>
                                 <td>{student.email || '—'}</td>
                                 <td>{student.phone || '\u2014'}</td>
                                 {role === 'ADMIN' && (
                                    <td>
                                       <Button
                                          size="small"
                                          color="error"
                                          startIcon={<Trash2 size={15} />}
                                          onClick={() => {
                                             setError('');
                                             setDeleteStudentTarget(student);
                                          }}>
                                          Supprimer
                                       </Button>
                                    </td>
                                 )}
                              </tr>
                           ))}
                           {!filteredStudents.length && (
                              <tr>
                                 <td
                                    colSpan={role === 'ADMIN' ? '5' : '4'}
                                    className="empty-cell">
                                    {students.length
                                       ? 'Aucun eleve ne correspond a cette recherche.'
                                       : 'Aucun eleve enregistre.'}
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
                  <Pagination pagination={studentsPagination} label="élèves" />
               </div>
            </>
         )}

         {deleteStudentTarget && (
            <ModalDialog
               eyebrow="SUPPRESSION DE DOSSIER"
               title={`Eleve ${deleteStudentTarget.matricule}`}
               onClose={() => {
                  setDeleteStudentTarget(null);
                  setError('');
               }}>
               <div className="confirmation-content">
                  <p>
                     Supprimer definitivement le dossier de{' '}
                     <strong>
                        {deleteStudentTarget.firstName}{' '}
                        {deleteStudentTarget.lastName}
                     </strong>{' '}
                     ?
                  </p>
                  <p className="muted">
                     Cette action supprime aussi toutes ses inscriptions, ses
                     notes et son compte eleve associe. Les dossiers des autres
                     eleves restent inchanges.
                  </p>
                  {error && (
                  <Alert severity="error" className="mb-4">
                     {error}
                  </Alert>
               )}
                  <Box className="modal-actions" sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 3 }}>
                     <Button
                        variant="outlined"
                        type="button"
                        onClick={() => {
                           setDeleteStudentTarget(null);
                           setError('');
                        }}>
                        Annuler
                     </Button>
                     <Button
                        variant="contained"
                        color="error"
                        startIcon={<Trash2 size={17} />}
                        type="button"
                        disabled={deleteStudentBusy}
                        onClick={deleteStudent}>
                        {deleteStudentBusy
                           ? 'Suppression...'
                           : 'Supprimer le dossier et ses donnees'}
                     </Button>
                  </Box>
               </div>
            </ModalDialog>
         )}

         {recordView === 'enrollments' && (
            <div className="panel enrollment-panel">
               {correctionTarget && (
                  <ModalDialog
                     eyebrow="CORRECTION D’INSCRIPTION"
                     title={`Dossier ${correctionTarget.student?.matricule}`}
                     onClose={() => setCorrectionTarget(null)}>
                     <Box component="form" className="correction-form" onSubmit={resubmitEnrollment}>
                        {error && (
                           <Alert severity="error" className="mb-4">
                              {error}
                           </Alert>
                        )}
                        <Box className="panel-heading">
                           <Box>
                              <Typography component="p" sx={eyebrowSx}>
                                 CORRECTION
                              </Typography>
                              <Typography component="h3" sx={{ fontSize: 16, fontWeight: 800 }}>
                                 {correctionTarget.student?.matricule} ·{' '}
                                 {correctionTarget.rejectionReason}
                              </Typography>
                           </Box>
                           <Button
                              variant="outlined"
                              type="button"
                              onClick={() => setCorrectionTarget(null)}>
                              Annuler
                           </Button>
                        </Box>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2, mt: 2 }}>
                           <EnrollmentFields
                              form={enrollmentForm}
                              onChange={setEnrollmentForm}
                              students={matchingStudentOptions}
                              years={years}
                              programs={availablePrograms}
                              classes={availableClasses}
                              matricule={studentOptionSearch}
                              matriculeId="correction-enrollment-student-matricule"
                              onMatriculeChange={setStudentOptionSearch}
                           />
                           <Button
                              type="submit"
                              variant="contained"
                              startIcon={<RotateCcw size={17} />}
                              sx={{ gridColumn: { sm: '1 / -1' }, py: 1.2, borderRadius: 2.5 }}>
                              Enregistrer et renvoyer
                           </Button>
                        </Box>
                     </Box>
                  </ModalDialog>
               )}
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={eyebrowSx}>
                        DOSSIERS
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                        {role === 'ADMIN'
                           ? 'Inscriptions à contrôler'
                           : 'Inscriptions et corrections'}
                     </Typography>
                  </Box>
                  <Button
                     variant="outlined"
                     startIcon={<RefreshCw size={16} />}
                     onClick={() =>
                        refresh().catch((e) => setError(e.message))
                     }>
                     Actualiser
                  </Button>
               </Box>
               <Box
                  className="form-grid enrollment-filters"
                  sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 1.5 }}>
                  <TextField
                     size="small"
                     fullWidth
                     label="Matricule"
                     value={enrollmentMatricule}
                     onChange={(event) =>
                        setEnrollmentMatricule(event.target.value)
                     }
                     placeholder="Filtrer les élèves"
                     InputProps={{
                        startAdornment: (
                           <InputAdornment position="start">
                              <UserPlus size={15} />
                           </InputAdornment>
                        ),
                     }}
                  />
                  <TextField
                     select
                     size="small"
                     fullWidth
                     label="Année"
                     value={enrollmentFilters.academicYear}
                     onChange={(event) =>
                        setEnrollmentFilters({
                           ...enrollmentFilters,
                           academicYear: event.target.value,
                        })
                     }>
                     <MenuItem value="">Toutes les années</MenuItem>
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
                     label="Programme"
                     value={enrollmentFilters.program}
                     onChange={(event) =>
                        setEnrollmentFilters({
                           ...enrollmentFilters,
                           program: event.target.value,
                        })
                     }>
                     <MenuItem value="">Tous les programmes</MenuItem>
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
                     label="Statut"
                     value={enrollmentFilters.status}
                     onChange={(event) =>
                        setEnrollmentFilters({
                           ...enrollmentFilters,
                           status: event.target.value,
                        })
                     }>
                     <MenuItem value="">Tous les statuts</MenuItem>
                     <MenuItem value="PENDING">En attente</MenuItem>
                     <MenuItem value="APPROVED">Approuvée</MenuItem>
                     <MenuItem value="REJECTED">Rejetée</MenuItem>
                  </TextField>
               </Box>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Élève</th>
                           <th>Année</th>
                           <th>Programme</th>
                           <th>Classe</th>
                           <th>Statut</th>
                           <th>Motif / action</th>
                        </tr>
                     </thead>
                     <tbody>
                        {enrollmentsPagination.pageItems.map((enrollment) => (
                           <tr key={enrollment._id}>
                              <td>
                                 {enrollment.student?.matricule}
                                 <small className="table-subtitle">
                                    {enrollment.student?.firstName}{' '}
                                    {enrollment.student?.lastName}
                                 </small>
                              </td>
                              <td>{enrollment.academicYear?.label}</td>
                              <td>{enrollment.program?.name}</td>
                              <td>{enrollment.class?.name}</td>
                              <td>
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={formatEnrollmentStatus(enrollment.status)}
                                    color={
                                       enrollment.status === 'APPROVED'
                                          ? 'success'
                                          : enrollment.status === 'PENDING'
                                            ? 'warning'
                                            : 'default'
                                    }
                                 />
                              </td>
                              <td>
                                 {role === 'ADMIN' &&
                                 enrollment.status === 'PENDING' ? (
                                    <div className="table-actions">
                                       <Button
                                          size="small"
                                          startIcon={<Check size={15} />}
                                          onClick={() =>
                                             reviewEnrollment(
                                                enrollment,
                                                'APPROVED'
                                             )
                                          }>
                                          Approuver
                                       </Button>
                                       <Button
                                          size="small"
                                          color="error"
                                          startIcon={<X size={15} />}
                                          onClick={() =>
                                             reviewEnrollment(
                                                enrollment,
                                                'REJECTED'
                                             )
                                          }>
                                          Rejeter
                                       </Button>
                                    </div>
                                 ) : role === 'DIRECTEUR_SCOLARITE' &&
                                   enrollment.status === 'REJECTED' ? (
                                    <div>
                                       <small className="correction-reason">
                                          {enrollment.rejectionReason}
                                       </small>
                                       <Button
                                          size="small"
                                          startIcon={<RotateCcw size={15} />}
                                          onClick={() =>
                                             startCorrection(enrollment)
                                          }>
                                          Corriger / renvoyer
                                       </Button>
                                    </div>
                                 ) : (
                                    <span className="muted">—</span>
                                 )}
                              </td>
                           </tr>
                        ))}
                        {!filteredEnrollments.length && (
                           <tr>
                              <td colSpan="6" className="empty-cell">
                                 Aucune inscription ne correspond aux filtres.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               <Pagination pagination={enrollmentsPagination} label="inscriptions" />
            </div>
         )}
         {reviewTarget && (
            <ModalDialog
               eyebrow="VALIDATION D’INSCRIPTION"
               title="Motif du rejet"
               onClose={() => setReviewTarget(null)}>
               {error && (
                  <Alert severity="error" className="mb-4">
                     {error}
                  </Alert>
               )}
               <Box
                  component="form"
                   sx={{ display: 'grid', gap: 2 }}
                   onSubmit={(event) => {
                      event.preventDefault();
                      if (rejectionReason.trim())
                         reviewEnrollment(
                            reviewTarget,
                            'REJECTED',
                            rejectionReason
                         );
                      else setError('Le motif du rejet ne peut pas être vide.');
                   }}>
                   <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                      Élève : {reviewTarget.student?.firstName}{' '}
                      {reviewTarget.student?.lastName} ·{' '}
                      {reviewTarget.student?.matricule}
                   </Typography>
                   <TextField
                      required
                      fullWidth
                      multiline
                      minRows={4}
                      label="Motif obligatoire"
                      value={rejectionReason}
                      onChange={(event) =>
                         setRejectionReason(event.target.value)
                      }
                      inputProps={{ maxLength: 500 }}
                   />
                   <Box className="modal-actions" sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5 }}>
                      <Button
                         type="button"
                         variant="outlined"
                         onClick={() => setReviewTarget(null)}>
                         Annuler
                      </Button>
                      <Button type="submit" variant="contained" color="error" startIcon={<X size={17} />}>
                         Rejeter l’inscription
                      </Button>
                   </Box>
                </Box>
            </ModalDialog>
         )}
      </Box>
   );
}

export { SchoolingPanel };
