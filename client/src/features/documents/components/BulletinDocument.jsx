import { Button } from '@mui/material';
import { Printer } from 'lucide-react';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { gradeStatusLabels } from '../../../shared/constants/labels.js';
import {
   formatDecimal,
   formatEvaluationPeriod,
} from '../../../shared/utils/format.js';
import { formatScaledResult } from '../../../shared/utils/results.js';
import {
   getAppreciation,
   getResultScore,
} from '../../../shared/utils/results.js';

/** Modèle A4 d’un bulletin individuel, réutilisé en aperçu et en impression groupée. */
function BulletinDocument({ result, showActions = false, onPrint }) {
   return (
      <div className="panel result-panel print-document bulletin-result">
         <div className="print-brand">
            <UniversityLogo className="print-logo" />
            <p className="print-institution">IPROFIC Nelson Mandela</p>
         </div>
         <div className="panel-heading">
            <div>
               <p className="eyebrow">
                  {result.academicYear?.label} · {result.program?.name}
               </p>
               <h3>Bulletin individuel</h3>
               <p>
                  {result.student?.firstName} {result.student?.lastName} ·{' '}
                  {result.student?.matricule} ·{' '}
                  {result.student?.ina
                     ? `INA ${result.student.ina}`
                     : 'INA non renseigné'}{' '}
                  · {result.class?.name}
               </p>
            </div>
            {showActions && (
               <div className="result-actions">
                  <span
                     className={`status-pill ${result.status === 'FINAL' ? 'status-active' : 'status-pending'}`}>
                     {result.status === 'FINAL' ? 'Définitif' : 'Provisoire'}
                  </span>
                  <Button
                     className="print-button"
                     variant="contained"
                     startIcon={<Printer size={17} />}
                     onClick={onPrint}>
                     Imprimer au format A4
                  </Button>
               </div>
            )}
         </div>
         {result.status === 'PROVISIONAL' && (
            <p className="form-note">
               Document provisoire : des notes sont manquantes ou en attente de
               validation.
            </p>
         )}
         <div className="table-wrap">
            <table>
               <thead>
                  <tr>
                     <th>Matière</th>
                     <th>Coef. matière</th>
                     <th>Moyenne matière / barème global</th>
                     <th>Module</th>
                     <th>Coef. évaluation</th>
                     <th>Oral / barème général</th>
                     <th>Écrit / barème général</th>
                     <th>Composition / barème général</th>
                     <th>Moyenne évaluation</th>
                     <th>Statut de la note</th>
                  </tr>
               </thead>
               <tbody>
                  {result.subjects?.flatMap((subject) => {
                     const evaluations = subject.evaluations?.length
                        ? subject.evaluations
                        : [null];
                     return evaluations.map((item, index) => (
                        <tr
                           key={`${subject.subject?._id || subject.subject}-${item?.evaluation || index}`}>
                           <td>{subject.subject?.name || '—'}</td>
                           <td>{subject.coefficient}</td>
                           <td>
                              {formatScaledResult(
                                 subject.normalizedAverage,
                                 result.scale
                              )}
                           </td>
                           <td>
                              {item
                                 ? formatEvaluationPeriod(item.period)
                                 : 'Aucune évaluation'}
                           </td>
                           <td>{item?.weight ?? '—'}</td>
                           <td>
                              {item?.components?.oral ?? '—'} / {subject.scale}
                           </td>
                           <td>
                              {item?.components?.written ?? '—'} /{' '}
                              {subject.scale}
                           </td>
                           <td>
                              {item?.components?.composition ?? '—'} /{' '}
                              {subject.scale}
                           </td>
                           <td>
                              {formatScaledResult(item?.score, subject.scale)}
                           </td>
                           <td>
                              {item
                                 ? gradeStatusLabels[item.status] || item.status
                                 : 'Évaluation absente'}
                           </td>
                        </tr>
                     ));
                  })}
               </tbody>
            </table>
         </div>
         <p className="result-average">
            {Number.isFinite(getResultScore(result))
               ? formatDecimal(getResultScore(result))
               : '—'}{' '}
            <span>/ {result.scale || '—'}</span>
         </p>
         <p className="form-note result-summary-line">
            Moyenne annuelle (moyenne des deux modules) · Appréciation :{' '}
            <strong>{getAppreciation(result)}</strong>
         </p>
         <p className="form-note">
            Décision :{' '}
            {result.decision || 'En attente de validation complète'}
         </p>
      </div>
   );
}

export { BulletinDocument };
