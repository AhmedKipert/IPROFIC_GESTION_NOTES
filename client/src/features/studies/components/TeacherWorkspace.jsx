import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Chip,
   LinearProgress,
   TextField,
   Typography,
} from '@mui/material';
import { ClipboardCheck, Save } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { calculateGradeScore, isGradeEditable, pickPreferredEvaluation } from '../../../utils/gradeUtils.js';
import { usePagination } from '../../../utils/usePagination.js';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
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
import { formatGradeStatus } from '../../../shared/utils/format.js';
import { formatEvaluationStatus } from '../../../shared/utils/format.js';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatEvaluationType } from '../../../shared/utils/format.js';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

function TeacherWorkspace({
   token,
   assignments = [],
   evaluations = [],
   onRefresh = () => Promise.resolve(),
}) {
   const [selectedClassId, setSelectedClassId] = useState('');
   const [selectedId, setSelectedId] = useState('');
   const [rosterOpen, setRosterOpen] = useState(false);
   const [matriculeFilter, setMatriculeFilter] = useState('');
   const [viewMode, setViewMode] = useResponsiveTableViewMode();
   const [roster, setRoster] = useState([]);
   const [loadingRoster, setLoadingRoster] = useState(false);
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [savingId, setSavingId] = useState('');
   const [submitOpen, setSubmitOpen] = useState(false);
   const rosterRequestId = useRef(0);

   const classes = useMemo(() => {
      const grouped = new Map();
      assignments.forEach((assignment) => {
         if (!assignment.class?._id) return;
         const classId = assignment.class._id;
         if (!grouped.has(classId)) {
            grouped.set(classId, {
               _id: classId,
               name: assignment.class.name,
               level: assignment.class.level,
               academicYear: assignment.academicYear,
               assignments: [],
            });
         }
         grouped.get(classId).assignments.push(assignment);
      });
      return [...grouped.values()].sort((first, second) => {
         const left = `${first.name || ''} ${first.level || ''}`;
         const right = `${second.name || ''} ${second.level || ''}`;
         return left.localeCompare(right, 'fr', { sensitivity: 'base' });
      });
   }, [assignments]);

   useEffect(() => {
      if (!classes.length) {
         setSelectedClassId('');
         setSelectedId('');
         setRosterOpen(false);
         setRoster([]);
         return;
      }
      if (
         !selectedClassId ||
         !classes.some((schoolClass) => schoolClass._id === selectedClassId)
      ) {
         setSelectedClassId(classes[0]._id);
      }
   }, [classes, selectedClassId]);

   const selectedClass =
      classes.find((schoolClass) => schoolClass._id === selectedClassId) ||
      null;
   const selectedClassAssignments = selectedClass?.assignments || [];
   const selectedClassAssignmentIds = new Set(
      selectedClassAssignments.map((assignment) => String(assignment._id))
   );
   const classEvaluations = evaluations.filter((evaluation) => {
      const assignmentId =
         typeof evaluation.assignment === 'string'
            ? evaluation.assignment
            : evaluation.assignment?._id;
      return (
         assignmentId && selectedClassAssignmentIds.has(String(assignmentId))
      );
   });
   const assignmentEvaluationMap = new Map(
      selectedClassAssignments.map((assignment) => {
         const assignmentEvaluations = classEvaluations.filter(
            (evaluation) =>
               String(
                  typeof evaluation.assignment === 'string'
                     ? evaluation.assignment
                     : evaluation.assignment?._id
               ) === String(assignment._id)
         );
         return [String(assignment._id), assignmentEvaluations];
      })
   );

   const loadRoster = useCallback(
      async (evaluationId = selectedId) => {
         if (!evaluationId) {
            setRoster([]);
            return;
         }
         const requestId = ++rosterRequestId.current;
         setError('');
         setLoadingRoster(true);
         try {
            const data = await apiRequest(
               `/evaluations/${evaluationId}/roster`,
               { token }
            );
            if (requestId === rosterRequestId.current) setRoster(data);
         } catch (requestError) {
            if (requestId === rosterRequestId.current) {
               setRoster([]);
               setError(requestError.message);
            }
         } finally {
            if (requestId === rosterRequestId.current) setLoadingRoster(false);
         }
      },
      [selectedId, token]
   );

   useEffect(() => {
      if (!selectedClassId) {
         return;
      }

      if (!classEvaluations.length) {
         setSelectedId('');
         setRosterOpen(false);
         setRoster([]);
         return;
      }

      const selectedEvaluationIsValid =
         selectedId &&
         classEvaluations.some(
            (evaluation) => String(evaluation._id) === String(selectedId)
         );

      if (selectedEvaluationIsValid) {
         return;
      }

      const preferredEvaluation = pickPreferredEvaluation(classEvaluations);
      const preferredId = preferredEvaluation
         ? String(preferredEvaluation._id)
         : '';

      if (!preferredId) {
         return;
      }

      setSelectedId(preferredId);
      setRosterOpen(true);
      setMatriculeFilter('');
      setError('');
      setNotice('');
      setRoster([]);
      loadRoster(preferredId);
   }, [classEvaluations, loadRoster, selectedClassId, selectedId]);

   const changeGradeComponent = (enrollmentId, component, rawValue) => {
      setRoster((current) =>
         current.map((row) =>
            row.enrollment === enrollmentId
               ? {
                    ...row,
                    grade: {
                       ...(row.grade || {}),
                       dirty: true,
                       components: {
                          oral: null,
                          written: null,
                          composition: null,
                          ...row.grade?.components,
                          [component]: rawValue,
                       },
                    },
                 }
               : row
         )
      );
   };

   const saveGrade = async (row) => {
      setError('');
      setNotice('');
      const components = Object.fromEntries(
         ['oral', 'written', 'composition'].map((component) => {
            const value = row.grade?.components?.[component];
            return [
               component,
               value === '' || value === null || value === undefined
                  ? null
                  : Number(value),
            ];
         })
      );
      if (
         Object.values(components).some(
            (value) =>
               value !== null &&
               (!Number.isFinite(value) || value < 0 || value > selected.scale)
         )
      ) {
         setError(
            `Chaque note doit être comprise entre 0 et ${selected.scale}.`
         );
         return;
      }
      setSavingId(row.enrollment);
      try {
         await apiRequest(`/evaluations/${selectedId}/grades`, {
            token,
            method: 'POST',
            body: {
               enrollment: row.enrollment,
               components,
            },
         });
         setNotice(
            `Note enregistrée pour ${row.student?.firstName} ${row.student?.lastName}.`
         );
         await loadRoster(selectedId);
         await onRefresh();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setSavingId('');
      }
   };

   const submitGrades = async () => {
      setError('');
      setNotice('');
      try {
         await apiRequest(`/evaluations/${selectedId}/submit`, {
            token,
            method: 'PATCH',
         });
         setNotice(
            'Les notes renseignées ont été soumises au Directeur des études.'
         );
         await loadRoster(selectedId);
         await onRefresh();
      } catch (requestError) {
         setError(requestError.message);
      }
   };

   const selected =
      classEvaluations.find((item) => item._id === selectedId) || null;
   const completeRoster =
      roster.length > 0 &&
      roster.every((row) =>
         ['oral', 'written', 'composition'].every((component) => {
            const value = row.grade?.components?.[component];
            const score = Number(value);
            return (
               value !== null &&
               value !== '' &&
               value !== undefined &&
               Number.isFinite(score) &&
               score >= 0 &&
               score <= (selected?.scale ?? 0) &&
               !row.grade?.dirty
            );
         })
      );
   const savedGradeCount = roster.filter(
      (row) => row.grade?.status && row.grade.status !== 'NOT_ENTERED'
   ).length;
   const dirtyGradeCount = roster.filter((row) => row.grade?.dirty).length;
   const hasSubmittableGrades = roster.some((row) =>
      ['DRAFT', 'NEEDS_CORRECTION'].includes(row.grade?.status)
   );
   const normalizedMatricule = matriculeFilter.trim().toLocaleUpperCase('fr');
   const visibleRoster = roster.filter(
      (row) =>
         !normalizedMatricule ||
         row.student?.matricule
            ?.toLocaleUpperCase('fr')
            .includes(normalizedMatricule)
   );
   const rosterPagination = usePagination(visibleRoster, {
      pageSize: 20,
      resetKey: `${selectedClassId}|${selectedId}|${normalizedMatricule}`,
   });

   return (
      <Box
         component="section"
         id="teacher-workspace"
         className="panel activity-panel teacher-workspace">
         <Box className="panel-heading">
            <Box>
               <Typography component="p" sx={eyebrowSx}>
                  ESPACE DE TRAVAIL
               </Typography>
               <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                  Saisie des notes
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                  Choisissez une classe, une matière et une évaluation, puis
                  saisissez les notes des élèves.
               </Typography>
            </Box>
         </Box>
         <aside className="teacher-class-list">
            <Box className="teacher-class-heading">
               <Typography component="p" sx={eyebrowSx}>
                  ÉTAPE 1 · MES CLASSES
               </Typography>
               <Chip
                  size="small"
                  variant="outlined"
                  label={`${classes.length} affectée${classes.length === 1 ? 'e' : 's'}`}
               />
               <ViewModeToggle
                  value={viewMode}
                  onChange={setViewMode}
                  label="Mode d’affichage des notes"
                  options={TABLE_CARD_OPTIONS}
               />
            </Box>
            {classes.length ? (
               classes.map((schoolClass) => (
                  <Button
                     type="button"
                     key={schoolClass._id}
                     className={`evaluation-choice ${selectedClassId === schoolClass._id ? 'evaluation-selected' : ''}`}
                     onClick={() => {
                        setSelectedClassId(schoolClass._id);
                        rosterRequestId.current += 1;
                        setSelectedId('');
                        setRosterOpen(false);
                        setLoadingRoster(false);
                        setRoster([]);
                        setMatriculeFilter('');
                        setError('');
                        setNotice('');
                     }}
                     sx={{
                        textTransform: 'none',
                        textAlign: 'left',
                        justifyContent: 'flex-start',
                        p: 1.5,
                        borderRadius: 2.5,
                     }}>
                     <span>
                        <strong>{schoolClass.name}</strong>
                        <small>
                           {schoolClass.level || 'Niveau non renseigné'} ·{' '}
                           {schoolClass.academicYear?.label ||
                              'Année non renseignée'}{' '}
                           · Ouvrir la classe
                        </small>
                     </span>
                     <Chip
                        size="small"
                        variant="outlined"
                        label={`${schoolClass.assignments.length} mat.`}
                        sx={{ ml: 'auto' }}
                     />
                  </Button>
               ))
            ) : (
               <p className="muted">
                  Aucune classe ne vous est affectée pour cette année.
               </p>
            )}
         </aside>
         <div className="teacher-workspace-layout">

            <div>
               {selectedClass && (
                  <div className="teacher-class-detail">
                     <Box className="panel-heading roster-heading">
                        <Box>
                           <Typography component="p" sx={eyebrowSx}>
                              ÉTAPE 2 · CLASSE SÉLECTIONNÉE
                           </Typography>
                           <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                              {selectedClass.name} · {selectedClass.level}
                           </Typography>
                           <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                              {selectedClass.academicYear?.label ||
                                 'Année non renseignée'}{' '}
                              · {selectedClass.assignments.length} matière
                              {selectedClass.assignments.length > 1 ? 's' : ''}
                           </Typography>
                        </Box>
                     </Box>

                     <div className="evaluation-list">
                        {selectedClassAssignments.length ? (
                           selectedClassAssignments.map((assignment) => {
                              const assignmentEvaluations =
                                 assignmentEvaluationMap.get(
                                    String(assignment._id)
                                 ) || [];
                              const activeEvaluation = assignmentEvaluations[0];
                              return (
                                 <Button
                                    type="button"
                                    className={`evaluation-choice ${selectedId === activeEvaluation?._id ? 'evaluation-selected' : ''}`}
                                    key={assignment._id}
                                    onClick={() => {
                                       if (!activeEvaluation) {
                                          setError(
                                             'Aucune évaluation n’a encore été créée pour cette matière.'
                                          );
                                          return;
                                       }
                                       setSelectedId(activeEvaluation._id);
                                       setRosterOpen(true);
                                       setMatriculeFilter('');
                                       setError('');
                                       setNotice('');
                                       setRoster([]);
                                       loadRoster(activeEvaluation._id);
                                    }}
                                    sx={{
                                       textTransform: 'none',
                                       textAlign: 'left',
                                       justifyContent: 'flex-start',
                                       p: 1.5,
                                       borderRadius: 2.5,
                                    }}>
                                    <span>
                                       <strong>
                                          {assignment.subject?.name ||
                                             'Matière non renseignée'}
                                       </strong>
                                       <small>
                                          {activeEvaluation
                                             ? `${activeEvaluation.name} · ${formatEvaluationPeriod(activeEvaluation.period)} · ${formatEvaluationType(activeEvaluation.type)}`
                                             : 'Matière affectée sans évaluation'}
                                       </small>
                                    </span>
                                    <Chip
                                       size="small"
                                       variant="outlined"
                                       label={
                                          activeEvaluation
                                             ? `Voir les élèves · ${formatEvaluationStatus(activeEvaluation.status).toLocaleLowerCase('fr')}`
                                             : 'À configurer'
                                       }
                                       sx={{ ml: 'auto' }}
                                    />
                                 </Button>
                              );
                           })
                        ) : (
                           <p className="muted teacher-empty-evaluations">
                              Aucune matière n’est affectée à cette classe.
                           </p>
                        )}
                     </div>

                     {!rosterOpen && classEvaluations.length > 0 && (
                        <p className="teacher-roster-prompt">
                           Choisissez une évaluation pour afficher sa liste
                           d’élèves.
                        </p>
                     )}

                     {selected && rosterOpen && (
                        <div>
                           <Box className="panel-heading roster-heading">
                              <Box>
                                 <Typography component="p" sx={eyebrowSx}>
                                    ÉTAPE 3 · BARÈME : {selected.scale}
                                 </Typography>
                                 <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                                    Notes des élèves
                                 </Typography>
                              </Box>
                              <Button
                                 variant="contained"
                                 startIcon={<ClipboardCheck size={17} />}
                                 disabled={
                                    selected.status !== 'OPEN' ||
                                    !completeRoster ||
                                    !hasSubmittableGrades
                                 }
                                 onClick={() => setSubmitOpen(true)}>
                                 Soumettre les notes
                              </Button>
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
                           {selected.status !== 'OPEN' && (
                              <Alert severity="error" className="mb-4">
                                 Cette évaluation est clôturée : les notes sont
                                 consultables, mais ne peuvent plus être saisies
                                 ni modifiées.
                              </Alert>
                           )}
                           <MatriculeFilter
                              id="teacher-roster-matricule"
                              value={matriculeFilter}
                              onChange={setMatriculeFilter}
                              count={visibleRoster.length}
                              total={roster.length}
                           />
                           <Typography
                              component="div"
                              className="grade-entry-note"
                              sx={{ color: 'text.secondary', fontSize: 13 }}>
                              Saisissez les trois composantes sur{' '}
                              {selected.scale} puis enregistrez chaque élève.
                              Quand toute la liste est complète, soumettez les
                              notes pour contrôle.
                           </Typography>
                           <Box className="teacher-roster-progress">
                              <Box>
                                 <Typography component="strong" sx={{ fontSize: 13, fontWeight: 700 }}>
                                    {savedGradeCount} / {roster.length} notes
                                    enregistrées
                                 </Typography>
                                 <Typography component="span" sx={{ display: 'block', color: 'text.secondary', fontSize: 12 }}>
                                    {dirtyGradeCount
                                       ? `${dirtyGradeCount} ligne${dirtyGradeCount === 1 ? '' : 's'} à enregistrer`
                                       : 'Chaque élève s’enregistre individuellement'}
                                 </Typography>
                              </Box>
                              <LinearProgress
                                 variant="determinate"
                                 value={Math.round(
                                    (savedGradeCount /
                                       Math.max(roster.length, 1)) *
                                       100
                                 )}
                                 aria-label={`${savedGradeCount} notes enregistrées sur ${roster.length}`}
                                 sx={{ flex: 1, height: 8, borderRadius: 4 }}
                              />
                           </Box>
                           {loadingRoster && (
                              <LoadingState message="Chargement de la liste des élèves…" />
                           )}
                           <ResponsiveTableView
                              viewMode={viewMode}
                              cards={
                                 <RecordCardGrid
                                    items={rosterPagination.pageItems}
                                    getKey={(row) => row.enrollment}
                                    renderCard={(row) => {
                                       const components = row.grade?.components || {};
                                       const disabled =
                                          selected.status !== 'OPEN' ||
                                          !isGradeEditable(row.grade);
                                       const gradeInput = (component, label) => (
                                          <TextField
                                             size="small"
                                             type="number"
                                             value={components[component] ?? ''}
                                             disabled={disabled}
                                             onChange={(event) =>
                                                changeGradeComponent(
                                                   row.enrollment,
                                                   component,
                                                   event.target.value
                                                )
                                             }
                                             inputProps={{
                                                className:
                                                   'score-input grade-component-input',
                                                min: 0,
                                                max: selected.scale,
                                                step: 'any',
                                                inputMode: 'decimal',
                                                'aria-label': `${label} de ${row.student?.firstName || ''} ${row.student?.lastName || ''}`,
                                             }}
                                             sx={{ width: 90 }}
                                          />
                                       );
                                       const average = calculateGradeScore(
                                          components,
                                          selected.componentWeights
                                       );
                                       return (
                                          <>
                                             <div className="record-card-head">
                                                <div className="record-card-heading">
                                                   <span className="record-card-title">
                                                      {row.student?.firstName}{' '}
                                                      {row.student?.lastName}
                                                   </span>
                                                   <span className="record-card-subtitle">
                                                      {row.student?.matricule}
                                                   </span>
                                                </div>
                                             </div>
                                             <dl className="record-card-rows">
                                                <div className="record-card-row">
                                                   <dt>Oral / {selected.scale}</dt>
                                                   <dd>{gradeInput('oral', 'Note orale')}</dd>
                                                </div>
                                                <div className="record-card-row">
                                                   <dt>Écrit / {selected.scale}</dt>
                                                   <dd>{gradeInput('written', 'Note écrite')}</dd>
                                                </div>
                                                <div className="record-card-row">
                                                   <dt>
                                                      Composition / {selected.scale}
                                                   </dt>
                                                   <dd>
                                                      {gradeInput(
                                                         'composition',
                                                         'Note de composition'
                                                      )}
                                                   </dd>
                                                </div>
                                                <div className="record-card-row">
                                                   <dt>Moyenne</dt>
                                                   <dd>
                                                      <strong className="grade-average-preview">
                                                         {average === null
                                                            ? '—'
                                                            : average.toFixed(2)}
                                                      </strong>
                                                   </dd>
                                                </div>
                                                <div className="record-card-row">
                                                   <dt>État</dt>
                                                   <dd>
                                                      {formatGradeStatus(
                                                         row.grade?.status
                                                      )}
                                                   </dd>
                                                </div>
                                             </dl>
                                             <div className="record-card-actions">
                                                {row.grade?.status === 'LOCKED' ? (
                                                   <span className="muted">
                                                      Note verrouillée · demande via
                                                      la direction
                                                   </span>
                                                ) : (
                                                   <Button
                                                      size="small"
                                                      startIcon={<Save size={15} />}
                                                      disabled={
                                                         disabled ||
                                                         savingId === row.enrollment
                                                      }
                                                      onClick={() => saveGrade(row)}>
                                                      {savingId === row.enrollment
                                                         ? 'Enregistrement…'
                                                         : 'Enregistrer'}
                                                   </Button>
                                                )}
                                             </div>
                                          </>
                                       );
                                    }}
                                 />
                              }>
                              <div className="table-wrap">
                                 <table>
                                    <thead>
                                       <tr>
                                          <th>Matricule</th>
                                       <th>Élève</th>
                                       <th>Oral / {selected.scale}</th>
                                       <th>Écrit / {selected.scale}</th>
                                       <th>Composition / {selected.scale}</th>
                                       <th>Moyenne</th>
                                       <th>État</th>
                                       <th />
                                    </tr>
                                 </thead>
                                 <tbody>
                                    {rosterPagination.pageItems.map((row) => {
                                       const components =
                                          row.grade?.components || {};
                                       const disabled =
                                          selected.status !== 'OPEN' ||
                                          !isGradeEditable(row.grade);
                                       const componentInput = (
                                          component,
                                          label
                                       ) => (
                                          <TextField
                                             size="small"
                                             type="number"
                                             value={components[component] ?? ''}
                                             disabled={disabled}
                                             onChange={(event) =>
                                                changeGradeComponent(
                                                   row.enrollment,
                                                   component,
                                                   event.target.value
                                                )
                                             }
                                             inputProps={{
                                                className:
                                                   'score-input grade-component-input',
                                                min: 0,
                                                max: selected.scale,
                                                step: 'any',
                                                inputMode: 'decimal',
                                                'aria-label': `${label} de ${row.student?.firstName || ''} ${row.student?.lastName || ''}`,
                                             }}
                                             sx={{ width: 80 }}
                                          />
                                       );
                                       const average = calculateGradeScore(
                                          components,
                                          selected.componentWeights
                                       );
                                       return (
                                          <tr key={row.enrollment}>
                                             <td>{row.student?.matricule}</td>
                                             <td>
                                                {row.student?.firstName}{' '}
                                                {row.student?.lastName}
                                             </td>
                                             <td>
                                                {componentInput(
                                                   'oral',
                                                   'Note orale'
                                                )}
                                             </td>
                                             <td>
                                                {componentInput(
                                                   'written',
                                                   'Note écrite'
                                                )}
                                             </td>
                                             <td>
                                                {componentInput(
                                                   'composition',
                                                   'Note de composition'
                                                )}
                                             </td>
                                             <td>
                                                <strong className="grade-average-preview">
                                                   {average === null
                                                      ? '—'
                                                      : average.toFixed(2)}
                                                </strong>
                                             </td>
                                             <td>
                                                <Chip
                                                   size="small"
                                                   variant="outlined"
                                                   label={formatGradeStatus(
                                                      row.grade?.status
                                                   )}
                                                   color={
                                                      row.grade?.status ===
                                                      'VALIDATED'
                                                         ? 'success'
                                                         : row.grade?.status ===
                                                             'SUBMITTED'
                                                           ? 'info'
                                                           : row.grade?.status ===
                                                               'NEEDS_CORRECTION'
                                                             ? 'warning'
                                                             : 'default'
                                                   }
                                                />
                                                {row.grade
                                                   ?.correctionReason && (
                                                   <small className="correction-reason">
                                                      {
                                                         row.grade
                                                            .correctionReason
                                                      }
                                                   </small>
                                                )}
                                                {row.grade?.correctionRequest
                                                   ?.status === 'REJECTED' &&
                                                   row.grade.correctionRequest
                                                      .reviewReason && (
                                                      <small className="correction-reason">
                                                         Refus ADMIN :{' '}
                                                         {
                                                            row.grade
                                                               .correctionRequest
                                                               .reviewReason
                                                         }
                                                      </small>
                                                   )}
                                             </td>
                                             <td>
                                                {row.grade?.status ===
                                                'LOCKED' ? (
                                                   <span className="muted">
                                                      Note verrouillée · demande
                                                      via la direction
                                                   </span>
                                                ) : (
                                                   <Button
                                                      size="small"
                                                      startIcon={<Save size={15} />}
                                                      disabled={
                                                         disabled ||
                                                         savingId ===
                                                            row.enrollment
                                                      }
                                                      onClick={() =>
                                                         saveGrade(row)
                                                      }>
                                                      {savingId ===
                                                      row.enrollment
                                                         ? 'Enregistrement…'
                                                         : 'Enregistrer'}
                                                   </Button>
                                                )}
                                             </td>
                                          </tr>
                                       );
                                    })}
                                    {!visibleRoster.length && (
                                       <tr>
                                          <td
                                             colSpan="8"
                                             className="empty-cell">
                                             {loadingRoster ? (
                                                <LoadingState message="Chargement de la liste…" />
                                             ) : roster.length ? (
                                                'Aucun élève ne correspond à ce matricule.'
                                             ) : (
                                                'Aucun élève avec dossier scolaire actif dans cette classe.'
                                             )}
                                          </td>
                                       </tr>
                                    )}
                                 </tbody>
                              </table>
                           </div>
                           </ResponsiveTableView>
                        </div>
                     )}
                  </div>
               )}
            </div>
         </div>
            <ConfirmDialog
               open={submitOpen}
               title="Soumettre les notes ?"
               description="Les notes de cette évaluation seront envoyées au Directeur des études pour contrôle. Vérifiez qu’aucune note n’est manquante ou non enregistrée."
               confirmLabel="Soumettre les notes"
               severity="warning"
               error={error}
               onClose={() => setSubmitOpen(false)}
               onConfirm={async () => {
                  setSubmitOpen(false);
                  await submitGrades();
               }}
            />
      </Box>
   );
}

export { TeacherWorkspace };
