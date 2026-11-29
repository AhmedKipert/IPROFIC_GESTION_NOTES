import mongoose from 'mongoose';
import AcademicYear from '../models/AcademicYear.js';
import AuditLog from '../models/AuditLog.js';
import Enrollment from '../models/Enrollment.js';
import Evaluation from '../models/Evaluation.js';
import GlobalScale from '../models/GlobalScale.js';
import Grade from '../models/Grade.js';
import Program from '../models/Program.js';
import ResultSnapshot from '../models/ResultSnapshot.js';
import SchoolClass from '../models/Class.js';
import SubjectConfiguration from '../models/SubjectConfiguration.js';
import TeachingAssignment from '../models/TeachingAssignment.js';
import { ROLES } from '../constants/roles.js';
import {
   EVALUATION_PERIOD,
   EVALUATION_TYPE,
   GRADE_STATUS,
   RESULT_DECISION,
   RESULT_SCOPE_TYPE,
   RESULT_STATUS,
} from '../constants/statuses.js';
import AppError from '../utils/AppError.js';
import { dedupeEnrollments } from '../utils/enrollmentDedupe.js';
import { buildResultScopeKey } from '../utils/resultScope.js';
import { repairMojibake } from '../utils/text.js';
import {
   calculateModuleAverages,
   calculateOverallAverage,
   calculateRetakeAdjustedAverage,
} from '../utils/resultCalculations.js';
import { lockGrade, reviewGrade } from './grade.service.js';

const FINAL_GRADE_STATUSES = [GRADE_STATUS.VALIDATED, GRADE_STATUS.LOCKED];
const SUBJECT_METHODS = ['ARITHMETIC_MEAN', 'WEIGHTED_MEAN'];
const COMPONENTS = ['oral', 'written', 'composition'];

const objectId = (value) => value?._id ?? value ?? '';
const asString = (value) => String(objectId(value));

const assertIds = (values, label) => {
   values.forEach((value) => {
      if (!mongoose.isValidObjectId(value)) {
         throw new AppError(`L'identifiant ${label} est invalide.`, 400);
      }
   });
};

const ensureTeacherAccess = async (requester, classId) => {
   if (requester.role !== ROLES.ENSEIGNANT) return;
   const assignment = await TeachingAssignment.exists({
      teacher: requester._id,
      class: classId,
      academicYear: { $exists: true },
   });
   if (!assignment) {
      throw new AppError(
         'Vous ne pouvez générer que les résultats d’une classe qui vous est affectée.',
         403
      );
   }
};

const resolveClassScope = async (payload, requester) => {
   const { academicYearId, programId, level, classId } = payload;
   assertIds([classId], 'de la classe');
   if (academicYearId) assertIds([academicYearId], 'de l’année académique');
   if (programId) assertIds([programId], 'de la filière');

   await ensureTeacherAccess(requester, classId);

   const schoolClass = await SchoolClass.findById(classId)
      .populate('academicYear', 'label status')
      .populate('program', 'name code');
   if (!schoolClass) throw new AppError('Classe introuvable.', 404);

   if (
      academicYearId &&
      asString(schoolClass.academicYear) !== asString(academicYearId)
   ) {
      throw new AppError('La classe ne correspond pas à l’année sélectionnée.', 400);
   }
   if (
      programId &&
      asString(schoolClass.program) !== asString(programId)
   ) {
      throw new AppError('La classe ne correspond pas à la filière sélectionnée.', 400);
   }
   if (level && schoolClass.level !== level) {
      throw new AppError('La classe ne correspond pas au niveau sélectionné.', 400);
   }
   return schoolClass;
};

