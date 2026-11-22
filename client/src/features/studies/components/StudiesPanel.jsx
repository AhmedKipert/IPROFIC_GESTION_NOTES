import { useCallback, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { ArrowLeftRight, ArrowUpRight, Check, FileText, Plus, SlidersHorizontal } from 'lucide-react';
import { DisclosureIcon } from '../../../shared/components/ui/DisclosureIcon.jsx';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { formatGradeStatus } from '../../../shared/utils/format.js';
import { gradeStatusClass } from '../../../shared/utils/format.js';
import { formatEvaluationStatus } from '../../../shared/utils/format.js';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatEvaluationType } from '../../../shared/utils/format.js';

function StudiesPanel({ token, initialDataView = 'evaluations' }) {
   const [catalog, setCatalog] = useState({
      years: [],
      programs: [],
      classes: [],
      subjects: [],
      teachers: [],
      assignments: [],
      evaluations: [],
      configurations: [],
      globalSettings: null,
   });
   const [activeDataView, setActiveDataView] = useState(initialDataView);
   const [grades, setGrades] = useState([]);
   const [selectedEvaluation, setSelectedEvaluation] = useState('');
   const [gradeClassFilter, setGradeClassFilter] = useState('');
   const [gradeModuleFilter, setGradeModuleFilter] = useState('');
   const [gradeSubjectFilter, setGradeSubjectFilter] = useState('');
   const [gradeTeacherFilter, setGradeTeacherFilter] = useState('');
   const [gradeStatusFilter, setGradeStatusFilter] = useState('SUBMITTED');
   const [gradeLoading, setGradeLoading] = useState(false);
   const [busyGradeId, setBusyGradeId] = useState('');
   const [bulkReviewing, setBulkReviewing] = useState(false);
   const [gradeMatriculeFilter, setGradeMatriculeFilter] = useState('');
   const [activeForm, setActiveForm] = useState('');
   const [gradeReviewTarget, setGradeReviewTarget] = useState(null);
   const [gradeReviewReason, setGradeReviewReason] = useState('');
   const [evaluationToClose, setEvaluationToClose] = useState(null);
   const [subjectForm, setSubjectForm] = useState({
      name: '',
      code: '',
      description: '',
      academicYear: '',
      program: '',
      level: '',
      module: 'MODULE_1',
      coefficient: '1',
      evaluationMethod: 'ARITHMETIC_MEAN',
      oralWeight: '1',
      writtenWeight: '1',
      compositionWeight: '1',
      teacher: '',
      classId: '',
   });
   const [globalSettingsForm, setGlobalSettingsForm] = useState({
      resultScale: '',
      admissionThreshold: '',
      overallMethod: 'WEIGHTED_MEAN',
   });
   const [assignmentForm, setAssignmentForm] = useState({
      teacher: '',
      subject: '',
      program: '',
      class: '',
      academicYear: '',
   });
   const [evaluationForm, setEvaluationForm] = useState({
      assignment: '',
      name: '',
      type: 'NORMAL',
      period: 'MODULE_1',
      weight: '1',
   });
   const [teacherForm, setTeacherForm] = useState({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
   });
   const [teacherTemporaryPassword, setTeacherTemporaryPassword] = useState('');
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [busy, setBusy] = useState(false);
   const gradeLoadRequestId = useRef(0);

   const refresh = useCallback(async () => {
      const [
         years,
         programs,
         classes,
         subjects,
         teachers,
         assignments,
         evaluations,
         configurations,
         globalSettings,
      ] = await Promise.all([
         apiRequest('/academic-years', { token }),
         apiRequest('/programs', { token }),
         apiRequest('/classes', { token }),
         apiRequest('/subjects', { token }),
         apiRequest('/users/teachers', { token }),
         apiRequest('/teaching-assignments', { token }),
         apiRequest('/evaluations', { token }),
         apiRequest('/subjects/configurations', { token }),
         apiRequest('/academic-settings', { token }),
      ]);
      setCatalog({
         years,
         programs: programs.filter((item) => item.isActive),
         classes: classes.filter((item) => item.isActive),
         subjects,
         teachers,
         assignments,
         evaluations,
         configurations,
         globalSettings,
      });
      setGlobalSettingsForm({
         resultScale: String(globalSettings?.resultScale ?? ''),
         admissionThreshold: String(globalSettings?.admissionThreshold ?? ''),
         overallMethod:
            globalSettings?.calculationRules?.overallMethod ?? 'WEIGHTED_MEAN',
      });
   }, [token]);

   useEffect(() => {
      refresh().catch((requestError) => setError(requestError.message));
   }, [refresh]);

   const act = async (path, method, body, message) => {
      setBusy(true);
      setError('');
      setNotice('');
      try {
         await apiRequest(path, { token, method, body });
         setNotice(message);
         await refresh();
         setActiveForm('');
         return true;
      } catch (requestError) {
         setError(requestError.message);
         return false;
      } finally {
         setBusy(false);
      }
   };

   const createTeacher = async (event) => {
      event.preventDefault();
      setError('');
      setNotice('');
      setTeacherTemporaryPassword('');
      setBusy(true);
      try {
         const result = await apiRequest('/users/teachers', {
            token,
            method: 'POST',
            body: teacherForm,
         });
         setTeacherTemporaryPassword(result.temporaryPassword);
         setTeacherForm({
            firstName: '',
            lastName: '',
            email: '',
            phone: '',
         });
         setNotice(
            'Compte enseignant créé. Transmettez le mot de passe temporaire de façon sécurisée.'
         );
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const createSubject = async (event) => {
      event.preventDefault();
      setError('');
      setNotice('');
      setBusy(true);
      try {
         const {
            academicYear,
            program,
            level,
            module,
            coefficient,
            evaluationMethod,
            oralWeight,
            writtenWeight,
            compositionWeight,
            teacher,
            classId,
            ...subject
         } = subjectForm;
         const created = await apiRequest('/subjects', {
            token,
            method: 'POST',
            body: {
               ...subject,
               configuration: {
                  academicYear,
                  program,
                  level,
                  module,
                  coefficient: Number(coefficient),
                  calculationRules: {
                     evaluationMethod,
                     componentWeights: {
                        oral: Number(oralWeight),
                        written: Number(writtenWeight),
                        composition: Number(compositionWeight),
                     },
                  },
               },
            },
         });
         let message = 'Matière et paramètres pédagogiques créés.';
         if (teacher && classId) {
            await apiRequest('/teaching-assignments', {
               token,
               method: 'POST',
               body: {
                  teacher,
                  subject: created._id,
                  program,
                  class: classId,
                  academicYear,
               },
            });
            message =
               'Matière créée et directement affectée à la classe sélectionnée.';
         }
         setNotice(message);
         await refresh();
         setActiveForm('');
         setSubjectForm({
            name: '',
            code: '',
            description: '',
            academicYear: '',
            program: '',
            level: '',
            module: 'MODULE_1',
            coefficient: '1',
            evaluationMethod: 'ARITHMETIC_MEAN',
            oralWeight: '1',
            writtenWeight: '1',
            compositionWeight: '1',
            teacher: '',
            classId: '',
         });
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const loadGrades = async (evaluationId) => {
      const requestId = ++gradeLoadRequestId.current;
      setSelectedEvaluation(evaluationId);
      setGradeStatusFilter('SUBMITTED');
      setGradeMatriculeFilter('');
      setGrades([]);
      setError('');
      if (!evaluationId) {
         setGradeLoading(false);
         return;
      }
      setGradeLoading(true);
      try {
         const data = await apiRequest(`/evaluations/${evaluationId}/grades`, {
            token,
         });
         if (requestId === gradeLoadRequestId.current) setGrades(data);
      } catch (requestError) {
         if (requestId === gradeLoadRequestId.current)
            setError(requestError.message);
      } finally {
         if (requestId === gradeLoadRequestId.current) setGradeLoading(false);
      }
   };

   const normalizedGradeMatricule = gradeMatriculeFilter
      .trim()
      .toLocaleUpperCase('fr');
   const statusFilteredGrades = grades.filter(
      (grade) =>
         gradeStatusFilter === 'ALL' || grade.status === gradeStatusFilter
   );
   const visibleGrades = statusFilteredGrades.filter(
      (grade) =>
         !normalizedGradeMatricule ||
         grade.enrollment?.student?.matricule
            ?.toLocaleUpperCase('fr')
            .includes(normalizedGradeMatricule)
   );
   const gradeCounts = [
      'SUBMITTED',
      'NEEDS_CORRECTION',
      'VALIDATED',
      'LOCKED',
   ].map((status) => ({
      status,
      count: grades.filter((grade) => grade.status === status).length,
   }));
   const uniqueEvaluationEntities = (key) =>
      [
         ...new Map(
            catalog.evaluations
               .map((item) => item.assignment?.[key])
               .filter((item) => item?._id)
               .map((item) => [String(item._id), item])
         ).values(),
      ].sort((first, second) =>
         `${first.name || first.lastName || ''} ${first.firstName || ''}`.localeCompare(
            `${second.name || second.lastName || ''} ${second.firstName || ''}`,
            'fr',
            { sensitivity: 'base' }
         )
      );
   const gradeFilterClasses = uniqueEvaluationEntities('class');
   const gradeFilterSubjects = uniqueEvaluationEntities('subject');
   const gradeFilterTeachers = uniqueEvaluationEntities('teacher');
   const filteredGradeEvaluations = catalog.evaluations.filter((item) => {
      const assignment = item.assignment || {};
      return (
         (!gradeClassFilter ||
            String(assignment.class?._id || assignment.class) ===
               gradeClassFilter) &&
         (!gradeModuleFilter || item.period === gradeModuleFilter) &&
         (!gradeSubjectFilter ||
            String(assignment.subject?._id || assignment.subject) ===
               gradeSubjectFilter) &&
         (!gradeTeacherFilter ||
            String(assignment.teacher?._id || assignment.teacher) ===
               gradeTeacherFilter)
      );
   });
   const activeGradeFilterCount = [
      gradeClassFilter,
      gradeModuleFilter,
      gradeSubjectFilter,
      gradeTeacherFilter,
   ].filter(Boolean).length;

   const review = async (grade, decision, reason = '') => {
      if (decision === 'NEEDS_CORRECTION' && !reason.trim()) {
         setGradeReviewTarget(grade);
         setGradeReviewReason('');
         return;
      }
      setError('');
      setBusyGradeId(grade._id);
      try {
         await apiRequest(`/grades/${grade._id}/review`, {
            token,
            method: 'PATCH',
            body: { decision, reason },
         });
         setNotice(
            decision === 'VALIDATED'
               ? 'Note validée et rendue définitive. Une modification doit désormais être demandée.'
               : 'Note retournée à l’enseignant.'
         );
         setGradeReviewTarget(null);
         await refresh();
         if (selectedEvaluation)
            setGrades(
               await apiRequest(`/evaluations/${selectedEvaluation}/grades`, {
                  token,
               })
            );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusyGradeId('');
      }
   };

   const requestGradeModification = async (grade, reason) => {
      setError('');
      setBusyGradeId(grade._id);
      try {
         await apiRequest(`/grades/${grade._id}/correction-requests`, {
            token,
            method: 'POST',
            body: { reason },
         });
         setNotice('Demande de modification envoyée à l’ADMIN.');
         setGradeReviewTarget(null);
         await refresh();
         if (selectedEvaluation)
            setGrades(
               await apiRequest(`/evaluations/${selectedEvaluation}/grades`, {
                  token,
               })
            );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusyGradeId('');
      }
   };

   const lock = async (grade) => {
      setError('');
      setBusyGradeId(grade._id);
      try {
         await apiRequest(`/grades/${grade._id}/lock`, {
            token,
            method: 'PATCH',
         });
         setNotice('Note verrouillée.');
         await refresh();
         if (selectedEvaluation)
            setGrades(
               await apiRequest(`/evaluations/${selectedEvaluation}/grades`, {
                  token,
               })
            );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusyGradeId('');
      }
   };

   const reloadSelectedGrades = async () => {
      if (!selectedEvaluation) return;
      setGrades(
         await apiRequest(`/evaluations/${selectedEvaluation}/grades`, {
            token,
         })
      );
   };

   const reviewVisibleGrades = async () => {
      const submittedIds = visibleGrades
         .filter((grade) => grade.status === 'SUBMITTED')
         .map((grade) => grade._id);
      if (!submittedIds.length) return;
      setError('');
      setNotice('');
      setBulkReviewing(true);
      try {
         const result = await apiRequest('/grades/review-batch', {
            token,
            method: 'PATCH',
            body: { gradeIds: submittedIds },
         });
         setNotice(
            `${result.updated} note(s) validée(s) et rendue(s) définitive(s).`
         );
         await refresh();
         await reloadSelectedGrades();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBulkReviewing(false);
      }
   };

   const reviewClassGrades = async () => {
      if (!gradeClassFilter) return;
      setError('');
      setNotice('');
      setBulkReviewing(true);
      try {
         const result = await apiRequest('/grades/review-batch', {
            token,
            method: 'PATCH',
            body: { classId: gradeClassFilter },
         });
         setNotice(
            `${result.updated} note(s) validée(s) sur la classe sélectionnée.`
         );
         await refresh();
         await reloadSelectedGrades();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBulkReviewing(false);
      }
   };

   const closeEvaluation = async (evaluation) => {
      setEvaluationToClose(evaluation);
   };

   const confirmCloseEvaluation = async () => {
      if (!evaluationToClose) return;
      const closed = await act(
         `/evaluations/${evaluationToClose._id}/close`,
         'PATCH',
         undefined,
         'Évaluation clôturée.'
      );
      if (closed) setEvaluationToClose(null);
   };

   const levels = [
      ...new Set(
         catalog.classes
            .filter(
               (item) =>
                  (!subjectForm.academicYear ||
                     item.academicYear?._id === subjectForm.academicYear) &&
                  (!subjectForm.program ||
                     item.program?._id === subjectForm.program)
            )
            .map((item) => item.level)
      ),
   ];
   const subjectClasses = catalog.classes.filter(
      (item) =>
         (!subjectForm.academicYear ||
            item.academicYear?._id === subjectForm.academicYear) &&
         (!subjectForm.program ||
            item.program?._id === subjectForm.program) &&
         (!subjectForm.level || item.level === subjectForm.level)
   );
   const assignmentClasses = catalog.classes.filter(
      (item) =>
         (!assignmentForm.academicYear ||
            item.academicYear?._id === assignmentForm.academicYear) &&
         (!assignmentForm.program ||
            item.program?._id === assignmentForm.program)
   );
   const activeSubjects = catalog.subjects.filter((item) => item.isActive);

   const subjectsPagination = usePagination(catalog.subjects, {
      pageSize: 20,
      resetKey: catalog.subjects.length,
   });

   const configurationsPagination = usePagination(catalog.configurations, {
      pageSize: 20,
      resetKey: catalog.configurations.length,
   });

   const evaluationsPagination = usePagination(catalog.evaluations, {
      pageSize: 20,
      resetKey: catalog.evaluations.length,
   });

   const gradesPagination = usePagination(visibleGrades, {
      pageSize: 20,
      resetKey: `${gradeStatusFilter}|${normalizedGradeMatricule}`,
   });

   return (
      <section className="studies-workspace">
         {error && !activeForm && !gradeReviewTarget && !evaluationToClose && (
            <p className="alert alert-error">{error}</p>
         )}
         {notice && <p className="alert alert-success">{notice}</p>}
         <div className="panel pedagogy-launcher">
            <div className="pedagogy-launcher-heading">
               <div>
                  <p className="eyebrow">PÉDAGOGIE</p>
                  <h3>Que souhaitez-vous gérer ?</h3>
                  <p className="muted">
                     Accédez directement aux réglages et aux créations
                     pédagogiques.
                  </p>
               </div>
               <span className="pedagogy-action-count">5 actions</span>
            </div>
            <div className="pedagogy-action-grid">
               <button
                  className="pedagogy-action"
                  onClick={() => setActiveForm('teacher')}>
                  <span className="pedagogy-action-icon"><Plus size={20} strokeWidth={1.8} /></span>
                  <span className="pedagogy-action-copy">
                     <strong>Enseignant</strong>
                     <small>Créer un compte enseignant</small>
                  </span>
                  <span className="pedagogy-action-arrow"><ArrowUpRight size={16} strokeWidth={2} /></span>
               </button>
               <button
                  className="pedagogy-action"
                  onClick={() => {
                     setActiveDataView('subjects');
                     setActiveForm('subject');
                  }}>
                  <span className="pedagogy-action-icon"><FileText size={20} strokeWidth={1.8} /></span>
                  <span className="pedagogy-action-copy">
                     <strong>Matière</strong>
                     <small>Ajouter une matière</small>
                  </span>
                  <span className="pedagogy-action-arrow"><ArrowUpRight size={16} strokeWidth={2} /></span>
               </button>
               <button
                  className="pedagogy-action"
                  onClick={() => {
                     setActiveDataView('settings');
                     setActiveForm('globalSettings');
                  }}>
                  <span className="pedagogy-action-icon"><SlidersHorizontal size={20} strokeWidth={1.8} /></span>
                  <span className="pedagogy-action-copy">
                     <strong>Règles générales</strong>
                     <small>Barème, seuil et calcul communs</small>
                  </span>
                  <span className="pedagogy-action-arrow"><ArrowUpRight size={16} strokeWidth={2} /></span>
               </button>
               <button
                  className="pedagogy-action"
                  onClick={() => setActiveForm('assignment')}>
                  <span className="pedagogy-action-icon"><ArrowLeftRight size={20} strokeWidth={1.8} /></span>
                  <span className="pedagogy-action-copy">
                     <strong>Affectation</strong>
                     <small>Associer enseignant et classe</small>
                  </span>
                  <span className="pedagogy-action-arrow"><ArrowUpRight size={16} strokeWidth={2} /></span>
               </button>
               <button
                  className="pedagogy-action pedagogy-action-primary"
                  onClick={() => {
                     setActiveDataView('evaluations');
                     setActiveForm('evaluation');
                  }}>
                  <span className="pedagogy-action-icon"><Check size={20} strokeWidth={1.8} /></span>
                  <span className="pedagogy-action-copy">
                     <strong>Évaluation</strong>
                     <small>Créer une nouvelle évaluation</small>
                  </span>
                  <span className="pedagogy-action-arrow"><ArrowUpRight size={16} strokeWidth={2} /></span>
               </button>
            </div>
         </div>
         {activeForm && activeForm !== 'evaluation' && (
            <ModalDialog
               eyebrow="GESTION PÉDAGOGIQUE"
               title={
                  {
                     teacher: 'Créer un enseignant',
                     subject: 'Créer une matière',
                     globalSettings: 'Règles générales',
                     assignment: 'Affecter un enseignant',
                  }[activeForm]
               }
               onClose={() => setActiveForm('')}>
               {error && <p className="alert alert-error">{error}</p>}
               <div
                  className="content-grid study-form-modal"
                  data-active-form={activeForm}>
                  <div className="panel" data-form="teacher">
                     <div className="panel-heading">
                        <div>
                           <p className="eyebrow">ÉQUIPE PÉDAGOGIQUE</p>
                           <h3>Créer un enseignant</h3>
                        </div>
                     </div>
                     <form
                        className="form-grid one-column"
                        onSubmit={createTeacher}>
                        <label>
                           Prénom
                           <input
                              value={teacherForm.firstName}
                              onChange={(event) =>
                                 setTeacherForm({
                                    ...teacherForm,
                                    firstName: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Nom
                           <input
                              value={teacherForm.lastName}
                              onChange={(event) =>
                                 setTeacherForm({
                                    ...teacherForm,
                                    lastName: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Email
                           <input
                              type="email"
                              value={teacherForm.email}
                              onChange={(event) =>
                                 setTeacherForm({
                                    ...teacherForm,
                                    email: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Numéro de téléphone
                           <input
                              type="tel"
                              autoComplete="tel"
                              maxLength={30}
                              placeholder="Indicatif pays et numéro"
                              value={teacherForm.phone}
                              onChange={(event) =>
                                 setTeacherForm({
                                    ...teacherForm,
                                    phone: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        {teacherTemporaryPassword && (
                           <p className="alert alert-success">
                              Mot de passe temporaire :{' '}
                              <code className="temporary-password">
                                 {teacherTemporaryPassword}
                              </code>
                           </p>
                        )}
                        <button
                           className="button button-primary"
                           disabled={busy}>
                           Créer le compte
                        </button>
                     </form>
                  </div>
                  <div className="panel" data-form="subject">
                     <div className="panel-heading">
                        <div>
                           <p className="eyebrow">RÉFÉRENTIEL</p>
                           <h3>Créer une matière</h3>
                        </div>
                     </div>
                     <form
                        className="form-grid one-column"
                        onSubmit={createSubject}>
                        <label>
                           Nom
                           <input
                              value={subjectForm.name}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    name: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Code
                           <input
                              value={subjectForm.code}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    code: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Description
                           <input
                              value={subjectForm.description}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    description: event.target.value,
                                 })
                              }
                           />
                        </label>
                        <label>
                           Année
                           <select
                              value={subjectForm.academicYear}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    academicYear: event.target.value,
                                    level: '',
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {catalog.years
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
                              value={subjectForm.program}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    program: event.target.value,
                                    level: '',
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {catalog.programs.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.name}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Niveau
                           <select
                              value={subjectForm.level}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    level: event.target.value,
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {levels.map((level) => (
                                 <option key={level}>{level}</option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Classe à affecter (optionnel)
                           <select
                              value={subjectForm.classId}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    classId: event.target.value,
                                 })
                              }>
                              <option value="">
                                 Aucune affectation immédiate
                              </option>
                              {subjectClasses.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.name} · {item.level}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Enseignant à affecter (optionnel)
                           <select
                              value={subjectForm.teacher}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    teacher: event.target.value,
                                 })
                              }>
                              <option value="">Choisir un enseignant</option>
                              {catalog.teachers.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.firstName} {item.lastName} ·{' '}
                                    {item.email}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Module
                           <select
                              value={subjectForm.module}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    module: event.target.value,
                                 })
                              }
                              required>
                              <option value="MODULE_1">Premier module</option>
                              <option value="MODULE_2">Deuxième module</option>
                           </select>
                        </label>
                        <label>
                           Coefficient
                           <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={subjectForm.coefficient}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    coefficient: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Barème général appliqué
                           <input
                              value={
                                 catalog.globalSettings?.resultScale ??
                                 'À configurer dans le barème général'
                              }
                              readOnly
                           />
                        </label>
                        <label>
                           Calcul des évaluations
                           <select
                              value={subjectForm.evaluationMethod}
                              onChange={(event) =>
                                 setSubjectForm({
                                    ...subjectForm,
                                    evaluationMethod: event.target.value,
                                 })
                              }>
                              <option value="ARITHMETIC_MEAN">
                                 Moyenne arithmétique
                              </option>
                              <option value="WEIGHTED_MEAN">
                                 Moyenne pondérée
                              </option>
                           </select>
                        </label>
                        <fieldset className="form-grid one-column">
                           <legend>Pondération des composantes</legend>
                           <div className="form-grid">
                              {[
                                 ['oralWeight', 'Oral'],
                                 ['writtenWeight', 'Écrit'],
                                 ['compositionWeight', 'Composition'],
                              ].map(([field, label]) => (
                                 <label key={field}>
                                    {label}
                                    <input
                                       type="number"
                                       min="0.01"
                                       step="any"
                                       value={subjectForm[field]}
                                       onChange={(event) =>
                                          setSubjectForm({
                                             ...subjectForm,
                                             [field]: event.target.value,
                                          })
                                       }
                                       required
                                    />
                                 </label>
                              ))}
                           </div>
                        </fieldset>
                        <button
                           className="button button-primary"
                           disabled={busy}>
                           Créer la matière et ses paramètres
                        </button>
                     </form>
                  </div>
                  <div className="panel" data-form="globalSettings">
                     <div className="panel-heading">
                        <div>
                           <p className="eyebrow">ÉTABLISSEMENT</p>
                           <h3>Barème commun à tous les niveaux</h3>
                        </div>
                     </div>
                     <form
                        className="form-grid one-column"
                        onSubmit={(event) => {
                           event.preventDefault();
                           act(
                              '/academic-settings',
                              'PUT',
                              {
                                 resultScale: Number(
                                    globalSettingsForm.resultScale
                                 ),
                                 admissionThreshold: Number(
                                    globalSettingsForm.admissionThreshold
                                 ),
                                 calculationRules: {
                                    overallMethod:
                                       globalSettingsForm.overallMethod,
                                 },
                              },
                              'Règles générales enregistrées pour tout l’établissement.'
                           );
                        }}>
                        <p className="form-note">
                           Cette valeur unique s’applique à toutes les matières,
                           tous les programmes et tous les niveaux.
                        </p>
                        <label>
                           Barème général
                           <input
                              type="number"
                              min="0.01"
                              step="any"
                              value={globalSettingsForm.resultScale}
                              onChange={(event) =>
                                 setGlobalSettingsForm({
                                    ...globalSettingsForm,
                                    resultScale: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Seuil d’admission
                           <input
                              type="number"
                              min="0"
                              step="any"
                              value={globalSettingsForm.admissionThreshold}
                              onChange={(event) =>
                                 setGlobalSettingsForm({
                                    ...globalSettingsForm,
                                    admissionThreshold: event.target.value,
                                 })
                              }
                              required
                           />
                        </label>
                        <label>
                           Calcul de la moyenne générale
                           <select
                              value={globalSettingsForm.overallMethod}
                              onChange={(event) =>
                                 setGlobalSettingsForm({
                                    ...globalSettingsForm,
                                    overallMethod: event.target.value,
                                 })
                              }
                              required>
                              <option value="WEIGHTED_MEAN">
                                 Moyenne pondérée par les coefficients
                              </option>
                              <option value="ARITHMETIC_MEAN">
                                 Moyenne arithmétique des matières
                              </option>
                           </select>
                        </label>
                        <p className="form-note">
                           Pour un rattrapage validé, la moyenne finale est la
                           moyenne entre la moyenne générale et la moyenne des
                           notes de rattrapage.
                        </p>
                        <button
                           className="button button-primary"
                           disabled={busy}>
                           Enregistrer les règles générales
                        </button>
                     </form>
                  </div>
                  <div className="panel" data-form="assignment">
                     <div className="panel-heading">
                        <div>
                           <p className="eyebrow">RESPONSABILITÉS</p>
                           <h3>Affecter un enseignant</h3>
                        </div>
                     </div>
                     <form
                        className="form-grid one-column"
                        onSubmit={(event) => {
                           event.preventDefault();
                           act(
                              '/teaching-assignments',
                              'POST',
                              assignmentForm,
                              'Affectation créée.'
                           );
                        }}>
                        <label>
                           Enseignant · nom et adresse e-mail
                           <select
                              value={assignmentForm.teacher}
                              onChange={(event) =>
                                 setAssignmentForm({
                                    ...assignmentForm,
                                    teacher: event.target.value,
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {catalog.teachers.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.firstName} {item.lastName} ·{' '}
                                    {item.email}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Année
                           <select
                              value={assignmentForm.academicYear}
                              onChange={(event) =>
                                 setAssignmentForm({
                                    ...assignmentForm,
                                    academicYear: event.target.value,
                                    class: '',
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {catalog.years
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
                              value={assignmentForm.program}
                              onChange={(event) =>
                                 setAssignmentForm({
                                    ...assignmentForm,
                                    program: event.target.value,
                                    class: '',
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {catalog.programs.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.name}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Classe
                           <select
                              value={assignmentForm.class}
                              onChange={(event) =>
                                 setAssignmentForm({
                                    ...assignmentForm,
                                    class: event.target.value,
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {assignmentClasses.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.name} · {item.level}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <label>
                           Matière
                           <select
                              value={assignmentForm.subject}
                              onChange={(event) =>
                                 setAssignmentForm({
                                    ...assignmentForm,
                                    subject: event.target.value,
                                 })
                              }
                              required>
                              <option value="">Choisir</option>
                              {activeSubjects.map((item) => (
                                 <option key={item._id} value={item._id}>
                                    {item.name}
                                 </option>
                              ))}
                           </select>
                        </label>
                        <button
                           className="button button-primary"
                           disabled={busy}>
                           Créer l’affectation
                        </button>
                     </form>
                  </div>
               </div>
            </ModalDialog>
         )}

         <ManagementTabs
            label="Gestion pédagogique"
            active={activeDataView}
            onChange={setActiveDataView}
            tabs={[
               {
                  id: 'evaluations',
                  label: 'Évaluations',
                  count: catalog.evaluations.length,
               },
               {
                  id: 'grades',
                  label: 'Notes à contrôler',
                  count: grades.length,
               },
               {
                  id: 'subjects',
                  label: 'Matières',
                  count: catalog.subjects.length,
               },
               {
                  id: 'configurations',
                  label: 'Paramètres matière',
                  count: catalog.configurations.length,
               },
               {
                  id: 'settings',
                  label: 'Règles générales',
                  count: catalog.globalSettings ? 1 : 0,
               },
            ]}
         />
         <div className="content-grid study-data-grid">
            <details
               className="panel data-disclosure"
               open={activeDataView === 'subjects'}>
               <summary>
                  <DisclosureIcon />
                  <span>Matières</span>
                  <small>
                     {catalog.subjects.length} élément
                     {catalog.subjects.length === 1 ? '' : 's'}
                  </small>
               </summary>
               <div className="disclosure-content">
                  <div className="panel-heading">
                     <div>
                        <p className="eyebrow">CATALOGUE</p>
                        <h3>Matières</h3>
                     </div>
                  </div>
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
                              <th>Matière</th>
                              <th>Code</th>
                              <th>Statut</th>
                              <th />
                           </tr>
                        </thead>
                        <tbody>
                           {subjectsPagination.pageItems.map((subject) => (
                              <tr key={subject._id}>
                                 <td>{subject.name}</td>
                                 <td>{subject.code}</td>
                                 <td>
                                    <span
                                       className={`status-pill ${subject.isActive ? 'status-active' : 'status-muted'}`}>
                                       {subject.isActive
                                          ? 'Active'
                                          : 'Inactive'}
                                    </span>
                                 </td>
                                 <td>
                                    <button
                                       className="text-button"
                                       disabled={busy}
                                       onClick={() =>
                                          act(
                                             `/subjects/${subject._id}`,
                                             'PATCH',
                                             { isActive: !subject.isActive },
                                             subject.isActive
                                                ? 'Matière désactivée.'
                                                : 'Matière activée.'
                                          )
                                       }>
                                       {subject.isActive
                                          ? 'Désactiver'
                                          : 'Activer'}
                                    </button>
                                 </td>
                              </tr>
                           ))}
                           {!catalog.subjects.length && (
                              <tr>
                                 <td colSpan="4" className="empty-cell">
                                    Aucune matière.
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
                  <Pagination pagination={subjectsPagination} label="matières" />
               </div>
            </details>
            <details
               className="panel data-disclosure"
               open={activeDataView === 'configurations'}>
               <summary>
                  <DisclosureIcon />
                  <span>Paramètres des matières</span>
                  <small>
                     {catalog.configurations.length} configuration
                     {catalog.configurations.length === 1 ? '' : 's'}
                  </small>
               </summary>
               <div className="disclosure-content">
                  <div className="panel-heading">
                     <div>
                        <p className="eyebrow">CATALOGUE</p>
                        <h3>Paramètres des matières</h3>
                     </div>
                  </div>
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
                              <th>Année · programme</th>
                              <th>Niveau · matière</th>
                              <th>Coefficient</th>
                              <th>Barème général</th>
                              <th>Calcul des évaluations</th>
                              <th>Poids oral · écrit · composition</th>
                           </tr>
                        </thead>
                        <tbody>
                           {configurationsPagination.pageItems.map((configuration) => (
                              <tr key={configuration._id}>
                                 <td>
                                    {configuration.academicYear?.label} ·{' '}
                                    {configuration.program?.name}
                                 </td>
                                 <td>
                                    {configuration.level} ·{' '}
                                    {configuration.subject?.name}
                                 </td>
                                 <td>{configuration.coefficient}</td>
                                 <td>
                                    {catalog.globalSettings?.resultScale ?? '—'}
                                 </td>
                                 <td>
                                    {configuration.calculationRules
                                       ?.evaluationMethod === 'WEIGHTED_MEAN'
                                       ? 'Pondérée'
                                       : 'Arithmétique'}
                                 </td>
                                 <td>
                                    {[
                                       configuration.calculationRules
                                          ?.componentWeights?.oral ?? 1,
                                       configuration.calculationRules
                                          ?.componentWeights?.written ?? 1,
                                       configuration.calculationRules
                                          ?.componentWeights?.composition ?? 1,
                                    ].join(' · ')}
                                 </td>
                              </tr>
                           ))}
                           {!catalog.configurations.length && (
                              <tr>
                                 <td colSpan="6" className="empty-cell">
                                    Aucune configuration enregistrée.
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
                  <Pagination pagination={configurationsPagination} label="paramètres" />
               </div>
            </details>
            <details
               className="panel data-disclosure"
               open={activeDataView === 'settings'}>
               <summary>
                  <DisclosureIcon />
                  <span>Règles générales</span>
                  <small>
                     {catalog.globalSettings ? '1 paramètre' : 'Non configuré'}
                  </small>
               </summary>
               <div className="disclosure-content">
                  <div className="panel-heading">
                     <div>
                        <p className="eyebrow">CATALOGUE</p>
                        <h3>Barème et règles communs</h3>
                     </div>
                  </div>
                  <p className="form-note">
                     Ce réglage s’applique à toutes les classes, tous les
                     programmes et tous les niveaux.
                  </p>
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
                              <th>Barème général</th>
                              <th>Seuil</th>
                              <th>Calcul général</th>
                              <th />
                           </tr>
                        </thead>
                        <tbody>
                           {catalog.globalSettings ? (
                              <tr>
                                 <td>{catalog.globalSettings.resultScale}</td>
                                 <td>
                                    {catalog.globalSettings.admissionThreshold}
                                 </td>
                                 <td>
                                    {catalog.globalSettings.calculationRules
                                       ?.overallMethod === 'ARITHMETIC_MEAN'
                                       ? 'Arithmétique'
                                       : 'Pondérée'}
                                 </td>
                                 <td>
                                    <button
                                       className="text-button"
                                       onClick={() =>
                                          setActiveForm('globalSettings')
                                       }>
                                       Modifier
                                    </button>
                                 </td>
                              </tr>
                           ) : (
                              <tr>
                                 <td colSpan="4" className="empty-cell">
                                    Les règles générales ne sont pas
                                    configurées.
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            </details>
         </div>

         {activeForm === 'evaluation' && (
            <ModalDialog
               eyebrow="ÉVALUATIONS"
               title="Créer une évaluation"
               onClose={() => setActiveForm('')}>
               <div className="panel">
                  {error && <p className="alert alert-error">{error}</p>}
                  <div className="panel-heading">
                     <div>
                        <p className="eyebrow">ÉVALUATIONS</p>
                        <h3>Créer une évaluation</h3>
                     </div>
                  </div>
                  <form
                     className="form-grid"
                     onSubmit={(event) => {
                        event.preventDefault();
                        act(
                           '/evaluations',
                           'POST',
                           {
                              ...evaluationForm,
                              weight: Number(evaluationForm.weight),
                           },
                           'Évaluation créée avec le barème général.'
                        );
                     }}>
                     <label>
                        Affectation
                        <select
                           value={evaluationForm.assignment}
                           onChange={(event) =>
                              setEvaluationForm({
                                 ...evaluationForm,
                                 assignment: event.target.value,
                              })
                           }
                           required>
                           <option value="">Choisir</option>
                           {catalog.assignments.map((item) => (
                              <option key={item._id} value={item._id}>
                                 {item.subject?.name} · {item.class?.name} ·{' '}
                                 {item.teacher?.firstName}{' '}
                                 {item.teacher?.lastName} ·{' '}
                                 {item.teacher?.email}
                              </option>
                           ))}
                        </select>
                     </label>
                     <label>
                        Nom
                        <input
                           value={evaluationForm.name}
                           onChange={(event) =>
                              setEvaluationForm({
                                 ...evaluationForm,
                                 name: event.target.value,
                              })
                           }
                           required
                        />
                     </label>
                     <label>
                        Type d’évaluation
                        <select
                           value={evaluationForm.type}
                           onChange={(event) =>
                              setEvaluationForm({
                                 ...evaluationForm,
                                 type: event.target.value,
                              })
                           }>
                           <option value="NORMAL">Évaluation principale</option>
                           <option value="RETAKE">Rattrapage</option>
                        </select>
                     </label>
                     <label>
                        Module
                        <select
                           value={evaluationForm.period}
                           onChange={(event) =>
                              setEvaluationForm({
                                 ...evaluationForm,
                                 period: event.target.value,
                              })
                           }
                           required>
                           <option value="MODULE_1">Premier module</option>
                           <option value="MODULE_2">Deuxième module</option>
                        </select>
                     </label>
                     <label>
                        Poids
                        <input
                           type="number"
                           min="0.01"
                           step="any"
                           value={evaluationForm.weight}
                           onChange={(event) =>
                              setEvaluationForm({
                                 ...evaluationForm,
                                 weight: event.target.value,
                              })
                           }
                           required
                        />
                     </label>
                     <p className="form-note span-2 evaluation-structure-note">
                        Chaque module comprend une évaluation principale et peut
                        avoir son propre rattrapage.
                     </p>
                     <button className="button button-primary" disabled={busy}>
                        Créer l’évaluation
                     </button>
                  </form>
               </div>
            </ModalDialog>
         )}

         <details
            className="panel data-disclosure"
            open={activeDataView === 'evaluations'}>
            <summary>
               <DisclosureIcon />
               <span>Évaluations · suivi et clôture</span>
               <small>
                  {catalog.evaluations.length} évaluation
                  {catalog.evaluations.length === 1 ? '' : 's'}
               </small>
            </summary>
            <div className="disclosure-content">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">CATALOGUE</p>
                     <h3>Évaluations · suivi et clôture</h3>
                  </div>
               </div>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Évaluation</th>
                           <th>Enseignant</th>
                           <th>Classe</th>
                           <th>Statut</th>
                           <th>Action</th>
                        </tr>
                     </thead>
                     <tbody>
                        {evaluationsPagination.pageItems.map((item) => (
                           <tr key={item._id}>
                              <td>
                                 {formatEvaluationPeriod(item.period)} ·{' '}
                                 {formatEvaluationType(item.type)}
                                 <small className="table-subtitle">
                                    {item.name}
                                 </small>
                              </td>
                              <td>
                                 {item.assignment?.teacher?.firstName}{' '}
                                 {item.assignment?.teacher?.lastName}
                                 <small className="table-subtitle">
                                    {item.assignment?.teacher?.email}
                                 </small>
                              </td>
                              <td>{item.assignment?.class?.name}</td>
                              <td>
                                 <span
                                    className={`status-pill ${item.status === 'OPEN' ? 'status-active' : 'status-muted'}`}>
                                    {formatEvaluationStatus(item.status)}
                                 </span>
                              </td>
                              <td>
                                 {item.status === 'OPEN' ? (
                                    <button
                                       className="text-button danger-text"
                                       disabled={busy}
                                       onClick={() => closeEvaluation(item)}>
                                       Clôturer
                                    </button>
                                 ) : (
                                    <span className="muted">Clôturée</span>
                                 )}
                              </td>
                           </tr>
                        ))}
                        {!catalog.evaluations.length && (
                           <tr>
                              <td colSpan="5" className="empty-cell">
                                 Aucune évaluation.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               <Pagination pagination={evaluationsPagination} label="évaluations" />
            </div>
         </details>

         <details
            className="panel data-disclosure"
            open={activeDataView === 'grades'}>
            <summary>
               <DisclosureIcon />
               <span>Notes à contrôler</span>
               <small>
                  {grades.length} note{grades.length === 1 ? '' : 's'}
               </small>
            </summary>
            <div className="disclosure-content">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">SUIVI DES NOTES</p>
                     <h3>Contrôler les notes</h3>
                     <p className="muted">
                        Choisissez une évaluation, vérifiez les notes soumises,
                        puis validez-les ou demandez une correction. Une note
                        validée devient définitive et ne peut être modifiée que
                        sur demande.
                     </p>
                  </div>
                  <div className="table-actions">
                     {gradeClassFilter && (
                        <button
                           className="button button-secondary"
                           type="button"
                           disabled={bulkReviewing || gradeLoading}
                           onClick={reviewClassGrades}>
                           {bulkReviewing
                              ? 'Validation…'
                              : 'Valider toute la classe'}
                        </button>
                     )}
                     <button
                        className="button button-primary"
                        type="button"
                        disabled={
                           bulkReviewing ||
                           gradeLoading ||
                           !visibleGrades.some(
                              (grade) => grade.status === 'SUBMITTED'
                           )
                        }
                        onClick={reviewVisibleGrades}>
                        {bulkReviewing
                           ? 'Validation…'
                           : `Tout valider (${visibleGrades.filter((grade) => grade.status === 'SUBMITTED').length})`}
                     </button>
                  </div>
               </div>
               <div
                  className="grade-workflow-summary"
                  aria-label="État des notes">
                  {gradeCounts.map(({ status, count }) => (
                     <button
                        type="button"
                        key={status}
                        className={
                           gradeStatusFilter === status ? 'selected' : ''
                        }
                        aria-pressed={gradeStatusFilter === status}
                        disabled={!selectedEvaluation || gradeLoading}
                        onClick={() => setGradeStatusFilter(status)}>
                        <strong>{count}</strong>
                        <span>{formatGradeStatus(status)}</span>
                     </button>
                  ))}
               </div>
               <details className="grade-filter-panel">
                  <summary>
                     <DisclosureIcon />
                     <span>Affiner les évaluations</span>
                     <small>
                        {activeGradeFilterCount
                           ? `${activeGradeFilterCount} filtre${activeGradeFilterCount > 1 ? 's' : ''} actif${activeGradeFilterCount > 1 ? 's' : ''}`
                           : `${catalog.evaluations.length} évaluations disponibles`}
                     </small>
                  </summary>
                  <div className="grade-filter-grid">
                     <label>
                        Classe
                        <select
                           value={gradeClassFilter}
                           onChange={(event) => {
                              setGradeClassFilter(event.target.value);
                              loadGrades('');
                           }}>
                           <option value="">Toutes les classes</option>
                           {gradeFilterClasses.map((item) => (
                              <option key={item._id} value={item._id}>
                                 {item.name} · {item.level || 'Niveau'}
                              </option>
                           ))}
                        </select>
                     </label>
                     <label>
                        Module
                        <select
                           value={gradeModuleFilter}
                           onChange={(event) => {
                              setGradeModuleFilter(event.target.value);
                              loadGrades('');
                           }}>
                           <option value="">Tous les modules</option>
                           <option value="MODULE_1">Module 1</option>
                           <option value="MODULE_2">Module 2</option>
                        </select>
                     </label>
                     <label>
                        Matière
                        <select
                           value={gradeSubjectFilter}
                           onChange={(event) => {
                              setGradeSubjectFilter(event.target.value);
                              loadGrades('');
                           }}>
                           <option value="">Toutes les matières</option>
                           {gradeFilterSubjects.map((item) => (
                              <option key={item._id} value={item._id}>
                                 {item.name}
                              </option>
                           ))}
                        </select>
                     </label>
                     <label>
                        Enseignant
                        <select
                           value={gradeTeacherFilter}
                           onChange={(event) => {
                              setGradeTeacherFilter(event.target.value);
                              loadGrades('');
                           }}>
                           <option value="">Tous les enseignants</option>
                           {gradeFilterTeachers.map((item) => (
                              <option key={item._id} value={item._id}>
                                 {item.firstName} {item.lastName} · {item.email}
                              </option>
                           ))}
                        </select>
                     </label>
                  </div>
               </details>
               <label className="study-grade-select">
                  Évaluation
                  <select
                     className="evaluation-select"
                     value={selectedEvaluation}
                     onChange={(event) => loadGrades(event.target.value)}>
                     <option value="">Choisir une évaluation</option>
                     {filteredGradeEvaluations.map((item) => (
                        <option key={item._id} value={item._id}>
                           {item.assignment?.class?.name || 'Classe'} ·{' '}
                           {item.assignment?.subject?.name || 'Matière'} ·{' '}
                           {formatEvaluationPeriod(item.period)} ·{' '}
                           {formatEvaluationType(item.type)} · {item.name}
                        </option>
                     ))}
                  </select>
               </label>
               <MatriculeFilter
                  id="studies-grade-matricule"
                  value={gradeMatriculeFilter}
                  onChange={setGradeMatriculeFilter}
                  count={visibleGrades.length}
                  total={statusFilteredGrades.length}
               />
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Élève</th>
                           <th>Oral</th>
                           <th>Écrit</th>
                           <th>Composition</th>
                           <th>Moyenne</th>
                           <th>État</th>
                           <th>Contrôle</th>
                        </tr>
                     </thead>
                     <tbody>
                        {gradesPagination.pageItems.map((grade) => (
                           <tr key={grade._id}>
                              <td>
                                 {grade.enrollment?.student?.matricule} ·{' '}
                                 {grade.enrollment?.student?.firstName}{' '}
                                 {grade.enrollment?.student?.lastName}
                              </td>
                              <td>{grade.components?.oral ?? '—'}</td>
                              <td>{grade.components?.written ?? '—'}</td>
                              <td>{grade.components?.composition ?? '—'}</td>
                              <td>{grade.score ?? '—'}</td>
                              <td>
                                 <span
                                    className={`status-pill ${gradeStatusClass(grade.status)}`}>
                                    {formatGradeStatus(grade.status)}
                                 </span>
                              </td>
                              <td>
                                 {grade.status === 'SUBMITTED' ? (
                                    <div className="table-actions">
                                       <button
                                          className="text-button"
                                          disabled={busyGradeId === grade._id}
                                          onClick={() =>
                                             review(grade, 'VALIDATED')
                                          }>
                                          {busyGradeId === grade._id
                                             ? 'Traitement…'
                                             : 'Valider la note'}
                                       </button>
                                       <button
                                          className="text-button danger-text"
                                          disabled={busyGradeId === grade._id}
                                          onClick={() =>
                                             review(grade, 'NEEDS_CORRECTION')
                                          }>
                                          Demander une correction
                                       </button>
                                    </div>
                                 ) : grade.status === 'VALIDATED' ? (
                                    <button
                                       className="text-button"
                                       disabled={busyGradeId === grade._id}
                                       onClick={() => lock(grade)}>
                                       {busyGradeId === grade._id
                                          ? 'Traitement…'
                                          : 'Verrouiller la note'}
                                    </button>
                                 ) : grade.status === 'LOCKED' ? (
                                    <button
                                       className="text-button danger-text"
                                       disabled={busyGradeId === grade._id}
                                       onClick={() => {
                                          setGradeReviewTarget(grade);
                                          setGradeReviewReason('');
                                       }}>
                                       Demander une modification
                                    </button>
                                 ) : (
                                    <span className="muted">—</span>
                                 )}
                              </td>
                           </tr>
                        ))}
                        {!visibleGrades.length && (
                           <tr>
                              <td colSpan="7" className="empty-cell">
                                 {gradeLoading ? (
                                    <LoadingState message="Chargement des notes…" />
                                 ) : !selectedEvaluation ? (
                                    'Choisissez une évaluation pour afficher les notes à contrôler.'
                                 ) : statusFilteredGrades.length ? (
                                    'Aucun élève ne correspond à ce matricule.'
                                 ) : (
                                    `Aucune note au statut « ${formatGradeStatus(gradeStatusFilter).toLocaleLowerCase('fr')} » pour cette évaluation.`
                                 )}
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               <Pagination pagination={gradesPagination} label="notes" />
            </div>
         </details>
         {gradeReviewTarget && (
            <ModalDialog
               eyebrow="CONTRÔLE DES NOTES"
               title={
                  gradeReviewTarget.status === 'LOCKED'
                     ? 'Demander une modification'
                     : 'Demander une correction'
               }
               onClose={() => setGradeReviewTarget(null)}>
               {error && <p className="alert alert-error">{error}</p>}
               <form
                  className="form-grid one-column"
                  onSubmit={(event) => {
                     event.preventDefault();
                     if (!gradeReviewReason.trim()) {
                        setError(
                           'Le motif de correction ne peut pas être vide.'
                        );
                        return;
                     }
                     if (gradeReviewTarget.status === 'LOCKED') {
                        requestGradeModification(
                           gradeReviewTarget,
                           gradeReviewReason.trim()
                        );
                        return;
                     }
                     review(
                        gradeReviewTarget,
                        'NEEDS_CORRECTION',
                        gradeReviewReason.trim()
                     );
                  }}>
                  <p className="muted">
                     Élève : {gradeReviewTarget.enrollment?.student?.firstName}{' '}
                     {gradeReviewTarget.enrollment?.student?.lastName} ·{' '}
                     {gradeReviewTarget.enrollment?.student?.matricule}
                  </p>
                  <label>
                     Motif obligatoire
                     <textarea
                        value={gradeReviewReason}
                        onChange={(event) =>
                           setGradeReviewReason(event.target.value)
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
                        onClick={() => setGradeReviewTarget(null)}>
                        Annuler
                     </button>
                     <button className="button button-primary">
                        {gradeReviewTarget.status === 'LOCKED'
                           ? 'Envoyer la demande'
                           : 'Envoyer le motif'}
                     </button>
                  </div>
               </form>
            </ModalDialog>
         )}
         {evaluationToClose && (
            <ModalDialog
               eyebrow="ÉVALUATIONS"
               title="Clôturer cette évaluation ?"
               onClose={() => setEvaluationToClose(null)}>
               {error && <p className="alert alert-error">{error}</p>}
               <p className="muted">
                  L’évaluation « {evaluationToClose.name} » ne pourra plus
                  recevoir de nouvelles notes.
               </p>
               <div className="modal-actions">
                  <button
                     className="button button-secondary"
                     onClick={() => setEvaluationToClose(null)}>
                     Annuler
                  </button>
                  <button
                     className="button button-primary"
                     onClick={confirmCloseEvaluation}>
                     Clôturer
                  </button>
               </div>
            </ModalDialog>
         )}
      </section>
   );
}

export { StudiesPanel };
