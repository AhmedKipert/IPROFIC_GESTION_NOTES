import { Router } from 'express';
import { getStatsController } from '../controllers/stats.controller.js';
import authenticate from '../middleware/authenticate.js';
import authorize from '../middleware/authorize.js';
import { ROLES } from '../constants/roles.js';

const STATS_ROLES = [
   ROLES.ADMIN,
   ROLES.DIRECTEUR_SCOLARITE,
   ROLES.DIRECTEUR_ETUDES,
   ROLES.ENSEIGNANT,
];

const router = Router();

router.get('/me', authenticate, authorize(...STATS_ROLES), getStatsController);

export default router;