const normalizeScope = (payload, configurations = []) => {
   const scopeType = payload.scopeType || RESULT_SCOPE_TYPE.CLASS;
   if (!Object.values(RESULT_SCOPE_TYPE).includes(scopeType)) {
      throw new AppError('Le périmètre de génération est invalide.', 400);
   }

   const module =
      scopeType === RESULT_SCOPE_TYPE.MODULE ? payload.module : null;
   if (
      scopeType === RESULT_SCOPE_TYPE.MODULE &&
      !Object.values(EVALUATION_PERIOD).includes(module)
   ) {
      throw new AppError(
         'Sélectionnez le premier ou le deuxième module à générer.',
         400
      );
   }

   const subjectIds =
      scopeType === RESULT_SCOPE_TYPE.SUBJECT
         ? [...new Set((payload.subjectIds || []).filter(Boolean))]
         : [];
   if (scopeType === RESULT_SCOPE_TYPE.SUBJECT && !subjectIds.length) {
      throw new AppError('Sélectionnez au moins une matière.', 400);
   }
   if (scopeType === RESULT_SCOPE_TYPE.SUBJECT && subjectIds.length > 1) {
      throw new AppError('Générez les résultats d’une seule matière à la fois.', 400);
   }
   assertIds(subjectIds, 'de la matière');

   let selectedConfigurations = configurations;
   if (module) {
      selectedConfigurations = selectedConfigurations.filter(
         (configuration) => configuration.module === module
      );
   }
   if (subjectIds.length) {
      const allowed = new Set(subjectIds.map((id) => asString(id)));
      selectedConfigurations = selectedConfigurations.filter(
         (configuration) => allowed.has(asString(configuration.subject))
      );
   }
   if (!selectedConfigurations.length) {
      throw new AppError(
         'Aucune matière configurée ne correspond à ce périmètre.',
         404
      );
   }

   return {
      scopeType,
      module,
      subjectIds,
      selectedConfigurations,
   };
};

