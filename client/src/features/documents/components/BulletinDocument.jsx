import { Button } from '@mui/material';
import { Printer } from 'lucide-react';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import {
   formatDecimal,
   formatEvaluationPeriod,
} from '../../../shared/utils/format.js';
import {
   getAppreciation,
   getResultScore,
} from '../../../shared/utils/results.js';

const BULLETIN_PERIOD_LABELS = {
   MODULE_1: '1er module',
   MODULE_2: '2ème module',
};

const formatBulletinPeriod = (period) =>
   BULLETIN_PERIOD_LABELS[period] || formatEvaluationPeriod(period);

const formatScore = (value) =>
   Number.isFinite(value) ? formatDecimal(value) : '—';

/** Modèle A4 d’un bulletin individuel, réutilisé en aperçu et en export groupé. */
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
         <div className="table-wrap">
            <table>
               <thead>
                  <tr>
                     <th>Matière</th>
                     <th>Coef. matière</th>
                     <th>Moy. matière</th>
                     <th>Module</th>
                     <th>Coef. éval.</th>
                     <th>Oral</th>
                     <th>Écrit</th>
                     <th>Composition</th>
                     <th>Moy. éval.</th>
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
                           <td>{formatScore(subject.normalizedAverage)}</td>
                           <td>
                              {item
                                 ? formatBulletinPeriod(item.period)
                                 : 'Aucune évaluation'}
                           </td>
                           <td>{item?.weight ?? '—'}</td>
                           <td>{formatScore(item?.components?.oral)}</td>
                           <td>{formatScore(item?.components?.written)}</td>
                           <td>{formatScore(item?.components?.composition)}</td>
                           <td>{formatScore(item?.score)}</td>
                        </tr>
                     ));
                  })}
               </tbody>
            </table>
         </div>
         <p className="result-average">{formatScore(getResultScore(result))}</p>
         <p className="form-note result-summary-line">
            Moy. annuelle (moy. des deux modules) · Appréciation :{' '}
            <strong>{getAppreciation(result)}</strong>
         </p>
      </div>
   );
}

export { BulletinDocument };
