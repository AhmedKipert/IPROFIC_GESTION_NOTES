/**
 * Seed de démonstration — IPROFIC Nelson Mandela
 *
 * Crée des comptes pour chaque rôle et un jeu de données fictives complet
 * (années, filières, classes, matières, affectations, évaluations, notes,
 * élèves, inscriptions, résultats, demandes de correction, journal d'audit)
 * afin de pouvoir parcourir toute l'application.
 *
 * Deux années sont alimentées :
 *   - 2025-2026 (CLÔTURÉE) : historique des élèves de niveau 2 et 3 (résultats définitifs).
 *   - 2026-2027 (ACTIVE)   : année en cours, avec des états variés.
 *
 * ⚠️ Ce script RÉINITIALISE les données métier (il ne supprime PAS les comptes
 * Administrateur existants). À n'utiliser qu'en environnement de démonstration.
 *
 * Lancement :  npm run seed   (depuis le dossier server)
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import { env } from '../config/env.js';
import { ROLES } from '../constants/roles.js';
import {
   USER_STATUS,
   GRADE_STATUS,
   EVALUATION_PERIOD,
   EVALUATION_TYPE,
} from '../constants/statuses.js';
import User from '../models/User.js';
import AcademicYear from '../models/AcademicYear.js';
import Program from '../models/Program.js';
import SchoolClass from '../models/Class.js';
import Subject from '../models/Subject.js';
import SubjectConfiguration from '../models/SubjectConfiguration.js';
import TeachingAssignment from '../models/TeachingAssignment.js';
import Evaluation from '../models/Evaluation.js';
import Student from '../models/Student.js';
import Enrollment from '../models/Enrollment.js';
import Grade from '../models/Grade.js';
import GlobalScale from '../models/GlobalScale.js';
import AuditLog from '../models/AuditLog.js';
import { calculateGradeScore } from '../utils/resultCalculations.js';

const PASSWORD = 'demo1234';
const RESULT_SCALE = 20;
const ADMISSION_THRESHOLD = 10;
const COMPONENT_WEIGHTS = { oral: 1, written: 1, composition: 2 };

const slugPart = (value) =>
   value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');

const emailFor = (first, last) => `${slugPart(first)}.${slugPart(last)}@iprof.gn`;

const PLACES = ['Conakry', 'Kindia', 'Labé', 'Kankan', 'Nzérékoré', 'Boké'];

/** Enseignant responsable par matière (par email). */
const TEACHER_BY_SUBJECT = {
   MATH: 'alpha.barry@iprof.gn',
   STAT: 'alpha.barry@iprof.gn',
   ALGO: 'fatoumata.camara@iprof.gn',
   WEB: 'fatoumata.camara@iprof.gn',
   BDD: 'fatoumata.camara@iprof.gn',
   ANG: 'ibrahima.sow@iprof.gn',
   ECO: 'kadiatou.soumah@iprof.gn',
   COMPTA: 'kadiatou.soumah@iprof.gn',
};

/**
 * Matières configurées par filière + niveau.
 * NB : une matière est rattachée à un seul module (SubjectConfiguration.module).
 * On crée donc une seule évaluation principale, dans le module configuré.
 */
const buildConfigPlan = (gi, sg) => [
   {
      program: gi,
      level: 'Licence 1',
      subjects: [
         { code: 'MATH', module: EVALUATION_PERIOD.MODULE_1, coefficient: 2 },
         { code: 'ALGO', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'ANG', module: EVALUATION_PERIOD.MODULE_1, coefficient: 1 },
         { code: 'WEB', module: EVALUATION_PERIOD.MODULE_2, coefficient: 3 },
      ],
   },
   {
      program: gi,
      level: 'Licence 2',
      subjects: [
         { code: 'ALGO', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'BDD', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'STAT', module: EVALUATION_PERIOD.MODULE_1, coefficient: 2 },
         { code: 'WEB', module: EVALUATION_PERIOD.MODULE_2, coefficient: 3 },
         { code: 'ANG', module: EVALUATION_PERIOD.MODULE_2, coefficient: 1 },
      ],
   },
   {
      program: gi,
      level: 'Licence 3',
      subjects: [
         { code: 'BDD', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'STAT', module: EVALUATION_PERIOD.MODULE_1, coefficient: 2 },
         { code: 'WEB', module: EVALUATION_PERIOD.MODULE_2, coefficient: 3 },
         { code: 'ANG', module: EVALUATION_PERIOD.MODULE_2, coefficient: 1 },
      ],
   },
   {
      program: sg,
      level: 'Licence 1',
      subjects: [
         { code: 'ECO', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'COMPTA', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'MATH', module: EVALUATION_PERIOD.MODULE_1, coefficient: 2 },
         { code: 'ANG', module: EVALUATION_PERIOD.MODULE_2, coefficient: 1 },
      ],
   },
   {
      program: sg,
      level: 'Licence 2',
      subjects: [
         { code: 'COMPTA', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'ECO', module: EVALUATION_PERIOD.MODULE_1, coefficient: 3 },
         { code: 'STAT', module: EVALUATION_PERIOD.MODULE_2, coefficient: 2 },
         { code: 'ANG', module: EVALUATION_PERIOD.MODULE_2, coefficient: 1 },
      ],
   },
];