const buildSubjectResults = ({
   configurations,
   assignments,
   evaluations,
   grades,
   enrollmentId,
   reasons,
}) => {
   const assignmentById = new Map(
      assignments.map((assignment) => [asString(assignment._id), assignment])
   );
   const gradeByEvaluation = new Map(
      grades.map((grade) => [asString(grade.evaluation), grade])
   );
   const retakeScores = [];

   const subjects = configurations.map((configuration) => {
      const subjectId = asString(configuration.subject);
      const subjectAssignments = assignments.filter(
         (assignment) => asString(assignment.subject) === subjectId
      );
      const subjectEvaluations = evaluations.filter(
         (evaluation) =>
            asString(assignmentById.get(asString(evaluation.assignment))?.subject) ===
            subjectId
      );
      const normalEvaluations = subjectEvaluations.filter(
         (evaluation) => evaluation.type === EVALUATION_TYPE.NORMAL
      );
      const requiredPeriods = configuration.module
         ? [configuration.module]
         : Object.values(EVALUATION_PERIOD);
      const retakeEvaluations = subjectEvaluations.filter(
         (evaluation) =>
            evaluation.type === EVALUATION_TYPE.RETAKE &&
            requiredPeriods.includes(evaluation.period)
      );

      if (!subjectAssignments.length || !normalEvaluations.length) {
         reasons.push(`NO_EVALUATIONS:${subjectId}`);
      }

      const moduleEvaluations = requiredPeriods.map((period) =>
         normalEvaluations.find((evaluation) => evaluation.period === period)
      );
      moduleEvaluations.forEach((evaluation, index) => {
         if (!evaluation)
            reasons.push(
               `MODULE_EVALUATION_MISSING:${subjectId}:${index + 1}`
            );
      });

      const method = configuration.calculationRules?.evaluationMethod;
      if (!SUBJECT_METHODS.includes(method)) {
         reasons.push(`UNSUPPORTED_SUBJECT_RULE:${subjectId}`);
      }

      const entries = moduleEvaluations.filter(Boolean).map((evaluation) => {
         const grade = gradeByEvaluation.get(asString(evaluation._id));
         const componentsComplete = Boolean(
            grade &&
               COMPONENTS.every((component) =>
                  Number.isFinite(grade.components?.[component])
               )
         );
         const entered = Boolean(
            componentsComplete && Number.isFinite(grade?.score)
         );
         const validated = Boolean(
            entered && FINAL_GRADE_STATUSES.includes(grade.status)
         );
         if (!entered) reasons.push(`GRADE_MISSING:${asString(evaluation._id)}`);
         else if (!validated)
            reasons.push(`GRADE_NOT_VALIDATED:${asString(evaluation._id)}`);

         return {
            evaluation: evaluation._id,
            name: evaluation.name,
            type: evaluation.type,
            period: evaluation.period,
            score: entered ? grade.score : null,
            components: grade?.components ?? {
               oral: null,
               written: null,
               composition: null,
            },
            weight: evaluation.weight,
            status: grade?.status ?? 'NOT_ENTERED',
         };
      });

      const gradedEntries = entries.filter((entry) => Number.isFinite(entry.score));
      let average = null;
      if (gradedEntries.length && SUBJECT_METHODS.includes(method)) {
         const totalWeight = gradedEntries.reduce(
            (sum, entry) => sum + (method === 'WEIGHTED_MEAN' ? entry.weight : 1),
            0
         );
         average =
            gradedEntries.reduce(
               (sum, entry) =>
                  sum +
                  entry.score * (method === 'WEIGHTED_MEAN' ? entry.weight : 1),
               0
            ) / totalWeight;
      }

      const retakeEntries = retakeEvaluations.map((evaluation) => {
         const grade = gradeByEvaluation.get(asString(evaluation._id));
         const componentsComplete = Boolean(
            grade &&
               COMPONENTS.every((component) =>
                  Number.isFinite(grade.components?.[component])
               )
         );
         const entered = Boolean(
            componentsComplete && Number.isFinite(grade?.score)
         );
         const validated = Boolean(
            entered && FINAL_GRADE_STATUSES.includes(grade.status)
         );
         if (!entered)
            reasons.push(`RETAKE_GRADE_MISSING:${asString(evaluation._id)}`);
         else if (!validated)
            reasons.push(`RETAKE_GRADE_NOT_VALIDATED:${asString(evaluation._id)}`);
         else retakeScores.push(grade.score);

         return {
            evaluation: evaluation._id,
            name: evaluation.name,
            period: evaluation.period,
            score: entered ? grade.score : null,
            status: grade?.status ?? 'NOT_ENTERED',
         };
      });

      const moduleSummary = Object.fromEntries(
         Object.values(EVALUATION_PERIOD).map((period) => {
            const values = entries
               .filter((entry) => entry.period === period)
               .map((entry) => entry.score)
               .filter(Number.isFinite);
            return [
               period,
               values.length
                  ? values.reduce((sum, value) => sum + value, 0) / values.length
                  : null,
            ];
         })
      );

      return {
         subject: configuration.subject,
         subjectId,
         module: configuration.module,
         coefficient: configuration.coefficient,
         scale: null,
         average,
         normalizedAverage: average,
         evaluations: entries,
         retakeEvaluations: retakeEntries,
         moduleSummary,
      };
   });

   return { subjects, retakeScores };
};

const assignRanks = (results) => {
   const ordered = [...results].sort((first, second) => {
      const firstScore = Number.isFinite(first.average) ? first.average : -Infinity;
      const secondScore = Number.isFinite(second.average) ? second.average : -Infinity;
      if (firstScore !== secondScore) return secondScore - firstScore;
      return `${first.studentInfo?.lastName || ''} ${first.studentInfo?.firstName || ''}`.localeCompare(
         `${second.studentInfo?.lastName || ''} ${second.studentInfo?.firstName || ''}`,
         'fr',
         { sensitivity: 'base' }
      );
   });

   let previousScore = null;
   let previousRank = 0;
   ordered.forEach((result, index) => {
      const score = Number.isFinite(result.average) ? result.average : null;
      if (score === null) {
         result.rank = null;
         return;
      }
      if (previousScore === null || score !== previousScore) {
         previousRank = index + 1;
         previousScore = score;
      }
      result.rank = previousRank;
   });
   return results;
};

