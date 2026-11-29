/**
 * Import d'élèves par lot (Excel/CSV converti en JSON côté client).
 *
 * Conçu pour être tolérant : chaque ligne est validée et traitée
 * indépendamment, avec un rapport détaillé en retour. La simulation
 * (dryRun) permet de vérifier un fichier avant toute écriture.
 */

import mongoose from 'mongoose';

import Student from '../models/Student.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import AcademicYear from '../models/AcademicYear.js';
import Program from '../models/Program.js';
import SchoolClass from '../models/Class.js';
import AuditLog from '../models/AuditLog.js';

import { ROLES } from '../constants/roles.js';
import { USER_STATUS } from '../constants/statuses.js';
import { repairMojibake } from '../utils/text.js';

const clean = (value) => repairMojibake(String(value ?? '')).trim();
const upper = (value) => clean(value).toUpperCase();

const normalizeGender = (value) => {
   const normalized = upper(value);
   if (!normalized) return null;
   if (['M', 'MAS', 'MALE', 'MASCULIN', 'GARCON', 'GARÇON'].includes(normalized)) return 'M';
   if (['F', 'FEM', 'FEMALE', 'FEMININ', 'FÉMININ', 'FILLE'].includes(normalized)) return 'F';
   if (['O', 'OTHER', 'AUTRE'].includes(normalized)) return 'OTHER';
   return null;
};

