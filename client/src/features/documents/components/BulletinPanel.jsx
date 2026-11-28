import { useEffect, useState } from 'react';
import {
   Alert,
   Avatar,
   Box,
   Button,
   InputAdornment,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { FileText, Printer, Search } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { gradeStatusLabels } from '../../../shared/constants/labels.js';
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { formatEvaluationPeriod } from '../../../shared/utils/format.js';
import { formatScaledResult } from '../../../shared/utils/results.js';
import {
   getAppreciation,
   getResultScore,
} from '../../../shared/utils/results.js';

function BulletinPanel({ token }) {
   const [studentRecords, setStudentRecords] = useState([]);
   const [selectedYearId, setSelectedYearId] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [selectedId, setSelectedId] = useState('');
   const [matriculeSearch, setMatriculeSearch] = useState('');
   const [result, setResult] = useState(null);
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);

   useEffect(() => {
      let active = true;
      apiRequest('/students/roster', { token })
         .then((data) => {
            if (active) setStudentRecords(data);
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
         studentRecords
            .filter((record) => record.academicYear?._id)
            .map((record) => [
               record.academicYear._id,
               record.academicYear,
            ])
      ).values(),
   ].sort((first, second) =>
      second.label.localeCompare(first.label, 'fr', { numeric: true })
   );
   const availableClasses = [
      ...new Map(
         studentRecords
            .filter(
               (record) =>
                  (!selectedYearId ||
                     record.academicYear?._id === selectedYearId) &&
                  record.class?._id
            )
            .map((record) => [record.class._id, record.class])
      ).values(),
   ].sort((first, second) =>
      first.name.localeCompare(second.name, 'fr', { numeric: true })
   );
   const classStudentRecords = studentRecords
      .filter(
         (record) =>
            (!selectedYearId ||
               record.academicYear?._id === selectedYearId) &&
            (!selectedClassId || record.class?._id === selectedClassId)
      )
      .filter(
         (record) =>
            !matriculeSearch.trim() ||
            record.student?.matricule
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

   const loadResult = async (recordId) => {
      setSelectedId(recordId);
      setResult(null);
      setError('');
      if (!recordId) return;
      setBusy(true);
      try {
         setResult(
            await apiRequest(`/results/students/${recordId}`, { token })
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

   const bulletinStudentRecordsPagination = usePagination(classStudentRecords, {
      pageSize: 20,
      resetKey: `${selectedYearId}|${selectedClassId}|${matriculeSearch}`,
   });

   return (
      <Box component="section" className="bulletin-workspace">
         <Box
            component="header"
            className="bulletin-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box>
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  DOCUMENTS SCOLAIRES
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Rechercher un bulletin
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
                  Entrez le matricule de l’élève. Vous pouvez préciser l’année
                  et la classe s’il possède plusieurs dossiers.
               </Typography>
            </Box>
            <Avatar variant="rounded" sx={{ width: 54, height: 54, bgcolor: '#d6eee7', color: '#15574f', flexShrink: 0 }}>
               <FileText size={24} strokeWidth={1.7} />
            </Avatar>
         </Box>
         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         <Box component="section" className="panel bulletin-finder">
            <Box className="bulletin-finder-heading">
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  RECHERCHE DIRECTE
               </Typography>
               <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                  Identifier l’élève
               </Typography>
            </Box>
            <Box className="bulletin-select-grid">
               <TextField
                  className="bulletin-matricule-search"
                  size="small"
                  fullWidth
                  label="Matricule de l’élève"
                  value={matriculeSearch}
                  onChange={(event) => {
                     setMatriculeSearch(event.target.value);
                     setSelectedId('');
                     setResult(null);
                  }}
                  placeholder="Saisir tout ou partie du matricule"
                  autoComplete="off"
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
                  value={selectedYearId}
                  onChange={(event) => chooseYear(event.target.value)}>
                  <MenuItem value="">Toutes les années</MenuItem>
                  {academicYears.map((year) => (
                     <MenuItem key={year._id} value={year._id}>
                        {year.label}
                     </MenuItem>
                  ))}
               </TextField>
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Classe"
                  value={selectedClassId}
                  onChange={(event) => chooseClass(event.target.value)}>
                  <MenuItem value="">Toutes les classes</MenuItem>
                  {availableClasses.map((schoolClass) => (
                     <MenuItem key={schoolClass._id} value={schoolClass._id}>
                        {schoolClass.name} · {schoolClass.level}
                     </MenuItem>
                  ))}
               </TextField>
            </Box>
         </Box>
         {showStudentList ? (
            <Box component="section" className="panel bulletin-roster-panel">
               <Box className="panel-heading bulletin-roster-heading">
                  <Box>
                     <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                        DOSSIERS SCOLAIRES ACTIFS
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                        {classStudentRecords.length} résultat
                        {classStudentRecords.length === 1 ? '' : 's'}
                     </Typography>
                     <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                        Choisissez le dossier correspondant pour afficher le
                        bulletin individuel.
                     </Typography>
                  </Box>
               </Box>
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
                        {bulletinStudentRecordsPagination.pageItems.map((record) => (
                           <tr key={record._id}>
                              <td>{record.student?.matricule || '—'}</td>
                              <td>
                                 {record.student?.firstName}{' '}
                                 {record.student?.lastName}
                              </td>
                              <td>{record.academicYear?.label || '—'}</td>
                              <td>
                                 {record.class?.name || '—'}
                                 {record.class?.level
                                    ? ` · ${record.class.level}`
                                    : ''}
                              </td>
                              <td>{record.program?.name || '—'}</td>
                              <td>
                                 <Button
                                    className="bulletin-view-button"
                                    variant={
                                       selectedId === record._id
                                          ? 'contained'
                                          : 'outlined'
                                    }
                                    size="small"
                                    disabled={busy}
                                    onClick={() => loadResult(record._id)}>
                                    {busy && selectedId === record._id
                                       ? 'Calcul…'
                                       : selectedId === record._id
                                         ? 'Bulletin ouvert'
                                         : 'Voir le bulletin'}
                                 </Button>
                              </td>
                           </tr>
                        ))}
                        {!classStudentRecords.length && (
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
               <Pagination pagination={bulletinStudentRecordsPagination} label="bulletins" />
            </Box>
         ) : (
            <Box className="bulletin-search-hint">
               <Avatar variant="rounded" sx={{ bgcolor: '#eef5f2', color: '#15574f', width: 48, height: 48 }}>
                  <Search size={24} strokeWidth={1.5} />
               </Avatar>
               <Typography component="strong" sx={{ fontWeight: 800 }}>
                  Commencez par saisir un matricule
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                  Vous verrez les dossiers scolaires actifs de l’élève, année et
                  classe comprises.
               </Typography>
            </Box>
         )}
         {busy && (
            <LoadingState message="Calcul du bulletin individuel…" />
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
                        {result.student?.matricule} ·{' '}
                        {result.student?.ina
                           ? `INA ${result.student.ina}`
                           : 'INA non renseigné'}{' '}
                        · {result.class?.name}
                     </p>
                  </div>
                  <div className="result-actions">
                     <span
                        className={`status-pill ${result.status === 'FINAL' ? 'status-active' : 'status-pending'}`}>
                        {result.status === 'FINAL' ? 'Définitif' : 'Provisoire'}
                     </span>
                     <Button
                        className="print-button"
                        variant="contained"
                        startIcon={<Printer size={17} />}
                        onClick={print}>
                        Imprimer au format A4
                     </Button>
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
                  {Number.isFinite(getResultScore(result))
                     ? getResultScore(result).toFixed(2)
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
         )}
      </Box>
   );
}

export { BulletinPanel };
