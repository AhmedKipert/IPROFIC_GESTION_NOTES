import { useCallback, useEffect, useMemo, useState } from 'react';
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
      <section className="schooling-workspace">
         {error &&
            !activeCreation &&
            !correctionTarget &&
            !reviewTarget &&
            !deleteStudentTarget && (
               <p className="alert alert-error">{error}</p>
            )}
         {notice && <p className="alert alert-success">{notice}</p>}
         {(role === 'DIRECTEUR_SCOLARITE' || role === 'ADMIN') && (
            <div className="panel action-launcher">
               <div>
                  <p className="eyebrow">SCOLARITÉ</p>
                  <h3>{role === 'ADMIN' ? 'Imports en lot' : 'Créer un dossier'}</h3>
               </div>
               <div className="launcher-actions">
                  {role === 'DIRECTEUR_SCOLARITE' && (
                     <>
                        <button
                           className="button button-secondary"
                           onClick={() => {
                              setError('');
                              setActiveCreation('student');
                           }}>
                           Nouvel élève
                        </button>
                        <button
                           className="button button-primary"
                           onClick={() => {
                              setError('');
                              setStudentOptionSearch('');
                              setActiveCreation('enrollment');
                           }}>
                           Nouvelle inscription
                        </button>
                     </>
                  )}
                  <button
                     className="button button-primary"
                     onClick={() => {
                        setError('');
                        setImportError('');
                        setImportOpen(true);
                     }}>
                     Importer un fichier Excel
                  </button>
               </div>
            </div>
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
               {error && <p className="alert alert-error">{error}</p>}
               <div className="content-grid">
                  {activeCreation === 'student' && (
                     <div className="panel">
                        <div className="panel-heading">
                           <div>
                              <p className="eyebrow">SCOLARITÉ</p>
                              <h3>Enregistrer un élève</h3>
                           </div>
                        </div>
                        <form className="form-grid" onSubmit={createStudent}>
                           <label>
                              Matricule
                              <input
                                 value={studentForm.matricule}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       matricule: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Prénom
                              <input
                                 value={studentForm.firstName}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       firstName: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Nom
                              <input
                                 value={studentForm.lastName}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       lastName: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Date de naissance
                              <input
                                 type="date"
                                 value={studentForm.dateOfBirth}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       dateOfBirth: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <label>
                              Lieu de naissance
                              <input
                                 value={studentForm.placeOfBirth}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       placeOfBirth: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <label>
                              Sexe
                              <select
                                 value={studentForm.gender}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       gender: event.target.value,
                                    })
                                 }>
                                 <option value="">Non précisé</option>
                                 <option value="F">Féminin</option>
                                 <option value="M">Masculin</option>
                                 <option value="OTHER">Autre</option>
                              </select>
                           </label>
                           <label>
                              Email
                              <input
                                 type="email"
                                 value={studentForm.email}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       email: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label className="span-2">
                              Téléphone
                              <input
                                 value={studentForm.phone}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       phone: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <label className="span-2">
                              Photo (URL)
                              <input
                                 type="url"
                                 value={studentForm.photo}
                                 onChange={(event) =>
                                    setStudentForm({
                                       ...studentForm,
                                       photo: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <button
                              className="button button-primary span-2"
                              disabled={busy}>
                              Enregistrer l’élève
                           </button>
                        </form>
                     </div>
                  )}
                  {activeCreation === 'enrollment' && (
                     <div className="panel">
                        <div className="panel-heading">
                           <div>
                              <p className="eyebrow">INSCRIPTION</p>
                              <h3>Créer une inscription</h3>
                           </div>
                        </div>
                        <form
                           className="form-grid one-column"
                           onSubmit={createEnrollment}>
                           <MatriculeFilter
                              id="new-enrollment-student-matricule"
                              value={studentOptionSearch}
                              onChange={setStudentOptionSearch}
                           />
                           <label>
                              Élève
                              <select
                                 value={enrollmentForm.student}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       student: event.target.value,
                                    })
                                 }
                                 required>
                                 <option value="">Choisir un élève</option>
                                 {matchingStudentOptions.map((student) => (
                                    <option
                                       key={student._id}
                                       value={student._id}>
                                       {student.matricule} · {student.firstName}{' '}
                                       {student.lastName}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Année scolaire
                              <select
                                 value={enrollmentForm.academicYear}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       academicYear: event.target.value,
                                       class: '',
                                    })
                                 }
                                 required>
                                 <option value="">Choisir une année</option>
                                 {years
                                    .filter((year) => year.status !== 'CLOSED')
                                    .map((year) => (
                                       <option key={year._id} value={year._id}>
                                          {year.label} ·{' '}
                                          {formatAcademicYearStatus(
                                             year.status
                                          )}
                                       </option>
                                    ))}
                              </select>
                           </label>
                           <label>
                              Programme
                              <select
                                 value={enrollmentForm.program}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       program: event.target.value,
                                       class: '',
                                    })
                                 }
                                 required>
                                 <option value="">Choisir un programme</option>
                                 {availablePrograms.map((program) => (
                                    <option
                                       key={program._id}
                                       value={program._id}>
                                       {program.name}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Classe
                              <select
                                 value={enrollmentForm.class}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       class: event.target.value,
                                    })
                                 }
                                 required>
                                 <option value="">Choisir une classe</option>
                                 {availableClasses.map((schoolClass) => (
                                    <option
                                       key={schoolClass._id}
                                       value={schoolClass._id}>
                                       {schoolClass.name} · {schoolClass.level}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Date d’inscription
                              <input
                                 type="date"
                                 value={
                                    enrollmentForm.administrativeInfo
                                       .registrationDate
                                 }
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       administrativeInfo: {
                                          ...enrollmentForm.administrativeInfo,
                                          registrationDate: event.target.value,
                                       },
                                    })
                                 }
                              />
                           </label>
                           <label>
                              Numéro d’inscription
                              <input
                                 value={
                                    enrollmentForm.administrativeInfo
                                       .registrationNumber
                                 }
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       administrativeInfo: {
                                          ...enrollmentForm.administrativeInfo,
                                          registrationNumber:
                                             event.target.value,
                                       },
                                    })
                                 }
                              />
                           </label>
                           <label className="span-2">
                              Observation administrative
                              <textarea
                                 value={
                                    enrollmentForm.administrativeInfo
                                       .observation
                                 }
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       administrativeInfo: {
                                          ...enrollmentForm.administrativeInfo,
                                          observation: event.target.value,
                                       },
                                    })
                                 }
                                 rows="2"
                              />
                           </label>
                           <button
                              className="button button-primary"
                              disabled={busy}>
                              Créer l’inscription
                           </button>
                        </form>
                     </div>
                  )}
               </div>
            </ModalDialog>
         )}

         {(role === 'DIRECTEUR_SCOLARITE' || role === 'ADMIN') && importOpen && (
            <ModalDialog
               eyebrow="IMPORT EN LOT"
               title="Importer des élèves"
               onClose={resetImport}>
               <div className="import-wizard">
                  <div className="import-step">
                     <h4>1. Fichier source</h4>
                     <p className="muted">
                        Excel (.xlsx, .xls) ou CSV — la première feuille est utilisée.
                     </p>
                     <div className="import-file-row">
                        <input
                           type="file"
                           accept=".xlsx,.xls,.csv"
                           onChange={handleImportFile}
                        />
                        <button
                           type="button"
                           className="button button-secondary"
                           onClick={() =>
                              downloadCsv('modele-import-eleves.csv', IMPORT_TEMPLATE)
                           }>
                           Télécharger le modèle
                        </button>
                     </div>
                     {importFileName && (
                        <p className="import-file-name">
                           {importFileName} — {importRows.length} ligne(s)
                        </p>
                     )}
                  </div>

                  {importHeaders.length > 0 && (
                     <>
                        <div className="import-step">
                           <h4>2. Correspondance des colonnes</h4>
                           <div className="import-mapping-grid">
                              {IMPORT_FIELDS.map((field) => (
                                 <label key={field.key}>
                                    <span>{field.label}</span>
                                    <select
                                       value={importMapping[field.key] || ''}
                                       onChange={(event) =>
                                          setImportMapping((current) => ({
                                             ...current,
                                             [field.key]: event.target.value,
                                          }))
                                       }>
                                       <option value="">— Non utilisé —</option>
                                       {importHeaders.map((header) => (
                                          <option key={header} value={header}>
                                             {header}
                                          </option>
                                       ))}
                                    </select>
                                 </label>
                              ))}
                           </div>
                        </div>

                        <div className="import-step">
                           <h4>3. Valeurs par défaut et options</h4>
                           <div className="import-options-grid">
                              <label>
                                 Année scolaire
                                 <select
                                    value={importOptions.academicYear}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          academicYear: event.target.value,
                                       }))
                                    }>
                                    <option value="">— Selon la colonne —</option>
                                    {years.map((year) => (
                                       <option key={year._id} value={year._id}>
                                          {year.label}
                                       </option>
                                    ))}
                                 </select>
                              </label>
                              <label>
                                 Filière
                                 <select
                                    value={importOptions.program}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          program: event.target.value,
                                       }))
                                    }>
                                    <option value="">— Selon la colonne —</option>
                                    {programs.map((program) => (
                                       <option key={program._id} value={program._id}>
                                          {program.name}
                                       </option>
                                    ))}
                                 </select>
                              </label>
                              <label>
                                 Classe
                                 <select
                                    value={importOptions.className}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          className: event.target.value,
                                       }))
                                    }>
                                    <option value="">— Selon la colonne —</option>
                                    {classes.map((item) => (
                                       <option key={item._id} value={item._id}>
                                          {item.name}
                                       </option>
                                    ))}
                                 </select>
                              </label>
                              <label>
                                 Mot de passe initial
                                 <input
                                    type="text"
                                    placeholder="Changer1234"
                                    value={importOptions.defaultPassword}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          defaultPassword: event.target.value,
                                       }))
                                    } />
                              </label>
                           </div>
                           <div className="import-checks">
                              <label>
                                 <input
                                    type="checkbox"
                                    checked={importOptions.createAccounts}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          createAccounts: event.target.checked,
                                       }))
                                    } />{' '}
                                 Créer les comptes de connexion
                              </label>
                              <label>
                                 <input
                                    type="checkbox"
                                    checked={importOptions.updateExisting}
                                    onChange={(event) =>
                                       setImportOptions((current) => ({
                                          ...current,
                                          updateExisting: event.target.checked,
                                       }))
                                    } />{' '}
                                 Mettre à jour les élèves existants
                              </label>
                              {role === 'ADMIN' && (
                                 <label>
                                    Statut d’inscription
                                    <select
                                       value={importOptions.enrollmentStatus}
                                       onChange={(event) =>
                                          setImportOptions((current) => ({
                                             ...current,
                                             enrollmentStatus: event.target.value,
                                          }))
                                       }>
                                       <option value="PENDING">En attente</option>
                                       <option value="APPROVED">Approuvée</option>
                                    </select>
                                 </label>
                              )}
                           </div>
                        </div>

                        <div className="import-actions">
                           <button
                              type="button"
                              className="button button-secondary"
                              disabled={importBusy || !mappedImportRows.length}
                              onClick={previewImport}>
                              Vérifier le fichier
                           </button>
                           <button
                              type="button"
                              className="button button-primary"
                              disabled={importBusy || !mappedImportRows.length}
                              onClick={runImport}>
                              Importer {mappedImportRows.length} élève(s)
                           </button>
                        </div>
                     </>
                  )}

                  {importError && <p className="alert alert-error">{importError}</p>}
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
                  <div className="panel-heading">
                     <div>
                        <p className="eyebrow">CATALOGUE</p>
                        <h3>Répertoire des élèves</h3>
                     </div>
                     <span className="muted">
                        {filteredStudents.length} / {students.length}
                     </span>
                  </div>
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
                                       <button
                                          className="text-button danger-text"
                                          onClick={() => {
                                             setError('');
                                             setDeleteStudentTarget(student);
                                          }}>
                                          Supprimer
                                       </button>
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
                  {error && <p className="alert alert-error">{error}</p>}
                  <div className="modal-actions">
                     <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => {
                           setDeleteStudentTarget(null);
                           setError('');
                        }}>
                        Annuler
                     </button>
                     <button
                        className="button button-danger"
                        type="button"
                        disabled={deleteStudentBusy}
                        onClick={deleteStudent}>
                        {deleteStudentBusy
                           ? 'Suppression...'
                           : 'Supprimer le dossier et ses donnees'}
                     </button>
                  </div>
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
                     <form
                        className="correction-form"
                        onSubmit={resubmitEnrollment}>
                        {error && <p className="alert alert-error">{error}</p>}
                        <div className="panel-heading">
                           <div>
                              <p className="eyebrow">CORRECTION</p>
                              <h3>
                                 {correctionTarget.student?.matricule} ·{' '}
                                 {correctionTarget.rejectionReason}
                              </h3>
                           </div>
                           <button
                              className="button button-secondary"
                              type="button"
                              onClick={() => setCorrectionTarget(null)}>
                              Annuler
                           </button>
                        </div>
                        <div className="form-grid">
                           <MatriculeFilter
                              id="correction-enrollment-student-matricule"
                              value={studentOptionSearch}
                              onChange={setStudentOptionSearch}
                           />
                           <label>
                              Élève
                              <select
                                 value={enrollmentForm.student}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       student: event.target.value,
                                    })
                                 }
                                 required>
                                 {matchingStudentOptions.map((student) => (
                                    <option
                                       key={student._id}
                                       value={student._id}>
                                       {student.matricule} · {student.firstName}{' '}
                                       {student.lastName}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Année
                              <select
                                 value={enrollmentForm.academicYear}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       academicYear: event.target.value,
                                       class: '',
                                    })
                                 }
                                 required>
                                 {years
                                    .filter((year) => year.status !== 'CLOSED')
                                    .map((year) => (
                                       <option key={year._id} value={year._id}>
                                          {year.label}
                                       </option>
                                    ))}
                              </select>
                           </label>
                           <label>
                              Programme
                              <select
                                 value={enrollmentForm.program}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       program: event.target.value,
                                       class: '',
                                    })
                                 }
                                 required>
                                 {availablePrograms.map((program) => (
                                    <option
                                       key={program._id}
                                       value={program._id}>
                                       {program.name}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Classe
                              <select
                                 value={enrollmentForm.class}
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       class: event.target.value,
                                    })
                                 }
                                 required>
                                 <option value="">Choisir une classe</option>
                                 {availableClasses.map((schoolClass) => (
                                    <option
                                       key={schoolClass._id}
                                       value={schoolClass._id}>
                                       {schoolClass.name} · {schoolClass.level}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Date d’inscription
                              <input
                                 type="date"
                                 value={
                                    enrollmentForm.administrativeInfo
                                       .registrationDate
                                 }
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       administrativeInfo: {
                                          ...enrollmentForm.administrativeInfo,
                                          registrationDate: event.target.value,
                                       },
                                    })
                                 }
                              />
                           </label>
                           <label>
                              Numéro d’inscription
                              <input
                                 value={
                                    enrollmentForm.administrativeInfo
                                       .registrationNumber
                                 }
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       administrativeInfo: {
                                          ...enrollmentForm.administrativeInfo,
                                          registrationNumber:
                                             event.target.value,
                                       },
                                    })
                                 }
                              />
                           </label>
                           <label className="span-2">
                              Observation administrative
                              <textarea
                                 value={
                                    enrollmentForm.administrativeInfo
                                       .observation
                                 }
                                 onChange={(event) =>
                                    setEnrollmentForm({
                                       ...enrollmentForm,
                                       administrativeInfo: {
                                          ...enrollmentForm.administrativeInfo,
                                          observation: event.target.value,
                                       },
                                    })
                                 }
                                 rows="2"
                              />
                           </label>
                           <button className="button button-primary span-2">
                              Enregistrer et renvoyer
                           </button>
                        </div>
                     </form>
                  </ModalDialog>
               )}
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">DOSSIERS</p>
                     <h3>
                        {role === 'ADMIN'
                           ? 'Inscriptions à contrôler'
                           : 'Inscriptions et corrections'}
                     </h3>
                  </div>
                  <button
                     className="button button-secondary"
                     onClick={() =>
                        refresh().catch((e) => setError(e.message))
                     }>
                     Actualiser
                  </button>
               </div>
               <div className="form-grid enrollment-filters">
                  <label>
                     Matricule
                     <input
                        type="search"
                        value={enrollmentMatricule}
                        onChange={(event) =>
                           setEnrollmentMatricule(event.target.value)
                        }
                        placeholder="Filtrer les élèves"
                     />
                  </label>
                  <label>
                     Année
                     <select
                        value={enrollmentFilters.academicYear}
                        onChange={(event) =>
                           setEnrollmentFilters({
                              ...enrollmentFilters,
                              academicYear: event.target.value,
                           })
                        }>
                        <option value="">Toutes les années</option>
                        {years.map((year) => (
                           <option key={year._id} value={year._id}>
                              {year.label}
                           </option>
                        ))}
                     </select>
                  </label>
                  <label>
                     Programme
                     <select
                        value={enrollmentFilters.program}
                        onChange={(event) =>
                           setEnrollmentFilters({
                              ...enrollmentFilters,
                              program: event.target.value,
                           })
                        }>
                        <option value="">Tous les programmes</option>
                        {programs.map((program) => (
                           <option key={program._id} value={program._id}>
                              {program.name}
                           </option>
                        ))}
                     </select>
                  </label>
                  <label>
                     Statut
                     <select
                        value={enrollmentFilters.status}
                        onChange={(event) =>
                           setEnrollmentFilters({
                              ...enrollmentFilters,
                              status: event.target.value,
                           })
                        }>
                        <option value="">Tous les statuts</option>
                        <option value="PENDING">En attente</option>
                        <option value="APPROVED">Approuvée</option>
                        <option value="REJECTED">Rejetée</option>
                     </select>
                  </label>
               </div>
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
                                 <span
                                    className={`status-pill ${enrollment.status === 'APPROVED' ? 'status-active' : enrollment.status === 'PENDING' ? 'status-pending' : 'status-muted'}`}>
                                    {formatEnrollmentStatus(enrollment.status)}
                                 </span>
                              </td>
                              <td>
                                 {role === 'ADMIN' &&
                                 enrollment.status === 'PENDING' ? (
                                    <div className="table-actions">
                                       <button
                                          className="text-button"
                                          onClick={() =>
                                             reviewEnrollment(
                                                enrollment,
                                                'APPROVED'
                                             )
                                          }>
                                          Approuver
                                       </button>
                                       <button
                                          className="text-button danger-text"
                                          onClick={() =>
                                             reviewEnrollment(
                                                enrollment,
                                                'REJECTED'
                                             )
                                          }>
                                          Rejeter
                                       </button>
                                    </div>
                                 ) : role === 'DIRECTEUR_SCOLARITE' &&
                                   enrollment.status === 'REJECTED' ? (
                                    <div>
                                       <small className="correction-reason">
                                          {enrollment.rejectionReason}
                                       </small>
                                       <button
                                          className="text-button"
                                          onClick={() =>
                                             startCorrection(enrollment)
                                          }>
                                          Corriger / renvoyer
                                       </button>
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
               {error && <p className="alert alert-error">{error}</p>}
               <form
                  className="form-grid one-column"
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
                  <p className="muted">
                     Élève : {reviewTarget.student?.firstName}{' '}
                     {reviewTarget.student?.lastName} ·{' '}
                     {reviewTarget.student?.matricule}
                  </p>
                  <label>
                     Motif obligatoire
                     <textarea
                        value={rejectionReason}
                        onChange={(event) =>
                           setRejectionReason(event.target.value)
                        }
                        maxLength="500"
                        rows="4"
                        required
                     />
                  </label>
                  <div className="modal-actions">
                     <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => setReviewTarget(null)}>
                        Annuler
                     </button>
                     <button className="button button-primary">
                        Rejeter l’inscription
                     </button>
                  </div>
               </form>
            </ModalDialog>
         )}
      </section>
   );
}

export { SchoolingPanel };
