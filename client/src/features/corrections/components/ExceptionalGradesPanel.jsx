import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { Search, SquarePen } from 'lucide-react';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatEvaluationType } from '../../../shared/utils/format.js';

function ExceptionalGradesPanel({ token }) {
   const [evaluations, setEvaluations] = useState([]);
   const [grades, setGrades] = useState([]);
   const [selectedEvaluation, setSelectedEvaluation] = useState('');
   const [selectedYear, setSelectedYear] = useState('');
   const [selectedClass, setSelectedClass] = useState('');
   const [matriculeFilter, setMatriculeFilter] = useState('');
   const [edits, setEdits] = useState({});
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [busyId, setBusyId] = useState('');

   const refreshEvaluations = useCallback(async () => {
      const data = await apiRequest('/grades/correction-requests', { token });
      const evaluationMap = new Map();
      data.forEach((request) => {
         const evaluation = request.grade?.evaluation;
         if (evaluation?._id) evaluationMap.set(evaluation._id, evaluation);
      });
      const evaluationData = [...evaluationMap.values()];
      setEvaluations(evaluationData);
      const years = [
         ...new Map(
            evaluationData
               .filter((item) => item.assignment?.academicYear?._id)
               .map((item) => [
                  item.assignment.academicYear._id,
                  item.assignment.academicYear,
               ])
         ).values(),
      ];
      const activeYear = years.find((year) => year.status === 'ACTIVE');
      setSelectedYear(
         (current) =>
            current ||
            activeYear?._id ||
            years.sort((first, second) =>
               second.label.localeCompare(first.label, 'fr', { numeric: true })
            )[0]?._id ||
            ''
      );
   }, [token]);

   const refreshGrades = useCallback(
      async (evaluationId) => {
         if (!evaluationId) {
            setGrades([]);
            return;
         }
         const data = await apiRequest('/grades/correction-requests', {
            token,
         });
         setGrades(
            data
               .filter(
                  (request) => request.grade?.evaluation?._id === evaluationId
               )
               .map((request) => ({
                  ...request.grade,
                  correctionRequestId: request._id,
                  correctionRequestReason: request.reason,
                  requestedBy: request.requestedBy,
               }))
         );
         setEdits({});
      },
      [token]
   );

   useEffect(() => {
      refreshEvaluations().catch((requestError) =>
         setError(requestError.message)
      );
   }, [refreshEvaluations]);

   const save = async (grade, decision) => {
      const edit = edits[grade._id] || {};
      if (decision === 'REJECTED' && !edit.reason?.trim()) {
         setError('Le motif du refus est obligatoire.');
         return;
      }
      setError('');
      setNotice('');
      setBusyId(grade._id);
      try {
         await apiRequest(
            `/grades/${grade._id}/correction-requests/${grade.correctionRequestId}/review`,
            {
               token,
               method: 'PATCH',
               body: {
                  decision,
                  reason: edit.reason || '',
               },
            }
         );
         setNotice(
            decision === 'APPROVED'
               ? 'Demande autorisée. La note est rouverte pour l’enseignant.'
               : 'Demande refusée. La note reste verrouillée.'
         );
         await refreshEvaluations();
         await refreshGrades(selectedEvaluation);
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusyId('');
      }
   };

   const selected = evaluations.find(
      (evaluation) => evaluation._id === selectedEvaluation
   );
   const academicYears = [
      ...new Map(
         evaluations
            .filter((item) => item.assignment?.academicYear?._id)
            .map((item) => [
               item.assignment.academicYear._id,
               item.assignment.academicYear,
            ])
      ).values(),
   ].sort((first, second) =>
      second.label.localeCompare(first.label, 'fr', { numeric: true })
   );
   const yearEvaluations = evaluations.filter(
      (item) =>
         !selectedYear || item.assignment?.academicYear?._id === selectedYear
   );
   const availableClasses = [
      ...new Map(
         yearEvaluations
            .filter((item) => item.assignment?.class?._id)
            .map((item) => [item.assignment.class._id, item.assignment.class])
      ).values(),
   ].sort((first, second) =>
      first.name.localeCompare(second.name, 'fr', { sensitivity: 'base' })
   );
   const visibleEvaluations = yearEvaluations.filter(
      (item) => !selectedClass || item.assignment?.class?._id === selectedClass
   );
   const lockedGrades = grades
      .filter((grade) => grade.status === 'LOCKED')
      .sort((first, second) =>
         `${first.enrollment?.student?.lastName || ''} ${first.enrollment?.student?.firstName || ''}`.localeCompare(
            `${second.enrollment?.student?.lastName || ''} ${second.enrollment?.student?.firstName || ''}`,
            'fr',
            { sensitivity: 'base' }
         )
      );
   const normalizedMatricule = matriculeFilter.trim().toLocaleUpperCase('fr');
   const visibleLockedGrades = lockedGrades.filter(
      (grade) =>
         !normalizedMatricule ||
         grade.enrollment?.student?.matricule
            ?.toLocaleUpperCase('fr')
            .includes(normalizedMatricule)
   );
   const lockedGradesPagination = usePagination(visibleLockedGrades, {
      pageSize: 10,
      resetKey: `${selectedEvaluation}|${normalizedMatricule}`,
   });

   const selectEvaluation = async (evaluationId) => {
      setSelectedEvaluation(evaluationId);
      setMatriculeFilter('');
      setError('');
      setNotice('');
      try {
         await refreshGrades(evaluationId);
      } catch (requestError) {
         setError(requestError.message);
      }
   };

   return (
      <section className="exceptional-grades-workspace">
         <header className="exceptional-grades-hero">
            <div>
               <p className="eyebrow">ADMINISTRATION · DÉCISIONS AUDITÉES</p>
               <h2>Corrections de notes</h2>
               <p>
                  Examinez les demandes de la Direction des études et autorisez
                  ou refusez la réouverture d’une note verrouillée. Chaque
                  décision est conservée dans le journal d’audit.
               </p>
            </div>
            <span className="exceptional-grades-mark" aria-hidden="true">
               <SquarePen size={20} strokeWidth={1.7} />
            </span>
         </header>
         {error && <p className="alert alert-error">{error}</p>}
         {notice && <p className="alert alert-success">{notice}</p>}
         <div className="panel exceptional-evaluation-picker">
            <div className="exceptional-picker-heading">
               <p className="eyebrow">RECHERCHE CIBLÉE</p>
               <strong>Trouvez les notes à corriger</strong>
               <small>
                  {visibleEvaluations.length} évaluation
                  {visibleEvaluations.length === 1 ? '' : 's'} dans cette
                  sélection
               </small>
            </div>
            <div className="exceptional-picker-filters">
               <label>
                  Année scolaire
                  <select
                     value={selectedYear}
                     onChange={(event) => {
                        setSelectedYear(event.target.value);
                        setSelectedClass('');
                        setSelectedEvaluation('');
                        setGrades([]);
                        setMatriculeFilter('');
                     }}>
                     <option value="">Toutes les années</option>
                     {academicYears.map((year) => (
                        <option key={year._id} value={year._id}>
                           {year.label}
                           {year.status === 'ACTIVE' ? ' · En cours' : ''}
                        </option>
                     ))}
                  </select>
               </label>
               <label>
                  Classe
                  <select
                     value={selectedClass}
                     onChange={(event) => {
                        setSelectedClass(event.target.value);
                        setSelectedEvaluation('');
                        setGrades([]);
                        setMatriculeFilter('');
                     }}>
                     <option value="">Toutes les classes</option>
                     {availableClasses.map((schoolClass) => (
                        <option key={schoolClass._id} value={schoolClass._id}>
                           {schoolClass.name} · {schoolClass.level}
                        </option>
                     ))}
                  </select>
               </label>
               <label className="exceptional-evaluation-select">
                  Évaluation
                  <select
                     id="exceptional-evaluation-select"
                     value={selectedEvaluation}
                     onChange={(event) => selectEvaluation(event.target.value)}>
                     <option value="">Choisir une évaluation</option>
                     {visibleEvaluations.map((item) => (
                        <option key={item._id} value={item._id}>
                           {formatEvaluationPeriod(item.period)} ·{' '}
                           {formatEvaluationType(item.type)} · {item.name}
                        </option>
                     ))}
                  </select>
               </label>
            </div>
            <div className="exceptional-picker-side">
               <span>BARÈME</span>
               <strong>{selected ? `${selected.scale} pts` : '—'}</strong>
            </div>
         </div>
         {selected && (
            <>
               <div className="exceptional-summary">
                  <div>
                     <span>ÉVALUATION</span>
                     <strong>
                        {formatEvaluationPeriod(selected.period)} ·{' '}
                        {formatEvaluationType(selected.type)}
                     </strong>
                     <small>
                        {selected.name}
                        {selected.assignment?.class?.name
                           ? ` · ${selected.assignment.class.name}`
                           : ''}
                     </small>
                  </div>
                  <div>
                     <span>NOTES VERROUILLÉES</span>
                     <strong>{lockedGrades.length}</strong>
                     <small>Modifiables avec motif</small>
                  </div>
                  <div>
                     <span>RÉSULTATS AFFICHÉS</span>
                     <strong>{visibleLockedGrades.length}</strong>
                     <small>
                        {matriculeFilter
                           ? 'Après filtrage par matricule'
                           : 'Pour cette évaluation'}
                     </small>
                  </div>
               </div>
               <section className="panel exceptional-corrections-panel">
                  <div className="panel-heading exceptional-corrections-heading">
                     <div>
                        <p className="eyebrow">DEMANDES À TRAITER</p>
                        <h3>Corrections demandées</h3>
                        <p>
                           Vérifiez le motif de la Direction des études avant
                           d’autoriser ou de refuser la réouverture.
                        </p>
                     </div>
                  </div>
                  <MatriculeFilter
                     id="exceptional-grade-matricule"
                     value={matriculeFilter}
                     onChange={setMatriculeFilter}
                     count={visibleLockedGrades.length}
                     total={lockedGrades.length}
                  />
                  <div className="exceptional-grade-list">
                     {lockedGradesPagination.pageItems.map((grade) => {
                        const student = grade.enrollment?.student;
                        const requestReason = edits[grade._id]?.reason || '';
                        return (
                           <article
                              className="exceptional-grade-card"
                              key={grade._id}>
                              <header className="exceptional-grade-card-heading">
                                 <div>
                                    <span className="exceptional-grade-matricule">
                                       {student?.matricule ||
                                          'Matricule inconnu'}
                                    </span>
                                    <strong>
                                       {student?.firstName} {student?.lastName}
                                    </strong>
                                 </div>
                                 <div className="exceptional-grade-average">
                                    <small>Note verrouillée</small>
                                    <strong>
                                       {grade.score == null
                                          ? '—'
                                          : grade.score.toFixed(2)}
                                    </strong>
                                 </div>
                              </header>
                              <p>
                                 {formatEvaluationPeriod(
                                    grade.evaluation?.period
                                 )}{' '}
                                 · {grade.evaluation?.assignment?.subject?.name}{' '}
                                 · {grade.evaluation?.assignment?.class?.name}
                              </p>
                              <div className="exceptional-grade-components">
                                 <span>
                                    Oral : {grade.components?.oral ?? '—'}
                                 </span>
                                 <span>
                                    Écrit : {grade.components?.written ?? '—'}
                                 </span>
                                 <span>
                                    Composition :{' '}
                                    {grade.components?.composition ?? '—'}
                                 </span>
                              </div>
                              <p className="form-note">
                                 Motif Direction des études :{' '}
                                 {grade.correctionRequestReason}
                                 {grade.requestedBy?.firstName
                                    ? ` · ${grade.requestedBy.firstName} ${grade.requestedBy.lastName}`
                                    : ''}
                              </p>
                              <div className="exceptional-grade-card-footer">
                                 <label className="exceptional-reason-field">
                                    Motif du refus (obligatoire pour refuser)
                                    <input
                                       aria-label={`Motif obligatoire pour ${student?.matricule || 'cet élève'}`}
                                       placeholder="Ex. erreur de saisie ou note justifiée"
                                       value={requestReason}
                                       maxLength="500"
                                       onChange={(event) =>
                                          setEdits((current) => ({
                                             ...current,
                                             [grade._id]: {
                                                ...current[grade._id],
                                                reason: event.target.value,
                                             },
                                          }))
                                       }
                                    />
                                 </label>
                                 <button
                                    className="button button-primary exceptional-save-button"
                                    disabled={busyId === grade._id}
                                    onClick={() => save(grade, 'APPROVED')}>
                                    {busyId === grade._id
                                       ? 'Traitement…'
                                       : 'Autoriser'}
                                 </button>
                                 <button
                                    className="button button-secondary"
                                    disabled={busyId === grade._id}
                                    onClick={() => save(grade, 'REJECTED')}>
                                    Refuser
                                 </button>
                              </div>
                           </article>
                        );
                     })}
                     {!visibleLockedGrades.length && (
                        <div className="exceptional-empty-state">
                           <span aria-hidden="true"><Search size={26} strokeWidth={1.5} /></span>
                           <strong>
                              {lockedGrades.length
                                 ? 'Aucun élève trouvé'
                                 : 'Aucune demande en attente'}
                           </strong>
                           <p>
                              {lockedGrades.length
                                 ? 'Vérifiez le matricule saisi ou effacez le filtre.'
                                 : 'Aucune demande de correction de la Direction des études n’attend une décision ADMIN.'}
                           </p>
                        </div>
                     )}
                  </div>
                  <Pagination
                     pagination={lockedGradesPagination}
                     label="demandes"
                  />
               </section>
            </>
         )}
         {!selected && (
            <div className="exceptional-empty-state">
               <span aria-hidden="true"><Search size={26} strokeWidth={1.5} /></span>
               <strong>Aucune demande à traiter</strong>
               <p>Les demandes motivées des enseignants apparaîtront ici.</p>
            </div>
         )}
      </section>
   );
}

export { ExceptionalGradesPanel };
