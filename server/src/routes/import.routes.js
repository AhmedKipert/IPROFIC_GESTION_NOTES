import express from 'express';

import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import validate from '../middleware/validate.js';

import { importStudentsValidator } from '../validators/import.validator.js';
import { importStudentsController } from '../controllers/import.controller.js';

import { ROLES } from '../constants/roles.js';

const router = express.Router();

/**
 * POST /api/import/students
 * Import par lot d'élèves, d'inscriptions et (optionnellement) de comptes.
 * La scolarité et l'administration peuvent importer.
 */
router.post(
   '/students',
   authenticate,
   authorize(ROLES.ADMIN, ROLES.DIRECTEUR_SCOLARITE),
   importStudentsValidator,
   validate,
   importStudentsController
);

export default router;
