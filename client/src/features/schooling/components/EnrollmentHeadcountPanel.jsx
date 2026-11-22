import { useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { UsersRound } from 'lucide-react';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';

function EnrollmentHeadcountPanel({ token }) {
   const [enrollments, setEnrollments] = useState([]);
   const [selectedYearId, setSelectedYearId] = useState('');
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState('');

   useEffect(() => {
      let active = true;
      apiRequest('/enrollments?status=APPROVED', { token })
         .then((data) => {
            if (!active) return;
            setEnrollments(data);
            const years = [
               ...new Map(
                  data
                     .filter((item) => item.academicYear?._id)
                     .map((item) => [item.academicYear._id, item.academicYear])
               ).values(),
            ].sort((first, second) =>
               String(second.label || '').localeCompare(
                  String(first.label || ''),
                  'fr',
                  { numeric: true }
               )
            );
            const activeYear = years.find((year) => year.status === 'ACTIVE');
            setSelectedYearId(
               (current) => current || activeYear?._id || years[0]?._id || ''
            );
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoading(false);
         });
      return () => {
         active = false;
      };
   }, [token]);

   const years = [
      ...new Map(
         enrollments
            .filter((item) => item.academicYear?._id)
            .map((item) => [item.academicYear._id, item.academicYear])
      ).values(),
   ].sort((first, second) =>
      String(second.label || '').localeCompare(
         String(first.label || ''),
         'fr',
         { numeric: true }
      )
   );
   const yearEnrollments = enrollments.filter(
      (item) => !selectedYearId || item.academicYear?._id === selectedYearId
   );
   const countStudents = (items) =>
      new Set(items.map((item) => item.student?._id).filter(Boolean)).size;
   const groupStudents = (items, keyFor, detailsFor) => {
      const groups = new Map();
      items.forEach((item) => {
         const key = keyFor(item);
         const studentId = item.student?._id;
         if (!key || !studentId) return;
         if (!groups.has(key))
            groups.set(key, { ...detailsFor(item), students: new Set() });
         groups.get(key).students.add(studentId);
      });
      return [...groups.values()]
         .map((group) => ({ ...group, count: group.students.size }))
         .sort(
            (first, second) =>
               second.count - first.count ||
               first.name.localeCompare(second.name, 'fr', {
                  sensitivity: 'base',
               })
         );
   };
   const programGroups = groupStudents(
      yearEnrollments,
      (item) => item.program?._id,
      (item) => ({
         id: item.program._id,
         name: item.program?.name || 'Programme sans nom',
      })
   );
   const classGroups = groupStudents(
      yearEnrollments,
      (item) => item.class?._id,
      (item) => ({
         id: item.class._id,
         name: item.class?.name || 'Classe sans nom',
         level: item.class?.level,
         programName: item.program?.name || 'Programme non renseigné',
      })
   );
   const totalStudents = countStudents(yearEnrollments);
   const largestProgramGroup = Math.max(
      1,
      ...programGroups.map((group) => group.count)
   );
   const largestClassGroup = Math.max(
      1,
      ...classGroups.map((group) => group.count)
   );

   return (
      <section className="headcount-workspace">
         <header className="headcount-hero">
            <div>
               <p className="eyebrow">SUIVI DES EFFECTIFS</p>
               <h2>Effectif de l’établissement</h2>
               <p>
                  Élèves ayant une inscription approuvée, répartis par programme
                  et par classe.
               </p>
            </div>
            <label>
               Année scolaire
               <select
                  value={selectedYearId}
                  onChange={(event) => setSelectedYearId(event.target.value)}
                  disabled={loading}>
                  <option value="">Toutes les années</option>
                  {years.map((year) => (
                     <option key={year._id} value={year._id}>
                        {year.label}
                        {year.status === 'ACTIVE' ? ' · En cours' : ''}
                     </option>
                  ))}
               </select>
            </label>
         </header>
         {error && <p className="alert alert-error">{error}</p>}
         <section className="headcount-total panel">
            <div>
               <p className="eyebrow">
                  EFFECTIF TOTAL{' '}
                  {years.find((year) => year._id === selectedYearId)?.label
                     ? `· ${years.find((year) => year._id === selectedYearId).label}`
                     : '· TOUTES LES ANNÉES'}
               </p>
               <strong>{loading ? '…' : totalStudents}</strong>
               <span>
                  élève{totalStudents === 1 ? '' : 's'} inscrit
                  {totalStudents === 1 ? '' : 's'}
               </span>
            </div>
            <span className="headcount-total-icon" aria-hidden="true">
               <UsersRound size={20} strokeWidth={1.7} />
            </span>
         </section>
         <div className="headcount-columns">
            <section className="panel headcount-list-panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">RÉPARTITION</p>
                     <h3>Par programme</h3>
                  </div>
                  <span className="headcount-count">
                     {programGroups.length}
                  </span>
               </div>
               {loading ? (
                  <LoadingState message="Chargement des effectifs…" variant="list" rows={4} />
               ) : programGroups.length ? (
                  <div className="headcount-list">
                     {programGroups.map((group) => (
                        <div className="headcount-row" key={group.id}>
                           <div className="headcount-row-label">
                              <strong>{group.name}</strong>
                              <span>
                                 {group.count} élève
                                 {group.count === 1 ? '' : 's'}
                              </span>
                           </div>
                           <div className="headcount-bar">
                              <span
                                 style={{
                                    width: `${Math.max(5, (group.count / largestProgramGroup) * 100)}%`,
                                 }}
                              />
                           </div>
                        </div>
                     ))}
                  </div>
               ) : (
                  <p className="headcount-empty">
                     Aucune inscription approuvée pour cette année.
                  </p>
               )}
            </section>
            <section className="panel headcount-list-panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">RÉPARTITION</p>
                     <h3>Par classe</h3>
                  </div>
                  <span className="headcount-count">{classGroups.length}</span>
               </div>
               {loading ? (
                  <LoadingState message="Chargement des effectifs…" variant="list" rows={4} />
               ) : classGroups.length ? (
                  <div className="headcount-list">
                     {classGroups.map((group) => (
                        <div className="headcount-row" key={group.id}>
                           <div className="headcount-row-label">
                              <strong>
                                 {group.name}
                                 {group.level ? ` · ${group.level}` : ''}
                              </strong>
                              <span>
                                 {group.programName} · {group.count} élève
                                 {group.count === 1 ? '' : 's'}
                              </span>
                           </div>
                           <div className="headcount-bar">
                              <span
                                 style={{
                                    width: `${Math.max(5, (group.count / largestClassGroup) * 100)}%`,
                                 }}
                              />
                           </div>
                        </div>
                     ))}
                  </div>
               ) : (
                  <p className="headcount-empty">
                     Aucune classe avec des inscriptions approuvées.
                  </p>
               )}
            </section>
         </div>
      </section>
   );
}

export { EnrollmentHeadcountPanel };
