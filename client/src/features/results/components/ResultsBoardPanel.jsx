import { useEffect, useMemo, useState } from 'react';
import {
   Alert,
   Avatar,
   Box,
   Button,
   Chip,
   InputAdornment,
   TextField,
   Typography,
} from '@mui/material';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { FileText, LockKeyhole, Printer, Search } from 'lucide-react';
import { gradeStatusLabels } from '../../../shared/constants/labels.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { formatGradeStatus } from '../../../shared/utils/format.js';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { compareResultsByClassAndMerit } from '../../../shared/utils/results.js';
import { resultHasEnteredGrades } from '../../../shared/utils/results.js';
import { formatScaledResult } from '../../../shared/utils/results.js';

function ResultsBoardPanel({
   token,
   role,
   assignments = [],
   academicYears = [],
}) {
   const [years, setYears] = useState(academicYears);
   const [classes, setClasses] = useState([]);
   const [enrollments, setEnrollments] = useState([]);
   const [results, setResults] = useState([]);
   const [selectedYearId, setSelectedYearId] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [moduleFilter, setModuleFilter] = useState('ALL');
   const [studentSearch, setStudentSearch] = useState('');
   const [selectedResult, setSelectedResult] = useState(null);
   const [loading, setLoading] = useState(true);
   const [isFinalizing, setIsFinalizing] = useState(false);
   const [refreshKey, setRefreshKey] = useState(0);
   const [notice, setNotice] = useState('');
   const [error, setError] = useState('');

   useEffect(() => {
      let active = true;
      if (role === 'ENSEIGNANT') {
         setYears(academicYears);
         if (academicYears.length && !selectedYearId) {
            const activeYear =
               academicYears.find((year) => year.status === 'ACTIVE') ||
               academicYears[0];
            setSelectedYearId(activeYear._id);
         }
         setClasses([]);
         setEnrollments([]);
         setLoading(false);
         return () => {
            active = false;
         };
      }
      Promise.all([
         apiRequest('/academic-years', { token }),
         apiRequest('/classes', { token }),
         apiRequest('/enrollments?status=APPROVED', { token }),
      ])
         .then(([yearData, classData, enrollmentData]) => {
            if (!active) return;
            setYears(yearData);
            setClasses(classData);
            setEnrollments(enrollmentData);
            if (yearData.length && !selectedYearId) {
               const activeYear =
                  yearData.find((year) => year.status === 'ACTIVE') ||
                  yearData[0];
               setSelectedYearId(activeYear._id);
            }
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoading(false);
         });
      return () => {
         active = false;
      };
   }, [academicYears, role, selectedYearId, token]);

   const allowedClassIds = useMemo(() => {
      if (role === 'ENSEIGNANT') {
         return new Set(
            (assignments || [])
               .filter((assignment) => assignment.class?._id)
               .map((assignment) => assignment.class._id)
         );
      }
      return null;
   }, [assignments, role]);

   const visibleEnrollments = useMemo(() => {
      return enrollments.filter((enrollment) => {
         const classId = enrollment.class?._id;
         if (enrollment.status !== 'APPROVED') return false;
         if (selectedYearId && enrollment.academicYear?._id !== selectedYearId)
            return false;
         if (selectedClassId && classId !== selectedClassId) return false;
         if (allowedClassIds && (!classId || !allowedClassIds.has(classId)))
            return false;
         return true;
      });
   }, [allowedClassIds, enrollments, selectedClassId, selectedYearId]);

   useEffect(() => {
      if (role === 'ENSEIGNANT') {
         if (!selectedYearId) {
            setResults([]);
            setLoading(false);
            return undefined;
         }
         let active = true;
         setLoading(true);
         setError('');
         apiRequest(
            `/results/teacher?academicYear=${encodeURIComponent(selectedYearId)}`,
            { token }
         )
            .then((items) => {
               if (active)
                  setResults(
                     items
                        .filter(resultHasEnteredGrades)
                        .sort(compareResultsByClassAndMerit)
                  );
            })
            .catch((requestError) => {
               if (active) {
                  setResults([]);
                  setError(requestError.message);
               }
            })
            .finally(() => {
               if (active) setLoading(false);
            });
         return () => {
            active = false;
         };
      }
      if (!visibleEnrollments.length) {
         setResults([]);
         setLoading(false);
         return undefined;
      }
      let active = true;
      setLoading(true);
      Promise.all(
         visibleEnrollments.map((enrollment) =>
            apiRequest(`/results/enrollments/${enrollment._id}`, { token })
         )
      )
         .then((items) => {
            if (!active) return;
            const sorted = items
               .filter(resultHasEnteredGrades)
               .sort(compareResultsByClassAndMerit);
            setResults(sorted);
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoading(false);
         });
      return () => {
         active = false;
      };
   }, [refreshKey, role, selectedYearId, token, visibleEnrollments]);

   const availableClasses = useMemo(() => {
      if (role === 'ENSEIGNANT') {
         const classMap = new Map();
         results.forEach((result) => {
            if (result.class?._id) classMap.set(result.class._id, result.class);
         });
         return [...classMap.values()].sort((first, second) =>
            `${first.name} ${first.level}`.localeCompare(
               `${second.name} ${second.level}`,
               'fr',
               { sensitivity: 'base' }
            )
         );
      }
      const filteredClasses = classes.filter((schoolClass) => {
         const matchesYear =
            !selectedYearId || schoolClass.academicYear?._id === selectedYearId;
         if (!matchesYear) return false;
         if (
            allowedClassIds &&
            (!schoolClass._id || !allowedClassIds.has(schoolClass._id))
         )
            return false;
         return true;
      });
      return filteredClasses.sort((first, second) =>
         first.name.localeCompare(second.name, 'fr', { sensitivity: 'base' })
      );
   }, [allowedClassIds, classes, role, results, selectedYearId]);

   const scopedResults = results.filter(
      (result) => !selectedClassId || result.class?._id === selectedClassId
   );
   const rankedResults = scopedResults
      .filter(
         (result) =>
            moduleFilter === 'ALL' ||
            Number.isFinite(result.modules?.[moduleFilter])
      )
      .sort((first, second) =>
         compareResultsByClassAndMerit(first, second, moduleFilter)
      );
   const normalizedStudentSearch = studentSearch.trim().toLocaleLowerCase('fr');
   const displayedResults = rankedResults.filter((result) =>
      `${result.student?.matricule || ''} ${result.student?.firstName || ''} ${result.student?.lastName || ''}`
         .toLocaleLowerCase('fr')
         .includes(normalizedStudentSearch)
   );
   const modulePrintRows =
      moduleFilter === 'ALL'
         ? []
         : displayedResults.flatMap((result) =>
              result.subjects.map((subject) => ({
                 result,
                 subject,
                 evaluation: subject.evaluations?.find(
                    (item) => item.period === moduleFilter
                 ),
              }))
           );
   const ranksByEnrollment = new Map();
   const classRanks = new Map();
   rankedResults.forEach((result) => {
      const classId = result.class?._id || 'unknown';
      const rank = (classRanks.get(classId) || 0) + 1;
      classRanks.set(classId, rank);
      ranksByEnrollment.set(String(result.enrollment), rank);
   });

   const printResults = () => {
      const cleanup = () => document.body.classList.remove('print-bulletin');
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };

   const finalizeSelectedResults = async () => {
      const scope = selectedClassId
         ? 'la classe sélectionnée'
         : 'toutes les classes de l’année sélectionnée';
      if (
         !window.confirm(
            `Valider et verrouiller définitivement toutes les notes soumises pour ${scope} ? Les notes manquantes, en brouillon ou en correction bloqueront l’opération.`
         )
      ) {
         return;
      }

      setError('');
      setNotice('');
      setIsFinalizing(true);
      try {
         const summary = await apiRequest('/results/finalize', {
            token,
            method: 'POST',
            body: {
               academicYearId: selectedYearId,
               ...(selectedClassId ? { classId: selectedClassId } : {}),
            },
         });
         setNotice(
            `${summary.updatedGrades} note(s) verrouillée(s) ; ${summary.finalResults} résultat(s) définitif(s).`
         );
         setRefreshKey((current) => current + 1);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setIsFinalizing(false);
      }
   };

   const moduleOptions = [
      { value: 'ALL', label: 'Tous modules' },
      { value: 'MODULE_1', label: 'Module 1' },
      { value: 'MODULE_2', label: 'Module 2' },
   ];

   const resultsPagination = usePagination(displayedResults, {
      pageSize: 20,
      resetKey: `${selectedClassId}|${moduleFilter}|${normalizedStudentSearch}`,
   });

   return (
      <Box component="section" className="bulletin-workspace">
         <Box
            component="header"
            className="bulletin-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box>
               <Typography
                  className="eyebrow"
                  sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '.12em' }}>
                  RÉSULTATS
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Classements académiques
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 0.5 }}>
                  {role === 'ENSEIGNANT'
                     ? 'Résultats des classes associées à vos notes saisies.'
                     : 'Les résultats provisoires évoluent avec les notes saisies et deviennent définitifs après validation complète.'}
               </Typography>
            </Box>
            <Avatar
               variant="rounded"
               sx={{
                  width: 54,
                  height: 54,
                  bgcolor: '#d6eee7',
                  color: '#15574f',
                  flexShrink: 0,
               }}>
               <FileText size={24} strokeWidth={1.7} />
            </Avatar>
         </Box>
         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         <Box component="section" className="panel bulletin-finder">
            <Box className="bulletin-finder-heading">
               <Typography
                  className="eyebrow"
                  sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '.12em' }}>
                  FILTRES
               </Typography>
               <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                  Résultats à consulter
               </Typography>
            </Box>
            <Box className="bulletin-select-grid">
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Année"
                  value={selectedYearId}
                  onChange={(event) => {
                     setSelectedYearId(event.target.value);
                     setSelectedClassId('');
                  }}>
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
                  label="Classe"
                  value={selectedClassId}
                  onChange={(event) => setSelectedClassId(event.target.value)}>
                  <MenuItem value="">Toutes les classes</MenuItem>
                  {availableClasses.map((schoolClass) => (
                     <MenuItem key={schoolClass._id} value={schoolClass._id}>
                        {schoolClass.name} · {schoolClass.level}
                     </MenuItem>
                  ))}
               </TextField>
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Module"
                  value={moduleFilter}
                  onChange={(event) => setModuleFilter(event.target.value)}>
                  {moduleOptions.map((option) => (
                     <MenuItem key={option.value} value={option.value}>
                        {option.label}
                     </MenuItem>
                  ))}
               </TextField>
            </Box>
         </Box>
         {notice && (
            <Alert severity="success" className="mb-4" role="status">
               {notice}
            </Alert>
         )}
         <Box component="section" className="panel bulletin-roster-panel">
            <Box className="panel-heading bulletin-roster-heading">
               <Box>
                  <Typography
                     className="eyebrow"
                     sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '.12em' }}>
                     CLASSEMENT
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                     {displayedResults.length} résultat
                     {displayedResults.length === 1 ? '' : 's'}
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                     {role === 'ENSEIGNANT'
                        ? 'Ordre de mérite calculé séparément pour chaque classe.'
                        : 'Ordre de mérite établi sur la moyenne générale finale, par classe.'}
                  </Typography>
               </Box>
               <Box className="table-actions">
                  {role === 'DIRECTEUR_ETUDES' && (
                     <Button
                        variant="contained"
                        startIcon={<LockKeyhole size={17} />}
                        onClick={finalizeSelectedResults}
                        disabled={
                           !selectedYearId ||
                           loading ||
                           isFinalizing ||
                           !scopedResults.some(
                              (result) => result.status !== 'FINAL'
                           )
                        }>
                        {isFinalizing ? 'Finalisation…' : 'Rendre définitifs'}
                     </Button>
                  )}
                  <Button
                     variant="contained"
                     startIcon={<Printer size={17} />}
                     onClick={printResults}
                     disabled={!displayedResults.length}>
                     {moduleFilter === 'ALL'
                        ? 'Imprimer le classement'
                        : 'Imprimer le détail du module'}
                  </Button>
               </Box>
            </Box>
            <Box className="results-search-row">
               <TextField
                  id="results-student-search"
                  size="small"
                  value={studentSearch}
                  onChange={(event) => setStudentSearch(event.target.value)}
                  label="Rechercher un élève"
                  placeholder="Nom, prénom ou matricule"
                  sx={{ minWidth: 280 }}
                  InputProps={{
                     startAdornment: (
                        <InputAdornment position="start">
                           <Search size={16} />
                        </InputAdornment>
                     ),
                  }}
               />
               <Typography className="muted" sx={{ fontSize: 13 }} aria-live="polite">
                  {displayedResults.length} sur {rankedResults.length} élèves
               </Typography>
            </Box>
            {loading ? (
               <LoadingState message="Chargement des résultats…" variant="table" rows={6} />
            ) : !displayedResults.length ? (
               <Typography sx={{ p: 3, color: 'text.secondary' }}>
                  {role === 'ENSEIGNANT'
                     ? 'Aucun résultat accessible pour cette sélection. Une classe apparaît ici dès qu’une note y a été saisie.'
                     : 'Aucun résultat disponible pour cette sélection. Vérifiez l’année, la classe ou la saisie des notes.'}
               </Typography>
            ) : (
               <>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Rang</th>
                           <th>Matricule</th>
                           <th>Élève</th>
                           <th>Classe</th>
                           <th>Moyenne</th>
                           {moduleFilter === 'ALL' && (
                              <>
                                 <th>Module 1</th>
                                 <th>Module 2</th>
                              </>
                           )}{' '}
                           {moduleFilter !== 'ALL' && (
                              <th>Module sélectionné</th>
                           )}
                           <th>Décision</th>
                           <th>Statut</th>
                           <th>Détail</th>
                        </tr>
                     </thead>
                     <tbody>
                        {resultsPagination.pageItems.map((result) => (
                           <tr key={result.enrollment}>
                              <td>
                                 {ranksByEnrollment.get(
                                    String(result.enrollment)
                                 )}
                              </td>
                              <td>{result.student?.matricule || '—'}</td>
                              <td>
                                 {result.student?.firstName}{' '}
                                 {result.student?.lastName}
                              </td>
                              <td>
                                 {result.class?.name || '—'} ·{' '}
                                 {result.class?.level || '—'}
                              </td>
                              <td>
                                 {formatScaledResult(
                                    result.average,
                                    result.scale
                                 )}
                              </td>
                              {moduleFilter === 'ALL' ? (
                                 <>
                                    <td>
                                       {result.modules?.MODULE_1 == null
                                          ? '—'
                                          : result.modules.MODULE_1.toFixed(2)}
                                    </td>
                                    <td>
                                       {result.modules?.MODULE_2 == null
                                          ? '—'
                                          : result.modules.MODULE_2.toFixed(2)}
                                    </td>
                                 </>
                              ) : (
                                 <td>
                                    {formatScaledResult(
                                       result.modules?.[moduleFilter],
                                       result.scale
                                    )}
                                 </td>
                              )}
                              <td>{result.decision || '—'}</td>
                              <td>
                                 <Chip
                                    size="small"
                                    label={result.status === 'FINAL' ? 'Définitif' : 'Provisoire'}
                                    color={result.status === 'FINAL' ? 'success' : 'warning'}
                                    variant="outlined"
                                 />
                              </td>
                              <td>
                                 <Button
                                    size="small"
                                    className="result-detail-trigger"
                                    onClick={() => setSelectedResult(result)}
                                    aria-label={`Voir le détail de ${result.student?.firstName || ''} ${result.student?.lastName || ''}`}>
                                    Détail
                                 </Button>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
               <Pagination pagination={resultsPagination} label="résultats" />
               </>
            )}
         </Box>
         {selectedResult && (
            <ModalDialog
               eyebrow="DOSSIER DE RÉSULTATS"
               title={
                  `${selectedResult.student?.firstName || ''} ${selectedResult.student?.lastName || ''}`.trim() ||
                  'Résultat élève'
               }
               onClose={() => setSelectedResult(null)}>
               <Box
                  className="result-detail-summary"
                  sx={{
                     display: 'grid',
                     gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(4, 1fr)' },
                     gap: 1.5,
                     mb: 2.5,
                  }}>
                  {[
                     {
                        label: 'CLASSE',
                        value: `${selectedResult.class?.name || '—'}${selectedResult.class?.level ? ` · ${selectedResult.class.level}` : ''}`,
                     },
                     {
                        label: 'MATRICULE',
                        value: selectedResult.student?.matricule || '—',
                     },
                     {
                        label: 'MOYENNE GÉNÉRALE',
                        value: formatScaledResult(selectedResult.average, selectedResult.scale),
                     },
                     {
                        label: 'DÉCISION',
                        value: selectedResult.decision || 'En attente',
                     },
                  ].map((item) => (
                     <Box
                        key={item.label}
                        sx={{
                           p: 1.75,
                           borderRadius: 2.5,
                           bgcolor: '#f1f8f5',
                           border: '1px solid rgba(21,87,79,.08)',
                        }}>
                        <Typography
                           component="span"
                           sx={{
                              display: 'block',
                              color: 'text.secondary',
                              fontSize: 11,
                              fontWeight: 800,
                              letterSpacing: '.08em',
                           }}>
                           {item.label}
                        </Typography>
                        <Typography component="strong" sx={{ fontSize: 14, fontWeight: 800 }}>
                           {item.value}
                        </Typography>
                     </Box>
                  ))}
               </Box>
               <div className="table-wrap result-detail-table">
                  <table>
                     <thead>
                        <tr>
                           <th>Matière</th>
                           <th>Module</th>
                           <th>Oral</th>
                           <th>Écrit</th>
                           <th>Composition</th>
                           <th>Moyenne</th>
                           <th>État</th>
                        </tr>
                     </thead>
                     <tbody>
                        {selectedResult.subjects?.flatMap((subject) => {
                           const evaluations = subject.evaluations?.length
                              ? subject.evaluations
                              : [null];
                           return evaluations.map((evaluation, index) => (
                              <tr
                                 key={`${subject.subject?._id || subject.subject}-${evaluation?.evaluation || index}`}>
                                 <td>{subject.subject?.name || '—'}</td>
                                 <td>
                                    {evaluation
                                       ? formatEvaluationPeriod(
                                            evaluation.period
                                         )
                                       : 'Aucune évaluation'}
                                 </td>
                                 <td>{evaluation?.components?.oral ?? '—'}</td>
                                 <td>
                                    {evaluation?.components?.written ?? '—'}
                                 </td>
                                 <td>
                                    {evaluation?.components?.composition ?? '—'}
                                 </td>
                                 <td>
                                    {formatScaledResult(
                                       evaluation?.score,
                                       subject.scale
                                    )}
                                 </td>
                                 <td>
                                    {evaluation
                                       ? formatGradeStatus(evaluation.status)
                                       : 'Non saisie'}
                                 </td>
                              </tr>
                           ));
                        })}
                     </tbody>
                  </table>
               </div>
            </ModalDialog>
         )}
         <section className="print-document results-print-document">
            <div className="print-brand">
               <UniversityLogo className="print-logo" />
               <p className="print-institution">IPROFIC Nelson Mandela</p>
            </div>
            <p className="eyebrow">
               {years.find((year) => year._id === selectedYearId)?.label ||
                  'ANNÉE SCOLAIRE'}
               {' · '}
               {availableClasses.find(
                  (schoolClass) => schoolClass._id === selectedClassId
               )?.name || 'Toutes les classes'}
            </p>
            <h2>
               {moduleFilter === 'ALL'
                  ? 'Classement général'
                  : `Résultats détaillés · ${moduleFilter === 'MODULE_1' ? 'Module 1' : 'Module 2'}`}
            </h2>
            {moduleFilter === 'ALL' ? (
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Rang</th>
                           <th>Matricule</th>
                           <th>Élève</th>
                           <th>Classe</th>
                           <th>Moyenne générale</th>
                           <th>Module 1</th>
                           <th>Module 2</th>
                           <th>Statut</th>
                        </tr>
                     </thead>
                     <tbody>
                        {displayedResults.map((result) => (
                           <tr key={result.enrollment}>
                              <td>
                                 {ranksByEnrollment.get(
                                    String(result.enrollment)
                                 )}
                              </td>
                              <td>{result.student?.matricule || '—'}</td>
                              <td>
                                 {result.student?.firstName}{' '}
                                 {result.student?.lastName}
                              </td>
                              <td>{result.class?.name || '—'}</td>
                              <td>
                                 {formatScaledResult(
                                    result.average,
                                    result.scale
                                 )}
                              </td>
                              <td>
                                 {formatScaledResult(
                                    result.modules?.MODULE_1,
                                    result.scale
                                 )}
                              </td>
                              <td>
                                 {formatScaledResult(
                                    result.modules?.MODULE_2,
                                    result.scale
                                 )}
                              </td>
                              <td>
                                 {result.status === 'FINAL'
                                    ? 'Définitif'
                                    : 'Provisoire'}
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            ) : (
               <>
                  <p>
                     Les moyennes du module sont affichées sur le barème global
                     propre à chaque inscription.
                  </p>
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
                              <th>Rang</th>
                              <th>Matricule</th>
                              <th>Élève</th>
                              <th>Matière</th>
                              <th>Coef.</th>
                              <th>Oral</th>
                              <th>Écrit</th>
                              <th>Composition</th>
                              <th>Moyenne matière / barème général</th>
                              <th>Moyenne module / barème global</th>
                              <th>État</th>
                           </tr>
                        </thead>
                        <tbody>
                           {modulePrintRows.map(
                              ({ result, subject, evaluation }) => (
                                 <tr
                                    key={`${result.enrollment}-${subject.subject?._id || subject.subject}`}>
                                    <td>
                                       {ranksByEnrollment.get(
                                          String(result.enrollment)
                                       )}
                                    </td>
                                    <td>{result.student?.matricule || '—'}</td>
                                    <td>
                                       {result.student?.firstName}{' '}
                                       {result.student?.lastName}
                                    </td>
                                    <td>{subject.subject?.name || '—'}</td>
                                    <td>{subject.coefficient}</td>
                                    <td>
                                       {evaluation?.components?.oral ?? '—'} /{' '}
                                       {subject.scale}
                                    </td>
                                    <td>
                                       {evaluation?.components?.written ?? '—'}{' '}
                                       / {subject.scale}
                                    </td>
                                    <td>
                                       {evaluation?.components?.composition ??
                                          '—'}{' '}
                                       / {subject.scale}
                                    </td>
                                    <td>
                                       {evaluation?.score == null
                                          ? '—'
                                          : `${evaluation.score.toFixed(2)} / ${subject.scale}`}
                                    </td>
                                    <td>
                                       {formatScaledResult(
                                          result.modules?.[moduleFilter],
                                          result.scale
                                       )}
                                    </td>
                                    <td>
                                       {evaluation
                                          ? gradeStatusLabels[
                                               evaluation.status
                                            ] || evaluation.status
                                          : 'Évaluation absente'}
                                    </td>
                                 </tr>
                              )
                           )}
                        </tbody>
                     </table>
                  </div>
               </>
            )}
         </section>
      </Box>
   );
}

export { ResultsBoardPanel };
