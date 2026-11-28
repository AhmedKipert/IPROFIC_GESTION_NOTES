import { useEffect, useMemo, useState } from 'react';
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
import { UniversityLogo } from '../../../shared/components/ui/UniversityLogo.jsx';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';

const ATTESTATION_TYPES = [
   { id: 'inscription', label: 'Attestation d’inscription', fees: '3.200.000' },
   { id: 'reinscription', label: 'Attestation de réinscription', fees: '3.600.000' },
   { id: 'scolarite', label: 'Attestation de scolarité' },
   { id: 'finCycle', label: 'Attestation de fin de cycle' },
];

const pad = (value) => String(value).padStart(2, '0');

const formatFrenchDate = (value) => {
   if (!value) return '……/……/…………';
   const date = value instanceof Date ? value : new Date(value);
   if (Number.isNaN(date.getTime())) return '……/……/…………';
   return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
};

const studentWords = (gender) => {
   const male = gender === 'M';
   return {
      born: male ? 'Né' : 'Née',
      student: male ? 'étudiant' : 'étudiante',
      enrolled: male ? 'inscrit' : 'inscrite',
      reenrolled: male ? 'réinscrit' : 'réinscrite',
   };
};

function AttestationPanel({ token }) {
   const [records, setRecords] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState('');
   const [search, setSearch] = useState('');
   const [selectedId, setSelectedId] = useState('');
   const [type, setType] = useState('inscription');
   const [issueDate, setIssueDate] = useState(formatFrenchDate(new Date()));
   const [fees, setFees] = useState('3.200.000');
   const [parents, setParents] = useState('');
   const [pv, setPv] = useState('');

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

   const words = studentWords(selected?.student?.gender);
   const fullName = selected
      ? `${selected.student?.firstName || ''} ${selected.student?.lastName || ''}`.trim().toUpperCase()
      : '';
   const program = selected?.program?.name || 'FILIERE';
   const year = selected?.academicYear?.label || 'ANNEE ACADEMIQUE';
   const level = selected?.class?.level || 'CLASSE';
   const ina = selected?.student?.ina || '…………………………';
   const matricule = selected?.student?.matricule || '……………………';

   const renderBody = () => {
      if (!selected) return null;

      if (type === 'inscription' || type === 'reinscription') {
         const isReinscription = type === 'reinscription';
         return (
            <>
               <p className="attestation-intro">
                  Je soussigné, <strong>SOUMAH Amadou</strong>, Coordinateur et
                  Gestionnaire Financier de l’École de Santé IPROFIC NELSON
                  MANDELA, atteste que
               </p>
               <p className="attestation-name">{fullName}</p>
               <p>
                  {words.born} le :{' '}
                  {formatFrenchDate(selected.student?.dateOfBirth)} à{' '}
                  {selected.student?.placeOfBirth || '……………………'} (Guinée)
               </p>
               <p>
                  Est {isReinscription ? words.reenrolled : words.enrolled} en
                  classe de : <strong>{level}</strong>
               </p>
               <p>Filière : {program}</p>
               <p>Identifiant nationale de l’Apprenant (INA) : {ina}</p>
               <p>Matricule interne : {matricule}</p>
               <p>
                  Depuis le{' '}
                  {formatFrenchDate(selected.administrativeInfo?.registrationDate)}{' '}
                  pour l’année académique {year}
               </p>
               <p>La formation dispensée est d’une durée de 3 ans.</p>
               <p>Frais de Scolarité : {fees} GNF l’année</p>
            </>
         );
      }

      if (type === 'scolarite') {
         return (
            <>
               <p className="attestation-intro">
                  Je soussigné, <strong>SOUMAH Amadou</strong>, Coordinateur /
                  Gestionnaire Financier de l’École de Santé IPROFIC NELSON
                  MANDELA, atteste que
               </p>
               <p className="attestation-name">{fullName}</p>
               <p>
                  {words.born} le :{' '}
                  {formatFrenchDate(selected.student?.dateOfBirth)} à{' '}
                  {selected.student?.placeOfBirth || '……………………'} (Guinée)
               </p>
               <p>
                  A régulièrement suivi sa formation avec assiduité et
                  satisfaction au sein de notre établissement.
               </p>
               {studentRecords.length ? (
                  studentRecords.map((record) => (
                     <p key={record._id}>
                        La {record.class?.level || level} au titre de l’année
                        académique {record.academicYear?.label || year}
                     </p>
                  ))
               ) : (
                  <p>La {level} au titre de l’année académique {year}</p>
               )}
               <p>Filière : {program}</p>
               <p>
                  Au cours de son parcours, {words.student} a également accompli
                  trois (3) mois de stages cliniques au sein d’une structure
                  sanitaire partenaire.
               </p>
               <p>Identifiant nationale de l’Apprenant (INA) : {ina}</p>
               <p>Matricule interne : {matricule}</p>
            </>
         );
      }

      return (
         <>
            <p className="attestation-intro">LE CONSEIL DE L’INSTITUT</p>
            <p>
               DÉCERNE LA PRÉSENTE ATTESTATION DE FIN DE CYCLE À L’ÉLÈVE :
            </p>
            <p className="attestation-name">{fullName}</p>
            <p>
               {words.born} le :{' '}
               {formatFrenchDate(selected.student?.dateOfBirth)} à{' '}
               {selected.student?.placeOfBirth || '……………………'}
            </p>
            <p>Fils/fille de : {parents || '……………………………………..'}</p>
            <p>Filière : {program.toUpperCase()}</p>
            <p>Session : {year}</p>
            <p>
               INA : {ina} — PV : {pv || '………………………………………………'}
            </p>
            <p>
               Pour avoir validé avec succès les épreuves d’examen de fin de
               cycle {program}.
            </p>
         </>
      );
   };

   const renderSignatures = () => {
      if (type === 'finCycle') {
         return (
            <div className="attestation-signatures attestation-signatures-triple">
               <span>Le Coordinateur</span>
               <span>Le Chef de Filière</span>
               <span>Le Directeur des Etudes</span>
               <strong>M. Amadou SOUMAH</strong>
               <strong>Dr Papus DELAMOU</strong>
               <strong>Le Directeur des Etudes</strong>
            </div>
         );
      }
      return (
         <div className="attestation-signatures">
            <span>Le Coordinateur / Gestionnaire Financier</span>
            <strong>Amadou SOUMAH</strong>
         </div>
      );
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
                     <Button
                        variant="contained"
                        startIcon={<Printer size={17} />}
                        onClick={printAttestation}
                        disabled={!selected}
                        className="print-button">
                        Imprimer l’attestation
                     </Button>
                  </Box>
                  <div className="table-wrap">
                     <table>
                        <thead>
                           <tr>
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
               </Box>

               {selected && (
                  <div className="panel result-panel print-document attestation-print-document">
                     <div className="attestation-header">
                        <UniversityLogo className="print-logo" />
                        <div>
                           <p>REPUBLIQUE DE GUINEE</p>
                           <p>TRAVAIL - JUSTICE - SOLIDARITE</p>
                           <p>MINISTERE DE L'ENSEIGNEMENT TECHNIQUE, DE LA FORMATION PROFESSIONNELLE ET DE L'EMPLOI</p>
                           <h3>IPROFIC NELSON MANDELA</h3>
                           <p>École de Santé</p>
                        </div>
                     </div>
                     <p className="attestation-contact-top">
                        TEL : +224 624 39 81 28 / 621 52 05 19 / 624 63 80 99 —
                        Mail : iproficmadela@gmail.com
                     </p>
                     <h4 className="attestation-title">
                        {ATTESTATION_TYPES.find((item) => item.id === type)?.label}
                     </h4>
                     <div className="attestation-body">{renderBody()}</div>
                     <p className="attestation-closing">
                        En foi de quoi, la présente attestation est délivrée pour
                        servir et valoir ce que de droit.
                     </p>
                     <p className="attestation-date">Conakry, le {issueDate}</p>
                     {renderSignatures()}
                     <p className="attestation-footer">
                        Tel : +224 624 398 128 / 622 197 689 / 622 228 874 — Fb :
                        iprofic — Mail : iproficmadela@gmail.com — Adresse : Sis à
                        Matoto / Conakry
                     </p>
                  </div>
               )}
            </>
         )}
      </Box>
   );
}

export { AttestationPanel };
