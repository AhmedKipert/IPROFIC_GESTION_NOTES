import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { calculateGradeScore, isGradeEditable, pickPreferredEvaluation } from '../../../utils/gradeUtils.js';
import { usePagination } from '../../../utils/usePagination.js';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { formatGradeStatus } from '../../../shared/utils/format.js';
import { gradeStatusClass } from '../../../shared/utils/format.js';
import { formatEvaluationStatus } from '../../../shared/utils/format.js';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatEvaluationType } from '../../../shared/utils/format.js';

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
   const [roster, setRoster] = useState([]);
   const [loadingRoster, setLoadingRoster] = useState(false);
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [savingId, setSavingId] = useState('');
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
      <section
         id="teacher-workspace"
         className="panel activity-panel teacher-workspace">
         <div className="panel-heading">
            <div>
               <p className="eyebrow">ESPACE DE TRAVAIL</p>
               <h3>Saisie des notes</h3>
               <p className="muted">
                  Choisissez une classe, une matière et une évaluation, puis
                  saisissez les notes des élèves.
               </p>
            </div>
         </div>
         <div className="teacher-workspace-layout">
            <aside className="teacher-class-list">
               <div className="teacher-class-heading">
                  <p className="eyebrow">ÉTAPE 1 · MES CLASSES</p>
                  <span>
                     {classes.length} affectée{classes.length === 1 ? 'e' : 's'}
                  </span>
               </div>
               {classes.length ? (
                  classes.map((schoolClass) => (
                     <button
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
                        style={{ textAlign: 'left' }}>
                        <span>
                           <strong>{schoolClass.name}</strong>
                           <small>
                              {schoolClass.level || 'Niveau non renseigné'} ·{' '}
                              {schoolClass.academicYear?.label ||
                                 'Année non renseignée'}{' '}
                              · Ouvrir la classe
                           </small>
                        </span>
                        <span className="status-pill">
                           {schoolClass.assignments.length} mat.
                        </span>
                     </button>
                  ))
               ) : (
                  <p className="muted">
                     Aucune classe ne vous est affectée pour cette année.
                  </p>
               )}
            </aside>

            <div>
               {selectedClass && (
                  <div className="teacher-class-detail">
                     <div className="panel-heading roster-heading">
                        <div>
                           <p className="eyebrow">
                              ÉTAPE 2 · CLASSE SÉLECTIONNÉE
                           </p>
                           <h3>
                              {selectedClass.name} · {selectedClass.level}
                           </h3>
                           <p className="muted">
                              {selectedClass.academicYear?.label ||
                                 'Année non renseignée'}{' '}
                              · {selectedClass.assignments.length} matière
                              {selectedClass.assignments.length > 1 ? 's' : ''}
                           </p>
                        </div>
                     </div>

                     <div className="evaluation-list">
                        {selectedClassAssignments.length ? (
                           selectedClassAssignments.map((assignment) => {
                              const assignmentEvaluations =
                                 assignmentEvaluationMap.get(
                                    String(assignment._id)
                                 ) || [];
                              const activeEvaluation = assignmentEvaluations[0];
                              return (
                                 <button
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
                                    <span className="status-pill">
                                       {activeEvaluation
                                          ? `Voir les élèves · ${formatEvaluationStatus(activeEvaluation.status).toLocaleLowerCase('fr')}`
                                          : 'À configurer'}
                                    </span>
                                 </button>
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
                           <div className="panel-heading roster-heading">
                              <div>
                                 <p className="eyebrow">
                                    ÉTAPE 3 · BARÈME : {selected.scale}
                                 </p>
                                 <h3>Notes des élèves</h3>
                              </div>
                              <button
                                 className="button button-primary"
                                 disabled={
                                    selected.status !== 'OPEN' ||
                                    !completeRoster ||
                                    !hasSubmittableGrades
                                 }
                                 onClick={submitGrades}>
                                 Soumettre les notes
                              </button>
                           </div>
                           {error && (
                              <p className="alert alert-error">{error}</p>
                           )}
                           {notice && (
                              <p className="alert alert-success">{notice}</p>
                           )}
                           {selected.status !== 'OPEN' && (
                              <p className="alert alert-error">
                                 Cette évaluation est clôturée : les notes sont
                                 consultables, mais ne peuvent plus être saisies
                                 ni modifiées.
                              </p>
                           )}
                           <MatriculeFilter
                              id="teacher-roster-matricule"
                              value={matriculeFilter}
                              onChange={setMatriculeFilter}
                              count={visibleRoster.length}
                              total={roster.length}
                           />
                           <div className="grade-entry-note">
                              Saisissez les trois composantes sur{' '}
                              {selected.scale} puis enregistrez chaque élève.
                              Quand toute la liste est complète, soumettez les
                              notes pour contrôle.
                           </div>
                           <div className="teacher-roster-progress">
                              <div>
                                 <strong>
                                    {savedGradeCount} / {roster.length} notes
                                    enregistrées
                                 </strong>
                                 <span>
                                    {dirtyGradeCount
                                       ? `${dirtyGradeCount} ligne${dirtyGradeCount === 1 ? '' : 's'} à enregistrer`
                                       : 'Chaque élève s’enregistre individuellement'}
                                 </span>
                              </div>
                              <progress
                                 value={savedGradeCount}
                                 max={Math.max(roster.length, 1)}
                                 aria-label={`${savedGradeCount} notes enregistrées sur ${roster.length}`}
                              />
                           </div>
                           {loadingRoster && (
                              <LoadingState message="Chargement de la liste des élèves…" />
                           )}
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
                                          <input
                                             aria-label={`${label} de ${row.student?.firstName || ''} ${row.student?.lastName || ''}`}
                                             className="score-input grade-component-input"
                                             type="number"
                                             min="0"
                                             max={selected.scale}
                                             step="any"
                                             inputMode="decimal"
                                             value={components[component] ?? ''}
                                             disabled={disabled}
                                             onChange={(event) =>
                                                changeGradeComponent(
                                                   row.enrollment,
                                                   component,
                                                   event.target.value
                                                )
                                             }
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
                                                <span
                                                   className={`status-pill ${gradeStatusClass(row.grade?.status)}`}>
                                                   {formatGradeStatus(
                                                      row.grade?.status
                                                   )}
                                                </span>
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
                                                   <button
                                                      className="text-button"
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
                                                   </button>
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
                                                'Aucun élève avec inscription approuvée dans cette classe.'
                                             )}
                                          </td>
                                       </tr>
                                    )}
                                 </tbody>
                              </table>
                           </div>
                        </div>
                     )}
                  </div>
               )}
            </div>
         </div>
      </section>
   );
}

export { TeacherWorkspace };
