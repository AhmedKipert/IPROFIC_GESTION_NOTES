import { useEffect, useMemo, useState } from 'react';
import {
   Alert,
   Avatar,
   Box,
   Button,
   Chip,
   InputAdornment,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { Download, FileText, LockKeyhole, Printer, Search } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog.jsx';
import {
   TABLE_CARD_OPTIONS,
   ViewModeToggle,
} from '../../../shared/components/ui/ViewModeToggle.jsx';
import {
   RecordCardGrid,
   ResponsiveTableView,
} from '../../../shared/components/ui/ResponsiveTableView.jsx';
import { useResponsiveTableViewMode } from '../../../shared/utils/viewMode.js';
import {
   formatDecimal,
   formatEvaluationPeriod,
   formatGradeStatus,
} from '../../../shared/utils/format.js';
import { formatScaledResult, getAppreciation } from '../../../shared/utils/results.js';
import { repairMojibake } from '../../../shared/utils/text.js';
import { SETUP_ROLES } from '../../../shared/constants/roles.js';
import {
   activeAssetDataUrls,
   normalizeDocumentAssets,
} from '../../../shared/utils/documentAssets.js';
import { downloadResultsWorkbook } from '../../../shared/utils/resultsExport.js';

const PRINT_ORIENTATION_STYLE_ID = 'results-print-orientation';

const applyPrintOrientation = (orientation) => {
   document.getElementById(PRINT_ORIENTATION_STYLE_ID)?.remove();
   const style = document.createElement('style');
   style.id = PRINT_ORIENTATION_STYLE_ID;
   style.textContent =
      orientation === 'portrait'
         ? '@page { size: A4 portrait; margin: 14mm; }'
         : '@page { size: A4 landscape; margin: 10mm; }';
   document.head.appendChild(style);
   // Force le recalcul du style avant l’ouverture de la boîte d’impression.
   void document.body.offsetHeight;
};

const SCOPE_OPTIONS = [
   { value: 'CLASS', label: 'Résultats complets de la classe' },
   { value: 'MODULE', label: 'Résultats d’un module' },
   { value: 'SUBJECT', label: 'Résultats d’une matière' },
];

const scopeLabel = (scopeType, module, subjectName) => {
   if (scopeType === 'MODULE') {
      return module === 'MODULE_1' ? '1er module' : '2ème module';
   }
   if (scopeType === 'SUBJECT') return `Matière : ${subjectName || '—'}`;
   return 'Résultats complets de la classe';
};

const repairRecord = (record) =>
   Object.fromEntries(
      Object.entries(record || {}).map(([key, value]) => [
         key,
         repairMojibake(value),
      ])
   );

const averageLabel = (scopeType) => {
   if (scopeType === 'MODULE') return 'Moyenne';
   if (scopeType === 'SUBJECT') return 'M. de la matière';
   return 'M. annuelle';
};

function ResultsBoardPanel({ token, role, academicYears = [] }) {
   const [scopes, setScopes] = useState({
      academicYears: academicYears.map(repairRecord),
      programs: [],
      levels: [],
   });
   const [selectedYearId, setSelectedYearId] = useState('');
   const [selectedProgramId, setSelectedProgramId] = useState('');
   const [selectedLevel, setSelectedLevel] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [scopeType, setScopeType] = useState('CLASS');
   const [selectedModule, setSelectedModule] = useState('');
   const [selectedSubjectId, setSelectedSubjectId] = useState('');
   const [includeRanking, setIncludeRanking] = useState(true);
   const [subjectOptions, setSubjectOptions] = useState([]);
   const [results, setResults] = useState([]);
   const [studentSearch, setStudentSearch] = useState('');
   const [selectedResult, setSelectedResult] = useState(null);
   const [loadingScopes, setLoadingScopes] = useState(true);
   const [generating, setGenerating] = useState(false);
   const [isFinalizing, setIsFinalizing] = useState(false);
   const [generateOpen, setGenerateOpen] = useState(false);
   const [finalizeOpen, setFinalizeOpen] = useState(false);
   const [notice, setNotice] = useState('');
   const [error, setError] = useState('');
   const [viewMode, setViewMode] = useResponsiveTableViewMode();
   const [printOrientation, setPrintOrientation] = useState('landscape');
   const [documentImages, setDocumentImages] = useState(() =>
      normalizeDocumentAssets(null)
   );
   const [exporting, setExporting] = useState(false);

   useEffect(() => {
      let active = true;
      apiRequest('/document-assets', { token })
         .then((data) => {
            if (active) setDocumentImages(normalizeDocumentAssets(data));
         })
         .catch(() => {
            if (active) setDocumentImages(normalizeDocumentAssets(null));
         });
      return () => {
         active = false;
      };
   }, [token]);

   useEffect(() => {
      let active = true;
      const params = new URLSearchParams();
      if (selectedYearId) params.set('academicYear', selectedYearId);
      if (selectedProgramId) params.set('program', selectedProgramId);
      if (selectedLevel) params.set('level', selectedLevel);
      const query = params.toString();

      setLoadingScopes(true);
      apiRequest(`/results/scopes${query ? `?${query}` : ''}`, { token })
         .then((data) => {
            if (!active) return;
            setScopes({
               academicYears: (data.academicYears || []).map(repairRecord),
               programs: (data.programs || []).map(repairRecord),
               levels: (data.levels || []).map((item) => ({
                  ...item,
                  level: repairMojibake(item.level),
                  classes: (item.classes || []).map(repairRecord),
               })),
            });
            if (!selectedYearId && data.academicYears?.length) {
               const activeYear =
                  data.academicYears.find((year) => year.status === 'ACTIVE') ||
                  data.academicYears[0];
               setSelectedYearId(activeYear._id);
            }
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoadingScopes(false);
         });
      return () => {
         active = false;
      };
   }, [selectedLevel, selectedProgramId, selectedYearId, token]);

   useEffect(() => {
      if (!selectedClassId) {
         setSubjectOptions([]);
         return undefined;
      }
      let active = true;
      apiRequest(`/results/classes/${selectedClassId}/subjects`, { token })
         .then((data) => {
            if (!active) return;
            setSubjectOptions(
               (data.modules || []).flatMap((module) =>
                  module.subjects.map((subject) => ({
                     ...repairRecord(subject),
                     module: module.period,
                  }))
               )
            );
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         });
      return () => {
         active = false;
      };
   }, [selectedClassId, token]);

   const availablePrograms = scopes.programs || [];
   const availableClasses = useMemo(() => {
      const levels = selectedLevel
         ? (scopes.levels || []).filter((item) => item.level === selectedLevel)
         : scopes.levels || [];
      return levels.flatMap((item) => item.classes || []);
   }, [scopes.levels, selectedLevel]);

   const selectedYear = (scopes.academicYears || []).find(
      (year) => year._id === selectedYearId
   );
   const selectedProgram = availablePrograms.find(
      (program) => program._id === selectedProgramId
   );
   const selectedClass = availableClasses.find(
      (schoolClass) => schoolClass._id === selectedClassId
   );
   const selectedSubject = subjectOptions.find(
      (subject) => subject._id === selectedSubjectId
   );

   const resetSelection = (setter, value) => {
      setter(value);
      setSelectedClassId('');
      setSelectedSubjectId('');
      setSelectedModule('');
      setSubjectOptions([]);
      setResults([]);
      setNotice('');
   };

   const canGenerate = Boolean(
      selectedYearId &&
         selectedProgramId &&
         selectedClassId &&
         (scopeType === 'CLASS' ||
            (scopeType === 'MODULE' && selectedModule) ||
            (scopeType === 'SUBJECT' && selectedSubjectId))
   );

   const scopePayload = useMemo(
      () => ({
         academicYearId: selectedYearId,
         programId: selectedProgramId,
         level: selectedLevel,
         classId: selectedClassId,
         scopeType,
         includeRanking,
         ...(scopeType === 'MODULE' ? { module: selectedModule } : {}),
         ...(scopeType === 'SUBJECT'
            ? { subjectIds: selectedSubjectId ? [selectedSubjectId] : [] }
            : {}),
      }),
      [
         includeRanking,
         scopeType,
         selectedClassId,
         selectedLevel,
         selectedModule,
         selectedProgramId,
         selectedSubjectId,
         selectedYearId,
      ]
   );

   const normalizeResults = (items) =>
      items.map((item) => ({
         ...item,
         student: Object.fromEntries(
            Object.entries(item.studentInfo || {}).map(([key, value]) => [
               key,
               repairMojibake(value),
            ])
         ),
         class: {
            _id: item.class,
            ...Object.fromEntries(
               Object.entries(item.classInfo || {}).map(([key, value]) => [
                  key,
                  repairMojibake(value),
               ])
            ),
         },
         program: {
            _id: item.program,
            name: selectedProgram?.name || '',
            code: selectedProgram?.code || '',
         },
         academicYear: {
            _id: item.academicYear,
            label: selectedYear?.label || '',
         },
         subjects: (item.subjects || []).map((subject) => ({
            ...subject,
            scale: item.scale,
         })),
      }));

   const generateResults = async () => {
      setGenerateOpen(false);
      setError('');
      setNotice('');
      setGenerating(true);
      try {
         const data = await apiRequest('/results/generate', {
            token,
            method: 'POST',
            body: scopePayload,
         });
         setResults(normalizeResults(data.results || []));
         setNotice(
            `${data.summary?.studentCount || 0} résultat(s) généré(s)${
               data.summary?.version ? ` · version ${data.summary.version}` : ''
            }.`
         );
      } catch (requestError) {
         setResults([]);
         setError(requestError.message);
      } finally {
         setGenerating(false);
      }
   };

   const finalizeResults = async () => {
      setFinalizeOpen(false);
      setError('');
      setNotice('');
      setIsFinalizing(true);
      try {
         const summary = await apiRequest('/results/finalize', {
            token,
            method: 'POST',
            body: scopePayload,
         });
         setResults((current) =>
            current.map((result) => ({
               ...result,
               status: 'FINAL',
               reasons: (result.reasons || []).filter(
                  (reason) => !reason.endsWith('_NOT_VALIDATED')
               ),
            }))
         );
         setNotice(
            `${summary.updatedGrades} note(s) verrouillée(s) ; ${summary.finalResults} résultat(s) définitif(s).`
         );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setIsFinalizing(false);
      }
   };

   const rankedResults = useMemo(() => {
      const normalizedSearch = studentSearch.trim().toLocaleLowerCase('fr');
      return results
         .filter((result) =>
            `${result.student?.matricule || ''} ${result.student?.ina || ''} ${result.student?.firstName || ''} ${result.student?.lastName || ''}`
               .toLocaleLowerCase('fr')
               .includes(normalizedSearch)
         )
         .sort((first, second) => {
            const firstRank = Number.isFinite(first.rank) ? first.rank : 9999;
            const secondRank = Number.isFinite(second.rank) ? second.rank : 9999;
            return firstRank - secondRank;
         });
   }, [results, studentSearch]);

   const ranksByRecord = new Map(
      rankedResults.map((result) => [String(result.enrollment), result.rank])
   );
   const isClassScope = scopeType === 'CLASS';
   const resultsPagination = usePagination(rankedResults, {
      pageSize: 20,
      resetKey: `${selectedClassId}|${scopeType}|${selectedModule}|${selectedSubjectId}|${studentSearch}|${results.length}`,
   });

   const activeDocuments = useMemo(
      () => activeAssetDataUrls(documentImages),
      [documentImages]
   );

   const printResults = () => {
      const cleanup = () => {
         document.body.classList.remove(
            'print-bulletin',
            'print-portrait',
            'print-landscape'
         );
         document.getElementById(PRINT_ORIENTATION_STYLE_ID)?.remove();
      };
      document.body.classList.add('print-bulletin');
      document.body.classList.add(
         printOrientation === 'portrait' ? 'print-portrait' : 'print-landscape'
      );
      applyPrintOrientation(printOrientation);
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };

   const exportResults = async () => {
      setExporting(true);
      setError('');
      try {
         await downloadResultsWorkbook(results, {
            academicYearLabel: selectedYear?.label || '',
            scopeType,
            module: selectedModule,
            orientation: printOrientation,
            assets: activeDocuments,
         });
         setNotice('Classeur XLSX généré avec la structure officielle.');
      } catch (exportError) {
         setError(exportError.message || 'Export XLSX impossible.');
      } finally {
         setExporting(false);
      }
   };

   const renderAverage = (result) =>
      formatScaledResult(result.average, result.scale);

   return (
      <Box component="section" className="bulletin-workspace">
         <Box
            component="header"
            className="bulletin-hero"
            sx={{
               display: 'flex',
               alignItems: 'center',
               justifyContent: 'space-between',
               gap: 3,
            }}>
            <Box>
               <Typography
                  className="eyebrow"
                  sx={{
                     color: 'primary.main',
                     fontWeight: 800,
                     letterSpacing: '.12em',
                  }}>
                  RÉSULTATS
               </Typography>
               <Typography
                  component="h2"
                  sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Génération des résultats
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 0.5 }}>
                  Sélectionnez un périmètre académique, puis générez uniquement
                  les résultats concernés.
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
                  sx={{
                     color: 'primary.main',
                     fontWeight: 800,
                     letterSpacing: '.12em',
                  }}>
                  PÉRIMÈTRE
               </Typography>
               <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                  Sélection progressive
               </Typography>
            </Box>
            {loadingScopes ? (
               <LoadingState message="Chargement des périmètres…" variant="table" rows={3} />
            ) : (
               <Box className="bulletin-select-grid">
                  <TextField
                     select
                     size="small"
                     fullWidth
                     label="Année académique"
                     value={selectedYearId}
                     onChange={(event) =>
                        resetSelection(setSelectedYearId, event.target.value)
                     }>
                     {(scopes.academicYears || []).map((year) => (
                        <MenuItem key={year._id} value={year._id}>
                           {year.label}
                        </MenuItem>
                     ))}
                  </TextField>
                  <TextField
                     select
                     size="small"
                     fullWidth
                     disabled={!selectedYearId}
                     label="Filière"
                     value={selectedProgramId}
                     onChange={(event) =>
                        resetSelection(setSelectedProgramId, event.target.value)
                     }>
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
                     disabled={!selectedProgramId}
                     label="Niveau"
                     value={selectedLevel}
                     onChange={(event) =>
                        resetSelection(setSelectedLevel, event.target.value)
                     }>
                     {(scopes.levels || [])
                        .filter((item) =>
                           availableClasses.some(
                              (schoolClass) => schoolClass.level === item.level
                           )
                        )
                        .map((item) => (
                           <MenuItem key={item.level} value={item.level}>
                              {item.level}
                           </MenuItem>
                        ))}
                  </TextField>
                  <TextField
                     select
                     size="small"
                     fullWidth
                     disabled={!selectedLevel}
                     label="Classe"
                     value={selectedClassId}
                     onChange={(event) => {
                        setSelectedClassId(event.target.value);
                        setSelectedSubjectId('');
                        setSelectedModule('');
                        setResults([]);
                        setNotice('');
                     }}>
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
                     disabled={!selectedClassId}
                     label="Périmètre"
                     value={scopeType}
                     onChange={(event) => {
                        setScopeType(event.target.value);
                        setSelectedModule('');
                        setSelectedSubjectId('');
                        setResults([]);
                        setNotice('');
                     }}>
                     {SCOPE_OPTIONS.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                           {option.label}
                        </MenuItem>
                     ))}
                  </TextField>
                  <TextField
                     select
                     size="small"
                     fullWidth
                     disabled={!selectedClassId}
                     label="Classement"
                     value={String(includeRanking)}
                     onChange={(event) => {
                        setIncludeRanking(event.target.value === 'true');
                        setResults([]);
                        setNotice('');
                     }}>
                     <MenuItem value="true">Avec classement</MenuItem>
                     <MenuItem value="false">Sans classement</MenuItem>
                  </TextField>
                  <TextField
                     select
                     size="small"
                     fullWidth
                     label="Impression"
                     value={printOrientation}
                     onChange={(event) => setPrintOrientation(event.target.value)}>
                     <MenuItem value="portrait">Portrait</MenuItem>
                     <MenuItem value="landscape">Paysage</MenuItem>
                  </TextField>
                  {scopeType === 'MODULE' && (
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Module"
                        value={selectedModule}
                        onChange={(event) => {
                           setSelectedModule(event.target.value);
                           setResults([]);
                           setNotice('');
                        }}>
                        <MenuItem value="MODULE_1">1er module</MenuItem>
                        <MenuItem value="MODULE_2">2ème module</MenuItem>
                     </TextField>
                  )}
                  {scopeType === 'SUBJECT' && (
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Matière"
                        value={selectedSubjectId}
                        onChange={(event) => {
                           setSelectedSubjectId(event.target.value);
                           setResults([]);
                           setNotice('');
                        }}>
                        {subjectOptions.map((subject) => (
                           <MenuItem key={subject._id} value={subject._id}>
                              {subject.name} ·{' '}
                              {subject.module === 'MODULE_1'
                                 ? '1er module'
                                 : '2ème module'}
                           </MenuItem>
                        ))}
                     </TextField>
                  )}
               </Box>
            )}
            {(activeDocuments.cachet || activeDocuments.signature) && (
               <Box className="result-documents" sx={{ mt: 2 }}>
                  <Typography component="p" className="muted" sx={{ fontSize: 12 }}>
                     Cachet et signature actifs :{' '}
                     {[
                        activeDocuments.cachet && 'cachet',
                        activeDocuments.signature && 'signature',
                     ]
                        .filter(Boolean)
                        .join(' · ')}
                     .
                     {SETUP_ROLES.includes(role) &&
                        ' Modification possible dans Paramétrage.'}
                  </Typography>
               </Box>
            )}
            <Box className="table-actions" sx={{ mt: 2 }}>
               <Button
                  variant="contained"
                  disabled={!canGenerate || generating}
                  onClick={() => setGenerateOpen(true)}>
                  {generating ? 'Génération…' : 'Générer les résultats'}
               </Button>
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
                     sx={{
                        color: 'primary.main',
                        fontWeight: 800,
                        letterSpacing: '.12em',
                     }}>
                     RÉSULTATS GÉNÉRÉS
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                     {rankedResults.length} résultat
                     {rankedResults.length === 1 ? '' : 's'}
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                     {scopeLabel(
                        scopeType,
                        selectedModule,
                        selectedSubject?.name
                     )}{' '}
                     · classement strictement limité à la classe sélectionnée.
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
                           !canGenerate ||
                           !results.length ||
                           isFinalizing ||
                           !results.some((result) => result.status !== 'FINAL')
                        }>
                        {isFinalizing ? 'Finalisation…' : 'Rendre définitifs'}
                     </Button>
                  )}
                  <Button
                     variant="outlined"
                     startIcon={<Download size={17} />}
                     onClick={exportResults}
                     disabled={!results.length || exporting}>
                     {exporting ? 'Export…' : 'Exporter XLSX'}
                  </Button>
                  <Button
                     variant="contained"
                     startIcon={<Printer size={17} />}
                     onClick={printResults}
                     disabled={!rankedResults.length}>
                     Imprimer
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
                  {rankedResults.length} sur {results.length} élèves
               </Typography>
            </Box>
            {generating ? (
               <LoadingState message="Calcul des résultats…" variant="table" rows={6} />
            ) : !rankedResults.length ? (
               <Typography sx={{ p: 3, color: 'text.secondary' }}>
                  Aucun résultat généré. Sélectionnez un périmètre puis cliquez
                  sur « Générer les résultats ».
               </Typography>
            ) : (
               <>
                  <ResponsiveTableView
                     viewMode={viewMode}
                     cards={
                        <RecordCardGrid
                           items={resultsPagination.pageItems}
                           getKey={(result) => result.enrollment}
                           renderCard={(result) => (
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
                                          N° {result.rank ?? '—'} ·{' '}
                                          {result.student?.matricule || '—'}
                                       </span>
                                    </div>
                                 </div>
                                 <div className="record-card-badges">
                                    <Chip
                                       size="small"
                                       label={`Rang ${result.rank ?? '—'}`}
                                    />
                                    <Chip
                                       size="small"
                                       label={getAppreciation(result) || '—'}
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
                                       <dt>{averageLabel(scopeType)}</dt>
                                       <dd>{renderAverage(result)}</dd>
                                    </div>
                                    {isClassScope && (
                                       <>
                                          <div className="record-card-row">
                                             <dt>1er module</dt>
                                             <dd>
                                                {result.modules?.MODULE_1 == null
                                                   ? '—'
                                                   : formatDecimal(
                                                        result.modules.MODULE_1
                                                     )}
                                             </dd>
                                          </div>
                                          <div className="record-card-row">
                                             <dt>2ème module</dt>
                                             <dd>
                                                {result.modules?.MODULE_2 == null
                                                   ? '—'
                                                   : formatDecimal(
                                                        result.modules.MODULE_2
                                                     )}
                                             </dd>
                                          </div>
                                       </>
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
                                 <th>INA</th>
                                 <th>Élève</th>
                                 <th>Classe</th>
                                 <th>{averageLabel(scopeType)}</th>
                                 {isClassScope && (
                                    <>
                                       <th className="module-header">1er module</th>
                                       <th className="module-header">2ème module</th>
                                       <th>Appréciation</th>
                                    </>
                                 )}
                                 <th>Statut</th>
                                 <th>Détail</th>
                              </tr>
                           </thead>
                           <tbody>
                              {resultsPagination.pageItems.map((result) => (
                                 <tr key={result.enrollment}>
                                    <td>{result.rank ?? '—'}</td>
                                    <td>{result.student?.ina || '—'}</td>
                                    <td>
                                       {result.student?.firstName}{' '}
                                       {result.student?.lastName}
                                       <br />
                                       <small>
                                          {result.student?.matricule || '—'}
                                       </small>
                                    </td>
                                    <td>
                                       {result.class?.name || '—'} ·{' '}
                                       {result.class?.level || '—'}
                                    </td>
                                    <td>{renderAverage(result)}</td>
                                    {isClassScope && (
                                       <>
                                          <td>
                                             {result.modules?.MODULE_1 == null
                                                ? '—'
                                                : formatDecimal(
                                                     result.modules.MODULE_1
                                                  )}
                                          </td>
                                          <td>
                                             {result.modules?.MODULE_2 == null
                                                ? '—'
                                                : formatDecimal(
                                                     result.modules.MODULE_2
                                                  )}
                                          </td>
                                          <td>{getAppreciation(result) || '—'}</td>
                                       </>
                                    )}
                                    <td>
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
                     { label: 'INA', value: selectedResult.student?.ina || '—' },
                     {
                        label: averageLabel(scopeType).toUpperCase(),
                        value: renderAverage(selectedResult),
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
                                       ? formatEvaluationPeriod(evaluation.period)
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
            <p className="official-line results-motto">
               <span className="motto-travail">TRAVAIL</span>
               <span className="motto-justice">-JUSTICE</span>
               <span className="motto-solidarite">-SOLIDARITE</span>
            </p>
            <p className="official-line official-ministry">
               MINISTERE DE L'ENSEIGNEMENT TECHNIQUE DE LA FORMATION
               PROFESSIONELLE ET DE L'EMPLOI
            </p>
            <img
               className="results-header-banner"
               src="/attestation-header.png"
               alt="En-tête officiel IPROFIC"
            />
            <p className="eyebrow">
               SERVICE EXAMEN CONCOURS ET EVALUATIONS DU COMPLEXE
            </p>
            <h2>
               {isClassScope
                  ? 'RESULTATS DE FIN D’ANNEE'
                  : 'RESULTATS PAR PERIMETRE'}{' '}
               ({selectedYear?.label || 'ANNEE SCOLAIRE'})
            </h2>
            <p className="official-line">
               FILIERE : {(selectedProgram?.name || 'FILIERE').toUpperCase()} —
               NIVEAU : {selectedLevel || 'NIVEAU'} — CLASSE :{' '}
               {selectedClass?.name || 'CLASSE'}
            </p>
            <p className="official-line">
               {scopeLabel(scopeType, selectedModule, selectedSubject?.name).toUpperCase()}
            </p>
            <div className="table-wrap official-results-table">
               <table>
                  <thead>
                     <tr>
                        <th>N°</th>
                        <th>INA</th>
                        <th>PRENOMS</th>
                        <th>NOMS</th>
                        {isClassScope && (
                           <>
                              <th className="module-header">1er module</th>
                              <th className="module-header">2ème module</th>
                           </>
                        )}
                        <th>{averageLabel(scopeType).toUpperCase()}</th>
                        <th>RANG</th>
                        {isClassScope && <th>APPRECIATION</th>}
                     </tr>
                  </thead>
                  <tbody>
                     {rankedResults.map((result, index) => (
                        <tr key={result.enrollment}>
                           <td>{index + 1}</td>
                           <td>{result.student?.ina || '—'}</td>
                           <td>{result.student?.firstName || '—'}</td>
                           <td>{result.student?.lastName || '—'}</td>
                           {isClassScope && (
                              <>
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
                              </>
                           )}
                           <td>
                              {Number.isFinite(result.average)
                                 ? formatDecimal(result.average)
                                 : '—'}
                           </td>
                           <td>
                              {result.rank ?? '—'}
                              {result.rank === 1 ? 'er/ère' : 'ème'}
                           </td>
                           {isClassScope && <td>{getAppreciation(result) || '—'}</td>}
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
            <p className="official-date">
               Conakry, le ………/………./{new Date().getFullYear()}
            </p>
            <div className="official-signatures">
               <span>Le Directeur des Etudes</span>
               <span>Le Directeur du SEC</span>
               {activeDocuments.cachet && (
                  <img
                     className="official-asset stamp-asset"
                     src={activeDocuments.cachet}
                     alt="Cachet officiel"
                  />
               )}
               {activeDocuments.signature && (
                  <img
                     className="official-asset signature-asset"
                     src={activeDocuments.signature}
                     alt="Signature autorisée"
                  />
               )}
            </div>
         </section>

         <ConfirmDialog
            open={generateOpen}
            title="Générer ces résultats ?"
            description="Une nouvelle version du résultat sera enregistrée pour le périmètre sélectionné. Seuls les élèves de cette classe sont concernés."
            confirmLabel="Générer"
            busy={generating}
            error={error}
            onClose={() => setGenerateOpen(false)}
            onConfirm={generateResults}
         />
         <ConfirmDialog
            open={finalizeOpen}
            title="Rendre ces résultats définitifs ?"
            description="Les notes soumises seront validées et verrouillées définitivement pour ce périmètre. Cette action est irréversible."
            confirmLabel="Valider et verrouiller"
            severity="error"
            busy={isFinalizing}
            error={error}
            onClose={() => setFinalizeOpen(false)}
            onConfirm={finalizeResults}
         />
      </Box>
   );
}

export { ResultsBoardPanel };
