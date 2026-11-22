import { useEffect, useState } from 'react';
import { Alert, Avatar, Box, Chip, MenuItem, TextField, Typography } from '@mui/material';
import { UsersRound } from 'lucide-react';
import { apiRequest } from '../../../api.js';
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
      <Box component="section" className="headcount-workspace">
         <Box
            component="header"
            className="headcount-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box>
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  SUIVI DES EFFECTIFS
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Effectif de l’établissement
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
                  Élèves ayant une inscription approuvée, répartis par programme
                  et par classe.
               </Typography>
            </Box>
            <TextField
               select
               size="small"
               label="Année scolaire"
               value={selectedYearId}
               onChange={(event) => setSelectedYearId(event.target.value)}
               disabled={loading}
               sx={{ minWidth: 220, flexShrink: 0 }}>
               <MenuItem value="">Toutes les années</MenuItem>
               {years.map((year) => (
                  <MenuItem key={year._id} value={year._id}>
                     {year.label}
                     {year.status === 'ACTIVE' ? ' · En cours' : ''}
                  </MenuItem>
               ))}
            </TextField>
         </Box>
         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         <Box className="headcount-total panel">
            <Box>
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  EFFECTIF TOTAL{' '}
                  {years.find((year) => year._id === selectedYearId)?.label
                     ? `· ${years.find((year) => year._id === selectedYearId).label}`
                     : '· TOUTES LES ANNÉES'}
               </Typography>
               <Typography component="strong" sx={{ display: 'block', fontSize: 36, fontWeight: 800, lineHeight: 1.15 }}>
                  {loading ? '…' : totalStudents}
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                  élève{totalStudents === 1 ? '' : 's'} inscrit
                  {totalStudents === 1 ? '' : 's'}
               </Typography>
            </Box>
            <Avatar variant="rounded" className="headcount-total-icon" sx={{ width: 54, height: 54, bgcolor: '#d6eee7', color: '#15574f' }}>
               <UsersRound size={24} strokeWidth={1.7} />
            </Avatar>
         </Box>
         <div className="headcount-columns">
            <Box component="section" className="panel headcount-list-panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                        RÉPARTITION
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Par programme
                     </Typography>
                  </Box>
                  <Chip className="headcount-count" size="small" label={programGroups.length} variant="outlined" />
               </Box>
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
            </Box>
            <Box component="section" className="panel headcount-list-panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                        RÉPARTITION
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Par classe
                     </Typography>
                  </Box>
                  <Chip className="headcount-count" size="small" label={classGroups.length} variant="outlined" />
               </Box>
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
            </Box>
         </div>
      </Box>
   );
}

export { EnrollmentHeadcountPanel };
