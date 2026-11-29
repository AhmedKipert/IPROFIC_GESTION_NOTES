import { useCallback, useEffect, useRef, useState } from 'react';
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
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import {
   ArrowLeftRight,
   ArrowUpRight,
   Check,
   FileText,
   LockKeyhole,
   Plus,
   Send,
   SlidersHorizontal,
   X,
} from 'lucide-react';
import { DisclosureIcon } from '../../../shared/components/ui/DisclosureIcon.jsx';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { formatGradeStatus } from '../../../shared/utils/format.js';
import { gradeStatusClass } from '../../../shared/utils/format.js';
import { formatEvaluationStatus } from '../../../shared/utils/format.js';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatEvaluationType } from '../../../shared/utils/format.js';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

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
   const [confirmAction, setConfirmAction] = useState(null);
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

    const askConfirmation = (config) => setConfirmAction(config);

    const askReviewVisibleGrades = () =>
       askConfirmation({
          title: 'Valider toutes les notes affichées ?',
          description: `${visibleGrades.filter((grade) => grade.status === 'SUBMITTED').length} note(s) soumise(s) seront validées et rendues définitives.`,
          confirmLabel: 'Valider les notes',
          severity: 'warning',
          run: reviewVisibleGrades,
       });

    const askReviewClassGrades = () =>
       askConfirmation({
          title: 'Valider toute la classe ?',
          description:
             'Toutes les notes soumises de la classe sélectionnée seront validées et rendues définitives.',
          confirmLabel: 'Valider la classe',
          severity: 'warning',
          run: reviewClassGrades,
       });

    const askGradeValidation = (grade) =>
       askConfirmation({
          title: 'Valider cette note ?',
          description: `La note de ${grade.student?.firstName || ''} ${grade.student?.lastName || ''} sera validée et rendue définitive.`,
          confirmLabel: 'Valider la note',
          severity: 'warning',
          run: () => review(grade, 'VALIDATED'),
       });

    const askGradeLock = (grade) =>
       askConfirmation({
          title: 'Verrouiller cette note ?',
          description:
             'La note sera verrouillée. Toute modification ultérieure nécessitera une demande de correction.',
          confirmLabel: 'Verrouiller',
          severity: 'error',
          run: () => lock(grade),
       });

    const runConfirmedAction = async () => {
       const action = confirmAction;
       setConfirmAction(null);
       if (action?.run) await action.run();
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
      <Box component="section" className="studies-workspace">
         {error && !activeForm && !gradeReviewTarget && !evaluationToClose && (
            <Alert severity="error" sx={{ mb: 2 }}>
               {error}
            </Alert>
         )}
         {notice && (
            <Alert severity="success" role="status" sx={{ mb: 2 }}>
               {notice}
            </Alert>
         )}
         <Box className="panel pedagogy-launcher">
            <Box className="pedagogy-launcher-heading">
               <Box>
                  <Typography component="p" sx={eyebrowSx}>
                     PÉDAGOGIE
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 20, fontWeight: 800, letterSpacing: '-.035em' }}>
                     Que souhaitez-vous gérer ?
                  </Typography>
                  <Typography component="p" className="muted">
                     Accédez directement aux réglages et aux créations
                     pédagogiques.
                  </Typography>
               </Box>
               <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography component="span" className="pedagogy-action-count">
                     5 actions
                  </Typography>
                  <Avatar
                     variant="rounded"
                     sx={{ width: 42, height: 42, bgcolor: '#d6eee7', color: '#15574f', flexShrink: 0 }}>
                     <SlidersHorizontal size={20} strokeWidth={1.7} />
                  </Avatar>
               </Box>
            </Box>
            <Box className="pedagogy-action-grid">
               <Button
                  className="pedagogy-action"
                  onClick={() => setActiveForm('teacher')}>
                  <Box component="span" className="pedagogy-action-icon">
                     <Plus size={20} strokeWidth={1.8} />
                  </Box>
                  <Box component="span" className="pedagogy-action-copy">
                     <Typography component="strong">Enseignant</Typography>
                     <Typography component="small">
                        Créer un compte enseignant
                     </Typography>
                  </Box>
                  <Box component="span" className="pedagogy-action-arrow">
                     <ArrowUpRight size={16} strokeWidth={2} />
                  </Box>
               </Button>
               <Button
                  className="pedagogy-action"
                  onClick={() => {
                     setActiveDataView('subjects');
                     setActiveForm('subject');
                  }}>
                  <Box component="span" className="pedagogy-action-icon">
                     <FileText size={20} strokeWidth={1.8} />
                  </Box>
                  <Box component="span" className="pedagogy-action-copy">
                     <Typography component="strong">Matière</Typography>
                     <Typography component="small">Ajouter une matière</Typography>
                  </Box>
                  <Box component="span" className="pedagogy-action-arrow">
                     <ArrowUpRight size={16} strokeWidth={2} />
                  </Box>
               </Button>
               <Button
                  className="pedagogy-action"
                  onClick={() => {
                     setActiveDataView('settings');
                     setActiveForm('globalSettings');
                  }}>
                  <Box component="span" className="pedagogy-action-icon">
                     <SlidersHorizontal size={20} strokeWidth={1.8} />
                  </Box>
                  <Box component="span" className="pedagogy-action-copy">
                     <Typography component="strong">Règles générales</Typography>
                     <Typography component="small">
                        Barème, seuil et calcul communs
                     </Typography>
                  </Box>
                  <Box component="span" className="pedagogy-action-arrow">
                     <ArrowUpRight size={16} strokeWidth={2} />
                  </Box>
               </Button>
               <Button
                  className="pedagogy-action"
                  onClick={() => setActiveForm('assignment')}>
                  <Box component="span" className="pedagogy-action-icon">
                     <ArrowLeftRight size={20} strokeWidth={1.8} />
                  </Box>
                  <Box component="span" className="pedagogy-action-copy">
                     <Typography component="strong">Affectation</Typography>
                     <Typography component="small">
                        Associer enseignant et classe
                     </Typography>
                  </Box>
                  <Box component="span" className="pedagogy-action-arrow">
                     <ArrowUpRight size={16} strokeWidth={2} />
                  </Box>
               </Button>
               <Button
                  className="pedagogy-action pedagogy-action-primary"
                  onClick={() => {
                     setActiveDataView('evaluations');
                     setActiveForm('evaluation');
                  }}>
                  <Box component="span" className="pedagogy-action-icon">
                     <Check size={20} strokeWidth={1.8} />
                  </Box>
                  <Box component="span" className="pedagogy-action-copy">
                     <Typography component="strong">Évaluation</Typography>
                     <Typography component="small">
                        Créer une nouvelle évaluation
                     </Typography>
                  </Box>
                  <Box component="span" className="pedagogy-action-arrow">
                     <ArrowUpRight size={16} strokeWidth={2} />
                  </Box>
               </Button>
            </Box>
         </Box>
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
               {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                     {error}
                  </Alert>
               )}
               <Box
                  className="content-grid study-form-modal"
                  data-active-form={activeForm}>
                  <Box className="panel" data-form="teacher">
                     <Box className="panel-heading">
                        <Box>
                           <Typography component="p" sx={eyebrowSx}>
                              ÉQUIPE PÉDAGOGIQUE
                           </Typography>
                           <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                              Créer un enseignant
                           </Typography>
                        </Box>
                     </Box>
                     <Box
                        component="form"
                        className="form-grid one-column"
                        onSubmit={createTeacher}>
                        <TextField
                           required
                           size="small"
                           fullWidth
                           label="Prénom"
                           value={teacherForm.firstName}
                           onChange={(event) =>
                              setTeacherForm({
                                 ...teacherForm,
                                 firstName: event.target.value,
                              })
                           }
                        />
                        <TextField
                           required
                           size="small"
                           fullWidth
                           label="Nom"
                           value={teacherForm.lastName}
                           onChange={(event) =>
                              setTeacherForm({
                                 ...teacherForm,
                                 lastName: event.target.value,
                              })
                           }
                        />
                        <TextField
                           required
                           size="small"
                           fullWidth
                           type="email"
                           label="Email"
                           value={teacherForm.email}
                           onChange={(event) =>
                              setTeacherForm({
                                 ...teacherForm,
                                 email: event.target.value,
                              })
                           }
                        />
                        <TextField
                           required
                           size="small"
                           fullWidth
                           type="tel"
                           label="Numéro de téléphone"
                           placeholder="Indicatif pays et numéro"
                           value={teacherForm.phone}
                           onChange={(event) =>
                              setTeacherForm({
                                 ...teacherForm,
                                 phone: event.target.value,
                              })
                           }
                           inputProps={{ autoComplete: 'tel', maxLength: 30 }}
                        />
                        {teacherTemporaryPassword && (
                           <Alert severity="success">
                              Mot de passe temporaire :{' '}
                              <Box component="code" className="temporary-password">
                                 {teacherTemporaryPassword}
                              </Box>
                           </Alert>
                        )}
                        <Button
                           type="submit"
                           variant="contained"
                           startIcon={<Plus size={17} />}
                           disabled={busy}>
                           Créer le compte
                        </Button>
                     </Box>
                  </Box>
                  <Box className="panel" data-form="subject">
                     <Box className="panel-heading">
                        <Box>
                           <Typography component="p" sx={eyebrowSx}>
                              RÉFÉRENTIEL
                           </Typography>
                           <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                              Créer une matière
                           </Typography>
                        </Box>
                     </Box>
                     <Box
                        component="form"
                        className="form-grid one-column"
                        onSubmit={createSubject}>
                        <TextField
                           required
                           size="small"
                           fullWidth
                           label="Nom"
                           value={subjectForm.name}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 name: event.target.value,
                              })
                           }
                        />
                        <TextField
                           required
                           size="small"
                           fullWidth
                           label="Code"
                           value={subjectForm.code}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 code: event.target.value,
                              })
                           }
                        />
                        <TextField
                           size="small"
                           fullWidth
                           label="Description"
                           value={subjectForm.description}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 description: event.target.value,
                              })
                           }
                        />
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Année"
                           value={subjectForm.academicYear}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 academicYear: event.target.value,
                                 level: '',
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {catalog.years
                              .filter((year) => year.status !== 'CLOSED')
                              .map((year) => (
                                 <MenuItem key={year._id} value={year._id}>
                                    {year.label}
                                 </MenuItem>
                              ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Programme"
                           value={subjectForm.program}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 program: event.target.value,
                                 level: '',
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {catalog.programs.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.name}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Niveau"
                           value={subjectForm.level}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 level: event.target.value,
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {levels.map((level) => (
                              <MenuItem key={level} value={level}>
                                 {level}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Classe à affecter (optionnel)"
                           value={subjectForm.classId}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 classId: event.target.value,
                              })
                           }>
                           <MenuItem value="">
                              Aucune affectation immédiate
                           </MenuItem>
                           {subjectClasses.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.name} · {item.level}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Enseignant à affecter (optionnel)"
                           value={subjectForm.teacher}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 teacher: event.target.value,
                              })
                           }>
                           <MenuItem value="">Choisir un enseignant</MenuItem>
                           {catalog.teachers.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.firstName} {item.lastName} · {item.email}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Module"
                           value={subjectForm.module}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 module: event.target.value,
                              })
                           }>
                           <MenuItem value="MODULE_1">Premier module</MenuItem>
                           <MenuItem value="MODULE_2">Deuxième module</MenuItem>
                        </TextField>
                        <TextField
                           required
                           size="small"
                           fullWidth
                           type="number"
                           label="Coefficient"
                           value={subjectForm.coefficient}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 coefficient: event.target.value,
                              })
                           }
                           inputProps={{ min: 0.01, step: 'any' }}
                        />
                        <TextField
                           size="small"
                           fullWidth
                           label="Barème général appliqué"
                           value={
                              catalog.globalSettings?.resultScale ??
                              'À configurer dans le barème général'
                           }
                           inputProps={{ readOnly: true }}
                        />
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Calcul des évaluations"
                           value={subjectForm.evaluationMethod}
                           onChange={(event) =>
                              setSubjectForm({
                                 ...subjectForm,
                                 evaluationMethod: event.target.value,
                              })
                           }>
                           <MenuItem value="ARITHMETIC_MEAN">
                              Moyenne arithmétique
                           </MenuItem>
                           <MenuItem value="WEIGHTED_MEAN">
                              Moyenne pondérée
                           </MenuItem>
                        </TextField>
                        <Box component="fieldset" className="form-grid one-column">
                           <Box component="legend" sx={{ fontWeight: 700 }}>
                              Pondération des composantes
                           </Box>
                           <Box className="form-grid">
                              {[
                                 ['oralWeight', 'Oral'],
                                 ['writtenWeight', 'Écrit'],
                                 ['compositionWeight', 'Composition'],
                              ].map(([field, label]) => (
                                 <TextField
                                    key={field}
                                    required
                                    size="small"
                                    fullWidth
                                    type="number"
                                    label={label}
                                    value={subjectForm[field]}
                                    onChange={(event) =>
                                       setSubjectForm({
                                          ...subjectForm,
                                          [field]: event.target.value,
                                       })
                                    }
                                    inputProps={{ min: 0.01, step: 'any' }}
                                 />
                              ))}
                           </Box>
                        </Box>
                        <Button
                           type="submit"
                           variant="contained"
                           startIcon={<Plus size={17} />}
                           disabled={busy}>
                           Créer la matière et ses paramètres
                        </Button>
                     </Box>
                  </Box>
                  <Box className="panel" data-form="globalSettings">
                     <Box className="panel-heading">
                        <Box>
                           <Typography component="p" sx={eyebrowSx}>
                              ÉTABLISSEMENT
                           </Typography>
                           <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                              Barème commun à tous les niveaux
                           </Typography>
                        </Box>
                     </Box>
                     <Box
                        component="form"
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
                        <Typography component="p" className="form-note">
                           Cette valeur unique s’applique à toutes les matières,
                           tous les programmes et tous les niveaux.
                        </Typography>
                        <TextField
                           required
                           size="small"
                           fullWidth
                           type="number"
                           label="Barème général"
                           value={globalSettingsForm.resultScale}
                           onChange={(event) =>
                              setGlobalSettingsForm({
                                 ...globalSettingsForm,
                                 resultScale: event.target.value,
                              })
                           }
                           inputProps={{ min: 0.01, step: 'any' }}
                        />
                        <TextField
                           required
                           size="small"
                           fullWidth
                           type="number"
                           label="Seuil d’admission"
                           value={globalSettingsForm.admissionThreshold}
                           onChange={(event) =>
                              setGlobalSettingsForm({
                                 ...globalSettingsForm,
                                 admissionThreshold: event.target.value,
                              })
                           }
                           inputProps={{ min: 0, step: 'any' }}
                        />
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Calcul de la moyenne générale"
                           value={globalSettingsForm.overallMethod}
                           onChange={(event) =>
                              setGlobalSettingsForm({
                                 ...globalSettingsForm,
                                 overallMethod: event.target.value,
                              })
                           }>
                           <MenuItem value="WEIGHTED_MEAN">
                              Moyenne pondérée par les coefficients
                           </MenuItem>
                           <MenuItem value="ARITHMETIC_MEAN">
                              Moyenne arithmétique des matières
                           </MenuItem>
                        </TextField>
                        <Typography component="p" className="form-note">
                           Pour un rattrapage validé, la moyenne finale est la
                           moyenne entre la moyenne générale et la moyenne des
                           notes de rattrapage.
                        </Typography>
                        <Button
                           type="submit"
                           variant="contained"
                           startIcon={<Check size={17} />}
                           disabled={busy}>
                           Enregistrer les règles générales
                        </Button>
                     </Box>
                  </Box>
                  <Box className="panel" data-form="assignment">
                     <Box className="panel-heading">
                        <Box>
                           <Typography component="p" sx={eyebrowSx}>
                              RESPONSABILITÉS
                           </Typography>
                           <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                              Affecter un enseignant
                           </Typography>
                        </Box>
                     </Box>
                     <Box
                        component="form"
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
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Enseignant · nom et adresse e-mail"
                           value={assignmentForm.teacher}
                           onChange={(event) =>
                              setAssignmentForm({
                                 ...assignmentForm,
                                 teacher: event.target.value,
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {catalog.teachers.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.firstName} {item.lastName} · {item.email}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Année"
                           value={assignmentForm.academicYear}
                           onChange={(event) =>
                              setAssignmentForm({
                                 ...assignmentForm,
                                 academicYear: event.target.value,
                                 class: '',
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {catalog.years
                              .filter((year) => year.status !== 'CLOSED')
                              .map((year) => (
                                 <MenuItem key={year._id} value={year._id}>
                                    {year.label}
                                 </MenuItem>
                              ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Programme"
                           value={assignmentForm.program}
                           onChange={(event) =>
                              setAssignmentForm({
                                 ...assignmentForm,
                                 program: event.target.value,
                                 class: '',
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {catalog.programs.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.name}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Classe"
                           value={assignmentForm.class}
                           onChange={(event) =>
                              setAssignmentForm({
                                 ...assignmentForm,
                                 class: event.target.value,
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {assignmentClasses.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.name} · {item.level}
                              </MenuItem>
                           ))}
                        </TextField>
                        <TextField
                           select
                           required
                           size="small"
                           fullWidth
                           label="Matière"
                           value={assignmentForm.subject}
                           onChange={(event) =>
                              setAssignmentForm({
                                 ...assignmentForm,
                                 subject: event.target.value,
                              })
                           }>
                           <MenuItem value="">Choisir</MenuItem>
                           {activeSubjects.map((item) => (
                              <MenuItem key={item._id} value={item._id}>
                                 {item.name}
                              </MenuItem>
                           ))}
                        </TextField>
                        <Button
                           type="submit"
                           variant="contained"
                           startIcon={<ArrowLeftRight size={17} />}
                           disabled={busy}>
                           Créer l’affectation
                        </Button>
                     </Box>
                  </Box>
               </Box>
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
         <Box className="content-grid study-data-grid">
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
               <Box className="disclosure-content">
                  <Box className="panel-heading">
                     <Box>
                        <Typography component="p" sx={eyebrowSx}>
                           CATALOGUE
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                           Matières
                        </Typography>
                     </Box>
                  </Box>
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
                                    <Chip
                                       size="small"
                                       variant="outlined"
                                       className={`status-pill ${subject.isActive ? 'status-active' : 'status-muted'}`}
                                       label={subject.isActive ? 'Active' : 'Inactive'}
                                    />
                                 </td>
                                 <td>
                                    <Button
                                       size="small"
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
                                    </Button>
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
               </Box>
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
               <Box className="disclosure-content">
                  <Box className="panel-heading">
                     <Box>
                        <Typography component="p" sx={eyebrowSx}>
                           CATALOGUE
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                           Paramètres des matières
                        </Typography>
                     </Box>
                  </Box>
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
               </Box>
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
               <Box className="disclosure-content">
                  <Box className="panel-heading">
                     <Box>
                        <Typography component="p" sx={eyebrowSx}>
                           CATALOGUE
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                           Barème et règles communs
                        </Typography>
                     </Box>
                  </Box>
                  <Typography component="p" className="form-note">
                     Ce réglage s’applique à toutes les classes, tous les
                     programmes et tous les niveaux.
                  </Typography>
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
                                    <Button
                                       size="small"
                                       className="text-button"
                                       onClick={() =>
                                          setActiveForm('globalSettings')
                                       }>
                                       Modifier
                                    </Button>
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
               </Box>
            </details>
         </Box>

         {activeForm === 'evaluation' && (
            <ModalDialog
               eyebrow="ÉVALUATIONS"
               title="Créer une évaluation"
               onClose={() => setActiveForm('')}>
               <Box className="panel">
                  {error && (
                     <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                     </Alert>
                  )}
                  <Box className="panel-heading">
                     <Box>
                        <Typography component="p" sx={eyebrowSx}>
                           ÉVALUATIONS
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                           Créer une évaluation
                        </Typography>
                     </Box>
                  </Box>
                  <Box
                     component="form"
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
                     <TextField
                        select
                        required
                        size="small"
                        fullWidth
                        label="Affectation"
                        value={evaluationForm.assignment}
                        onChange={(event) =>
                           setEvaluationForm({
                              ...evaluationForm,
                              assignment: event.target.value,
                           })
                        }>
                        <MenuItem value="">Choisir</MenuItem>
                        {catalog.assignments.map((item) => (
                           <MenuItem key={item._id} value={item._id}>
                              {item.subject?.name} · {item.class?.name} ·{' '}
                              {item.teacher?.firstName} {item.teacher?.lastName} ·{' '}
                              {item.teacher?.email}
                           </MenuItem>
                        ))}
                     </TextField>
                     <TextField
                        required
                        size="small"
                        fullWidth
                        label="Nom"
                        value={evaluationForm.name}
                        onChange={(event) =>
                           setEvaluationForm({
                              ...evaluationForm,
                              name: event.target.value,
                           })
                        }
                     />
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Type d’évaluation"
                        value={evaluationForm.type}
                        onChange={(event) =>
                           setEvaluationForm({
                              ...evaluationForm,
                              type: event.target.value,
                           })
                        }>
                        <MenuItem value="NORMAL">Évaluation principale</MenuItem>
                        <MenuItem value="RETAKE">Rattrapage</MenuItem>
                     </TextField>
                     <TextField
                        select
                        required
                        size="small"
                        fullWidth
                        label="Module"
                        value={evaluationForm.period}
                        onChange={(event) =>
                           setEvaluationForm({
                              ...evaluationForm,
                              period: event.target.value,
                           })
                        }>
                        <MenuItem value="MODULE_1">Premier module</MenuItem>
                        <MenuItem value="MODULE_2">Deuxième module</MenuItem>
                     </TextField>
                     <TextField
                        required
                        size="small"
                        fullWidth
                        type="number"
                        label="Poids"
                        value={evaluationForm.weight}
                        onChange={(event) =>
                           setEvaluationForm({
                              ...evaluationForm,
                              weight: event.target.value,
                           })
                        }
                        inputProps={{ min: 0.01, step: 'any' }}
                     />
                     <Typography
                        component="p"
                        className="form-note span-2 evaluation-structure-note">
                        Chaque module comprend une évaluation principale et peut
                        avoir son propre rattrapage.
                     </Typography>
                     <Button
                        type="submit"
                        variant="contained"
                        startIcon={<Plus size={17} />}
                        disabled={busy}>
                        Créer l’évaluation
                     </Button>
                  </Box>
               </Box>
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
            <Box className="disclosure-content">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={eyebrowSx}>
                        CATALOGUE
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Évaluations · suivi et clôture
                     </Typography>
                  </Box>
               </Box>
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
                                 <Typography component="small" className="table-subtitle">
                                    {item.name}
                                 </Typography>
                              </td>
                              <td>
                                 {item.assignment?.teacher?.firstName}{' '}
                                 {item.assignment?.teacher?.lastName}
                                 <Typography component="small" className="table-subtitle">
                                    {item.assignment?.teacher?.email}
                                 </Typography>
                              </td>
                              <td>{item.assignment?.class?.name}</td>
                              <td>
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    className={`status-pill ${item.status === 'OPEN' ? 'status-active' : 'status-muted'}`}
                                    label={formatEvaluationStatus(item.status)}
                                 />
                              </td>
                              <td>
                                 {item.status === 'OPEN' ? (
                                    <Button
                                       size="small"
                                       className="text-button danger-text"
                                       startIcon={<LockKeyhole size={15} />}
                                       disabled={busy}
                                       onClick={() => closeEvaluation(item)}>
                                       Clôturer
                                    </Button>
                                 ) : (
                                    <Typography component="span" className="muted">
                                       Clôturée
                                    </Typography>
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
            </Box>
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
            <Box className="disclosure-content">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={eyebrowSx}>
                        SUIVI DES NOTES
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Contrôler les notes
                     </Typography>
                     <Typography component="p" className="muted">
                        Choisissez une évaluation, vérifiez les notes soumises,
                        puis validez-les ou demandez une correction. Une note
                        validée devient définitive et ne peut être modifiée que
                        sur demande.
                     </Typography>
                  </Box>
                  <Box className="table-actions">
                     {gradeClassFilter && (
                        <Button
                           variant="outlined"
                           type="button"
                           startIcon={<Check size={16} />}
                           disabled={bulkReviewing || gradeLoading}
                           onClick={askReviewClassGrades}>
                           {bulkReviewing
                              ? 'Validation…'
                              : 'Valider toute la classe'}
                        </Button>
                     )}
                     <Button
                        variant="contained"
                        type="button"
                        startIcon={<Check size={16} />}
                        disabled={
                           bulkReviewing ||
                           gradeLoading ||
                           !visibleGrades.some(
                              (grade) => grade.status === 'SUBMITTED'
                           )
                        }
                        onClick={askReviewVisibleGrades}>
                        {bulkReviewing
                           ? 'Validation…'
                           : `Tout valider (${visibleGrades.filter((grade) => grade.status === 'SUBMITTED').length})`}
                     </Button>
                  </Box>
               </Box>
               <Box
                  className="grade-workflow-summary"
                  aria-label="État des notes">
                  {gradeCounts.map(({ status, count }) => (
                     <Button
                        type="button"
                        key={status}
                        className={
                           gradeStatusFilter === status ? 'selected' : ''
                        }
                        aria-pressed={gradeStatusFilter === status}
                        disabled={!selectedEvaluation || gradeLoading}
                        onClick={() => setGradeStatusFilter(status)}>
                        <Typography component="strong">{count}</Typography>
                        <Typography component="span">
                           {formatGradeStatus(status)}
                        </Typography>
                     </Button>
                  ))}
               </Box>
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
                  <Box className="grade-filter-grid">
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Classe"
                        value={gradeClassFilter}
                        onChange={(event) => {
                           setGradeClassFilter(event.target.value);
                           loadGrades('');
                        }}>
                        <MenuItem value="">Toutes les classes</MenuItem>
                        {gradeFilterClasses.map((item) => (
                           <MenuItem key={item._id} value={item._id}>
                              {item.name} · {item.level || 'Niveau'}
                           </MenuItem>
                        ))}
                     </TextField>
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Module"
                        value={gradeModuleFilter}
                        onChange={(event) => {
                           setGradeModuleFilter(event.target.value);
                           loadGrades('');
                        }}>
                        <MenuItem value="">Tous les modules</MenuItem>
                        <MenuItem value="MODULE_1">Module 1</MenuItem>
                        <MenuItem value="MODULE_2">Module 2</MenuItem>
                     </TextField>
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Matière"
                        value={gradeSubjectFilter}
                        onChange={(event) => {
                           setGradeSubjectFilter(event.target.value);
                           loadGrades('');
                        }}>
                        <MenuItem value="">Toutes les matières</MenuItem>
                        {gradeFilterSubjects.map((item) => (
                           <MenuItem key={item._id} value={item._id}>
                              {item.name}
                           </MenuItem>
                        ))}
                     </TextField>
                     <TextField
                        select
                        size="small"
                        fullWidth
                        label="Enseignant"
                        value={gradeTeacherFilter}
                        onChange={(event) => {
                           setGradeTeacherFilter(event.target.value);
                           loadGrades('');
                        }}>
                        <MenuItem value="">Tous les enseignants</MenuItem>
                        {gradeFilterTeachers.map((item) => (
                           <MenuItem key={item._id} value={item._id}>
                              {item.firstName} {item.lastName} · {item.email}
                           </MenuItem>
                        ))}
                     </TextField>
                  </Box>
               </details>
               <Box className="study-grade-select">
                  <TextField
                     select
                     size="small"
                     fullWidth
                     className="evaluation-select"
                     label="Évaluation"
                     value={selectedEvaluation}
                     onChange={(event) => loadGrades(event.target.value)}>
                     <MenuItem value="">Choisir une évaluation</MenuItem>
                     {filteredGradeEvaluations.map((item) => (
                        <MenuItem key={item._id} value={item._id}>
                           {item.assignment?.class?.name || 'Classe'} ·{' '}
                           {item.assignment?.subject?.name || 'Matière'} ·{' '}
                           {formatEvaluationPeriod(item.period)} ·{' '}
                           {formatEvaluationType(item.type)} · {item.name}
                        </MenuItem>
                     ))}
                  </TextField>
               </Box>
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
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    className={`status-pill ${gradeStatusClass(grade.status)}`}
                                    label={formatGradeStatus(grade.status)}
                                 />
                              </td>
                              <td>
                                 {grade.status === 'SUBMITTED' ? (
                                    <Box className="table-actions">
                                       <Button
                                          size="small"
                                          className="text-button"
                                          startIcon={<Check size={15} />}
                                          disabled={busyGradeId === grade._id}
                                          onClick={() =>
                                             askGradeValidation(grade)
                                          }>
                                          {busyGradeId === grade._id
                                             ? 'Traitement…'
                                             : 'Valider la note'}
                                       </Button>
                                       <Button
                                          size="small"
                                          className="text-button danger-text"
                                          startIcon={<X size={15} />}
                                          disabled={busyGradeId === grade._id}
                                          onClick={() =>
                                             review(grade, 'NEEDS_CORRECTION')
                                          }>
                                          Demander une correction
                                       </Button>
                                    </Box>
                                 ) : grade.status === 'VALIDATED' ? (
                                    <Button
                                       size="small"
                                       className="text-button"
                                       startIcon={<LockKeyhole size={15} />}
                                       disabled={busyGradeId === grade._id}
                                       onClick={() => askGradeLock(grade)}>
                                       {busyGradeId === grade._id
                                          ? 'Traitement…'
                                          : 'Verrouiller la note'}
                                    </Button>
                                 ) : grade.status === 'LOCKED' ? (
                                    <Button
                                       size="small"
                                       className="text-button danger-text"
                                       startIcon={<Send size={15} />}
                                       disabled={busyGradeId === grade._id}
                                       onClick={() => {
                                          setGradeReviewTarget(grade);
                                          setGradeReviewReason('');
                                       }}>
                                       Demander une modification
                                    </Button>
                                 ) : (
                                    <Typography component="span" className="muted">
                                       —
                                    </Typography>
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
            </Box>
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
               {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                     {error}
                  </Alert>
               )}
               <Box
                  component="form"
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
                  <Typography component="p" className="muted">
                     Élève : {gradeReviewTarget.enrollment?.student?.firstName}{' '}
                     {gradeReviewTarget.enrollment?.student?.lastName} ·{' '}
                     {gradeReviewTarget.enrollment?.student?.matricule}
                  </Typography>
                  <TextField
                     required
                     size="small"
                     fullWidth
                     multiline
                     minRows={4}
                     label="Motif obligatoire"
                     value={gradeReviewReason}
                     onChange={(event) =>
                        setGradeReviewReason(event.target.value)
                     }
                     inputProps={{ maxLength: 500 }}
                  />
                  <Box
                     className="modal-actions"
                     sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 3 }}>
                     <Button
                        variant="outlined"
                        type="button"
                        startIcon={<X size={17} />}
                        onClick={() => setGradeReviewTarget(null)}>
                        Annuler
                     </Button>
                     <Button type="submit" variant="contained" startIcon={<Send size={17} />}>
                        {gradeReviewTarget.status === 'LOCKED'
                           ? 'Envoyer la demande'
                           : 'Envoyer le motif'}
                     </Button>
                  </Box>
               </Box>
            </ModalDialog>
         )}
          {evaluationToClose && (
             <ConfirmDialog
                open
                title="Clôturer cette évaluation ?"
                description={`L’évaluation « ${evaluationToClose.name} » ne pourra plus recevoir de nouvelles notes.`}
                confirmLabel="Clôturer"
                severity="error"
                error={error}
                onClose={() => setEvaluationToClose(null)}
                onConfirm={confirmCloseEvaluation}
             />
          )}
          <ConfirmDialog
             open={Boolean(confirmAction)}
             title={confirmAction?.title}
             description={confirmAction?.description}
             confirmLabel={confirmAction?.confirmLabel}
             severity={confirmAction?.severity}
             error={error}
             onClose={() => setConfirmAction(null)}
             onConfirm={runConfirmedAction}
          />
      </Box>
   );
}

export { StudiesPanel };
