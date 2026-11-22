import { useEffect, useState } from 'react';
import {
   Alert,
   Avatar,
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
import { ArrowLeft, ArrowRight, School, Search } from 'lucide-react';
import { MatriculeFilter } from '../../../shared/components/ui/MatriculeFilter.jsx';
import { SortableHeader } from '../../../shared/components/ui/SortableHeader.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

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
                  Retrouvez les élèves et suivez leurs dossiers, classe par
                  classe.
               </Typography>
            </Box>
            <Box className="class-page-count" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
               <Avatar
                  variant="rounded"
                  className="class-page-count-icon"
                  sx={{ width: 50, height: 50, bgcolor: '#d6eee7', color: '#15574f' }}>
                  <School size={24} strokeWidth={1.7} />
               </Avatar>
               <Box>
                  <Typography component="strong" sx={{ display: 'block', fontSize: 22, fontWeight: 800 }}>
                     {classes.length}
                  </Typography>
                  <Typography component="small" sx={{ color: 'text.secondary', fontSize: 12 }}>
                     classe{classes.length === 1 ? '' : 's'} au total
                  </Typography>
               </Box>
            </Box>
         </Box>
         {error && (
            <Alert severity="error" className="mb-4">
               {error}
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
               <div className="class-catalogue-grid">
                  {matchingClasses.map((item) => (
                     <Button
                        type="button"
                        className="class-catalogue-card"
                        key={item._id}
                        onClick={() => {
                           setSelectedClassId(item._id);
                           setMatriculeFilter('');
                        }}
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
                           <span className="class-catalogue-level">
                              {item.level || 'Niveau non défini'}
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
                  {!matchingClasses.length && (
                     <Box className="class-empty-state class-catalogue-empty">
                        <Avatar variant="rounded" sx={{ bgcolor: '#eef5f2', color: '#15574f', width: 48, height: 48 }}>
                           <Search size={24} strokeWidth={1.5} />
                        </Avatar>
                        <Typography component="h3" sx={{ fontSize: 16, fontWeight: 800 }}>
                           Aucune classe trouvée
                        </Typography>
                        <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                           Modifiez votre recherche ou choisissez un autre tri.
                        </Typography>
                     </Box>
                  )}
               </div>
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
                         <Avatar
                            variant="rounded"
                            className="class-summary-mark"
                            sx={{ width: 46, height: 46, bgcolor: '#d6eee7', color: '#15574f' }}>
                            <School size={22} strokeWidth={1.7} />
                         </Avatar>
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
                               {approvedCount}
                            </Typography>
                            <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                               Élèves approuvés
                            </Typography>
                         </Box>
                         <Box className="class-stat-card">
                            <Typography component="strong" sx={{ fontSize: 20, fontWeight: 800 }}>
                               {pendingCount}
                            </Typography>
                            <Typography component="span" sx={{ color: 'text.secondary', fontSize: 12 }}>
                               Dossiers en attente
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
                            Élèves inscrits{' '}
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
                      {loadingStudents && (
                         <LoadingState message="Chargement de la classe…" />
                      )}
                   </Box>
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
                                    <Chip
                                       size="small"
                                       variant="outlined"
                                       label={
                                          item.status === 'APPROVED'
                                             ? 'Approuvée'
                                             : item.status === 'REJECTED'
                                               ? 'Rejetée'
                                               : 'En attente'
                                       }
                                       color={
                                          item.status === 'APPROVED'
                                             ? 'success'
                                             : item.status === 'REJECTED'
                                               ? 'default'
                                               : 'warning'
                                       }
                                    />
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
               <Box className="class-empty-state">
                  <Avatar variant="rounded" sx={{ bgcolor: '#eef5f2', color: '#15574f', width: 48, height: 48 }}>
                     <School size={24} strokeWidth={1.5} />
                  </Avatar>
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
      </>
   );
}

export { ClassRosterPanel };
