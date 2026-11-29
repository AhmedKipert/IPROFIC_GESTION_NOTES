import { Router } from 'express';
import {
   getClassSubjectsController,
   generateResultsController,
   getResultScopesController,
   getStudentRecordResultController,
   finalizeResultsController,
   getMyResultsController,
   getTeacherClassResultsController,
} from '../controllers/result.controller.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import validate from '../middleware/validate.js';
import { ROLES } from '../constants/roles.js';
import {
   classSubjectsValidator,
   finalizeResultsValidator,
   generateResultsValidator,
   myResultsValidator,
   resultScopesValidator,
   studentRecordResultIdValidator,
   teacherResultsValidator,
} from '../validators/result.validator.js';

const router = Router();

router.post(
   '/finalize',
   authenticate,
   authorize(ROLES.DIRECTEUR_ETUDES),
   finalizeResultsValidator,
   validate,
   finalizeResultsController
);

router.get(
   '/scopes',
   authenticate,
   authorize(
      ROLES.ADMIN,
      ROLES.DIRECTEUR_ETUDES,
      ROLES.DIRECTEUR_SCOLARITE,
      ROLES.ENSEIGNANT
   ),
   resultScopesValidator,
   validate,
   getResultScopesController
);

router.get(
   '/classes/:classId/subjects',
   authenticate,
   authorize(
      ROLES.ADMIN,
      ROLES.DIRECTEUR_ETUDES,
      ROLES.DIRECTEUR_SCOLARITE,
      ROLES.ENSEIGNANT
   ),
   classSubjectsValidator,
   validate,
   getClassSubjectsController
);

router.post(
   '/generate',
   authenticate,
   authorize(
      ROLES.ADMIN,
      ROLES.DIRECTEUR_ETUDES,
      ROLES.DIRECTEUR_SCOLARITE,
      ROLES.ENSEIGNANT
   ),
   generateResultsValidator,
   validate,
   generateResultsController
);

router.get(
   '/my',
   authenticate,
   authorize(ROLES.ELEVE),
   myResultsValidator,
   validate,
   getMyResultsController
);
router.get(
   '/teacher',
   authenticate,
   authorize(ROLES.ENSEIGNANT),
   teacherResultsValidator,
   validate,
   getTeacherClassResultsController
);
router.get(
   '/students/:id',
   authenticate,
   authorize(
      ROLES.ADMIN,
      ROLES.DIRECTEUR_ETUDES,
      ROLES.ENSEIGNANT,
      ROLES.ELEVE
   ),
   studentRecordResultIdValidator,
   validate,
   getStudentRecordResultController
);

export default router;
