import { useEffect, useMemo, useState } from 'react';
import {
   Alert,
   Avatar,
   Box,
   Button,
   Checkbox,
   InputAdornment,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { FileText, ListChecks, Printer, Search } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import {
   TABLE_CARD_OPTIONS,
   ViewModeToggle,
} from '../../../shared/components/ui/ViewModeToggle.jsx';
import {
   RecordCardGrid,
   ResponsiveTableView,
} from '../../../shared/components/ui/ResponsiveTableView.jsx';
import { useResponsiveTableViewMode } from '../../../shared/utils/viewMode.js';
import {
   ATTESTATION_TYPES,
   AttestationDocument,
   formatFrenchDate,
} from './AttestationDocument.jsx';

function AttestationPanel({ token }) {
   const [records, setRecords] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState('');
   const [search, setSearch] = useState('');
   const [selectedId, setSelectedId] = useState('');
   const [type, setType] = useState('inscription');
   const [viewMode, setViewMode] = useResponsiveTableViewMode();
   const [issueDate, setIssueDate] = useState(formatFrenchDate(new Date()));
   const [fees, setFees] = useState('3.200.000');
   const [parents, setParents] = useState('');
   const [pv, setPv] = useState('');
   const [selectedIds, setSelectedIds] = useState([]);
   const [bulkRecords, setBulkRecords] = useState([]);

   useEffect(() => {
      let active = true;
      apiRequest('/students/roster', { token })
         .then((data) => {
            if (!active) return;
            setRecords(data);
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

   const filteredRecords = useMemo(() => {
      const needle = search.trim().toLocaleLowerCase('fr');
      if (!needle) return records;
      return records.filter((record) =>
         `${record.student?.matricule || ''} ${record.student?.ina || ''} ${record.student?.firstName || ''} ${record.student?.lastName || ''} ${record.class?.name || ''}`
            .toLocaleLowerCase('fr')
            .includes(needle)
      );
   }, [records, search]);

   const selected =
      filteredRecords.find((record) => record._id === selectedId) ||
      filteredRecords[0] ||
      null;

   const studentRecords = useMemo(() => {
      if (!selected?.student?._id) return [];
      return records
         .filter(
            (record) => record.student?._id === selected.student._id
         )
         .sort((first, second) =>
            String(second.academicYear?.label || '').localeCompare(
               String(first.academicYear?.label || ''),
               'fr',
               { numeric: true }
            )
         );
   }, [records, selected]);

   const changeType = (nextType) => {
      setType(nextType);
      const preset = ATTESTATION_TYPES.find((item) => item.id === nextType);
      if (preset?.fees) setFees(preset.fees);
   };

   const printAttestation = () => {
      const cleanup = () => document.body.classList.remove('print-bulletin');
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.print();
   };

   const allSelected =
      filteredRecords.length > 0 &&
      filteredRecords.every((record) => selectedIds.includes(record._id));

   const toggleSelected = (recordId) =>
      setSelectedIds((current) =>
         current.includes(recordId)
            ? current.filter((id) => id !== recordId)
            : [...current, recordId]
      );

   const toggleAll = () =>
      setSelectedIds(
         allSelected ? [] : filteredRecords.map((record) => record._id)
      );

   const exportSelected = () => {
      const chosen = filteredRecords.filter((record) =>
         selectedIds.includes(record._id)
      );
      if (!chosen.length) return;
      setBulkRecords(chosen);
      const cleanup = () => {
         document.body.classList.remove('print-bulletin');
         setBulkRecords([]);
      };
      document.body.classList.add('print-bulletin');
      window.addEventListener('afterprint', cleanup, { once: true });
      window.setTimeout(() => window.print(), 80);
   };


   return (
      <Box component="section" className="bulletin-workspace attestation-workspace">
         <Box
            component="header"
            className="bulletin-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box>
               <Typography
                  className="eyebrow"
                  sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '.12em' }}>
                  DOCUMENTS SCOLAIRES
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Attestations
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14, mt: 0.5 }}>
                  Documents pré-remplis à partir des dossiers scolaires actifs,
                  imprimables au format A4.
               </Typography>
            </Box>
            <Avatar
               variant="rounded"
               sx={{ width: 54, height: 54, bgcolor: '#d6eee7', color: '#15574f', flexShrink: 0 }}>
               <FileText size={24} strokeWidth={1.7} />
            </Avatar>
         </Box>
         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         <Box component="section" className="panel bulletin-finder attestation-finder">
            <Box className="bulletin-finder-heading">
               <Typography
                  className="eyebrow"
                  sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '.12em' }}>
                  DOCUMENT À GÉNÉRER
               </Typography>
               <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                  Choisir le modèle et l’élève
               </Typography>
            </Box>
            <Box className="bulletin-select-grid">
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Attestation"
                  value={type}
                  onChange={(event) => changeType(event.target.value)}>
                  {ATTESTATION_TYPES.map((item) => (
                     <MenuItem key={item.id} value={item.id}>
                        {item.label}
                     </MenuItem>
                  ))}
               </TextField>
               <TextField
                  size="small"
                  fullWidth
                  label="Rechercher un élève"
                  placeholder="Nom, INA, matricule ou classe"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  InputProps={{
                     startAdornment: (
                        <InputAdornment position="start">
                           <Search size={16} />
                        </InputAdornment>
                     ),
                  }}
               />
               <TextField
                  size="small"
                  fullWidth
                  label="Date d’émission"
                  value={issueDate}
                  onChange={(event) => setIssueDate(event.target.value)}
                  helperText="Format JJ/MM/AAAA"
               />
               {(type === 'inscription' || type === 'reinscription') && (
                  <TextField
                     size="small"
                     fullWidth
                     label="Frais de scolarité (GNF)"
                     value={fees}
                     onChange={(event) => setFees(event.target.value)}
                  />
               )}
               {type === 'finCycle' && (
                  <>
                     <TextField
                        size="small"
                        fullWidth
                        label="Fils/fille de"
                        value={parents}
                        onChange={(event) => setParents(event.target.value)}
                     />
                     <TextField
                        size="small"
                        fullWidth
                        label="Numéro PV"
                        value={pv}
                        onChange={(event) => setPv(event.target.value)}
                     />
                  </>
               )}
            </Box>
         </Box>

         {loading ? (
            <LoadingState message="Chargement des dossiers scolaires…" variant="table" rows={5} />
         ) : !filteredRecords.length ? (
            <Alert severity="info">
               Aucun dossier scolaire actif ne correspond à cette recherche.
            </Alert>
         ) : (
            <>
               <Box component="section" className="panel bulletin-roster-panel">
                  <Box className="panel-heading bulletin-roster-heading">
                     <Box>
                        <Typography
                           className="eyebrow"
                           sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '.12em' }}>
                           ÉLÈVES
                        </Typography>
                        <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                           {filteredRecords.length} dossier
                           {filteredRecords.length === 1 ? '' : 's'} actif
                           {filteredRecords.length === 1 ? '' : 's'}
                        </Typography>
                     </Box>
                     <Box className="roster-bulk-actions">
                        <Button
                           size="small"
                           variant="outlined"
                           startIcon={<ListChecks size={16} />}
                           onClick={toggleAll}
                           disabled={!filteredRecords.length}>
                           {allSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
                        </Button>
                        <Button
                           size="small"
                           variant="contained"
                           startIcon={<FileText size={16} />}
                           onClick={exportSelected}
                           disabled={!selectedIds.length}>
                           {`Exporter (${selectedIds.length})`}
                        </Button>
                        <ViewModeToggle
                           value={viewMode}
                           onChange={setViewMode}
                           label="Mode d’affichage des élèves"
                           options={TABLE_CARD_OPTIONS}
                        />
                        <Button
                           variant="contained"
                           startIcon={<Printer size={17} />}
                           onClick={printAttestation}
                           disabled={!selected}
                           className="print-button">
                           Imprimer l’attestation
                        </Button>
                     </Box>
                  </Box>
                  <ResponsiveTableView
                     viewMode={viewMode}
                     cards={
                        <RecordCardGrid
                           items={filteredRecords}
                           getKey={(record) => record._id}
                           renderCard={(record) => (
                              <>
                                 <div className="record-card-head">
                                    <Checkbox
                                       className="record-card-check"
                                       size="small"
                                       checked={selectedIds.includes(record._id)}
                                       onChange={() => toggleSelected(record._id)}
                                       inputProps={{ 'aria-label': `Sélectionner ${record.student?.firstName || ''} ${record.student?.lastName || ''}` }}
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
                                          INA {record.student?.ina || '—'}
                                       </span>
                                    </div>
                                 </div>
                                 <dl className="record-card-rows">
                                    <div className="record-card-row">
                                       <dt>Matricule</dt>
                                       <dd>{record.student?.matricule || '—'}</dd>
                                    </div>
                                    <div className="record-card-row">
                                       <dt>Classe</dt>
                                       <dd>
                                          {record.class?.level ||
                                             record.class?.name ||
                                             '—'}
                                       </dd>
                                    </div>
                                    <div className="record-card-row">
                                       <dt>Filière</dt>
                                       <dd>{record.program?.name || '—'}</dd>
                                    </div>
                                    <div className="record-card-row">
                                       <dt>Année</dt>
                                       <dd>{record.academicYear?.label || '—'}</dd>
                                    </div>
                                 </dl>
                                 <div className="record-card-actions">
                                    <Button
                                       size="small"
                                       variant={
                                          selected?._id === record._id
                                             ? 'contained'
                                             : 'outlined'
                                       }
                                       onClick={() => setSelectedId(record._id)}>
                                       {selected?._id === record._id
                                          ? 'Sélectionné'
                                          : 'Sélectionner'}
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
                                    checked={allSelected}
                                    onChange={toggleAll}
                                    inputProps={{ 'aria-label': 'Tout sélectionner' }}
                                 />
                              </th>
                              <th>Élève</th>
                              <th>INA</th>
                              <th>Matricule</th>
                              <th>Classe</th>
                              <th>Filière</th>
                              <th>Année</th>
                           </tr>
                        </thead>
                        <tbody>
                           {filteredRecords.map((record) => (
                              <tr
                                 key={record._id}
                                 className={
                                    selected?._id === record._id
                                       ? 'attestation-row-selected'
                                       : ''
                                 }>
                                 <td className="select-cell">
                                    <Checkbox
                                       size="small"
                                       checked={selectedIds.includes(record._id)}
                                       onChange={() => toggleSelected(record._id)}
                                       inputProps={{ 'aria-label': `Sélectionner ${record.student?.firstName || ''} ${record.student?.lastName || ''}` }}
                                    />
                                 </td>
                                 <td>
                                    <Button
                                       size="small"
                                       onClick={() => setSelectedId(record._id)}>
                                       {record.student?.firstName}{' '}
                                       {record.student?.lastName}
                                    </Button>
                                 </td>
                                 <td>{record.student?.ina || '—'}</td>
                                 <td>{record.student?.matricule || '—'}</td>
                                 <td>{record.class?.level || record.class?.name || '—'}</td>
                                 <td>{record.program?.name || '—'}</td>
                                 <td>{record.academicYear?.label || '—'}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
                  </ResponsiveTableView>
               </Box>

               {selected && !bulkRecords.length && (
                  <AttestationDocument
                     record={selected}
                     type={type}
                     issueDate={issueDate}
                     fees={fees}
                     parents={parents}
                     pv={pv}
                     studentRecords={studentRecords}
                  />
               )}

               {bulkRecords.length > 0 && (
                  <div className="bulk-print-stack" aria-hidden="true">
                     {bulkRecords.map((record) => (
                        <AttestationDocument
                           key={record._id}
                           record={record}
                           type={type}
                           issueDate={issueDate}
                           fees={fees}
                           parents={parents}
                           pv={pv}
                           studentRecords={records.filter(
                              (item) => item.student?._id === record.student?._id
                           )}
                        />
                     ))}
                  </div>
               )}
            </>
         )}
      </Box>
   );
}

export { AttestationPanel };