const toSnapshotData = (result, requester, forcedStatus) => ({
   scopeKey: result.scopeKey,
   version: 1,
   scopeType: result.scopeType,
   academicYear: result.academicYear,
   program: result.program,
   level: result.level,
   class: result.class,
   module: result.module,
   subject: result.subject,
   enrollment: result.enrollment,
   student: objectId(result.student),
   studentInfo: result.studentInfo,
   classInfo: result.classInfo,
   scale: result.scale,
   average: result.average,
   annualAverage: result.annualAverage,
   overallAverage: result.overallAverage,
   retakeAdjustedAverage: result.retakeAdjustedAverage,
   appreciation: result.appreciation,
   decision: result.decision,
   rank: result.rank,
   status: forcedStatus || result.status,
   reasons: result.reasons,
   modules: result.modules,
   subjects: result.subjects,
   sourceGradeIds: result.sourceGradeIds,
   generatedAt: new Date(),
   generatedBy: requester._id,
   finalizedAt: forcedStatus === RESULT_STATUS.FINAL ? new Date() : null,
   finalizedBy: forcedStatus === RESULT_STATUS.FINAL ? requester._id : null,
});

const persistSnapshots = async (results, requester, forcedStatus) => {
   const keys = [...new Set(results.map((result) => result.scopeKey))];
   const latest = new Map();
   const existing = await ResultSnapshot.find({ scopeKey: { $in: keys } })
      .select('scopeKey version')
      .sort({ version: -1 })
      .lean();
   existing.forEach((item) => {
      if (!latest.has(item.scopeKey)) latest.set(item.scopeKey, item.version);
   });

   return ResultSnapshot.insertMany(
      results.map((result) => ({
         ...toSnapshotData(result, requester, forcedStatus),
         version: (latest.get(result.scopeKey) || 0) + 1,
      }))
   );
};

export const getResultScopes = async (filters = {}, requester) => {
   const query = {};
   if (filters.academicYear) query.academicYear = filters.academicYear;
   if (filters.program) query.program = filters.program;
   if (filters.level) query.level = filters.level;

   if (requester.role === ROLES.ENSEIGNANT) {
      const assignments = await TeachingAssignment.find({
         teacher: requester._id,
      }).select('class');
      query._id = { $in: assignments.map(({ class: item }) => item) };
   }

   const [academicYears, programs, classes] = await Promise.all([
      AcademicYear.find({ status: { $in: ['ACTIVE', 'CLOSED'] } }).sort({
         label: -1,
      }),
      Program.find({ isActive: true }).sort({ name: 1 }),
      SchoolClass.find(query)
         .populate('academicYear', 'label status')
         .populate('program', 'name code')
         .sort({ level: 1, name: 1 }),
   ]);

   const levels = [...new Set(classes.map((item) => item.level))].map((level) => ({
      level,
      classes: classes.filter((item) => item.level === level),
   }));

   return { academicYears, programs, levels };
};

export const getClassSubjects = async (classId, requester) => {
   const schoolClass = await resolveClassScope({ classId }, requester);
   const configurations = await SubjectConfiguration.find({
      academicYear: schoolClass.academicYear,
      program: schoolClass.program,
      level: schoolClass.level,
   }).populate('subject', 'name code');

   const modules = Object.values(EVALUATION_PERIOD).map((period) => ({
      period,
      subjects: configurations
         .filter((configuration) => configuration.module === period)
         .map((configuration) => ({
            _id: objectId(configuration.subject),
            name: configuration.subject?.name || '',
            code: configuration.subject?.code || '',
            coefficient: configuration.coefficient,
         })),
   }));

   return { class: schoolClass, modules };
};