/** Élèves : classe d'affectation (année active) + état d'inscription. */
const STUDENT_BLUEPRINT = [
   { first: 'Mamadou', last: 'Diallo', gender: 'M', className: 'GI-L1-A' },
   { first: 'Fatoumata', last: 'Bah', gender: 'F', className: 'GI-L1-A' },
   { first: 'Ibrahima Sory', last: 'Camara', gender: 'M', className: 'GI-L1-A' },
   { first: 'Aïssatou', last: 'Sow', gender: 'F', className: 'GI-L1-A' },
   { first: 'Alpha Oumar', last: 'Barry', gender: 'M', className: 'GI-L1-A' },
   { first: 'Mariama', last: 'Condé', gender: 'F', className: 'GI-L1-A' },
   { first: 'Sékou', last: 'Touré', gender: 'M', className: 'GI-L2-A' },
   { first: 'Kadiatou', last: 'Diallo', gender: 'F', className: 'GI-L2-A' },
   { first: 'Ousmane', last: 'Sylla', gender: 'M', className: 'GI-L2-A' },
   { first: 'Hadja Binta', last: 'Keita', gender: 'F', className: 'GI-L2-A' },
   { first: 'Amadou', last: 'Kourouma', gender: 'M', className: 'GI-L2-A' },
   { first: 'Djenabou', last: 'Cissé', gender: 'F', className: 'GI-L2-A' },
   { first: 'Mohamed Lamine', last: 'Fofana', gender: 'M', className: 'GI-L3-A' },
   { first: "N'Faly", last: 'Kaba', gender: 'M', className: 'GI-L3-A' },
   { first: 'Salématou', last: 'Yansané', gender: 'F', className: 'GI-L3-A' },
   { first: 'Abdoulaye', last: 'Doumbouya', gender: 'M', className: 'GI-L3-A' },
   { first: 'Aminata', last: 'Sangaré', gender: 'F', className: 'GI-L3-A' },
   { first: 'Boubacar', last: 'Traoré', gender: 'M', className: 'GI-L3-A' },
   { first: 'Hawa', last: 'Baldé', gender: 'F', className: 'SG-L1-A' },
   { first: 'Lamine', last: 'Sidibé', gender: 'M', className: 'SG-L1-A' },
   { first: 'Rokia', last: 'Sylla', gender: 'F', className: 'SG-L1-A' },
   { first: 'Thierno Ousmane', last: 'Diallo', gender: 'M', className: 'SG-L1-A' },
   { first: "M'mah", last: 'Bangoura', gender: 'F', className: 'SG-L2-A' },
   { first: 'Ansoumane', last: 'Kourouma', gender: 'M', className: 'SG-L2-A' },
   { first: 'Sayon', last: 'Mara', gender: 'F', className: 'SG-L2-A' },
   { first: 'Fodé', last: 'Bangoura', gender: 'M', className: 'SG-L2-A' },
   // Inscriptions en attente de validation par l'administrateur.
   { first: 'Sekouba', last: 'Camara', gender: 'M', className: 'GI-L1-A', status: 'PENDING' },
   { first: 'Binta', last: 'Diallo', gender: 'F', className: 'GI-L1-A', status: 'PENDING' },
   { first: 'Fanta', last: 'Cissé', gender: 'F', className: 'SG-L1-A', status: 'PENDING' },
   // Inscription rejetée (dossier incomplet).
   { first: 'Mamadou Saliou', last: 'Bah', gender: 'M', className: 'SG-L2-A', status: 'REJECTED' },
];

