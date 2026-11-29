import { useEffect, useState } from 'react';
import {
   Alert,
   Avatar,
   Box,
   Button,
   Checkbox,
   InputAdornment,
   LinearProgress,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { FileDown, FileText, ListChecks, Search } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { exportBulletinsZip } from '../utils/bulletinExport.js';
import {
   TABLE_CARD_OPTIONS,
   ViewModeToggle,
} from '../../../shared/components/ui/ViewModeToggle.jsx';
import {
   RecordCardGrid,
   ResponsiveTableView,
} from '../../../shared/components/ui/ResponsiveTableView.jsx';
import { useResponsiveTableViewMode } from '../../../shared/utils/viewMode.js';
import { BulletinDocument } from './BulletinDocument.jsx';

function BulletinPanel({ token }) {
   const [studentRecords, setStudentRecords] = useState([]);
   const [selectedYearId, setSelectedYearId] = useState('');
   const [selectedClassId, setSelectedClassId] = useState('');
   const [selectedId, setSelectedId] = useState('');
   const [matriculeSearch, setMatriculeSearch] = useState('');
   const [result, setResult] = useState(null);
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);
   const [viewMode, setViewMode] = useResponsiveTableViewMode();
   const [selectedIds, setSelectedIds] = useState([]);
   const [previewOpen, setPreviewOpen] = useState(false);
   const [exportProgress, setExportProgress] = useState(null);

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
   const selectedRecords = classStudentRecords.filter((record) =>
      selectedIds.includes(record._id)
   );
   const exportBusy = Boolean(exportProgress);

   const loadResult = async (recordId) => {
      setPreviewOpen(true);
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
         setPreviewOpen(false);
      } finally {
         setBusy(false);
      }
   };

   const closePreview = () => {
      setPreviewOpen(false);
      setResult(null);
      setSelectedId('');
   };

   const chooseYear = (yearId) => {
      setSelectedYearId(yearId);
      setSelectedClassId('');
      setSelectedId('');
      setResult(null);
      setSelectedIds([]);
      setPreviewOpen(false);
      setExportProgress(null);
   };

   const chooseClass = (classId) => {
      setSelectedClassId(classId);
      setSelectedId('');
      setResult(null);
      setSelectedIds([]);
      setPreviewOpen(false);
      setExportProgress(null);
   };

   const print = () => {
      const cleanup = () => document.body.classList.remove('print-bulletin');
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };

   const allSelected =
      classStudentRecords.length > 0 &&
      classStudentRecords.every((record) => selectedIds.includes(record._id));

   const toggleSelected = (recordId) =>
      setSelectedIds((current) =>
         current.includes(recordId)
            ? current.filter((id) => id !== recordId)
            : [...current, recordId]
      );

   const toggleAll = () =>
      setSelectedIds(
         allSelected ? [] : classStudentRecords.map((record) => record._id)
      );

   const exportBulletins = async (records) => {
      if (!records.length || exportBusy) return;
      setExportProgress({
         phase: 'render',
         current: 0,
         total: records.length,
      });
      setError('');
      try {
         const results = await Promise.all(
            records.map((record) =>
               apiRequest(`/results/students/${record._id}`, { token })
            )
         );
         const yearLabel =
            academicYears.find((year) => year._id === selectedYearId)?.label ||
            'toutes-annees';
         const classLabel =
            availableClasses.find((item) => item._id === selectedClassId)?.name ||
            'toutes-classes';
         await exportBulletinsZip({
            results,
            label: `${yearLabel} ${classLabel} ${matriculeSearch.trim() || 'tous'}`,
            onProgress: setExportProgress,
         });
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setExportProgress(null);
      }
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
                  disabled={exportBusy}
                  label="Matricule de l’élève"
                  value={matriculeSearch}
                  onChange={(event) => {
                     setMatriculeSearch(event.target.value);
                     setSelectedId('');
                     setResult(null);
                     setSelectedIds([]);
                     setPreviewOpen(false);
                      setExportProgress(null);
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
                  disabled={exportBusy}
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
                  disabled={exportBusy}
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
                   <Box className="roster-bulk-actions">
                      <Button
                         size="small"
                         variant="outlined"
                         startIcon={<ListChecks size={16} />}
                         onClick={toggleAll}
                         disabled={!classStudentRecords.length || exportBusy}>
                         {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
                      </Button>
                      <Button
                         size="small"
                         variant="outlined"
                         startIcon={<FileDown size={16} />}
                         onClick={() => exportBulletins(selectedRecords)}
                         disabled={!selectedRecords.length || exportBusy}>
                         {exportBusy && exportProgress?.phase === 'render'
                            ? `Préparation ${exportProgress.current}/${exportProgress.total}…`
                            : `Exporter la sélection (${selectedRecords.length})`}
                      </Button>
                      <Button
                         size="small"
                         variant="contained"
                         startIcon={<FileDown size={16} />}
                         onClick={() => exportBulletins(classStudentRecords)}
                         disabled={!classStudentRecords.length || exportBusy}>
                         {exportBusy && exportProgress?.phase === 'zip'
                            ? `ZIP ${exportProgress.percent || 0} %…`
                            : `Tout exporter (${classStudentRecords.length})`}
                      </Button>
                      <ViewModeToggle
                         value={viewMode}
                         onChange={setViewMode}
                         label="Mode d’affichage des bulletins"
                         options={TABLE_CARD_OPTIONS}
                      />
                      {exportBusy && (
                         <Box sx={{ width: '100%', minWidth: 180 }}>
                            <LinearProgress
                               variant={
                                  exportProgress?.phase === 'zip'
                                     ? 'determinate'
                                     : 'indeterminate'
                               }
                               value={exportProgress?.percent || 0}
                            />
                         </Box>
                      )}
                   </Box>
               </Box>
               <ResponsiveTableView
                  viewMode={viewMode}
                  cards={
                     <RecordCardGrid
                        items={bulletinStudentRecordsPagination.pageItems}
                        getKey={(record) => record._id}
                        renderCard={(record) => (
                           <>
                              <div className="record-card-head">
                                 <Checkbox
                                    className="record-card-check"
                                    size="small"
                                    disabled={exportBusy}
                                    checked={selectedIds.includes(record._id)}
                                    onChange={() => toggleSelected(record._id)}
                                    inputProps={{ 'aria-label': `Sélectionner le bulletin de ${record.student?.firstName || ''} ${record.student?.lastName || ''}` }}
                                 />
                                 <Avatar className="record-card-avatar">
                                    {(record.student?.firstName || '?').charAt(0)}
                                    {(record.student?.lastName || '').charAt(0)}
                                 </Avatar>
                                 <div className="record-card-heading">
                                    <span className="record-card-title">
                                       {record.student?.firstName}{' '}
                                       {record.student?.lastName}
                                    </span>
                                    <span className="record-card-subtitle">
                                       {record.student?.matricule || '—'}
                                    </span>
                                 </div>
                              </div>
                              <dl className="record-card-rows">
                                 <div className="record-card-row">
                                    <dt>Année</dt>
                                    <dd>{record.academicYear?.label || '—'}</dd>
                                 </div>
                                 <div className="record-card-row">
                                    <dt>Classe</dt>
                                    <dd>
                                       {record.class?.name || '—'}
                                       {record.class?.level
                                          ? ` · ${record.class.level}`
                                          : ''}
                                    </dd>
                                 </div>
                                 <div className="record-card-row">
                                    <dt>Programme</dt>
                                    <dd>{record.program?.name || '—'}</dd>
                                 </div>
                              </dl>
                              <div className="record-card-actions">
                                 <Button
                                    className="bulletin-view-button"
                                    variant={
                                       selectedId === record._id
                                          ? 'contained'
                                          : 'outlined'
                                    }
                                    size="small"
                                    disabled={busy || exportBusy}
                                    onClick={() => loadResult(record._id)}>
                                    {busy && selectedId === record._id
                                       ? 'Calcul…'
                                       : selectedId === record._id
                                         ? 'Aperçu ouvert'
                                         : 'Aperçu du bulletin'}
                                 </Button>
                              </div>
                           </>
                        )}
                     />
                  }>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th className="select-cell">
                              <Checkbox
                                 size="small"
                                 disabled={exportBusy}
                                 checked={allSelected}
                                 onChange={toggleAll}
                                 inputProps={{ 'aria-label': 'Tout sélectionner' }}
                              />
                           </th>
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
                              <td className="select-cell">
                                 <Checkbox
                                    size="small"
                                    disabled={exportBusy}
                                    checked={selectedIds.includes(record._id)}
                                    onChange={() => toggleSelected(record._id)}
                                    inputProps={{ 'aria-label': `Sélectionner le bulletin de ${record.student?.firstName || ''} ${record.student?.lastName || ''}` }}
                                 />
                              </td>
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
                                    disabled={busy || exportBusy}
                                    onClick={() => loadResult(record._id)}>
                                    {busy && selectedId === record._id
                                       ? 'Calcul…'
                                       : selectedId === record._id
                                         ? 'Aperçu ouvert'
                                         : 'Aperçu du bulletin'}
                                 </Button>
                              </td>
                           </tr>
                        ))}
                        {!classStudentRecords.length && (
                           <tr>
                              <td colSpan="7" className="empty-cell">
                                 Aucun élève ne correspond à cette recherche.
                                 Vérifiez le matricule ou élargissez les
                                 filtres.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               </ResponsiveTableView>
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
         {previewOpen && (
            <ModalDialog
               eyebrow="APERÇU DU BULLETIN"
               title={
                  result?.student
                     ? `${result.student.firstName} ${result.student.lastName}`
                     : 'Bulletin individuel'
               }
               onClose={closePreview}
               expandable
               maxWidth="xl">
               {result ? (
                  <BulletinDocument result={result} showActions onPrint={print} />
               ) : (
                  <LoadingState message="Calcul du bulletin individuel…" />
               )}
            </ModalDialog>
         )}
      </Box>
   );
}

export { BulletinPanel };