export const generateScopedResults = async (
   requester,
   payload,
   { persist = true } = {}
) => {
   const schoolClass = await resolveClassScope(payload, requester);

   const allConfigurations = await SubjectConfiguration.find({
      academicYear: schoolClass.academicYear,
      program: schoolClass.program,
      level: schoolClass.level,
   }).populate('subject', 'name code');
   if (!allConfigurations.length) {
      throw new AppError(
         'Aucune matière n’est configurée pour cette classe.',
         404
      );
   }

   const scope = normalizeScope(payload, allConfigurations);
   const [globalSettings, foundEnrollments] = await Promise.all([
      GlobalScale.findOne({ key: 'GLOBAL' }),
      Enrollment.find({
         academicYear: schoolClass.academicYear,
         program: schoolClass.program,
         class: schoolClass._id,
         status: 'APPROVED',
      })
         .populate('student', 'matricule ina firstName lastName')
         .populate('academicYear', 'label status')
         .populate('program', 'name code')
         .populate('class', 'name level')
         .sort({ createdAt: -1 }),
   ]);
   const enrollments = await dedupeEnrollments(foundEnrollments);
   if (!enrollments.length) {
      throw new AppError('Aucun élève actif dans cette classe.', 404);
   }

   const reasons = [];
   if (!globalSettings) reasons.push('GLOBAL_SETTINGS_MISSING');
   if (
      globalSettings &&
      !SUBJECT_METHODS.includes(globalSettings.calculationRules?.overallMethod)
   ) {
      reasons.push('UNSUPPORTED_OVERALL_RULE');
   }

   const assignmentQuery = {
      academicYear: schoolClass.academicYear,
      program: schoolClass.program,
      class: schoolClass._id,
   };
   if (scope.subjectIds.length) {
      assignmentQuery.subject = { $in: scope.subjectIds };
   }
   const assignments = await TeachingAssignment.find(assignmentQuery);
   const evaluationQuery = {
      assignment: { $in: assignments.map(({ _id }) => _id) },
   };
   if (scope.module) evaluationQuery.period = scope.module;
   const evaluations = await Evaluation.find(evaluationQuery);
   const grades = await Grade.find({
      enrollment: { $in: enrollments.map(({ _id }) => _id) },
      evaluation: { $in: evaluations.map(({ _id }) => _id) },
   });

   const gradesByEnrollment = new Map();
   grades.forEach((grade) => {
      const key = asString(grade.enrollment);
      if (!gradesByEnrollment.has(key)) gradesByEnrollment.set(key, []);
      gradesByEnrollment.get(key).push(grade);
   });

   const results = enrollments.map((enrollment) => {
      const enrollmentReasons = [...reasons];
      const { subjects, retakeScores } = buildSubjectResults({
         configurations: scope.selectedConfigurations,
         assignments,
         evaluations,
         grades: gradesByEnrollment.get(asString(enrollment._id)) || [],
         enrollmentId: enrollment._id,
         reasons: enrollmentReasons,
      });

      const scale = globalSettings?.resultScale ?? null;
      subjects.forEach((subject) => {
         subject.scale = scale;
      });
      const modules = calculateModuleAverages(subjects, scale);
      const unsupportedRules = enrollmentReasons.some(
         (reason) =>
            reason === 'UNSUPPORTED_OVERALL_RULE' ||
            reason.startsWith('UNSUPPORTED_SUBJECT_RULE:')
      );
      const overallAverage =
         globalSettings && !unsupportedRules
            ? calculateOverallAverage(
                 subjects,
                 globalSettings.calculationRules?.overallMethod
              )
            : null;

      let average = null;
      if (scope.scopeType === RESULT_SCOPE_TYPE.SUBJECT) {
         average = subjects[0]?.average ?? null;
      } else if (scope.scopeType === RESULT_SCOPE_TYPE.MODULE) {
         average = modules[scope.module] ?? null;
      } else {
         const moduleValues = Object.values(modules).filter(Number.isFinite);
         average = moduleValues.length
            ? moduleValues.reduce((sum, value) => sum + value, 0) /
              moduleValues.length
            : null;
      }

      const retakeAdjustedAverage = calculateRetakeAdjustedAverage(
         average,
         retakeScores
      );
      const status = enrollmentReasons.length
         ? RESULT_STATUS.PROVISIONAL
         : RESULT_STATUS.FINAL;
      const isClassScope = scope.scopeType === RESULT_SCOPE_TYPE.CLASS;
      const threshold = Number.isFinite(globalSettings?.admissionThreshold)
         ? globalSettings.admissionThreshold
         : 10;
      const isPassing = average !== null && average > threshold - 0.01;
      const decision =
         isClassScope && status === RESULT_STATUS.FINAL && average !== null
            ? isPassing
               ? RESULT_DECISION.ADMIS
               : RESULT_DECISION.NON_ADMIS
            : null;

      return {
         scopeKey: buildResultScopeKey({
            academicYearId: schoolClass.academicYear,
            programId: schoolClass.program,
            level: schoolClass.level,
            classId: schoolClass._id,
            scopeType: scope.scopeType,
            module: scope.module,
            subjectId:
               scope.scopeType === RESULT_SCOPE_TYPE.SUBJECT
                  ? scope.subjectIds[0]
                  : '',
            enrollmentId: enrollment._id,
         }),
         scopeType: scope.scopeType,
         academicYear: objectId(schoolClass.academicYear),
         program: objectId(schoolClass.program),
         level: schoolClass.level,
         class: schoolClass._id,
         module: scope.module,
         subject:
            scope.scopeType === RESULT_SCOPE_TYPE.SUBJECT
               ? scope.subjectIds[0]
               : null,
         enrollment: enrollment._id,
         student: objectId(enrollment.student),
         studentInfo: {
            matricule: repairMojibake(enrollment.student?.matricule || ''),
            ina: repairMojibake(enrollment.student?.ina || ''),
            firstName: repairMojibake(enrollment.student?.firstName || ''),
            lastName: repairMojibake(enrollment.student?.lastName || ''),
         },
         classInfo: {
            name: repairMojibake(schoolClass.name),
            level: repairMojibake(schoolClass.level),
         },
         scale,
         average,
         annualAverage: isClassScope ? average : null,
         overallAverage,
         retakeAdjustedAverage,
         appreciation:
            isClassScope && average !== null
               ? isPassing
                  ? 'Admis'
                  : 'Ajourné'
               : null,
         decision,
         rank: null,
         status,
         reasons: [...new Set(enrollmentReasons)],
         modules,
         subjects,
         sourceGradeIds: [
            ...new Set(
               subjects.flatMap((subject) => [
                  ...subject.evaluations.map((entry) => asString(entry.evaluation)),
                  ...subject.retakeEvaluations.map((entry) =>
                     asString(entry.evaluation)
                  ),
               ])
            ),
         ],
      };
   });

   if (payload.includeRanking !== false) assignRanks(results);

   let persisted = [];
   if (persist) {
      persisted = await persistSnapshots(
         results,
         requester,
         RESULT_STATUS.PROVISIONAL
      );
   }
   const versionByKey = new Map(
      persisted.map((snapshot) => [snapshot.scopeKey, snapshot.version])
   );

   return {
      scope: {
         academicYear: schoolClass.academicYear,
         program: schoolClass.program,
         level: schoolClass.level,
         class: schoolClass,
         globalSettings,
         scopeType: scope.scopeType,
         module: scope.module,
         subjects: scope.selectedConfigurations.map((configuration) => ({
            _id: objectId(configuration.subject),
            name: configuration.subject?.name || '',
            code: configuration.subject?.code || '',
            coefficient: configuration.coefficient,
         })),
      },
      results: results.map((result) => ({
         ...result,
         version: versionByKey.get(result.scopeKey) || null,
      })),
      summary: {
         studentCount: results.length,
         version: persisted[0]?.version || null,
      },
   };
};

