import { useEffect, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Chip,
   InputAdornment,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { ArrowLeft, ArrowRight, FileSpreadsheet, School, Search } from 'lucide-react';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { SortableHeader } from '../../../shared/components/ui/SortableHeader.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { ViewModeToggle } from '../../../shared/components/ui/ViewModeToggle.jsx';
import { StudentImportDialog } from './StudentImportDialog.jsx';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

function ClassRosterPanel({ token, role }) {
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
   const [notice, setNotice] = useState('');
   const [importOpen, setImportOpen] = useState(false);
   const [reloadKey, setReloadKey] = useState(0);
   const [classViewMode, setClassViewMode] = useState('grid');
   const [studentViewMode, setStudentViewMode] = useState('list');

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
   }, [token, reloadKey]);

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
      apiRequest(
         `/students/roster?class=${encodeURIComponent(selectedClassId)}`,
         { token }
      )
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
   }, [selectedClassId, token, reloadKey]);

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
   const rosterCount = enrollments.length;
   const canImport = role === 'ADMIN' || role === 'DIRECTEUR_SCOLARITE';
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

   const selectClass = (classId) => {
      setSelectedClassId(classId);
      setMatriculeFilter('');
   };

   const classEmptyState = (
      <Box className="class-empty-state class-catalogue-empty">
         <Box className="class-empty-icon">
            <Search size={24} strokeWidth={1.5} />
         </Box>
         <Typography component="h3" sx={{ fontSize: 16, fontWeight: 800 }}>
            Aucune classe trouvée
         </Typography>
         <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
            Modifiez votre recherche ou choisissez un autre tri.
         </Typography>
      </Box>
   );

   return (
      <>
         <Box
            component="section"
            className="class-page-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box className="class-page-hero-copy">
               <Typography component="p" sx={eyebrowSx}>
                  ESPACE SCOLAIRE
               </Typography>
               <Typography component="h2" sx={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Classes et élèves
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
                  Retrouvez les élèves importés et consultez-les classe par
                  classe.
               </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
               <Box className="class-page-count" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Box className="class-page-count-icon">
                     <School size={24} strokeWidth={1.7} />
                  </Box>
                  <Box>
                     <Typography component="strong" sx={{ display: 'block', fontSize: 22, fontWeight: 800 }}>
                        {classes.length}
                     </Typography>
                     <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                        classe{classes.length === 1 ? '' : 's'} au total
                     </Typography>
                  </Box>
               </Box>
               {canImport && (
                  <Button
                     type="button"
                     variant="contained"
                     startIcon={<FileSpreadsheet size={17} />}
                     onClick={() => setImportOpen(true)}
                     sx={{ textTransform: 'none', fontWeight: 700, whiteSpace: 'nowrap' }}>
                     Importer des élèves
                  </Button>
               )}
            </Box>
         </Box>
         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         {notice && (
            <Alert severity="success" className="mb-4" role="status" onClose={() => setNotice('')}>
               {notice}
            </Alert>
         )}
         <Box component="section" className="panel class-roster-panel">
            <div
               className={
                  selectedClass
                     ? 'class-roster-toolbar class-roster-toolbar-hidden'
                     : 'class-roster-toolbar'
               }>
               <Box className="class-finder-heading">
                  <Typography component="span" sx={eyebrowSx}>
                     PARCOURIR
                  </Typography>
                  <Typography component="strong" sx={{ fontSize: 15, fontWeight: 800 }}>
                     Retrouver une classe
                  </Typography>
                  <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                     {matchingClasses.length} résultat
                     {matchingClasses.length === 1 ? '' : 's'} sur{' '}
                     {classes.length}
                  </Typography>
                  {hasClassFilters && (
                     <Button
                        type="button"
                        className="class-clear-filters"
                        size="small"
                        onClick={() => {
                           setClassSearch('');
                           setClassYearFilter('');
                           setClassProgramFilter('');
                        }}>
                        Effacer les filtres
                     </Button>
                  )}
                  <ViewModeToggle
                     value={classViewMode}
                     onChange={setClassViewMode}
                     label="Affichage des classes"
                  />
               </Box>
               <Box
                  className="class-finder-controls"
                  sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 1.5 }}>
                  <TextField
                     className="class-finder-search"
                     size="small"
                     fullWidth
                     label="Recherche par mot-clé"
                     value={classSearch}
                     onChange={(event) => setClassSearch(event.target.value)}
                     placeholder="Classe, niveau, programme…"
                     InputProps={{
                        startAdornment: (
                           <InputAdornment position="start">
                              <Search size={16} />
                           </InputAdornment>
                        ),
                     }}
                  />
                  <TextField
                     select
                     size="small"
                     fullWidth
                     label="Année scolaire"
                     value={classYearFilter}
                     onChange={(event) =>
                        setClassYearFilter(event.target.value)
                     }>
                     <MenuItem value="">Toutes les années</MenuItem>
                     {academicYearOptions.map((year) => (
                        <MenuItem key={year._id} value={year._id}>
                           {year.label}
                        </MenuItem>
                     ))}
                  </TextField>
                  <TextField
                     select
                     size="small"
                     fullWidth
                     label="Programme"
                     value={classProgramFilter}
                     onChange={(event) =>
                        setClassProgramFilter(event.target.value)
                     }>
                     <MenuItem value="">Tous les programmes</MenuItem>
                     {programOptions.map((program) => (
                        <MenuItem key={program._id} value={program._id}>
                           {program.name}
                        </MenuItem>
                     ))}
                  </TextField>
                  <TextField
                     className="class-finder-sort"
                     select
                     size="small"
                     fullWidth
                     label="Trier par"
                     value={classSort}
                     onChange={(event) => setClassSort(event.target.value)}>
                     <MenuItem value="name">Nom de classe</MenuItem>
                     <MenuItem value="year">Année scolaire</MenuItem>
                     <MenuItem value="program">Programme</MenuItem>
                     <MenuItem value="level">Niveau</MenuItem>
                  </TextField>
               </Box>
            </div>
            {!selectedClass && !loadingClasses && classes.length > 0 && (
               <>
                  {classViewMode === 'grid' ? (
                     <div className="class-catalogue-grid">
                        {matchingClasses.map((item) => (
                           <Button
                              type="button"
                              className="class-catalogue-card"
                              key={item._id}
                              onClick={() => selectClass(item._id)}
                              sx={{
                                 textTransform: 'none',
                                 textAlign: 'left',
                                 justifyContent: 'flex-start',
                                 flexDirection: 'column',
                                 alignItems: 'stretch',
                                 p: 2,
                                 borderRadius: 3,
                              }}>
                              <span className="class-catalogue-card-top">
                                 <span className="class-catalogue-heading">
                                    <Box className="class-catalogue-icon">
                                       <School size={18} />
                                    </Box>
                                    <span className="class-catalogue-level">
                                       {item.level || 'Niveau non défini'}
                                    </span>
                                 </span>
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={item.isActive ? 'Active' : 'Inactive'}
                                    color={item.isActive ? 'success' : 'default'}
                                 />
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
                           </Button>
                        ))}
                        {!matchingClasses.length && classEmptyState}
                     </div>
                  ) : (
                     <div className="class-catalogue-list">
                        {matchingClasses.map((item) => (
                           <Button
                              type="button"
                              className="class-catalogue-row"
                              key={item._id}
                              onClick={() => selectClass(item._id)}
                              sx={{
                                 textTransform: 'none',
                                 textAlign: 'left',
                                 justifyContent: 'flex-start',
                                 p: 1.5,
                                 borderRadius: 3,
                              }}>
                              <Box className="class-catalogue-icon">
                                 <School size={18} />
                              </Box>
                              <Box className="class-catalogue-row-copy">
                                 <strong className="class-catalogue-name">
                                    {item.name}
                                 </strong>
                                 <span className="class-catalogue-program">
                                    {item.program?.name || 'Programme non renseigné'}
                                 </span>
                              </Box>
                              <span className="class-catalogue-level">
                                 {item.level || 'Niveau non défini'}
                              </span>
                              <span className="class-catalogue-year">
                                 {item.academicYear?.label || 'Année non renseignée'}
                              </span>
                              <Chip
                                 size="small"
                                 variant="outlined"
                                 label={item.isActive ? 'Active' : 'Inactive'}
                                 color={item.isActive ? 'success' : 'default'}
                              />
                              <ArrowRight size={16} className="class-catalogue-arrow" />
                           </Button>
                        ))}
                        {!matchingClasses.length && classEmptyState}
                     </div>
                  )}
               </>
            )}
            {loadingClasses && (
               <LoadingState message="Chargement des classes…" variant="list" rows={4} />
            )}
            {selectedClass && (
               <>
                  <Button
                     type="button"
                     className="class-back-button"
                     startIcon={<ArrowLeft size={15} strokeWidth={2} />}
                     onClick={() => {
                        setSelectedClassId('');
                        setMatriculeFilter('');
                     }}>
                     Toutes les classes
                  </Button>
                  <Box className="class-summary">
                      <Box className="class-summary-title">
                         <Box className="class-summary-mark">
                            <School size={22} strokeWidth={1.7} />
                         </Box>
                         <Box>
                            <Typography component="span" sx={eyebrowSx}>
                               CLASSE SÉLECTIONNÉE
                            </Typography>
                            <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                               {selectedClass.name}{' '}
                               <Typography component="span" sx={{ color: 'text.secondary', fontSize: 14, fontWeight: 500 }}>
                                  · {selectedClass.level}
                               </Typography>
                            </Typography>
                            <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                               {selectedClass.program?.name ||
                                  'Programme non renseigné'}{' '}
                               ·{' '}
                               {selectedClass.academicYear?.label ||
                                  'Année non renseignée'}
                            </Typography>
                         </Box>
                      </Box>
                      <Box className="class-summary-stats">
                         <Box className="class-stat-card">
                            <Typography component="strong" sx={{ fontSize: 20, fontWeight: 800 }}>
                               {rosterCount}
                            </Typography>
                            <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                               Élèves de la classe
                            </Typography>
                         </Box>
                         <Box className="class-stat-card">
                            <Typography component="strong" sx={{ fontSize: 20, fontWeight: 800 }}>
                               {selectedClass.capacity == null
                                   ? '—'
                                   : Math.max(selectedClass.capacity - rosterCount, 0)}
                            </Typography>
                            <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                               Places disponibles
                            </Typography>
                         </Box>
                         <Box className="class-stat-card">
                            <Typography component="strong" sx={{ fontSize: 20, fontWeight: 800 }}>
                               {selectedClass.capacity ?? '—'}
                            </Typography>
                            <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                               Capacité ·{' '}
                               {selectedClass.isActive ? 'Active' : 'Inactive'}
                            </Typography>
                         </Box>
                      </Box>
                   </Box>
                   <Box className="panel-heading roster-heading">
                      <Box>
                         <Typography component="p" sx={eyebrowSx}>
                            ANNUAIRE DE CLASSE
                         </Typography>
                         <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                            Élèves{' '}
                            <Chip
                               className="class-roster-count"
                               size="small"
                               label={loadingStudents ? '…' : visibleEnrollments.length}
                               variant="outlined"
                            />
                         </Typography>
                         <Typography className="class-list-caption" sx={{ color: 'text.secondary', fontSize: 12 }}>
                            Recherchez par matricule ou triez avec les en-têtes.
                         </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                         <ViewModeToggle
                            value={studentViewMode}
                            onChange={setStudentViewMode}
                            label="Affichage des élèves"
                         />
                         {loadingStudents && (
                            <LoadingState message="Chargement de la classe…" />
                         )}
                      </Box>
                   </Box>
                  <MatriculeFilter
                     id="class-roster-matricule"
                     value={matriculeFilter}
                     onChange={setMatriculeFilter}
                     count={visibleEnrollments.length}
                     total={enrollments.length}
                  />
                  {studentViewMode === 'grid' ? (
                     <div className="student-grid">
                        {classEnrollmentsPagination.pageItems.map((item) => (
                           <Box className="student-card" key={item._id}>
                              <Box className="student-card-head">
                                 <Box className="student-card-avatar">
                                    {item.student?.firstName?.[0]}
                                    {item.student?.lastName?.[0]}
                                 </Box>
                                 <Box sx={{ minWidth: 0 }}>
                                    <Typography noWrap sx={{ fontSize: 14, fontWeight: 800 }}>
                                       {item.student
                                          ? `${item.student.firstName} ${item.student.lastName}`
                                          : 'Élève indisponible'}
                                    </Typography>
                                    <Typography noWrap sx={{ color: 'text.secondary', fontSize: 12 }}>
                                       {item.student?.matricule || '—'}
                                    </Typography>
                                 </Box>
                              </Box>
                              <Box className="student-card-meta">
                                 <span>{item.student?.email || item.student?.phone || '—'}</span>
                                 <span>{item.academicYear?.label || '—'}</span>
                              </Box>
                           </Box>
                        ))}
                        {!loadingStudents && !visibleEnrollments.length && (
                           <Box className="class-empty-state student-grid-empty">
                              <Box className="class-empty-icon">
                                 <Search size={24} strokeWidth={1.5} />
                              </Box>
                              <Typography component="h3" sx={{ fontSize: 16, fontWeight: 800 }}>
                                 Aucun élève trouvé
                              </Typography>
                              <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                                 {enrollments.length
                                    ? 'Aucun élève ne correspond à ce matricule.'
                                    : 'Aucun élève n’est associé à cette classe.'}
                              </Typography>
                           </Box>
                        )}
                     </div>
                  ) : (
                     <div className="table-wrap class-roster-table">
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
                           </tr>
                        </thead>
                        <tbody>
                           {classEnrollmentsPagination.pageItems.map((item) => (
                              <tr key={item._id}>
                                 <td data-label="Matricule">{item.student?.matricule || '—'}</td>
                                 <td data-label="Élève">
                                    {item.student
                                       ? `${item.student.firstName} ${item.student.lastName}`
                                       : 'Élève indisponible'}
                                 </td>
                                 <td data-label="Contact">
                                    {item.student?.email ||
                                       item.student?.phone ||
                                       '—'}
                                 </td>
                                 <td data-label="Année">{item.academicYear?.label || '—'}</td>
                              </tr>
                           ))}
                           {!loadingStudents && !visibleEnrollments.length && (
                              <tr>
                                 <td colSpan="4" className="empty-cell">
                                    {enrollments.length
                                       ? 'Aucun élève ne correspond à ce matricule.'
                                       : 'Aucun élève n’est associé à cette classe.'}
                                 </td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                     </div>
                  )}
                  <Pagination pagination={classEnrollmentsPagination} label="élèves" />
               </>
            )}
            {!classes.length && !loadingClasses && (
               <Box className="class-empty-state">
                  <Box className="class-empty-icon">
                     <School size={24} strokeWidth={1.5} />
                  </Box>
                  <Typography component="h3" sx={{ fontSize: 16, fontWeight: 800 }}>
                     Aucune classe à afficher
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                     Les classes disponibles apparaîtront ici après leur
                     création.
                  </Typography>
               </Box>
            )}
         </Box>
         <StudentImportDialog
            open={importOpen}
            onClose={() => setImportOpen(false)}
            token={token}
            years={academicYearOptions}
            programs={programOptions}
            classes={classes}
            onImported={(result) => {
               setNotice(
                  `Import terminé : ${result.created} créé(s), ${result.updated} mis à jour, ${result.failed} échec(s).`
               );
               setReloadKey((current) => current + 1);
            }}
         />
      </>
   );
}

export { ClassRosterPanel };
