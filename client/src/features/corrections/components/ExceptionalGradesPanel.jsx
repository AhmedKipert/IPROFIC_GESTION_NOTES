import { useCallback, useEffect, useState } from 'react';
import {
   Alert,
   Avatar,
   Box,
   Button,
   Chip,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { Check, Search, SquarePen, X } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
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
      <Box component="section" className="exceptional-grades-workspace">
         <Box
            component="header"
            className="exceptional-grades-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box>
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  ADMINISTRATION · DÉCISIONS AUDITÉES
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Corrections de notes
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
                  Examinez les demandes de la Direction des études et autorisez
                  ou refusez la réouverture d’une note verrouillée. Chaque
                  décision est conservée dans le journal d’audit.
               </Typography>
            </Box>
            <Avatar variant="rounded" className="exceptional-grades-mark" sx={{ width: 54, height: 54, bgcolor: '#d6eee7', color: '#15574f', flexShrink: 0 }}>
               <SquarePen size={24} strokeWidth={1.7} />
            </Avatar>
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
         <Box component="div" className="panel exceptional-evaluation-picker">
            <Box className="exceptional-picker-heading">
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  RECHERCHE CIBLÉE
               </Typography>
               <Typography component="strong" sx={{ fontSize: 15, fontWeight: 800 }}>
                  Trouvez les notes à corriger
               </Typography>
               <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                  {visibleEvaluations.length} évaluation
                  {visibleEvaluations.length === 1 ? '' : 's'} dans cette sélection
               </Typography>
            </Box>
            <Box className="exceptional-picker-filters">
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Année scolaire"
                  value={selectedYear}
                  onChange={(event) => {
                     setSelectedYear(event.target.value);
                     setSelectedClass('');
                     setSelectedEvaluation('');
                     setGrades([]);
                     setMatriculeFilter('');
                  }}>
                  <MenuItem value="">Toutes les années</MenuItem>
                  {academicYears.map((year) => (
                     <MenuItem key={year._id} value={year._id}>
                        {year.label}
                        {year.status === 'ACTIVE' ? ' · En cours' : ''}
                     </MenuItem>
                  ))}
               </TextField>
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Classe"
                  value={selectedClass}
                  onChange={(event) => {
                     setSelectedClass(event.target.value);
                     setSelectedEvaluation('');
                     setGrades([]);
                     setMatriculeFilter('');
                  }}>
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
                  className="exceptional-evaluation-select"
                  label="Évaluation"
                  value={selectedEvaluation}
                  onChange={(event) => selectEvaluation(event.target.value)}>
                  <MenuItem value="">Choisir une évaluation</MenuItem>
                  {visibleEvaluations.map((item) => (
                     <MenuItem key={item._id} value={item._id}>
                        {formatEvaluationPeriod(item.period)} ·{' '}
                        {formatEvaluationType(item.type)} · {item.name}
                     </MenuItem>
                  ))}
               </TextField>
            </Box>
            <Box className="exceptional-picker-side">
               <Typography component="span" sx={{ fontSize: 11, fontWeight: 800, color: 'text.secondary', letterSpacing: '.1em' }}>
                  BARÈME
               </Typography>
               <Typography component="strong" sx={{ fontSize: 20, fontWeight: 800 }}>
                  {selected ? `${selected.scale} pts` : '—'}
               </Typography>
            </Box>
         </Box>
         {selected && (
            <>
               <Box
                  className="exceptional-summary"
                  sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 2 }}>
                  {[
                     {
                        label: 'ÉVALUATION',
                        value: `${formatEvaluationPeriod(selected.period)} · ${formatEvaluationType(selected.type)}`,
                        detail: `${selected.name}${selected.assignment?.class?.name ? ` · ${selected.assignment.class.name}` : ''}`,
                     },
                     {
                        label: 'NOTES VERROUILLÉES',
                        value: lockedGrades.length,
                        detail: 'Modifiables avec motif',
                     },
                     {
                        label: 'RÉSULTATS AFFICHÉS',
                        value: visibleLockedGrades.length,
                        detail: matriculeFilter
                           ? 'Après filtrage par matricule'
                           : 'Pour cette évaluation',
                     },
                  ].map((item) => (
                     <Box
                        key={item.label}
                        sx={{ p: 2, borderRadius: 3, bgcolor: '#fff', border: '1px solid rgba(21,87,79,.08)' }}>
                        <Typography component="span" sx={{ display: 'block', fontSize: 11, fontWeight: 800, color: 'text.secondary', letterSpacing: '.08em' }}>
                           {item.label}
                        </Typography>
                        <Typography component="strong" sx={{ display: 'block', fontSize: 18, fontWeight: 800 }}>
                           {item.value}
                        </Typography>
                        <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                           {item.detail}
                        </Typography>
                     </Box>
                  ))}
               </Box>
               <section className="panel exceptional-corrections-panel">
                  <Box className="panel-heading exceptional-corrections-heading">
                     <Box>
                        <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                           DEMANDES À TRAITER
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                           Corrections demandées
                        </Typography>
                        <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                           Vérifiez le motif de la Direction des études avant
                           d’autoriser ou de refuser la réouverture.
                        </Typography>
                     </Box>
                  </Box>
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
                              <Box component="header" className="exceptional-grade-card-heading">
                                 <Box>
                                    <Chip
                                       className="exceptional-grade-matricule"
                                       size="small"
                                       label={student?.matricule || 'Matricule inconnu'}
                                       variant="outlined"
                                    />
                                    <Typography component="strong" sx={{ display: 'block', fontSize: 15, fontWeight: 800, mt: 0.75 }}>
                                       {student?.firstName} {student?.lastName}
                                    </Typography>
                                 </Box>
                                 <Box className="exceptional-grade-average" sx={{ textAlign: 'right' }}>
                                    <Typography component="small" sx={{ display: 'block', fontSize: 11, color: 'text.secondary' }}>
                                       Note verrouillée
                                    </Typography>
                                    <Typography component="strong" sx={{ fontSize: 22, fontWeight: 800 }}>
                                       {grade.score == null ? '—' : grade.score.toFixed(2)}
                                    </Typography>
                                 </Box>
                              </Box>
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
                              <Box className="exceptional-grade-card-footer">
                                 <TextField
                                    className="exceptional-reason-field"
                                    size="small"
                                    fullWidth
                                    label="Motif du refus (obligatoire pour refuser)"
                                    inputProps={{
                                       'aria-label': `Motif obligatoire pour ${student?.matricule || 'cet élève'}`,
                                       maxLength: 500,
                                    }}
                                    placeholder="Ex. erreur de saisie ou note justifiée"
                                    value={requestReason}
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
                                 <Button
                                    variant="contained"
                                    className="exceptional-save-button"
                                    startIcon={<Check size={17} />}
                                    disabled={busyId === grade._id}
                                    onClick={() => save(grade, 'APPROVED')}>
                                    {busyId === grade._id ? 'Traitement…' : 'Autoriser'}
                                 </Button>
                                 <Button
                                    variant="outlined"
                                    color="error"
                                    startIcon={<X size={17} />}
                                    disabled={busyId === grade._id}
                                    onClick={() => save(grade, 'REJECTED')}>
                                    Refuser
                                 </Button>
                              </Box>
                           </article>
                        );
                     })}
                     {!visibleLockedGrades.length && (
                        <Box className="exceptional-empty-state">
                           <Avatar variant="rounded" sx={{ bgcolor: '#eef5f2', color: '#15574f', width: 48, height: 48 }}>
                              <Search size={24} strokeWidth={1.5} />
                           </Avatar>
                           <Typography component="strong" sx={{ fontWeight: 800 }}>
                              {lockedGrades.length
                                 ? 'Aucun élève trouvé'
                                 : 'Aucune demande en attente'}
                           </Typography>
                           <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                              {lockedGrades.length
                                 ? 'Vérifiez le matricule saisi ou effacez le filtre.'
                                 : 'Aucune demande de correction de la Direction des études n’attend une décision ADMIN.'}
                           </Typography>
                        </Box>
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
            <Box className="exceptional-empty-state">
               <Avatar variant="rounded" sx={{ bgcolor: '#eef5f2', color: '#15574f', width: 48, height: 48 }}>
                  <Search size={24} strokeWidth={1.5} />
               </Avatar>
               <Typography component="strong" sx={{ fontWeight: 800 }}>
                  Aucune demande à traiter
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                  Les demandes motivées des enseignants apparaîtront ici.
               </Typography>
            </Box>
         )}
      </Box>
   );
}

export { ExceptionalGradesPanel };
