import mongoose from 'mongoose';
import { getStats } from '../services/stats.service.js';
import AppError from '../utils/AppError.js';

export const getStatsController = async (req, res) => {
   const academicYearId = req.query.academicYear;
   if (academicYearId && !mongoose.isValidObjectId(academicYearId)) {
      throw new AppError('L’identifiant de l’année scolaire est invalide.', 400);
   }

   const stats = await getStats(req.user, academicYearId);
   return res.status(200).json({ success: true, data: stats });
};
