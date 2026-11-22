import { body } from 'express-validator';

/**
 * Validation structurelle du lot. Le détail est fait ligne par ligne dans
 * import.service.js afin de pouvoir retourner un rapport d'erreurs exploitable.
 */
export const importStudentsValidator = [
   body('rows')
      .isArray({ min: 1, max: 1000 })
      .withMessage('Le fichier doit contenir entre 1 et 1000 lignes.'),
];
