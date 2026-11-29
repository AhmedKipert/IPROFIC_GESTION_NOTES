import { useState } from 'react';
import { Button } from '@mui/material';
import { Printer } from 'lucide-react';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { formatGradeStatus } from '../../../shared/utils/format.js';
import { gradeStatusClass } from '../../../shared/utils/format.js';
import { formatScaledResult } from '../../../shared/utils/results.js';
import {
   TABLE_CARD_OPTIONS,
   ViewModeToggle,
} from '../../../shared/components/ui/ViewModeToggle.jsx';
import {
   RecordCardGrid,
   ResponsiveTableView,
} from '../../../shared/components/ui/ResponsiveTableView.jsx';
import { useResponsiveTableViewMode } from '../../../shared/utils/viewMode.js';

function StudentResultCard({ result, index }) {
   const [activeModule, setActiveModule] = useState('MODULE_1');
   const [viewMode, setViewMode] = useResponsiveTableViewMode();
   const printResult = (event) => {
      const card = event.currentTarget.closest('.student-result-card');
      const cleanup = () => {
         card.classList.remove('print-document');
         document.body.classList.remove('print-bulletin');
      };

      card.classList.add('print-document');
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };
   const moduleSubjects = (result.subjects || []).flatMap((subject) => {
      const subjectEvaluations = subject.evaluations || [];
      const evaluations = subjectEvaluations.filter(
         (evaluation) => evaluation.period === activeModule
      );
      if (evaluations.length) {
         return evaluations.map((evaluation, evaluationIndex) => ({
            subject,
            evaluation,
            evaluationIndex,
         }));
      }
      // Une matière appartient à un seul module : ne pas la répéter dans les
      // deux modules. On ne l'affiche que si elle n'a aucune évaluation.
      return subjectEvaluations.length
         ? []
         : [{ subject, evaluation: null, evaluationIndex: 0 }];
   });

   return (
      <section
         id={index === 0 ? 'student-results' : undefined}
         className="panel result-panel student-result-card"
         key={result.enrollment}>
         <div className="print-brand">
            <UniversityLogo className="print-logo" />
            <p className="print-institution">IPROFIC Nelson Mandela</p>
         </div>
         <div className="panel-heading">
            <div>
               <p className="eyebrow">
                  {result.academicYear?.label || 'ANNÉE SCOLAIRE'}
               </p>
               <h3>
                  {result.program?.name || 'Résultats académiques'} ·{' '}
                  {result.class?.name || ''}
               </h3>
            </div>
            <div className="result-actions">
               <ViewModeToggle
                  value={viewMode}
                  onChange={setViewMode}
                  label="Mode d’affichage du relevé"
                  options={TABLE_CARD_OPTIONS}
               />
               <span
                  className={`status-pill ${result.status === 'FINAL' ? 'status-active' : 'status-pending'}`}>
                  {result.status === 'FINAL' ? 'Définitif' : 'Provisoire'}
               </span>
               <Button
                  className="print-button"
                  variant="outlined"
                  size="small"
                  startIcon={<Printer size={16} />}
                  onClick={printResult}>
                  Imprimer le relevé
               </Button>
            </div>
         </div>
         <div className="student-result-summary">
            <div>
               <span>Moyenne générale</span>
               <strong>
                  {formatScaledResult(result.average, result.scale)}
               </strong>
            </div>
            <div>
               <span>1er module</span>
               <strong>
                  {formatScaledResult(result.modules?.MODULE_1, result.scale)}
               </strong>
            </div>
            <div>
               <span>2ème module</span>
               <strong>
                  {formatScaledResult(result.modules?.MODULE_2, result.scale)}
               </strong>
            </div>
         </div>
         {result.status === 'PROVISIONAL' && (
            <p className="form-note">
               Résultat provisoire.{' '}
               {result.reasons?.filter((reason) =>
                  reason.startsWith('GRADE_MISSING:')
               ).length || 0}{' '}
               note(s) non saisie(s). La moyenne provisoire tient compte
               uniquement des notes saisies.
            </p>
         )}
         <div
            className="student-module-switch"
            role="group"
            aria-label="Module à consulter">
            {[
               ['MODULE_1', '1er module'],
               ['MODULE_2', '2ème module'],
            ].map(([module, label]) => (
               <Button
                  type="button"
                  key={module}
                  aria-pressed={activeModule === module}
                  className={activeModule === module ? 'selected' : ''}
                  size="small"
                  onClick={() => setActiveModule(module)}>
                  {label}
               </Button>
            ))}
         </div>
         {moduleSubjects.length ? (
            <ResponsiveTableView
               viewMode={viewMode}
               cards={
                  <RecordCardGrid
                     items={moduleSubjects}
                     getKey={({ subject, evaluation, evaluationIndex }) =>
                        `${subject.subject?._id || subject.subject}-${activeModule}-${evaluation?.evaluation || evaluationIndex}`
                     }
                     renderCard={({ subject, evaluation }) => (
                        <>
                           <div className="record-card-head">
                              <div className="record-card-heading">
                                 <span className="record-card-title">
                                    {subject.subject?.name ||
                                       subject.subject?.code ||
                                       'Matière'}
                                 </span>
                                 <span className="record-card-subtitle">
                                    {activeModule === 'MODULE_1'
                                       ? '1er module'
                                       : '2ème module'}
                                 </span>
                              </div>
                           </div>
                           <dl className="record-card-rows">
                              <div className="record-card-row">
                                 <dt>Oral</dt>
                                 <dd>{evaluation?.components?.oral ?? '—'}</dd>
                              </div>
                              <div className="record-card-row">
                                 <dt>Écrit</dt>
                                 <dd>{evaluation?.components?.written ?? '—'}</dd>
                              </div>
                              <div className="record-card-row">
                                 <dt>Composition</dt>
                                 <dd>
                                    {evaluation?.components?.composition ?? '—'}
                                 </dd>
                              </div>
                              <div className="record-card-row">
                                 <dt>Moyenne</dt>
                                 <dd>
                                    {formatScaledResult(
                                       evaluation?.score,
                                       subject.scale
                                    )}
                                 </dd>
                              </div>
                              <div className="record-card-row">
                                 <dt>État</dt>
                                 <dd>
                                    {formatGradeStatus(
                                       evaluation?.status || 'NOT_ENTERED'
                                    )}
                                 </dd>
                              </div>
                           </dl>
                        </>
                     )}
                  />
               }>
            <div className="table-wrap">
               <table>
                  <thead>
                     <tr>
                        <th>Matière</th>
                        <th>Oral</th>
                        <th>Écrit</th>
                        <th>Composition</th>
                        <th>Moyenne</th>
                        <th>État</th>
                     </tr>
                  </thead>
                  <tbody>
                     {moduleSubjects.map(
                        ({ subject, evaluation, evaluationIndex }) => (
                           <tr
                              key={`${subject.subject?._id || subject.subject}-${activeModule}-${evaluation?.evaluation || evaluationIndex}`}>
                              <td>
                                 {subject.subject?.name ||
                                    subject.subject?.code ||
                                    'Matière'}
                              </td>
                              <td>{evaluation?.components?.oral ?? '—'}</td>
                              <td>{evaluation?.components?.written ?? '—'}</td>
                              <td>
                                 {evaluation?.components?.composition ?? '—'}
                              </td>
                              <td>
                                 {formatScaledResult(
                                    evaluation?.score,
                                    subject.scale
                                 )}
                              </td>
                              <td>
                                 <span
                                    className={`status-pill ${gradeStatusClass(evaluation?.status)}`}>
                                    {formatGradeStatus(
                                       evaluation?.status || 'NOT_ENTERED'
                                    )}
                                 </span>
                              </td>
                           </tr>
                        )
                     )}
                  </tbody>
               </table>
            </div>
            </ResponsiveTableView>
         ) : (
            <p className="muted">Aucune matière n’est disponible.</p>
         )}
      </section>
   );
}

export { StudentResultCard };
