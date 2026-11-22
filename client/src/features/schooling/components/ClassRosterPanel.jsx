import { useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { ArrowLeft, ArrowRight, School, Search } from 'lucide-react';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { SortableHeader } from '../../../shared/components/ui/SortableHeader.jsx';

function ClassRosterPanel({ token }) {
   const [classes, setClasses] = useState([]);
   const [selectedClassId, setSelectedClassId] = useState('');
   const [classSearch, setClassSearch] = useState('');
   const [classSort, setClassSort] = useState('name');
   const [classYearFilter, setClassYearFilter] = useState('');
   const [classProgramFilter, setClassProgramFilter] = useState('');
   const [enrollments, setEnrollments] = useState([]);
   const [matriculeFilter, setMatriculeFilter] = useState('');
   const [studentSort, setStudentSort] = useState({
      column: 'matricule',
      direction: 'asc',
   });
   const [loadingClasses, setLoadingClasses] = useState(true);
   const [loadingStudents, setLoadingStudents] = useState(false);
   const [error, setError] = useState('');

   useEffect(() => {
      let active = true;
      apiRequest('/classes', { token })
         .then((data) => {
            if (!active) return;
            setClasses(data);
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoadingClasses(false);
         });
      return () => {
         active = false;
      };
   }, [token]);

   useEffect(() => {
      if (!selectedClassId) {
         setEnrollments([]);
         setLoadingStudents(false);
         return undefined;
      }
      let active = true;
      setLoadingStudents(true);
      setEnrollments([]);
      setError('');
      apiRequest(`/enrollments?class=${encodeURIComponent(selectedClassId)}`, {
         token,
      })
         .then((data) => {
            if (active) setEnrollments(data);
         })
         .catch((requestError) => {
            if (active) setError(requestError.message);
         })
         .finally(() => {
            if (active) setLoadingStudents(false);
         });
      return () => {
         active = false;
      };
   }, [selectedClassId, token]);

   const selectedClass = classes.find((item) => item._id === selectedClassId);
   const normalizedClassSearch = classSearch.trim().toLocaleLowerCase('fr');
   const academicYearOptions = [
      ...new Map(
         classes
            .filter((item) => item.academicYear?._id)
            .map((item) => [item.academicYear._id, item.academicYear])
      ).values(),
   ].sort((first, second) =>
      second.label.localeCompare(first.label, 'fr', { numeric: true })
   );
   const programOptions = [
      ...new Map(
         classes
            .filter((item) => item.program?._id)
            .map((item) => [item.program._id, item.program])
      ).values(),
   ].sort((first, second) =>
      first.name.localeCompare(second.name, 'fr', { sensitivity: 'base' })
   );
   const hasClassFilters = Boolean(
      normalizedClassSearch || classYearFilter || classProgramFilter
   );
   const matchingClasses = classes
      .filter(
         (item) =>
            !classYearFilter || item.academicYear?._id === classYearFilter
      )
      .filter(
         (item) =>
            !classProgramFilter || item.program?._id === classProgramFilter
      )
      .filter(
         (item) =>
            !normalizedClassSearch ||
            [
               item.name,
               item.level,
               item.program?.name,
               item.academicYear?.label,
            ].some((value) =>
               value?.toLocaleLowerCase('fr').includes(normalizedClassSearch)
            )
      )
      .sort((first, second) => {
         const sortValue = (item) =>
            ({
               name: item.name,
               year: item.academicYear?.label,
               program: item.program?.name,
               level: item.level,
            })[classSort] || '';
         return String(sortValue(first)).localeCompare(
            String(sortValue(second)),
            'fr',
            { numeric: true, sensitivity: 'base' }
         );
      });
   const approvedCount = enrollments.filter(
      (item) => item.status === 'APPROVED'
   ).length;
   const pendingCount = enrollments.filter(
      (item) => item.status === 'PENDING'
   ).length;
   const normalizedMatricule = matriculeFilter.trim().toLocaleUpperCase('fr');
   const visibleEnrollments = enrollments
      .filter(
         (item) =>
            !normalizedMatricule ||
            item.student?.matricule
               ?.toLocaleUpperCase('fr')
               .includes(normalizedMatricule)
      )
      .sort((first, second) => {
         const sortValue = (item) =>
            ({
               matricule: item.student?.matricule,
               student: `${item.student?.firstName || ''} ${item.student?.lastName || ''}`,
               contact: item.student?.email || item.student?.phone,
               year: item.academicYear?.label,
               status:
                  {
                     APPROVED: 'Approuvée',
                     PENDING: 'En attente',
                     REJECTED: 'Rejetée',
                  }[item.status] || item.status,
            })[studentSort.column] || '';
         const order = String(sortValue(first)).localeCompare(
            String(sortValue(second)),
            'fr',
            { numeric: true, sensitivity: 'base' }
         );
         return studentSort.direction === 'asc' ? order : -order;
      });
   const toggleStudentSort = (column) =>
      setStudentSort((current) => ({
         column,
         direction:
            current.column === column && current.direction === 'asc'
               ? 'desc'
               : 'asc',
      }));

   const classEnrollmentsPagination = usePagination(visibleEnrollments, {
      pageSize: 20,
      resetKey: normalizedMatricule,
   });

   return (
      <>
         <section className="class-page-hero">
            <div className="class-page-hero-copy">
               <p className="eyebrow">ESPACE SCOLAIRE</p>
               <h2>Classes et élèves</h2>
               <p>
                  Retrouvez les élèves et suivez leurs dossiers, classe par
                  classe.
               </p>
            </div>
            <div className="class-page-count">
               <span className="class-page-count-icon" aria-hidden="true">
                  <School size={20} strokeWidth={1.7} />
               </span>
               <span>
                  <strong>{classes.length}</strong>
                  <small>
                     classe{classes.length === 1 ? '' : 's'} au total
                  </small>
               </span>
            </div>
         </section>
         {error && <p className="alert alert-error">{error}</p>}
         <section className="panel class-roster-panel">
            <div
               className={
                  selectedClass
                     ? 'class-roster-toolbar class-roster-toolbar-hidden'
                     : 'class-roster-toolbar'
               }>
               <div className="class-finder-heading">
                  <span className="eyebrow">PARCOURIR</span>
                  <strong>Retrouver une classe</strong>
                  <small>
                     {matchingClasses.length} résultat
                     {matchingClasses.length === 1 ? '' : 's'} sur{' '}
                     {classes.length}
                  </small>
                  {hasClassFilters && (
                     <button
                        type="button"
                        className="class-clear-filters"
                        onClick={() => {
                           setClassSearch('');
                           setClassYearFilter('');
                           setClassProgramFilter('');
                        }}>
                        Effacer les filtres
                     </button>
                  )}
               </div>
               <div className="class-finder-controls">
                  <label className="class-finder-search">
                     Recherche par mot-clé
                     <input
                        type="search"
                        value={classSearch}
                        onChange={(event) => setClassSearch(event.target.value)}
                        placeholder="Classe, niveau, programme…"
                     />
                  </label>
                  <label>
                     Année scolaire
                     <select
                        value={classYearFilter}
                        onChange={(event) =>
                           setClassYearFilter(event.target.value)
                        }>
                        <option value="">Toutes les années</option>
                        {academicYearOptions.map((year) => (
                           <option key={year._id} value={year._id}>
                              {year.label}
                           </option>
                        ))}
                     </select>
                  </label>
                  <label>
                     Programme
                     <select
                        value={classProgramFilter}
                        onChange={(event) =>
                           setClassProgramFilter(event.target.value)
                        }>
                        <option value="">Tous les programmes</option>
                        {programOptions.map((program) => (
                           <option key={program._id} value={program._id}>
                              {program.name}
                           </option>
                        ))}
                     </select>
                  </label>
                  <label className="class-finder-sort">
                     Trier par
                     <select
                        value={classSort}
                        onChange={(event) => setClassSort(event.target.value)}>
                        <option value="name">Nom de classe</option>
                        <option value="year">Année scolaire</option>
                        <option value="program">Programme</option>
                        <option value="level">Niveau</option>
                     </select>
                  </label>
               </div>
            </div>
            {!selectedClass && !loadingClasses && classes.length > 0 && (
               <div className="class-catalogue-grid">
                  {matchingClasses.map((item) => (
                     <button
                        type="button"
                        className="class-catalogue-card"
                        key={item._id}
                        onClick={() => {
                           setSelectedClassId(item._id);
                           setMatriculeFilter('');
                        }}>
                        <span className="class-catalogue-card-top">
                           <span className="class-catalogue-level">
                              {item.level || 'Niveau non défini'}
                           </span>
                           <span
                              className={`status-pill ${item.isActive ? 'status-active' : 'status-muted'}`}>
                              {item.isActive ? 'Active' : 'Inactive'}
                           </span>
                        </span>
                        <strong className="class-catalogue-name">
                           {item.name}
                        </strong>
                        <span className="class-catalogue-program">
                           {item.program?.name || 'Programme non renseigné'}
                        </span>
                        <span className="class-catalogue-year">
                           {item.academicYear?.label || 'Année non renseignée'}
                        </span>
                        <span className="class-catalogue-open">
                           Consulter les élèves{' '}
                           <span aria-hidden="true"><ArrowRight size={14} strokeWidth={2} /></span>
                        </span>
                     </button>
                  ))}
                  {!matchingClasses.length && (
                     <div className="class-empty-state class-catalogue-empty">
                        <span aria-hidden="true"><Search size={26} strokeWidth={1.5} /></span>
                        <h3>Aucune classe trouvée</h3>
                        <p>
                           Modifiez votre recherche ou choisissez un autre tri.
                        </p>
                     </div>
                  )}
               </div>
            )}
            {loadingClasses && (
               <div className="class-list-loading">
                  <span /> Chargement des classes…
               </div>
            )}
            {selectedClass && (
               <>
                  <button
                     type="button"
                     className="class-back-button"
                     onClick={() => {
                        setSelectedClassId('');
                        setMatriculeFilter('');
                     }}>
                     <ArrowLeft size={15} strokeWidth={2} /> Toutes les classes
                  </button>
                  <div className="class-summary">
                     <div className="class-summary-title">
                        <span className="class-summary-mark" aria-hidden="true">
                           <School size={20} strokeWidth={1.7} />
                        </span>
                        <div>
                           <span className="eyebrow">CLASSE SÉLECTIONNÉE</span>
                           <h3>
                              {selectedClass.name}{' '}
                              <span>· {selectedClass.level}</span>
                           </h3>
                           <p>
                              {selectedClass.program?.name ||
                                 'Programme non renseigné'}{' '}
                              <i>·</i>{' '}
                              {selectedClass.academicYear?.label ||
                                 'Année non renseignée'}
                           </p>
                        </div>
                     </div>
                     <div className="class-summary-stats">
                        <div className="class-stat-card">
                           <strong>{approvedCount}</strong>
                           <span>Élèves approuvés</span>
                        </div>
                        <div className="class-stat-card">
                           <strong>{pendingCount}</strong>
                           <span>Dossiers en attente</span>
                        </div>
                        <div className="class-stat-card">
                           <strong>{selectedClass.capacity ?? '—'}</strong>
                           <span>
                              Capacité ·{' '}
                              {selectedClass.isActive ? 'Active' : 'Inactive'}
                           </span>
                        </div>
                     </div>
                  </div>
                  <div className="panel-heading roster-heading">
                     <div>
                        <p className="eyebrow">ANNUAIRE DE CLASSE</p>
                        <h3>
                           Élèves inscrits{' '}
                           <span className="class-roster-count">
                              {loadingStudents
                                 ? '…'
                                 : visibleEnrollments.length}
                           </span>
                        </h3>
                        <p className="class-list-caption">
                           Recherchez par matricule ou triez avec les en-têtes.
                        </p>
                     </div>
                     {loadingStudents && (
                        <span className="class-loading">
                           <span /> Chargement…
                        </span>
                     )}
                  </div>
                  <MatriculeFilter
                     id="class-roster-matricule"
                     value={matriculeFilter}
                     onChange={setMatriculeFilter}
                     count={visibleEnrollments.length}
                     total={enrollments.length}
                  />
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
                              <SortableHeader
                                 label="Matricule"
                                 column="matricule"
                                 sort={studentSort}
                                 onSort={toggleStudentSort}
                              />
                              <SortableHeader
                                 label="Élève"
                                 column="student"
                                 sort={studentSort}
                                 onSort={toggleStudentSort}
                              />
                              <SortableHeader
                                 label="Contact"
                                 column="contact"
                                 sort={studentSort}
                                 onSort={toggleStudentSort}
                              />
                              <SortableHeader
                                 label="Année"
                                 column="year"
                                 sort={studentSort}
                                 onSort={toggleStudentSort}
                              />
                              <SortableHeader
                                 label="Statut"
                                 column="status"
                                 sort={studentSort}
                                 onSort={toggleStudentSort}
                              />
                           </tr>
                        </thead>
                        <tbody>
                           {classEnrollmentsPagination.pageItems.map((item) => (
                              <tr key={item._id}>
                                 <td>{item.student?.matricule || '—'}</td>
                                 <td>
                                    {item.student
                                       ? `${item.student.firstName} ${item.student.lastName}`
                                       : 'Élève indisponible'}
                                 </td>
                                 <td>
                                    {item.student?.email ||
                                       item.student?.phone ||
                                       '—'}
                                 </td>
                                 <td>{item.academicYear?.label || '—'}</td>
                                 <td>
                                    <span
                                       className={`status-pill ${item.status === 'APPROVED' ? 'status-active' : item.status === 'REJECTED' ? 'status-muted' : 'status-pending'}`}>
                                       {item.status === 'APPROVED'
                                          ? 'Approuvée'
                                          : item.status === 'REJECTED'
                                            ? 'Rejetée'
                                            : 'En attente'}
                                    </span>
                                 </td>
                              </tr>
                           ))}
                           {!loadingStudents && !visibleEnrollments.length && (
                              <tr>
                                 <td colSpan="5" className="empty-cell">
                                    {enrollments.length
                                       ? 'Aucun élève ne correspond à ce matricule.'
                                       : 'Aucun dossier d’élève n’est associé à cette classe.'}
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
                  <Pagination pagination={classEnrollmentsPagination} label="inscriptions" />
               </>
            )}
            {!classes.length && !loadingClasses && (
               <div className="class-empty-state">
                  <span aria-hidden="true"><School size={26} strokeWidth={1.5} /></span>
                  <h3>Aucune classe à afficher</h3>
                  <p>
                     Les classes disponibles apparaîtront ici après leur
                     création.
                  </p>
               </div>
            )}
         </section>
      </>
   );
}

export { ClassRosterPanel };
