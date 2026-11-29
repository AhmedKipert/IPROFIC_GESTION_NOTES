import { Router } from 'express';
import {
   getDocumentAssetsController,
   saveDocumentAssetsController,
} from '../controllers/document-assets.controller.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import validate from '../middleware/validate.js';
import { ROLES } from '../constants/roles.js';
import { saveDocumentAssetsValidator } from '../validators/document-assets.validator.js';

const router = Router();

router.get(
   '/',
   authenticate,
   authorize(
      ROLES.ADMIN,
      ROLES.DIRECTEUR_ETUDES,
      ROLES.DIRECTEUR_SCOLARITE,
      ROLES.ENSEIGNANT
   ),
   getDocumentAssetsController
);
router.put(
   '/',
   authenticate,
   authorize(ROLES.ADMIN, ROLES.DIRECTEUR_ETUDES, ROLES.DIRECTEUR_SCOLARITE),
   saveDocumentAssetsValidator,
   validate,
   saveDocumentAssetsController
);

export default router;
