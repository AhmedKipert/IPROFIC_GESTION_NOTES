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
   MenuItem
} from '@mui/material';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { FileText, LockKeyhole, Printer, Search } from 'lucide-react';
import { gradeStatusLabels } from '../../../shared/constants/labels.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import {
   TABLE_CARD_OPTIONS,
   ViewModeToggle,
} from '../../../shared/components/ui/ViewModeToggle.jsx';
import {
   RecordCardGrid,
   ResponsiveTableView,
} from '../../../shared/components/ui/ResponsiveTableView.jsx';
import { useResponsiveTableViewMode } from '../../../shared/utils/viewMode.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog.jsx';
import {
   formatDecimal,
   formatEvaluationPeriod,
   formatGradeStatus,
} from '../../../shared/utils/format.js';
import { compareResultsByClassAndMerit } from '../../../shared/utils/results.js';
import { resultHasEnteredGrades } from '../../../shared/utils/results.js';
import { formatScaledResult } from '../../../shared/utils/results.js';
import {
   dedupeResults,
   getAppreciation,
   getResultScore,
   rankResults,
} from '../../../shared/utils/results.js';

function ResultsBoardPanel({
   token,
   role,
   assignments = [],
   academicYears = [],
}) {
   const [years, setYears] = useState(academicYears);
   const [classes, setClasses] = useState([]);
   const [programs, setPrograms] = useState([]);
   const [studentRecords, setStudentRecords] = useState([]);
   const [results, setResults] = useState([]);
   const [selectedYearId, setSelectedYearId] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [selectedProgramId, setSelectedProgramId] = useState('');
   const [moduleFilter, setModuleFilter] = useState('ALL');
   const [studentSearch, setStudentSearch] = useState('');
   const [selectedResult, setSelectedResult] = useState(null);
   const [loading, setLoading] = useState(true);
   const [isFinalizing, setIsFinalizing] = useState(false);
   const [finalizeOpen, setFinalizeOpen] = useState(false);
   const [refreshKey, setRefreshKey] = useState(0);
   const [notice, setNotice] = useState('');
   const [error, setError] = useState('');
   const [viewMode, setViewMode] = useResponsiveTableViewMode();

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
         setPrograms([]);
         setStudentRecords([]);
         setLoading(false);
         return () => {
            active = false;
         };
      }
      const rosterParams = new URLSearchParams();
      if (selectedYearId) rosterParams.set('academicYear', selectedYearId);
      if (selectedProgramId) rosterParams.set('program', selectedProgramId);
      if (selectedClassId) rosterParams.set('class', selectedClassId);
      const rosterQuery = rosterParams.toString();

      Promise.all([
         apiRequest('/academic-years', { token }),
         apiRequest('/classes', { token }),
         apiRequest(`/students/roster${rosterQuery ? `?${rosterQuery}` : ''}`, {
            token,
         }),
         apiRequest('/programs', { token }).catch(() => []),
      ])
         .then(([yearData, classData, recordData, programData]) => {
            if (!active) return;
            setYears(yearData);
            setClasses(classData);
            setStudentRecords(recordData);
            setPrograms(programData);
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
   }, [
      academicYears,
      role,
      selectedClassId,
      selectedProgramId,
      selectedYearId,
      token,
   ]);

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

   const visibleStudentRecords = useMemo(() => {
      return studentRecords.filter((record) => {
         const classId = record.class?._id;
         if (record.status !== 'APPROVED') return false;
         if (selectedYearId && record.academicYear?._id !== selectedYearId)
            return false;
         if (selectedProgramId && record.program?._id !== selectedProgramId)
            return false;
         if (selectedClassId && classId !== selectedClassId) return false;
         if (allowedClassIds && (!classId || !allowedClassIds.has(classId)))
            return false;
         return true;
      });
   }, [
      allowedClassIds,
      studentRecords,
      selectedClassId,
      selectedProgramId,
      selectedYearId,
   ]);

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
                     dedupeResults(items.filter(resultHasEnteredGrades)).sort(
                        compareResultsByClassAndMerit
                     )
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
      if (!visibleStudentRecords.length) {
         setResults([]);
         setLoading(false);
         return undefined;
      }
      let active = true;
      setLoading(true);
      Promise.all(
         visibleStudentRecords.map((record) =>
            apiRequest(`/results/students/${record._id}`, { token })
         )
      )
         .then((items) => {
            if (!active) return;
            const sorted = dedupeResults(
               items.filter(resultHasEnteredGrades)
            ).sort(compareResultsByClassAndMerit);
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
   }, [refreshKey, role, selectedYearId, token, visibleStudentRecords]);

   const availablePrograms = useMemo(() => {
      if (role === 'ENSEIGNANT') {
         const programMap = new Map();
         results.forEach((result) => {
            if (result.program?._id) {
               programMap.set(result.program._id, result.program);
            }
         });
         return [...programMap.values()].sort((first, second) =>
            first.name.localeCompare(second.name, 'fr', {
               sensitivity: 'base',
            })
         );
      }
      return [...programs].sort((first, second) =>
         first.name.localeCompare(second.name, 'fr', { sensitivity: 'base' })
      );
   }, [programs, results, role]);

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
         const matchesProgram =
            !selectedProgramId ||
            schoolClass.program?._id === selectedProgramId ||
            schoolClass.program === selectedProgramId;
         if (!matchesProgram) return false;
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
   }, [
      allowedClassIds,
      classes,
      role,
      results,
      selectedProgramId,
      selectedYearId,
   ]);

   const scopedResults = results.filter((result) => {
      if (selectedProgramId && result.program?._id !== selectedProgramId)
         return false;
      if (selectedClassId && result.class?._id !== selectedClassId) return false;
      return true;
   });
   const rankedResults = rankResults(
      dedupeResults(
         scopedResults.filter(
            (result) =>
               moduleFilter === 'ALL' ||
               Number.isFinite(result.modules?.[moduleFilter])
         )
      )
   );
   const normalizedStudentSearch = studentSearch.trim().toLocaleLowerCase('fr');
   const displayedResults = rankedResults.filter((result) =>
      `${result.student?.matricule || ''} ${result.student?.ina || ''} ${result.student?.firstName || ''} ${result.student?.lastName || ''}`
         .toLocaleLowerCase('fr')
         .includes(normalizedStudentSearch)
   );
   const ranksByRecord = new Map(
      rankedResults.map((result) => [String(result.enrollment), result.rank])
   );
   const printedPrograms = [
      ...new Set(
         displayedResults
            .map((result) => result.program?.name)
            .filter(Boolean)
      ),
   ];
   const printedLevels = [
      ...new Set(
         displayedResults
            .map((result) => result.class?.level)
            .filter(Boolean)
      ),
   ];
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
   const printResults = () => {
      const cleanup = () => document.body.classList.remove('print-bulletin');
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };

   const finalizeSelectedResults = async () => {
      setError('');
      setNotice('');
      setIsFinalizing(true);
      try {
         const summary = await apiRequest('/results/finalize', {
            token,
            method: 'POST',
            body: {
               academicYearId: selectedYearId,
               ...(selectedProgramId ? { programId: selectedProgramId } : {}),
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
                     setSelectedProgramId('');
                     setSelectedClassId('');
                  }}>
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
                  value={selectedProgramId}
                  onChange={(event) => {
                     setSelectedProgramId(event.target.value);
                     setSelectedClassId('');
                  }}>
                  <MenuItem value="">Toutes les filières</MenuItem>
                  {availablePrograms.map((program) => (
                     <MenuItem key={program._id} value={program._id}>
                        {program.name} · {program.code}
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
                        ? 'Ordre de mérite calculé par année, filière et niveau.'
                        : 'Ordre de mérite établi sur la moyenne annuelle, par année, filière et niveau.'}
                  </Typography>
               </Box>
               <Box className="table-actions">
                  <ViewModeToggle
                     value={viewMode}
                     onChange={setViewMode}
                     label="Mode d’affichage des résultats"
                     options={TABLE_CARD_OPTIONS}
                  />
                  {role === 'DIRECTEUR_ETUDES' && (
                     <Button
                        variant="contained"
                        startIcon={<LockKeyhole size={17} />}
                        onClick={() => setFinalizeOpen(true)}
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
               <ResponsiveTableView
                  viewMode={viewMode}
                  cards={
                     <RecordCardGrid
                        items={resultsPagination.pageItems}
                        getKey={(result) => result.enrollment}
                        renderCard={(result, index) => (
                           <>
                              <div className="record-card-head">
                                 <Avatar className="record-card-avatar">
                                    {(result.student?.firstName || '?').charAt(0)}
                                    {(result.student?.lastName || '').charAt(0)}
                                 </Avatar>
                                 <div className="record-card-heading">
                                    <span className="record-card-title">
                                       {result.student?.firstName}{' '}
                                       {result.student?.lastName}
                                    </span>
                                    <span className="record-card-subtitle">
                                       N° {index + 1} ·{' '}
                                       {result.student?.matricule || '—'}
                                    </span>
                                 </div>
                              </div>
                              <div className="record-card-badges">
                                 <Chip
                                    size="small"
                                    label={`Rang ${
                                       ranksByRecord.get(
                                          String(result.enrollment)
                                       ) ?? '—'
                                    }`}
                                 />
                                 <Chip
                                    size="small"
                                    label={getAppreciation(result)}
                                    color={
                                       getAppreciation(result) === 'Admis'
                                          ? 'success'
                                          : 'warning'
                                    }
                                    variant="outlined"
                                 />
                                 <Chip
                                    size="small"
                                    label={
                                       result.status === 'FINAL'
                                          ? 'Définitif'
                                          : 'Provisoire'
                                    }
                                    color={
                                       result.status === 'FINAL'
                                          ? 'success'
                                          : 'warning'
                                    }
                                    variant="outlined"
                                 />
                              </div>
                              <dl className="record-card-rows">
                                 <div className="record-card-row">
                                    <dt>Classe</dt>
                                    <dd>
                                       {result.class?.name || '—'} ·{' '}
                                       {result.class?.level || '—'}
                                    </dd>
                                 </div>
                                 <div className="record-card-row">
                                    <dt>INA</dt>
                                    <dd>{result.student?.ina || '—'}</dd>
                                 </div>
                                 <div className="record-card-row">
                                    <dt>M. annuelle</dt>
                                    <dd>
                                       {formatScaledResult(
                                          getResultScore(result),
                                          result.scale
                                       )}
                                    </dd>
                                 </div>
                                 {moduleFilter === 'ALL' ? (
                                    <>
                                       <div className="record-card-row">
                                          <dt>Module 1</dt>
                                          <dd>
                                             {result.modules?.MODULE_1 == null
                                                ? '—'
                                                : formatDecimal(result.modules.MODULE_1)}
                                          </dd>
                                       </div>
                                       <div className="record-card-row">
                                          <dt>Module 2</dt>
                                          <dd>
                                             {result.modules?.MODULE_2 == null
                                                ? '—'
                                                : formatDecimal(result.modules.MODULE_2)}
                                          </dd>
                                       </div>
                                    </>
                                 ) : (
                                    <div className="record-card-row">
                                       <dt>Module sélectionné</dt>
                                       <dd>
                                          {formatScaledResult(
                                             result.modules?.[moduleFilter],
                                             result.scale
                                          )}
                                       </dd>
                                    </div>
                                 )}
                              </dl>
                              <div className="record-card-actions">
                                 <Button
                                    size="small"
                                    variant="outlined"
                                    onClick={() => setSelectedResult(result)}>
                                    Voir le détail
                                 </Button>
                              </div>
                           </>
                        )}
                     />
                  }>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Rang</th>
                           <th>N°</th>
                           <th>INA</th>
                           <th>Élève</th>
                           <th>Classe</th>
                           <th>M. annuelle</th>
                           {moduleFilter === 'ALL' ? (
                              <>
                                 <th>Module 1</th>
                                 <th>Module 2</th>
                              </>
                           ) : (
                              <th>Module sélectionné</th>
                           )}
                           <th>Appréciation</th>
                           <th>Statut</th>
                           <th>Détail</th>
                        </tr>
                     </thead>
                     <tbody>
                        {resultsPagination.pageItems.map((result, index) => (
                           <tr key={result.enrollment}>
                              <td>
                                 {ranksByRecord.get(
                                    String(result.enrollment)
                                 ) ?? '—'}
                              </td>
                              <td>{index + 1}</td>
                              <td>{result.student?.ina || '—'}</td>
                              <td>
                                 {result.student?.firstName}{' '}
                                 {result.student?.lastName}
                                 <br />
                                 <small>{result.student?.matricule || '—'}</small>
                              </td>
                              <td>
                                 {result.class?.name || '—'} ·{' '}
                                 {result.class?.level || '—'}
                              </td>
                              <td>
                                 {formatScaledResult(
                                    getResultScore(result),
                                    result.scale
                                 )}
                              </td>
                              {moduleFilter === 'ALL' ? (
                                 <>
                                    <td>
                                       {result.modules?.MODULE_1 == null
                                          ? '—'
                                          : formatDecimal(result.modules.MODULE_1)}
                                    </td>
                                    <td>
                                       {result.modules?.MODULE_2 == null
                                          ? '—'
                                          : formatDecimal(result.modules.MODULE_2)}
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
                              <td>
                                 <Chip
                                    size="small"
                                    label={getAppreciation(result)}
                                    color={
                                       getAppreciation(result) === 'Admis'
                                          ? 'success'
                                          : 'warning'
                                    }
                                    variant="outlined"
                                 />
                              </td>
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
               </ResponsiveTableView>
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
                        label: 'INA',
                        value: selectedResult.student?.ina || '—',
                     },
                     {
                        label: 'MOYENNE ANNUELLE',
                        value: formatScaledResult(getResultScore(selectedResult), selectedResult.scale),
                     },
                     {
                        label: 'APPRÉCIATION',
                        value: getAppreciation(selectedResult),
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
            <p className="official-line">REPUBLIQUE DE GUINEE</p>
            <p className="official-line">TRAVAIL-JUSTICE-SOLIDARITE</p>
            <p className="official-line official-ministry">
               MINISTERE DE L'ENSEIGNEMENT TECHNIQUE DE LA FORMATION
               PROFESSIONELLE ET DE L'EMPLOI
            </p>
            <p className="eyebrow">
               SERVICE EXAMEN CONCOURS ET EVALUATIONS DU COMPLEXE
            </p>
            <h2>
               RESULTATS DE FIN D'ANNEE (
               {years.find((year) => year._id === selectedYearId)?.label ||
                  'ANNEE SCOLAIRE'}
               )
            </h2>
            <p className="official-line">
               FILIERE :{' '}
               {printedPrograms.length === 1
                  ? printedPrograms[0].toUpperCase()
                  : printedPrograms.length > 1
                    ? 'MULTI-FILIERES'
                    : 'FILIERE'}{' '}
               — NIVEAU :{' '}
               {printedLevels.length === 1
                  ? printedLevels[0]
                  : printedLevels.length > 1
                    ? 'MULTI-NIVEAUX'
                    : 'NIVEAU'}
            </p>
            {moduleFilter === 'ALL' ? (
               <div className="table-wrap official-results-table">
                  <table>
                     <thead>
                        <tr>
                           <th>N°</th>
                           <th>INA</th>
                           <th>PRENOMS</th>
                           <th>NOMS</th>
                           <th>MOY. 1ER MOD</th>
                           <th>MOY. 2E MOD</th>
                           <th>M. ANNUELLE</th>
                           <th>RANG</th>
                           <th>APPRECIATION</th>
                        </tr>
                     </thead>
                     <tbody>
                        {displayedResults.map((result, index) => (
                           <tr key={result.enrollment}>
                              <td>{index + 1}</td>
                              <td>{result.student?.ina || '—'}</td>
                              <td>{result.student?.firstName || '—'}</td>
                              <td>{result.student?.lastName || '—'}</td>
                              <td>
                                 {Number.isFinite(result.modules?.MODULE_1)
                                    ? formatDecimal(result.modules.MODULE_1)
                                    : '—'}
                              </td>
                              <td>
                                 {Number.isFinite(result.modules?.MODULE_2)
                                    ? formatDecimal(result.modules.MODULE_2)
                                    : '—'}
                              </td>
                              <td>
                                 {Number.isFinite(getResultScore(result))
                                    ? formatDecimal(getResultScore(result))
                                    : '—'}
                              </td>
                              <td>
                                 {ranksByRecord.get(
                                    String(result.enrollment)
                                 ) ?? '—'}
                                 {' '}
                                 {ranksByRecord.get(String(result.enrollment)) === 1
                                    ? 'er/ère'
                                    : 'ème'}
                              </td>
                              <td>{getAppreciation(result)}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            ) : (
               <>
                  <p>
                     Les moyennes du module sont affichées sur le barème global
                     propre à chaque dossier scolaire.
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
                                       {ranksByRecord.get(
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
                                          : `${formatDecimal(evaluation.score)} / ${subject.scale}`}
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
            <p className="official-date">
               Conakry, le ………/………./{new Date().getFullYear()}
            </p>
            <div className="official-signatures">
               <span>Le Directeur des Etudes</span>
               <span>Le Directeur du SEC</span>
            </div>
         </section>
            <ConfirmDialog
               open={finalizeOpen}
               title="Rendre les résultats définitifs ?"
               description="Les notes soumises seront validées et verrouillées définitivement. Cette action est irréversible."
               confirmLabel="Valider et verrouiller"
               severity="error"
               busy={isFinalizing}
               error={error}
               onClose={() => setFinalizeOpen(false)}
               onConfirm={async () => {
                  setFinalizeOpen(false);
                  await finalizeSelectedResults();
               }}
            />
      </Box>
   );
}

export { ResultsBoardPanel };