/**
 * Correspondance « classe actuelle » → « classe de l'année précédente ».
 * Les élèves de niveau 1 sont considérés comme nouveaux (pas d'historique).
 */
const PREVIOUS_CLASS_BY_CURRENT = {
   'GI-L2-A': 'GI-L1-A',
   'GI-L3-A': 'GI-L2-A',
   'SG-L2-A': 'SG-L1-A',
};

/** État des notes par classe (année active). */
const GRADE_STATUS_BY_CLASS = {
   'GI-L1-A': GRADE_STATUS.DRAFT,
   'GI-L2-A': GRADE_STATUS.SUBMITTED,
   'GI-L3-A': GRADE_STATUS.LOCKED,
   'SG-L1-A': GRADE_STATUS.DRAFT,
   'SG-L2-A': GRADE_STATUS.LOCKED,
};

/** État des évaluations par classe (année active). */
const EVALUATION_STATUS_BY_CLASS = {
   'GI-L1-A': 'OPEN',
   'GI-L2-A': 'OPEN',
   'GI-L3-A': 'CLOSED',
   'SG-L1-A': 'OPEN',
   'SG-L2-A': 'CLOSED',
};

/** Note pas encore saisie dans SG-L1-A (travail en cours → résultat provisoire). */
const MISSING_GRADE_TARGET = { className: 'SG-L1-A', code: 'MATH' };

const NEEDS_CORRECTION_TARGET = {
   className: 'SG-L1-A',
   code: 'ECO',
   period: EVALUATION_PERIOD.MODULE_1,
   studentIndex: 0,
   reason:
      'Écart important entre la note de devoir et la composition. Merci de vérifier le report de note.',
};

const CORRECTION_REQUEST_TARGET = {
   className: 'GI-L3-A',
   code: 'BDD',
   period: EVALUATION_PERIOD.MODULE_1,
};

/** Crée les configurations pédagogiques et les affectations d'un plan. */
const createConfigsAndAssignments = async ({
   year,
   plan,
   classes,
   subjectByCode,
   teacherByEmail,
}) => {
   for (const planEntry of plan) {
      for (const subjectEntry of planEntry.subjects) {
         await SubjectConfiguration.create({
            academicYear: year._id,
            program: planEntry.program._id,
            level: planEntry.level,
            module: subjectEntry.module,
            subject: subjectByCode[subjectEntry.code]._id,
            coefficient: subjectEntry.coefficient,
            calculationRules: {
               evaluationMethod: 'ARITHMETIC_MEAN',
               componentWeights: COMPONENT_WEIGHTS,
            },
         });
      }
   }

   const assignmentByKey = new Map();
   for (const planEntry of plan) {
      const levelClasses = classes.filter(
         (item) =>
            item.program.equals(planEntry.program._id) &&
            item.level === planEntry.level
      );
      for (const subjectEntry of planEntry.subjects) {
         const subject = subjectByCode[subjectEntry.code];
         const teacher = teacherByEmail[TEACHER_BY_SUBJECT[subjectEntry.code]];
         for (const schoolClass of levelClasses) {
            const assignment = await TeachingAssignment.create({
               teacher: teacher._id,
               subject: subject._id,
               program: planEntry.program._id,
               class: schoolClass._id,
               academicYear: year._id,
               isActive: true,
            });
            assignmentByKey.set(`${subject._id}:${schoolClass._id}`, assignment);
         }
      }
   }
   return assignmentByKey;
};

