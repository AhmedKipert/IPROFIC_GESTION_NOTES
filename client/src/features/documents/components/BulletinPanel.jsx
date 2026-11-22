import { useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { FileText, Search } from 'lucide-react';
import { gradeStatusLabels } from '../../../shared/constants/labels.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatScaledResult } from '../../../shared/utils/results.js';

function BulletinPanel({ token }) {
   const [enrollments, setEnrollments] = useState([]);
   const [selectedYearId, setSelectedYearId] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [selectedId, setSelectedId] = useState('');
   const [matriculeSearch, setMatriculeSearch] = useState('');
   const [result, setResult] = useState(null);
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);

   useEffect(() => {
      let active = true;
      apiRequest('/enrollments?status=APPROVED', { token })
         .then((data) => {
            if (active) setEnrollments(data);
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         });
      return () => {
         active = false;
      };
   }, [token]);

   const academicYears = [
      ...new Map(
         enrollments
            .filter((enrollment) => enrollment.academicYear?._id)
            .map((enrollment) => [
               enrollment.academicYear._id,
               enrollment.academicYear,
            ])
      ).values(),
   ].sort((first, second) =>
      second.label.localeCompare(first.label, 'fr', { numeric: true })
   );
   const availableClasses = [
      ...new Map(
         enrollments
            .filter(
               (enrollment) =>
                  (!selectedYearId ||
                     enrollment.academicYear?._id === selectedYearId) &&
                  enrollment.class?._id
            )
            .map((enrollment) => [enrollment.class._id, enrollment.class])
      ).values(),
   ].sort((first, second) =>
      first.name.localeCompare(second.name, 'fr', { numeric: true })
   );
   const classEnrollments = enrollments
      .filter(
         (enrollment) =>
            (!selectedYearId ||
               enrollment.academicYear?._id === selectedYearId) &&
            (!selectedClassId || enrollment.class?._id === selectedClassId)
      )
      .filter(
         (enrollment) =>
            !matriculeSearch.trim() ||
            enrollment.student?.matricule
               ?.toLocaleUpperCase('fr')
               .includes(matriculeSearch.trim().toLocaleUpperCase('fr'))
      )
      .sort((first, second) =>
         `${first.student?.lastName || ''} ${first.student?.firstName || ''}`.localeCompare(
            `${second.student?.lastName || ''} ${second.student?.firstName || ''}`,
            'fr',
            { sensitivity: 'base' }
         )
      );
   const showStudentList = Boolean(
      matriculeSearch.trim() || selectedYearId || selectedClassId
   );

   const loadResult = async (enrollmentId) => {
      setSelectedId(enrollmentId);
      setResult(null);
      setError('');
      if (!enrollmentId) return;
      setBusy(true);
      try {
         setResult(
            await apiRequest(`/results/enrollments/${enrollmentId}`, { token })
         );
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const chooseYear = (yearId) => {
      setSelectedYearId(yearId);
      setSelectedClassId('');
      setSelectedId('');
      setResult(null);
   };

   const chooseClass = (classId) => {
      setSelectedClassId(classId);
      setSelectedId('');
      setResult(null);
   };

   const print = () => {
      const cleanup = () => document.body.classList.remove('print-bulletin');
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };

   const bulletinEnrollmentsPagination = usePagination(classEnrollments, {
      pageSize: 20,
      resetKey: `${selectedYearId}|${selectedClassId}|${matriculeSearch}`,
   });

   return (
      <section className="bulletin-workspace">
         <header className="bulletin-hero">
            <div>
               <p className="eyebrow">DOCUMENTS SCOLAIRES</p>
               <h2>Rechercher un bulletin</h2>
               <p>
                  Entrez le matricule de l’élève. Vous pouvez préciser l’année
                  et la classe s’il possède plusieurs inscriptions.
               </p>
            </div>
            <span aria-hidden="true"><FileText size={20} strokeWidth={1.7} /></span>
         </header>
         {error && <p className="alert alert-error">{error}</p>}
         <section className="panel bulletin-finder">
            <div className="bulletin-finder-heading">
               <p className="eyebrow">RECHERCHE DIRECTE</p>
               <h3>Identifier l’élève</h3>
            </div>
            <div className="bulletin-select-grid">
               <label className="bulletin-matricule-search">
                  Matricule de l’élève
                  <input
                     type="search"
                     value={matriculeSearch}
                     onChange={(event) => {
                        setMatriculeSearch(event.target.value);
                        setSelectedId('');
                        setResult(null);
                     }}
                     placeholder="Saisir tout ou partie du matricule"
                     autoComplete="off"
                  />
               </label>
               <label>
                  Année scolaire
                  <select
                     value={selectedYearId}
                     onChange={(event) => chooseYear(event.target.value)}>
                     <option value="">Toutes les années</option>
                     {academicYears.map((year) => (
                        <option key={year._id} value={year._id}>
                           {year.label}
                        </option>
                     ))}
                  </select>
               </label>
               <label>
                  Classe
                  <select
                     value={selectedClassId}
                     onChange={(event) => chooseClass(event.target.value)}>
                     <option value="">Toutes les classes</option>
                     {availableClasses.map((schoolClass) => (
                        <option key={schoolClass._id} value={schoolClass._id}>
                           {schoolClass.name} · {schoolClass.level}
                        </option>
                     ))}
                  </select>
               </label>
            </div>
         </section>
         {showStudentList ? (
            <section className="panel bulletin-roster-panel">
               <div className="panel-heading bulletin-roster-heading">
                  <div>
                     <p className="eyebrow">INSCRIPTIONS APPROUVÉES</p>
                     <h3>
                        {classEnrollments.length} résultat
                        {classEnrollments.length === 1 ? '' : 's'}
                     </h3>
                     <p>
                        Choisissez l’inscription correspondante pour afficher le
                        bulletin individuel.
                     </p>
                  </div>
               </div>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Matricule</th>
                           <th>Élève</th>
                           <th>Année scolaire</th>
                           <th>Classe</th>
                           <th>Programme</th>
                           <th>Bulletin</th>
                        </tr>
                     </thead>
                     <tbody>
                        {bulletinEnrollmentsPagination.pageItems.map((enrollment) => (
                           <tr key={enrollment._id}>
                              <td>{enrollment.student?.matricule || '—'}</td>
                              <td>
                                 {enrollment.student?.firstName}{' '}
                                 {enrollment.student?.lastName}
                              </td>
                              <td>{enrollment.academicYear?.label || '—'}</td>
                              <td>
                                 {enrollment.class?.name || '—'}
                                 {enrollment.class?.level
                                    ? ` · ${enrollment.class.level}`
                                    : ''}
                              </td>
                              <td>{enrollment.program?.name || '—'}</td>
                              <td>
                                 <button
                                    className={
                                       selectedId === enrollment._id
                                          ? 'button button-primary bulletin-view-button'
                                          : 'button button-secondary bulletin-view-button'
                                    }
                                    disabled={busy}
                                    onClick={() => loadResult(enrollment._id)}>
                                    {busy && selectedId === enrollment._id
                                       ? 'Calcul…'
                                       : selectedId === enrollment._id
                                         ? 'Bulletin ouvert'
                                         : 'Voir le bulletin'}
                                 </button>
                              </td>
                           </tr>
                        ))}
                        {!classEnrollments.length && (
                           <tr>
                              <td colSpan="6" className="empty-cell">
                                 Aucun élève ne correspond à cette recherche.
                                 Vérifiez le matricule ou élargissez les
                                 filtres.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               <Pagination pagination={bulletinEnrollmentsPagination} label="bulletins" />
            </section>
         ) : (
            <div className="bulletin-search-hint">
               <span aria-hidden="true"><Search size={26} strokeWidth={1.5} /></span>
               <strong>Commencez par saisir un matricule</strong>
               <p>
                  Vous verrez les inscriptions approuvées de l’élève, année et
                  classe comprises.
               </p>
            </div>
         )}
         {busy && (
            <p className="bulletin-loading">Calcul du bulletin individuel…</p>
         )}
         {result && (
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
                        {result.student?.matricule} · {result.class?.name}
                     </p>
                  </div>
                  <div className="result-actions">
                     <span
                        className={`status-pill ${result.status === 'FINAL' ? 'status-active' : 'status-pending'}`}>
                        {result.status === 'FINAL' ? 'Définitif' : 'Provisoire'}
                     </span>
                     <button
                        className="button button-primary print-button"
                        onClick={print}>
                        Imprimer au format A4
                     </button>
                  </div>
               </div>
               {result.status === 'PROVISIONAL' && (
                  <p className="form-note">
                     Document provisoire : des notes sont manquantes ou en
                     attente de validation.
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
                                    {item?.components?.oral ?? '—'} /{' '}
                                    {subject.scale}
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
                                    {formatScaledResult(
                                       item?.score,
                                       subject.scale
                                    )}
                                 </td>
                                 <td>
                                    {item
                                       ? gradeStatusLabels[item.status] ||
                                         item.status
                                       : 'Évaluation absente'}
                                 </td>
                              </tr>
                           ));
                        })}
                     </tbody>
                  </table>
               </div>
               <p className="result-average">
                  {result.average == null ? '—' : result.average.toFixed(2)}{' '}
                  <span>/ {result.scale || '—'}</span>
               </p>
               <p className="form-note">
                  Décision :{' '}
                  {result.decision || 'En attente de validation complète'}
               </p>
            </div>
         )}
      </section>
   );
}

export { BulletinPanel };