export const finalizeScopedResults = async (requester, payload) => {
   if (requester.role !== ROLES.DIRECTEUR_ETUDES) {
      throw new AppError(
         'Seul le directeur des études peut finaliser les résultats.',
         403
      );
   }

   const generated = await generateScopedResults(requester, payload, {
      persist: false,
   });
   const blockingReasons = generated.results.flatMap((result) =>
      result.reasons.filter(
         (reason) =>
            !reason.startsWith('GRADE_NOT_VALIDATED:') &&
            !reason.startsWith('RETAKE_GRADE_NOT_VALIDATED:')
      )
   );
   if (blockingReasons.length) {
      throw new AppError(
         'Finalisation impossible : des notes sont manquantes ou en correction, ou des règles de calcul ne sont pas configurées.',
         400
      );
   }

   const gradeIds = [
      ...new Set(generated.results.flatMap((result) => result.sourceGradeIds)),
   ];
   const grades = gradeIds.length
      ? await Grade.find({ _id: { $in: gradeIds } })
      : [];
   const allowedStatuses = [
      GRADE_STATUS.SUBMITTED,
      GRADE_STATUS.VALIDATED,
      GRADE_STATUS.LOCKED,
   ];
   if (
      !grades.length ||
      grades.some((grade) => !allowedStatuses.includes(grade.status))
   ) {
      throw new AppError(
         'Finalisation impossible : toutes les notes doivent être soumises et complètes.',
         400
      );
   }

   let updatedGrades = 0;
   for (const grade of grades) {
      if (grade.status === GRADE_STATUS.SUBMITTED) {
         await reviewGrade(
            grade._id,
            GRADE_STATUS.VALIDATED,
            '',
            requester._id
         );
         updatedGrades += 1;
      } else if (grade.status === GRADE_STATUS.VALIDATED) {
         await lockGrade(grade._id, requester._id);
         updatedGrades += 1;
      }
   }

   generated.results.forEach((result) => {
      result.status = RESULT_STATUS.FINAL;
      result.reasons = result.reasons.filter(
         (reason) =>
            !reason.endsWith('_NOT_VALIDATED') &&
            !reason.startsWith('GRADE_NOT_VALIDATED:') &&
            !reason.startsWith('RETAKE_GRADE_NOT_VALIDATED:')
      );
      if (result.scopeType === RESULT_SCOPE_TYPE.CLASS) {
         const threshold = Number.isFinite(
            generated.scope.globalSettings?.admissionThreshold
         )
            ? generated.scope.globalSettings.admissionThreshold
            : 10;
         const isPassing =
            result.average !== null && result.average > threshold - 0.01;
         result.decision = isPassing
            ? RESULT_DECISION.ADMIS
            : RESULT_DECISION.NON_ADMIS;
         result.appreciation = isPassing ? 'Admis' : 'Ajourné';
      }
   });

   const persisted = await persistSnapshots(
      generated.results,
      requester,
      RESULT_STATUS.FINAL
   );

   await AuditLog.create({
      actor: requester._id,
      action: 'RESULTS_SCOPED_FINALIZED',
      entityType: 'Class',
      entityId: objectId(generated.scope.class),
      newValue: {
         academicYearId: objectId(generated.scope.academicYear),
         programId: objectId(generated.scope.program),
         level: generated.scope.level,
         scopeType: generated.scope.scopeType,
         module: generated.scope.module,
         subjectIds: generated.scope.subjects.map(({ _id }) => _id),
         updatedGrades,
         finalResults: persisted.length,
         version: persisted[0]?.version || null,
      },
   });

   return {
      updatedGrades,
      finalResults: persisted.length,
      version: persisted[0]?.version || null,
   };
};