/** Crée les évaluations et les notes d'un ensemble de classes. */
const createEvaluationsAndGrades = async ({
   classes,
   plan,
   subjectByCode,
   assignmentByKey,
   enrollments,
   gradeStatusByName,
   evaluationStatusByName,
   actorId,
   submittedAt,
   reviewedAt,
   lockedAt,
   missingGradeForClass = null,
   needsCorrectionTarget = null,
   correctionTarget = null,
}) => {
   const grades = [];
   let evaluationIndex = 0;
   let correctionTargetEvaluation = null;

   for (const schoolClass of classes) {
      const planEntry = plan.find(
         (item) =>
            item.program._id.equals(schoolClass.program) &&
            item.level === schoolClass.level
      );
      const gradeStatus = gradeStatusByName[schoolClass.name];
      const evaluationStatus = evaluationStatusByName[schoolClass.name];
      const approvedEnrollments = enrollments.filter(
         (enrollment) =>
            enrollment.class.equals(schoolClass._id) &&
            enrollment.status === 'APPROVED'
      );

      for (const subjectEntry of planEntry.subjects) {
         const subject = subjectByCode[subjectEntry.code];
         const assignment = assignmentByKey.get(
            `${subject._id}:${schoolClass._id}`
         );

         // Une matière n'est évaluée que dans le module de sa configuration.
         for (const period of [subjectEntry.module]) {
            const evaluation = await Evaluation.create({
               name: `${subject.name} — ${
                  period === EVALUATION_PERIOD.MODULE_1 ? 'Module 1' : 'Module 2'
               }`,
               assignment: assignment._id,
               type: EVALUATION_TYPE.NORMAL,
               period,
               scale: RESULT_SCALE,
               componentWeights: COMPONENT_WEIGHTS,
               weight: 1,
               status: evaluationStatus,
               createdBy: actorId,
            });

            if (
               correctionTarget &&
               schoolClass.name === correctionTarget.className &&
               subjectEntry.code === correctionTarget.code &&
               period === correctionTarget.period
            ) {
               correctionTargetEvaluation = evaluation;
            }

            if (
               missingGradeForClass &&
               schoolClass.name === missingGradeForClass.className &&
               subjectEntry.code === missingGradeForClass.code
            ) {
               evaluationIndex += 1;
               continue;
            }

            approvedEnrollments.forEach((enrollment, studentIndex) => {
               const components = {
                  oral: 8 + ((studentIndex * 3 + evaluationIndex) % 11),
                  written: 9 + ((studentIndex * 5 + evaluationIndex) % 10),
                  composition: 7 + ((studentIndex * 7 + evaluationIndex) % 12),
               };
               const isNeedsCorrection =
                  needsCorrectionTarget &&
                  schoolClass.name === needsCorrectionTarget.className &&
                  subjectEntry.code === needsCorrectionTarget.code &&
                  period === needsCorrectionTarget.period &&
                  studentIndex === needsCorrectionTarget.studentIndex;

               const grade = {
                  evaluation: evaluation._id,
                  enrollment: enrollment._id,
                  components,
                  score: calculateGradeScore(components, COMPONENT_WEIGHTS),
                  status: isNeedsCorrection
                     ? GRADE_STATUS.NEEDS_CORRECTION
                     : gradeStatus,
               };
               if (isNeedsCorrection) {
                  grade.correctionReason = needsCorrectionTarget.reason;
               }
               if (gradeStatus === GRADE_STATUS.SUBMITTED) {
                  grade.submittedAt = submittedAt;
               }
               if (gradeStatus === GRADE_STATUS.LOCKED) {
                  grade.submittedAt = submittedAt;
                  grade.reviewedBy = actorId;
                  grade.reviewedAt = reviewedAt;
                  grade.lockedAt = lockedAt;
               }
               grades.push(grade);
            });

            evaluationIndex += 1;
         }
      }
   }

   await Grade.insertMany(grades);
   return { grades, correctionTargetEvaluation };
};