const normalizeDate = (value) => {
   if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? null : value;
   }
   const raw = clean(value);
   if (!raw) return null;
   const french = raw.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
   if (french) {
      const date = new Date(Number(french[3]), Number(french[2]) - 1, Number(french[1]));
      return Number.isNaN(date.getTime()) ? null : date;
   }
   const date = new Date(raw);
   return Number.isNaN(date.getTime()) ? null : date;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const importStudents = async (payload, actorId) => {
   const rows = Array.isArray(payload?.rows) ? payload.rows : [];
   const options = payload?.options ?? {};

   const dryRun = Boolean(options.dryRun);
   const createAccounts = Boolean(options.createAccounts);
   const updateExisting = Boolean(options.updateExisting);
   // L'import est la seule porte d'entrée des élèves : chaque dossier créé est
   // immédiatement actif afin d'alimenter les notes et les résultats.
   const enrollmentStatus = 'APPROVED';
   const defaultPassword = clean(options.defaultPassword) || 'Changer1234';

   const [years, programs, classes, existingStudents, users, enrollmentCounts] =
      await Promise.all([
         AcademicYear.find({}),
         Program.find({}),
         SchoolClass.find({}),
         Student.find({}).select('matricule email user'),
         User.find({}).select('email role'),
         Enrollment.aggregate([
            { $match: { status: { $in: ['PENDING', 'APPROVED'] } } },
            { $group: { _id: '$class', count: { $sum: 1 } } },
         ]),
      ]);

   const yearByLabel = new Map(years.map((year) => [upper(year.label), year]));
   const yearById = new Map(years.map((year) => [year._id.toString(), year]));
   const programByCode = new Map(programs.map((program) => [upper(program.code), program]));
   const programByName = new Map(programs.map((program) => [upper(program.name), program]));
   const programById = new Map(programs.map((program) => [program._id.toString(), program]));
   const classById = new Map(classes.map((item) => [item._id.toString(), item]));
   const classByKey = new Map(
      classes.map((item) => [
         `${item.academicYear.toString()}|${item.program.toString()}|${upper(item.name)}`,
         item,
      ])
   );
   const studentByMatricule = new Map(
      existingStudents.map((student) => [upper(student.matricule), student])
   );
   const linkedUserIds = new Set(
      existingStudents.filter((student) => student.user).map((student) => student.user.toString())
   );
   const userByEmail = new Map(users.map((user) => [user.email.toLowerCase(), user]));
   const classCounts = new Map(
      enrollmentCounts.map((item) => [item._id.toString(), item.count])
   );

   const resolveYear = (value) => {
      const raw = clean(value);
      if (!raw) return null;
      return yearById.get(raw) || yearByLabel.get(upper(raw)) || null;
   };
   const resolveProgram = (value) => {
      const raw = clean(value);
      if (!raw) return null;
      return (
         programById.get(raw) ||
         programByCode.get(upper(raw)) ||
         programByName.get(upper(raw)) ||
         null
      );
   };
   const resolveClass = (value, year, program) => {
      const raw = clean(value);
      if (!raw) return null;
      const byId = classById.get(raw);
      if (byId) return byId;
      if (!year || !program) return null;
      return classByKey.get(`${year._id.toString()}|${program._id.toString()}|${upper(raw)}`) || null;
   };

   const defaultYear = resolveYear(options.academicYear);
   const defaultProgram = resolveProgram(options.program);
   const defaultClass = resolveClass(options.className, defaultYear, defaultProgram);

   const results = [];
   const seenMatricules = new Set();
   const seenEmails = new Set();
   let created = 0;
   let updated = 0;
   let failed = 0;
   let accountsCreated = 0;
   let enrollmentsCreated = 0;

   for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index] ?? {};
      const rowNumber = index + 1;
      const matricule = upper(row.matricule);
      const firstName = clean(row.firstName);
      const lastName = clean(row.lastName);
      const email = clean(row.email).toLowerCase();
      const errors = [];
      const warnings = [];

      if (!matricule) errors.push('Le matricule est obligatoire.');
      else if (matricule.length < 3 || matricule.length > 30)
         errors.push('Le matricule doit contenir entre 3 et 30 caractères.');
      else if (seenMatricules.has(matricule))
         errors.push('Matricule en double dans le fichier.');

      if (firstName.length < 2) errors.push('Le prénom est obligatoire (2 caractères minimum).');
      if (lastName.length < 2) errors.push('Le nom est obligatoire (2 caractères minimum).');

      if (createAccounts && !email)
         errors.push("L'email est obligatoire lorsque la création de comptes est activée.");
      else if (email && !EMAIL_PATTERN.test(email)) errors.push('Adresse email invalide.');
      if (email && seenEmails.has(email)) errors.push('Email en double dans le fichier.');

      const year = resolveYear(row.academicYear) || defaultYear;
      const program = resolveProgram(row.program) || defaultProgram;
      const schoolClass =
         resolveClass(row.className || row.class, year, program) || defaultClass;

      if (clean(options.academicYear) && !defaultYear)
         errors.push(`Année par défaut introuvable : ${options.academicYear}`);
      if (clean(options.program) && !defaultProgram)
         errors.push(`Filière par défaut introuvable : ${options.program}`);
      if (clean(options.className) && !defaultClass)
         errors.push(`Classe par défaut introuvable : ${options.className}`);
      if (!year) errors.push('Année scolaire introuvable pour cette ligne.');
      if (!program) errors.push('Filière introuvable pour cette ligne.');
      if (!schoolClass) {
         errors.push('Classe introuvable pour cette ligne.');
      } else {
         if (year && !schoolClass.academicYear.equals(year._id))
            errors.push("La classe n'appartient pas à l'année indiquée.");
         if (program && !schoolClass.program.equals(program._id))
            errors.push("La classe n'appartient pas à la filière indiquée.");
      }

      const dateOfBirth = normalizeDate(row.dateOfBirth);
      if (clean(row.dateOfBirth) && !dateOfBirth)
         errors.push('Date de naissance invalide (AAAA-MM-JJ ou JJ/MM/AAAA).');

      const gender = normalizeGender(row.gender);
      if (clean(row.gender) && !gender) errors.push('Genre invalide (M, F ou OTHER).');

      const existingStudent = matricule ? studentByMatricule.get(matricule) : null;
      if (existingStudent && !updateExisting)
         errors.push('Un élève avec ce matricule existe déjà.');

      const existingUser = email ? userByEmail.get(email) : null;
      if (createAccounts && existingUser) {
         if (existingUser.role !== ROLES.ELEVE)
            errors.push('Un compte existe déjà avec cet email (autre rôle).');
         else if (
            existingStudent?.user &&
            existingStudent.user.equals(existingUser._id)
         ) {
            // Déjà lié : rien à faire.
         } else if (linkedUserIds.has(existingUser._id.toString())) {
            errors.push('Ce compte est déjà lié à un autre élève.');
         }
      }

      if (errors.length) {
         failed += 1;
         results.push({
            row: rowNumber,
            matricule: matricule || null,
            status: 'FAILED',
            message: errors.join(' ; '),
            warnings,
         });
         continue;
      }

      seenMatricules.add(matricule);
      if (email) seenEmails.add(email);

      const action = existingStudent ? 'UPDATED' : 'CREATED';

      if (dryRun) {
         results.push({
            row: rowNumber,
            matricule,
            status: action === 'UPDATED' ? 'WOULD_UPDATE' : 'WOULD_CREATE',
            message:
               action === 'UPDATED'
                  ? 'Élève existant à mettre à jour.'
                  : 'Élève à créer.',
            warnings,
         });
         continue;
      }

      try {
         let student = existingStudent;
         const studentFields = {
            firstName,
            lastName,
            ina: upper(row.ina),
            dateOfBirth: dateOfBirth || null,
            placeOfBirth: clean(row.placeOfBirth),
            gender: gender || null,
            phone: clean(row.phone),
            email: email || null,
         };

         if (student) {
            Object.assign(student, studentFields);
            await student.save();
         } else {
            student = await Student.create({ matricule, ...studentFields });
            studentByMatricule.set(matricule, student);
         }

         const existingEnrollment = await Enrollment.findOne({
            student: student._id,
            academicYear: year._id,
         });

         if (existingEnrollment) {
            warnings.push('Dossier scolaire déjà présent pour cette année.');
         } else {
            const currentCount = classCounts.get(schoolClass._id.toString()) || 0;
            if (currentCount >= schoolClass.capacity) {
               warnings.push('Capacité de la classe atteinte : dossier non créé.');
            } else {
               await Enrollment.create({
                  student: student._id,
                  academicYear: year._id,
                  program: program._id,
                  class: schoolClass._id,
                  status: enrollmentStatus,
                  administrativeInfo: {
                     registrationDate: normalizeDate(row.registrationDate) || new Date(),
                     registrationNumber: clean(row.registrationNumber),
                     observation: clean(row.observation),
                  },
                  submittedBy: actorId,
                  reviewedBy: actorId,
                  reviewedAt: new Date(),
               });
               classCounts.set(schoolClass._id.toString(), currentCount + 1);
               enrollmentsCreated += 1;
            }
         }

         if (createAccounts) {
            let user = existingUser;
            if (!user) {
               const password = clean(row.password) || defaultPassword;
               if (password.length < 8) {
                  warnings.push('Mot de passe trop court : compte non créé.');
               } else {
                  user = await User.create({
                     firstName,
                     lastName,
                     email,
                     password,
                     role: ROLES.ELEVE,
                     status: USER_STATUS.ACTIVE,
                     mustChangePassword: true,
                  });
                  accountsCreated += 1;
                  userByEmail.set(email, user);
               }
            }
            if (user && (!student.user || !student.user.equals(user._id))) {
               student.user = user._id;
               await student.save();
               linkedUserIds.add(user._id.toString());
            }
         }

         if (action === 'UPDATED') updated += 1;
         else created += 1;

         results.push({ row: rowNumber, matricule, status: action, warnings });
      } catch (error) {
         failed += 1;
         results.push({
            row: rowNumber,
            matricule,
            status: 'FAILED',
            message: error.message || 'Erreur inattendue.',
            warnings,
         });
      }
   }

   if (!dryRun && (created || updated)) {
      await AuditLog.create({
         actor: actorId,
         action: 'STUDENTS_IMPORTED',
         entityType: 'Import',
         entityId: new mongoose.Types.ObjectId(),
         newValue: {
            total: rows.length,
            created,
            updated,
            failed,
            accountsCreated,
            enrollmentsCreated,
            warnings: results.reduce(
               (total, item) => total + (item.warnings?.length || 0),
               0
            ),
         },
      });
   } else if (!dryRun && rows.length && !created && !updated) {
      await AuditLog.create({
         actor: actorId,
         action: 'STUDENTS_IMPORT_REJECTED',
         entityType: 'Import',
         entityId: new mongoose.Types.ObjectId(),
         reason: 'Aucune écriture effectuée',
         newValue: {
            total: rows.length,
            failed,
            warnings: results.reduce(
               (total, item) => total + (item.warnings?.length || 0),
               0
            ),
         },
      });
   }

   return {
      total: rows.length,
      created,
      updated,
      failed,
      accountsCreated,
      enrollmentsCreated,
      dryRun,
      results,
   };
};
