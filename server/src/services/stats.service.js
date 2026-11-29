import User from '../models/User.js';
import Student from '../models/Student.js';
import Enrollment from '../models/Enrollment.js';
import AcademicYear from '../models/AcademicYear.js';
import Program from '../models/Program.js';
import SchoolClass from '../models/Class.js';
import TeachingAssignment from '../models/TeachingAssignment.js';
import Evaluation from '../models/Evaluation.js';
import Grade from '../models/Grade.js';
import AuditLog from '../models/AuditLog.js';
import { ENROLLMENT_STATUS, ACADEMIC_YEAR_STATUS } from '../constants/statuses.js';
import { ROLES } from '../constants/roles.js';
import AppError from '../utils/AppError.js';

const GRADE_LABELS = {
   DRAFT: 'Brouillon',
   SUBMITTED: 'Soumis',
   NEEDS_CORRECTION: 'À corriger',
   VALIDATED: 'Validé',
   LOCKED: 'Verrouillé',
};

const ROLE_LABELS = {
   ADMIN: 'Administrateur',
   DIRECTEUR_SCOLARITE: 'Scolarité',
   DIRECTEUR_ETUDES: 'Études',
   ENSEIGNANT: 'Enseignant',
   ELEVE: 'Élève',
};

const STATUS_LABELS = {
   ACTIVE: 'Actif',
   BLOCKED: 'Bloqué',
   DISABLED: 'Désactivé',
   PENDING: 'En attente',
   CLOSED: 'Clôturé',
};

const GENDER_LABELS = { M: 'Masculin', F: 'Féminin', OTHER: 'Autre' };
const PERIOD_LABELS = { MODULE_1: 'Module 1', MODULE_2: 'Module 2' };

const countBy = (items, getKey, labels = {}) => {
   const totals = new Map();
   for (const item of items) {
      const key = getKey(item) || 'Non renseigné';
      totals.set(key, (totals.get(key) || 0) + 1);
   }
   return [...totals.entries()]
      .map(([key, value]) => ({ label: labels[key] || key, value }))
      .sort((a, b) => b.value - a.value);
};

