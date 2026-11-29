import { body, param, query } from 'express-validator';

export const studentRecordResultIdValidator = [
   param('id')
      .isMongoId()
      .withMessage("L'identifiant du dossier scolaire est invalide."),
];

export const myResultsValidator = [
   query('academicYear')
      .optional()
      .isMongoId()
      .withMessage("L'identifiant de l'année académique est invalide."),
];

export const teacherResultsValidator = [...myResultsValidator];

export const resultScopesValidator = [
   query('academicYear').optional().isMongoId(),
   query('program').optional().isMongoId(),
];

export const classSubjectsValidator = [
   param('classId').isMongoId().withMessage("L'identifiant de la classe est invalide."),
];

const subjectScopeFields = [
   body('module')
      .optional()
      .isIn(['MODULE_1', 'MODULE_2'])
      .withMessage('Le module est invalide.'),
   body('subjectIds')
      .optional()
      .isArray()
      .withMessage('Les matières doivent être une liste.'),
   body('subjectIds.*').optional().isMongoId(),
];

export const generateResultsValidator = [
   body('classId')
      .isMongoId()
      .withMessage("L'identifiant de la classe est invalide."),
   body('scopeType')
      .isIn(['SUBJECT', 'MODULE', 'CLASS'])
      .withMessage('Le périmètre de génération est invalide.'),
   body('academicYearId')
      .optional()
      .isMongoId()
      .withMessage("L'identifiant de l'année académique est invalide."),
   body('programId')
      .optional()
      .isMongoId()
      .withMessage("L'identifiant de la filière est invalide."),
   ...subjectScopeFields,
   body('includeRanking').optional().isBoolean().toBoolean(),
];

export const finalizeResultsValidator = [
   body('academicYearId')
      .isMongoId()
      .withMessage("L'identifiant de l'année académique est invalide."),
   body('classId')
      .optional()
      .isMongoId()
      .withMessage("L'identifiant de la classe est invalide."),
   body('programId')
      .optional()
      .isMongoId()
      .withMessage("L'identifiant de la filière est invalide."),
   body('scopeType')
      .optional()
      .isIn(['SUBJECT', 'MODULE', 'CLASS'])
      .withMessage('Le périmètre de génération est invalide.'),
   ...subjectScopeFields,
];
