import { importStudents } from '../services/import.service.js';

export const importStudentsController = async (req, res) => {
   const report = await importStudents(req.body, req.user._id, req.user.role);

   return res.status(200).json({
      success: true,
      message: report.dryRun ? 'Simulation terminée.' : 'Import terminé.',
      data: report,
   });
};