const countByStatus = async (evaluationIds) => {
   if (!evaluationIds.length) return [];
   const grouped = await Grade.aggregate([
      { $match: { evaluation: { $in: evaluationIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
   ]);
   return grouped
      .map(({ _id, count }) => ({ label: GRADE_LABELS[_id] || _id, value: count }))
      .sort((a, b) => b.value - a.value);
};

const buildAuditTrend = async (filters = {}) => {
   const days = [];
   const keys = new Map();
   const today = new Date();
   today.setHours(0, 0, 0, 0);
   for (let offset = 29; offset >= 0; offset -= 1) {
      const date = new Date(today);
      date.setDate(today.getDate() - offset);
      const key = date.toISOString().slice(0, 10);
      keys.set(key, {
         label: `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`,
         value: 0,
      });
      days.push(key);
   }

   const since = new Date(days[0]);
   const grouped = await AuditLog.aggregate([
      { $match: { createdAt: { $gte: since }, ...filters } },
      {
         $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
         },
      },
   ]);
   for (const entry of grouped) {
      if (keys.has(entry._id)) keys.get(entry._id).value = entry.count;
   }
   return days.map((key) => keys.get(key));
};

const resolveAcademicYear = async (requestedId) => {
   const academicYears = await AcademicYear.find().sort({ label: -1 });
   const selected = requestedId
      ? academicYears.find(
           (year) => year._id.toString() === requestedId.toString()
        )
      : academicYears.find(
           (year) => year.status === ACADEMIC_YEAR_STATUS.ACTIVE
        ) || academicYears[0];

   if (requestedId && !selected) {
      throw new AppError('Année scolaire introuvable.', 404);
   }

   return {
      years: academicYears.map((year) => ({
         _id: year._id.toString(),
         label: year.label,
         status: year.status,
      })),
      selectedId: selected?._id.toString() || '',
      selected,
   };
};

const getYearEvaluationIds = async (academicYearId) => {
   const assignmentIds = await TeachingAssignment.distinct('_id', {
      ...(academicYearId ? { academicYear: academicYearId } : {}),
   });
   return Evaluation.distinct('_id', { assignment: { $in: assignmentIds } });
};

const adminStats = async (academicYearId) => {
   const yearFilter = academicYearId ? { academicYear: academicYearId } : {};
   const [users, students, classes, evaluations, gradeStatuses, activity] =
      await Promise.all([
         User.find({ deletedAt: null }).select('role status'),
         Enrollment.distinct('student', {
            ...yearFilter,
            status: ENROLLMENT_STATUS.APPROVED,
         }),
         SchoolClass.find(yearFilter)
            .select('name level program isActive')
            .populate('program', 'name code'),
         Evaluation.countDocuments({
            assignment: {
               $in: await TeachingAssignment.distinct('_id', yearFilter),
            },
         }),
         countByStatus(await getYearEvaluationIds(academicYearId)),
         buildAuditTrend(),
      ]);

   const byProgram = countBy(
      classes.filter((item) => item.program),
      (item) => item.program.name
   );
   const activeUsers = users.filter((item) => item.status === 'ACTIVE').length;

   return {
      metrics: [
         { label: 'Élèves', value: students.length },
         { label: 'Classes', value: classes.length },
         { label: 'Évaluations', value: evaluations },
         { label: 'Comptes actifs', value: activeUsers },
      ],
      charts: [
         {
            key: 'usersByRole',
            title: 'Comptes par rôle',
            type: 'donut',
            data: countBy(users, (item) => item.role, ROLE_LABELS),
         },
         {
            key: 'classesByProgram',
            title: 'Classes par filière',
            type: 'bar',
            data: byProgram,
         },
         {
            key: 'gradeStatuses',
            title: 'Répartition des notes',
            type: 'donut',
            data: gradeStatuses,
         },
         {
            key: 'activity',
            title: 'Activité sur 30 jours',
            type: 'line',
            data: activity,
         },
      ],
   };
};

const registrarStats = async (academicYearId) => {
   const [enrollments, classes, auditByAction, activity] = await Promise.all([
      Enrollment.find({
         ...(academicYearId ? { academicYear: academicYearId } : {}),
         status: ENROLLMENT_STATUS.APPROVED,
      })
         .select('student program class')
         .populate('student', 'gender')
         .populate('program', 'name code')
         .populate('class', 'name level capacity'),
      SchoolClass.find(academicYearId ? { academicYear: academicYearId } : {})
         .select('name level capacity')
         .populate('program', 'name code'),
      AuditLog.countDocuments({ action: 'STUDENTS_IMPORTED' }),
      buildAuditTrend({
         entityType: { $in: ['Student', 'Class', 'Import'] },
      }),
   ]);

   const students = enrollments
      .map((item) => item.student)
      .filter(Boolean);
   const occupancy = classes.map((item) => {
      const total = enrollments.filter(
         (enrollment) =>
            enrollment.class?._id.toString() === item._id.toString()
      ).length;
      return {
         label: `${item.name} · ${item.level}`,
         value: total,
         capacity: item.capacity || 0,
      };
   });

   return {
      metrics: [
         { label: 'Élèves', value: students.length },
         { label: 'Classes', value: classes.length },
         { label: 'Dossiers actifs', value: enrollments.length },
         { label: 'Imports réalisés', value: auditByAction },
      ],
      charts: [
         {
            key: 'studentsByProgram',
            title: 'Élèves par filière',
            type: 'bar',
            data: countBy(
               enrollments.filter((item) => item.program),
               (item) => item.program.name
            ),
         },
         {
            key: 'gender',
            title: 'Répartition par genre',
            type: 'donut',
            data: countBy(students, (item) => item.gender, GENDER_LABELS),
         },
         {
            key: 'occupancy',
            title: 'Effectif et capacité des classes',
            type: 'bar',
            data: occupancy,
            dataKeys: [
               { key: 'value', label: 'Effectif' },
               { key: 'capacity', label: 'Capacité' },
            ],
         },
         {
            key: 'activity',
            title: 'Activité scolaire sur 30 jours',
            type: 'line',
            data: activity,
         },
      ],
   };
};

const studiesStats = async (academicYearId) => {
   const assignmentFilter = {
      isActive: true,
      ...(academicYearId ? { academicYear: academicYearId } : {}),
   };
   const [assignments, evaluations, gradeStatuses, activity] = await Promise.all([
      TeachingAssignment.find(assignmentFilter)
         .select('teacher subject class')
         .populate('subject', 'name code')
         .populate('class', 'name level'),
      Evaluation.find({
         assignment: {
            $in: await TeachingAssignment.distinct('_id', assignmentFilter),
         },
      })
         .select('name period type status assignment')
         .populate('assignment', 'subject'),
      countByStatus(await getYearEvaluationIds(academicYearId)),
      buildAuditTrend({
         action: {
            $in: [
               'EVALUATION_CREATED',
               'EVALUATION_CLOSED',
               'GRADE_VALIDATED',
               'GRADE_LOCKED',
            ],
         },
      }),
   ]);

   return {
      metrics: [
         {
            label: 'Enseignants',
            value: new Set(
               assignments.map((item) => item.teacher?.toString()).filter(Boolean)
            ).size,
         },
         { label: 'Évaluations', value: evaluations.length },
         {
            label: 'À contrôler',
            value:
               gradeStatuses.find((item) => item.label === 'Soumis')?.value || 0,
         },
         {
            label: 'Matières',
            value: new Set(
               assignments.map((item) => item.subject?._id.toString()).filter(Boolean)
            ).size,
         },
      ],
      charts: [
         {
            key: 'gradeStatuses',
            title: 'Répartition des notes',
            type: 'donut',
            data: gradeStatuses,
         },
         {
            key: 'evaluationsByPeriod',
            title: 'Évaluations par module',
            type: 'bar',
            data: countBy(evaluations, (item) => item.period, PERIOD_LABELS),
         },
         {
            key: 'evaluationsBySubject',
            title: 'Évaluations par matière',
            type: 'bar',
            data: countBy(evaluations, (item) => item.assignment?.subject?.name),
         },
         {
            key: 'activity',
            title: 'Validation sur 30 jours',
            type: 'line',
            data: activity,
         },
      ],
   };
};

const teacherStats = async (user, academicYearId) => {
   const assignments = await TeachingAssignment.find({
      teacher: user._id,
      isActive: true,
      ...(academicYearId ? { academicYear: academicYearId } : {}),
   })
      .select('subject class')
      .populate('subject', 'name code')
      .populate('class', 'name level');
   const assignmentIds = assignments.map((item) => item._id);
   const evaluations = await Evaluation.find({
      assignment: { $in: assignmentIds },
   })
      .select('name period type assignment')
      .populate('assignment', 'class subject');
   const evaluationIds = evaluations.map((item) => item._id);
   const [gradeStatuses, activity] = await Promise.all([
      countByStatus(evaluationIds),
      buildAuditTrend({ actor: user._id }),
   ]);

   const progress = [];
   for (const evaluation of evaluations.slice(0, 8)) {
      const classId = evaluation.assignment?.class?._id;
      const [total, saved] = await Promise.all([
         classId
            ? Enrollment.countDocuments({
                 academicYear: academicYearId,
                 class: classId,
                 status: ENROLLMENT_STATUS.APPROVED,
              })
            : Promise.resolve(0),
         Grade.countDocuments({ evaluation: evaluation._id }),
      ]);
      progress.push({
         label: evaluation.name,
         value: total ? Math.min(100, Math.round((saved / total) * 100)) : 0,
         saved,
         total,
      });
   }

   return {
      metrics: [
         { label: 'Affectations', value: assignments.length },
         { label: 'Évaluations', value: evaluations.length },
         {
            label: 'À traiter',
            value:
               (gradeStatuses.find((item) => item.label === 'Brouillon')?.value ||
                  0) +
               (gradeStatuses.find((item) => item.label === 'À corriger')?.value ||
                  0),
         },
         {
            label: 'Soumises',
            value:
               gradeStatuses.find((item) => item.label === 'Soumis')?.value || 0,
         },
      ],
      charts: [
         {
            key: 'gradeStatuses',
            title: 'Répartition de vos notes',
            type: 'donut',
            data: gradeStatuses,
         },
         {
            key: 'progress',
            title: 'Saisie par évaluation (%)',
            type: 'bar',
            data: progress,
         },
         {
            key: 'evaluationsByPeriod',
            title: 'Évaluations par module',
            type: 'bar',
            data: countBy(evaluations, (item) => item.period, PERIOD_LABELS),
         },
         {
            key: 'activity',
            title: 'Votre activité sur 30 jours',
            type: 'line',
            data: activity,
         },
      ],
   };
};

export const getStats = async (user, requestedAcademicYearId) => {
   const { years, selectedId, selected } = await resolveAcademicYear(
      requestedAcademicYearId
   );
   const academicYearId = selected?._id;

   let stats;
   switch (user.role) {
      case ROLES.ADMIN:
         stats = await adminStats(academicYearId);
         break;
      case ROLES.DIRECTEUR_SCOLARITE:
         stats = await registrarStats(academicYearId);
         break;
      case ROLES.DIRECTEUR_ETUDES:
         stats = await studiesStats(academicYearId);
         break;
      case ROLES.ENSEIGNANT:
         stats = await teacherStats(user, academicYearId);
         break;
      default:
         throw new AppError('Statistiques indisponibles pour ce rôle.', 403);
   }

   return {
      role: user.role,
      academicYears: years,
      selectedAcademicYearId: selectedId,
      ...stats,
   };
};