const run = async () => {
   await mongoose.connect(env.mongodbUri);
   console.log(`\nConnecté à MongoDB : ${env.mongodbUri}`);
   console.log('Réinitialisation des données de démonstration...\n');

   const passwordHash = await bcrypt.hash(PASSWORD, 12);

   // --- 1. Nettoyage (on préserve les comptes Administrateur existants) -----
   await Promise.all(
      [
         AcademicYear,
         Program,
         SchoolClass,
         Subject,
         SubjectConfiguration,
         TeachingAssignment,
         Evaluation,
         Student,
         Enrollment,
         Grade,
         GlobalScale,
         AuditLog,
      ].map((Model) => Model.deleteMany({}))
   );
   await User.deleteMany({ role: { $ne: ROLES.ADMIN } });

   // --- 2. Administrateur de démonstration ---------------------------------
   const adminEmail = 'admin@iprof.gn';
   await User.updateOne(
      { email: adminEmail },
      {
         $set: {
            firstName: 'Moussa',
            lastName: 'Condé',
            phone: '+224 620 00 00 01',
            password: passwordHash,
            role: ROLES.ADMIN,
            status: USER_STATUS.ACTIVE,
            mustChangePassword: false,
            deletedAt: null,
         },
      },
      { upsert: true }
   );
   const admin = await User.findOne({ email: adminEmail });

   // --- 3. Personnel --------------------------------------------------------
   const staffUsers = await User.insertMany(
      [
         {
            firstName: 'Aïssatou',
            lastName: 'Bah',
            email: 'scolarite@iprof.gn',
            role: ROLES.DIRECTEUR_SCOLARITE,
            phone: '+224 620 00 00 02',
         },
         {
            firstName: 'Sékou',
            lastName: 'Touré',
            email: 'etudes@iprof.gn',
            role: ROLES.DIRECTEUR_ETUDES,
            phone: '+224 620 00 00 03',
         },
         {
            firstName: 'Alpha',
            lastName: 'Barry',
            email: 'alpha.barry@iprof.gn',
            role: ROLES.ENSEIGNANT,
            phone: '+224 620 00 00 10',
         },
         {
            firstName: 'Fatoumata',
            lastName: 'Camara',
            email: 'fatoumata.camara@iprof.gn',
            role: ROLES.ENSEIGNANT,
            phone: '+224 620 00 00 11',
         },
         {
            firstName: 'Ibrahima',
            lastName: 'Sow',
            email: 'ibrahima.sow@iprof.gn',
            role: ROLES.ENSEIGNANT,
            phone: '+224 620 00 00 12',
         },
         {
            firstName: 'Kadiatou',
            lastName: 'Soumah',
            email: 'kadiatou.soumah@iprof.gn',
            role: ROLES.ENSEIGNANT,
            phone: '+224 620 00 00 13',
         },
      ].map((user) => ({
         ...user,
         password: passwordHash,
         status: USER_STATUS.ACTIVE,
         mustChangePassword: false,
      }))
   );
   const scolarite = staffUsers.find(
      (user) => user.role === ROLES.DIRECTEUR_SCOLARITE
   );
   const etudes = staffUsers.find(
      (user) => user.role === ROLES.DIRECTEUR_ETUDES
   );
   const teacherByEmail = Object.fromEntries(
      staffUsers
         .filter((user) => user.role === ROLES.ENSEIGNANT)
         .map((user) => [user.email, user])
   );

   // --- 4. Années scolaires -------------------------------------------------
   const [closedYear, activeYear] = await AcademicYear.insertMany([
      {
         label: '2025-2026',
         status: 'CLOSED',
         startDate: new Date('2025-10-01'),
         endDate: new Date('2026-07-31'),
      },
      {
         label: '2026-2027',
         status: 'ACTIVE',
         startDate: new Date('2026-10-01'),
         endDate: new Date('2027-07-31'),
      },
      { label: '2027-2028', status: 'PENDING' },
   ]);

   // --- 5. Filières ---------------------------------------------------------
   const [gi, sg] = await Program.insertMany([
      {
         name: 'Génie Informatique',
         code: 'GI',
         description:
            'Développement logiciel, réseaux, bases de données et systèmes d’information.',
      },
      {
         name: 'Sciences de Gestion',
         code: 'SG',
         description: 'Gestion, comptabilité, économie et statistiques appliquées.',
      },
   ]);

   // --- 6. Barème global ----------------------------------------------------
   await GlobalScale.create({
      key: 'GLOBAL',
      resultScale: RESULT_SCALE,
      admissionThreshold: ADMISSION_THRESHOLD,
      calculationRules: { overallMethod: 'WEIGHTED_MEAN' },
   });

   // --- 7. Matières ---------------------------------------------------------
   const subjectDocs = await Subject.insertMany([
      { name: 'Mathématiques', code: 'MATH', description: 'Analyse et algèbre.' },
      { name: 'Algorithmique', code: 'ALGO', description: 'Structures de données et algorithmes.' },
      { name: 'Programmation Web', code: 'WEB', description: 'Développement front et back.' },
      { name: 'Bases de données', code: 'BDD', description: 'Modélisation et SQL.' },
      { name: 'Anglais', code: 'ANG', description: 'Anglais technique.' },
      { name: 'Comptabilité générale', code: 'COMPTA', description: 'Comptabilité et bilan.' },
      { name: 'Économie', code: 'ECO', description: 'Micro et macroéconomie.' },
      { name: 'Statistiques', code: 'STAT', description: 'Probabilités et statistiques.' },
   ]);
   const subjectByCode = Object.fromEntries(
      subjectDocs.map((subject) => [subject.code, subject])
   );

   const configPlan = buildConfigPlan(gi, sg);

   // ========================================================================
   //  ANNÉE ACTIVE (2026-2027)
   // ========================================================================

   const classes = await SchoolClass.insertMany([
      { name: 'GI-L1-A', level: 'Licence 1', program: gi._id, academicYear: activeYear._id, capacity: 40 },
      { name: 'GI-L2-A', level: 'Licence 2', program: gi._id, academicYear: activeYear._id, capacity: 40 },
      { name: 'GI-L3-A', level: 'Licence 3', program: gi._id, academicYear: activeYear._id, capacity: 40 },
      { name: 'SG-L1-A', level: 'Licence 1', program: sg._id, academicYear: activeYear._id, capacity: 45 },
      { name: 'SG-L2-A', level: 'Licence 2', program: sg._id, academicYear: activeYear._id, capacity: 45 },
   ]);
   const classByName = Object.fromEntries(classes.map((item) => [item.name, item]));

   const activeAssignmentByKey = await createConfigsAndAssignments({
      year: activeYear,
      plan: configPlan,
      classes,
      subjectByCode,
      teacherByEmail,
   });

   // --- Élèves + comptes ----------------------------------------------------
   const studentUsers = await User.insertMany(
      STUDENT_BLUEPRINT.map((item, index) => ({
         firstName: item.first,
         lastName: item.last,
         email: emailFor(item.first, item.last),
         phone: `+224 62${String(1000000 + index * 1234).slice(0, 7)}`,
         password: passwordHash,
         role: ROLES.ELEVE,
         status: USER_STATUS.ACTIVE,
         mustChangePassword: false,
      }))
   );

   const students = await Student.insertMany(
      STUDENT_BLUEPRINT.map((item, index) => ({
         matricule: `IPR-26-${String(index + 1).padStart(3, '0')}`,
         firstName: item.first,
         lastName: item.last,
         gender: item.gender,
         dateOfBirth: new Date(2000 + (index % 5), index % 12, ((index * 3) % 27) + 1),
         placeOfBirth: PLACES[index % PLACES.length],
         phone: studentUsers[index].phone,
         email: studentUsers[index].email,
         user: studentUsers[index]._id,
      }))
   );

   // --- Inscriptions (année active) ----------------------------------------
   const enrollments = await Enrollment.insertMany(
      students.map((student, index) => {
         const item = STUDENT_BLUEPRINT[index];
         const schoolClass = classByName[item.className];
         const status = item.status || 'APPROVED';
         return {
            student: student._id,
            academicYear: activeYear._id,
            program: schoolClass.program,
            class: schoolClass._id,
            status,
            administrativeInfo: {
               registrationDate: new Date('2026-09-15'),
               registrationNumber: `INS-26-${String(index + 1).padStart(3, '0')}`,
               observation: status === 'REJECTED' ? 'Acte de naissance manquant.' : '',
            },
            submittedBy: scolarite._id,
            reviewedBy: status === 'PENDING' ? null : admin._id,
            reviewedAt: status === 'PENDING' ? null : new Date('2026-09-20'),
            rejectionReason:
               status === 'REJECTED'
                  ? 'Dossier incomplet : acte de naissance manquant.'
                  : '',
         };
      })
   );

   // --- Évaluations + notes (année active) ---------------------------------
   const { correctionTargetEvaluation } = await createEvaluationsAndGrades({
      classes,
      plan: configPlan,
      subjectByCode,
      assignmentByKey: activeAssignmentByKey,
      enrollments,
      gradeStatusByName: GRADE_STATUS_BY_CLASS,
      evaluationStatusByName: EVALUATION_STATUS_BY_CLASS,
      actorId: etudes._id,
      submittedAt: new Date('2026-11-10'),
      reviewedAt: new Date('2026-10-10'),
      lockedAt: new Date('2026-10-10'),
      missingGradeForClass: MISSING_GRADE_TARGET,
      needsCorrectionTarget: NEEDS_CORRECTION_TARGET,
      correctionTarget: CORRECTION_REQUEST_TARGET,
   });

   // --- Demande de correction en attente (visible par l'ADMIN) --------------
   if (correctionTargetEvaluation) {
      await Evaluation.updateOne(
         { _id: correctionTargetEvaluation._id },
         { $set: { status: 'OPEN' } }
      );
      const targetClass = classByName[CORRECTION_REQUEST_TARGET.className];
      const firstEnrollment = enrollments.find(
         (enrollment) =>
            enrollment.class.equals(targetClass._id) &&
            enrollment.status === 'APPROVED'
      );
      await Grade.updateOne(
         {
            evaluation: correctionTargetEvaluation._id,
            enrollment: firstEnrollment._id,
         },
         {
            $push: {
               correctionRequests: {
                  requestedBy: etudes._id,
                  reason:
                     'Vérification demandée : suspicion d’erreur de report de la note de bases de données.',
                  status: 'PENDING',
                  requestedAt: new Date('2026-11-12'),
               },
            },
         }
      );
   }

   // ========================================================================
   //  ANNÉE PRÉCÉDENTE (2025-2026) — historique, résultats définitifs
   // ========================================================================

   const closedClassDefs = [
      { name: 'GI-L1-A', level: 'Licence 1', program: gi._id, academicYear: closedYear._id, capacity: 40 },
      { name: 'GI-L2-A', level: 'Licence 2', program: gi._id, academicYear: closedYear._id, capacity: 40 },
      { name: 'SG-L1-A', level: 'Licence 1', program: sg._id, academicYear: closedYear._id, capacity: 45 },
   ];
   const closedClasses = await SchoolClass.insertMany(closedClassDefs);
   const closedClassByName = Object.fromEntries(
      closedClasses.map((item) => [item.name, item])
   );

   const closedEnrollmentDocs = [];
   students.forEach((student, index) => {
      const previousClassName = PREVIOUS_CLASS_BY_CURRENT[STUDENT_BLUEPRINT[index].className];
      if (!previousClassName) return;
      const schoolClass = closedClassByName[previousClassName];
      closedEnrollmentDocs.push({
         student: student._id,
         academicYear: closedYear._id,
         program: schoolClass.program,
         class: schoolClass._id,
         status: 'APPROVED',
         administrativeInfo: {
            registrationDate: new Date('2025-09-15'),
            registrationNumber: `INS-25-${String(index + 1).padStart(3, '0')}`,
         },
         submittedBy: scolarite._id,
         reviewedBy: admin._id,
         reviewedAt: new Date('2025-09-20'),
      });
   });
   const closedEnrollments = await Enrollment.insertMany(closedEnrollmentDocs);

   const closedPlan = configPlan.filter(
      (entry) =>
         (entry.program._id.equals(gi._id) &&
            ['Licence 1', 'Licence 2'].includes(entry.level)) ||
         (entry.program._id.equals(sg._id) && entry.level === 'Licence 1')
   );

   const closedAssignmentByKey = await createConfigsAndAssignments({
      year: closedYear,
      plan: closedPlan,
      classes: closedClasses,
      subjectByCode,
      teacherByEmail,
   });

   const closedGradeStatusByName = Object.fromEntries(
      closedClasses.map((item) => [item.name, GRADE_STATUS.LOCKED])
   );
   const closedEvaluationStatusByName = Object.fromEntries(
      closedClasses.map((item) => [item.name, 'CLOSED'])
   );

   await createEvaluationsAndGrades({
      classes: closedClasses,
      plan: closedPlan,
      subjectByCode,
      assignmentByKey: closedAssignmentByKey,
      enrollments: closedEnrollments,
      gradeStatusByName: closedGradeStatusByName,
      evaluationStatusByName: closedEvaluationStatusByName,
      actorId: etudes._id,
      submittedAt: new Date('2026-06-01'),
      reviewedAt: new Date('2026-06-10'),
      lockedAt: new Date('2026-06-10'),
   });

   // ========================================================================
   //  JOURNAL D'AUDIT
   // ========================================================================

   await AuditLog.insertMany([
      {
         actor: admin._id,
         action: 'ACADEMIC_YEAR_CREATED',
         entityType: 'AcademicYear',
         entityId: activeYear._id,
         newValue: { label: activeYear.label, status: activeYear.status },
      },
      {
         actor: admin._id,
         action: 'PROGRAM_CREATED',
         entityType: 'Program',
         entityId: gi._id,
         newValue: { name: gi.name, code: gi.code },
      },
      {
         actor: etudes._id,
         action: 'CLASS_CREATED',
         entityType: 'Class',
         entityId: classByName['GI-L3-A']._id,
         newValue: { name: 'GI-L3-A', level: 'Licence 3' },
      },
      {
         actor: etudes._id,
         action: 'SUBJECT_CREATED',
         entityType: 'Subject',
         entityId: subjectByCode.ALGO._id,
         newValue: { name: 'Algorithmique', code: 'ALGO' },
      },
      {
         actor: etudes._id,
         action: 'TEACHING_ASSIGNMENT_CREATED',
         entityType: 'TeachingAssignment',
         entityId: activeAssignmentByKey.get(
            `${subjectByCode.ALGO._id}:${classByName['GI-L2-A']._id}`
         )._id,
         newValue: { subject: 'ALGO', class: 'GI-L2-A' },
      },
      {
         actor: etudes._id,
         action: 'EVALUATION_CREATED',
         entityType: 'Evaluation',
         entityId: correctionTargetEvaluation?._id || activeYear._id,
         newValue: { name: 'Bases de données — Module 1' },
      },
      {
         actor: scolarite._id,
         action: 'ENROLLMENT_SUBMITTED',
         entityType: 'Enrollment',
         entityId: enrollments[0]._id,
         newValue: { status: 'PENDING' },
      },
      {
         actor: admin._id,
         action: 'ENROLLMENT_APPROVED',
         entityType: 'Enrollment',
         entityId: enrollments[0]._id,
         newValue: { status: 'APPROVED' },
      },
      {
         actor: etudes._id,
         action: 'GRADE_VALIDATED',
         entityType: 'Grade',
         entityId: correctionTargetEvaluation?._id || activeYear._id,
         newValue: { status: 'LOCKED' },
      },
   ]);

   // ========================================================================
   //  RÉCAPITULATIF
   // ========================================================================

   const counts = {
      'Années scolaires': await AcademicYear.countDocuments(),
      Filières: await Program.countDocuments(),
      Classes: await SchoolClass.countDocuments(),
      Matières: await Subject.countDocuments(),
      Configurations: await SubjectConfiguration.countDocuments(),
      Affectations: await TeachingAssignment.countDocuments(),
      Évaluations: await Evaluation.countDocuments(),
      Élèves: await Student.countDocuments(),
      Inscriptions: await Enrollment.countDocuments(),
      Notes: await Grade.countDocuments(),
      'Comptes utilisateurs': await User.countDocuments(),
   };

   console.log('=== Données créées ===');
   for (const [label, value] of Object.entries(counts)) {
      console.log(`  ${label.padEnd(22, '.')} ${value}`);
   }

   console.log('\n=== Comptes de démonstration (mot de passe commun : demo1234) ===');
   console.log('  ADMIN ................... admin@iprof.gn');
   console.log('  DIRECTEUR_SCOLARITE ..... scolarite@iprof.gn');
   console.log('  DIRECTEUR_ETUDES ........ etudes@iprof.gn');
   console.log('  ENSEIGNANT .............. alpha.barry@iprof.gn       (Mathématiques, Statistiques)');
   console.log('  ENSEIGNANT .............. fatoumata.camara@iprof.gn  (Algorithmique, Web, Bases de données)');
   console.log('  ENSEIGNANT .............. ibrahima.sow@iprof.gn      (Anglais)');
   console.log('  ENSEIGNANT .............. kadiatou.soumah@iprof.gn   (Économie, Comptabilité)');
   console.log('  ÉLÈVE (historique 2 ans)  mohamedlamine.fofana@iprof.gn (GI-L3-A)');
   console.log('  ÉLÈVE (historique 2 ans)  mmah.bangoura@iprof.gn        (SG-L2-A)');
   console.log('  ÉLÈVE (inscription en attente) . binta.diallo@iprof.gn   (GI-L1-A)');
   console.log('\n  (Les emails des élèves suivent le format prenom.nom@iprof.gn.)');
   console.log('\nSeed terminé avec succès.\n');
};

run()
   .catch((error) => {
      console.error('\nÉchec du seed :', error);
      process.exitCode = 1;
   })
   .finally(async () => {
      await mongoose.disconnect();
   });
