import {
   getMyResults,
   getResultForStudentRecord,
   getTeacherClassResults,
   finalizeResults,
} from '../services/result.service.js';
import {
   finalizeScopedResults,
   generateScopedResults,
   getClassSubjects,
   getResultScopes,
} from '../services/resultGeneration.service.js';

export const getMyResultsController = async (req, res) => {
   const results = await getMyResults(req.user, req.query.academicYear);
   return res.status(200).json({ success: true, data: results });
};

export const getStudentRecordResultController = async (req, res) => {
   const result = await getResultForStudentRecord(req.params.id, req.user);
   return res.status(200).json({ success: true, data: result });
};

export const getTeacherClassResultsController = async (req, res) => {
   const results = await getTeacherClassResults(
      req.user,
      req.query.academicYear
   );
   return res.status(200).json({ success: true, data: results });
};

export const getResultScopesController = async (req, res) => {
   const scopes = await getResultScopes(req.query, req.user);
   return res.status(200).json({ success: true, data: scopes });
};

export const getClassSubjectsController = async (req, res) => {
   const data = await getClassSubjects(req.params.classId, req.user);
   return res.status(200).json({ success: true, data });
};

export const generateResultsController = async (req, res) => {
   const data = await generateScopedResults(req.user, req.body);
   return res.status(200).json({
      success: true,
      message: 'Résultats générés pour le périmètre sélectionné.',
      data,
   });
};

export const finalizeResultsController = async (req, res) => {
   const result = req.body.scopeType
      ? await finalizeScopedResults(req.user, req.body)
      : await finalizeResults(req.user, req.body);
   return res.status(200).json({ success: true, data: result });
};
