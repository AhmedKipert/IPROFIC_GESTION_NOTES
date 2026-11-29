import { useCallback, useEffect, useState } from 'react';
import {
   Alert,
   Box,
   Button,
   Chip,
   MenuItem,
   TextField,
   Typography,
} from '@mui/material';
import { CalendarDays, GraduationCap, ImagePlus, Layers3, Plus } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { formatAcademicYearStatus } from '../../../shared/utils/format.js';
import {
   TABLE_CARD_OPTIONS,
   ViewModeToggle,
} from '../../../shared/components/ui/ViewModeToggle.jsx';
import {
   RecordCardGrid,
   ResponsiveTableView,
} from '../../../shared/components/ui/ResponsiveTableView.jsx';
import { useResponsiveTableViewMode } from '../../../shared/utils/viewMode.js';
import { ConfirmDialog } from '../../../shared/components/ui/ConfirmDialog.jsx';
import { DocumentAssetsPanel } from './DocumentAssetsPanel.jsx';

function AdminSetupPanel({ token, role }) {
   const [years, setYears] = useState([]);
   const [programs, setPrograms] = useState([]);
   const [classes, setClasses] = useState([]);
   const [yearForm, setYearForm] = useState({
      label: '',
      startDate: '',
      endDate: '',
   });
   const [programForm, setProgramForm] = useState({
      name: '',
      code: '',
      description: '',
   });
   const [classForm, setClassForm] = useState({
      name: '',
      level: '',
      academicYear: '',
      program: '',
      capacity: 50,
   });
   const [activeForm, setActiveForm] = useState('');
   const [activeCatalog, setActiveCatalog] = useState(
      role === 'ADMIN' ? 'years' : 'programs'
   );
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [busy, setBusy] = useState(false);
   const [viewMode, setViewMode] = useResponsiveTableViewMode();
   const [pendingRun, setPendingRun] = useState(null);

   const refresh = useCallback(async () => {
      const [yearData, programData, classData] = await Promise.all([
         apiRequest('/academic-years', { token }),
         apiRequest('/programs', { token }),
         apiRequest('/classes', { token }),
      ]);
      setYears(yearData);
      setPrograms(programData);
      setClasses(classData);
   }, [token]);

   useEffect(() => {
      refresh().catch((requestError) => setError(requestError.message));
   }, [refresh]);

    const executeRun = async (request, success) => {
       setBusy(true);
       setError('');
       setNotice('');
       try {
          await request();
          setNotice(success);
          await refresh();
          setActiveForm('');
       } catch (requestError) {
          setError(requestError.message);
       } finally {
          setBusy(false);
       }
    };

    const STATUS_SUCCESS = /activ(é|ée)|clôturée|désactiv(é|ée)/i;

    const run = async (request, success) => {
       if (STATUS_SUCCESS.test(success)) {
          setPendingRun({ request, success });
          return;
       }
       await executeRun(request, success);
    };

    const confirmPendingRun = async () => {
       const pending = pendingRun;
       setPendingRun(null);
       if (pending) await executeRun(pending.request, pending.success);
    };


   const availablePrograms = programs.filter((program) => program.isActive);

   return (
      <Box component="section" className="studies-workspace">
         {error && !activeForm && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         {notice && (
            <Alert severity="success" className="mb-4">
               {notice}
            </Alert>
         )}
         <Box className="panel action-launcher">
            <Box>
               <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                  PARAMÉTRAGE
               </Typography>
               <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                  Gérer les référentiels scolaires
               </Typography>
            </Box>
            <Box className="launcher-actions">
               {role === 'ADMIN' && (
                  <Button
                     variant="outlined"
                     startIcon={<CalendarDays size={17} />}
                     onClick={() => {
                        setActiveCatalog('years');
                        setActiveForm('year');
                     }}>
                     Nouvelle année
                  </Button>
               )}
               <Button
                  variant="outlined"
                  startIcon={<Layers3 size={17} />}
                  onClick={() => {
                     setActiveCatalog('programs');
                     setActiveForm('program');
                  }}>
                  Nouveau programme
               </Button>
               <Button
                  variant="contained"
                  startIcon={<GraduationCap size={17} />}
                  onClick={() => {
                     setActiveCatalog('classes');
                     setActiveForm('class');
                  }}>
                  Nouvelle classe
               </Button>
               <Button
                  variant="outlined"
                  startIcon={<ImagePlus size={17} />}
                  onClick={() => {
                     setActiveForm('');
                     setActiveCatalog('assets');
                  }}>
                  Cachet et signature
               </Button>
            </Box>
         </Box>
         {activeForm && (
            <ModalDialog
               eyebrow="PARAMÉTRAGE SCOLAIRE"
               title={
                  activeForm === 'year'
                     ? 'Créer une année scolaire'
                     : activeForm === 'program'
                       ? 'Créer un programme'
                       : 'Créer une classe'
               }
               onClose={() => setActiveForm('')}>
               {error && (
                  <Alert severity="error" className="mb-4">
                     {error}
                  </Alert>
               )}
               <div className="content-grid">
                  {role === 'ADMIN' && activeForm === 'year' && (
                     <div className="panel">
                        <Box className="panel-heading">
                           <Box>
                              <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                                 ANNÉES
                              </Typography>
                              <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                                 Créer une année scolaire
                              </Typography>
                           </Box>
                        </Box>
                        <Box
                           component="form"
                           className="form-grid one-column"
                           onSubmit={(event) => {
                              event.preventDefault();
                              const body = Object.fromEntries(
                                 Object.entries(yearForm).filter(
                                    ([, value]) => value
                                 )
                              );
                              run(
                                 () =>
                                    apiRequest('/academic-years', {
                                       token,
                                       method: 'POST',
                                       body,
                                    }),
                                 'Année scolaire créée.'
                              );
                           }}>
                           <TextField
                              fullWidth
                              size="small"
                              required
                              label="Libellé"
                              value={yearForm.label}
                              onChange={(event) =>
                                 setYearForm({
                                    ...yearForm,
                                    label: event.target.value,
                                 })
                              }
                              placeholder="2026-2027"
                              inputProps={{ pattern: '[0-9]{4}-[0-9]{4}' }}
                           />
                           <TextField
                              fullWidth
                              size="small"
                              label="Date de début"
                              type="date"
                              value={yearForm.startDate}
                              onChange={(event) =>
                                 setYearForm({
                                    ...yearForm,
                                    startDate: event.target.value,
                                 })
                              }
                              InputLabelProps={{ shrink: true }}
                           />
                           <TextField
                              fullWidth
                              size="small"
                              label="Date de fin"
                              type="date"
                              value={yearForm.endDate}
                              onChange={(event) =>
                                 setYearForm({
                                    ...yearForm,
                                    endDate: event.target.value,
                                 })
                              }
                              InputLabelProps={{ shrink: true }}
                           />
                           <Button type="submit" variant="contained" fullWidth disabled={busy}>
                              Créer l’année
                           </Button>
                        </Box>
                     </div>
                  )}
                  {activeForm === 'program' && (
                     <div className="panel">
                        <Box className="panel-heading">
                           <Box>
                              <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                                 PROGRAMMES
                              </Typography>
                              <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                                 Créer un programme
                              </Typography>
                           </Box>
                        </Box>
                        <Box
                           component="form"
                           className="form-grid one-column"
                           onSubmit={(event) => {
                              event.preventDefault();
                              run(
                                 () =>
                                    apiRequest('/programs', {
                                       token,
                                       method: 'POST',
                                       body: programForm,
                                    }),
                                 'Programme créé.'
                              );
                           }}>
                           <TextField
                              fullWidth
                              size="small"
                              required
                              label="Nom"
                              value={programForm.name}
                              onChange={(event) =>
                                 setProgramForm({
                                    ...programForm,
                                    name: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              fullWidth
                              size="small"
                              required
                              label="Code"
                              value={programForm.code}
                              onChange={(event) =>
                                 setProgramForm({
                                    ...programForm,
                                    code: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              fullWidth
                              size="small"
                              label="Description"
                              value={programForm.description}
                              onChange={(event) =>
                                 setProgramForm({
                                    ...programForm,
                                    description: event.target.value,
                                 })
                              }
                           />
                           <Button type="submit" variant="contained" fullWidth disabled={busy}>
                              Créer le programme
                           </Button>
                        </Box>
                     </div>
                  )}
                  {activeForm === 'class' && (
                     <div className="panel">
                        <Box className="panel-heading">
                           <Box>
                              <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                                 CLASSES
                              </Typography>
                              <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                                 Créer une classe
                              </Typography>
                           </Box>
                        </Box>
                        <Box
                           component="form"
                           className="form-grid one-column"
                           onSubmit={(event) => {
                              event.preventDefault();
                              run(
                                 () =>
                                    apiRequest('/classes', {
                                       token,
                                       method: 'POST',
                                       body: {
                                          ...classForm,
                                          capacity: Number(classForm.capacity),
                                       },
                                    }),
                                 'Classe créée.'
                              );
                           }}>
                           <TextField
                              fullWidth
                              size="small"
                              required
                              label="Nom"
                              value={classForm.name}
                              onChange={(event) =>
                                 setClassForm({
                                    ...classForm,
                                    name: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              fullWidth
                              size="small"
                              required
                              label="Niveau"
                              value={classForm.level}
                              onChange={(event) =>
                                 setClassForm({
                                    ...classForm,
                                    level: event.target.value,
                                 })
                              }
                           />
                           <TextField
                              select
                              fullWidth
                              size="small"
                              required
                              label="Année"
                              value={classForm.academicYear}
                              onChange={(event) =>
                                 setClassForm({
                                    ...classForm,
                                    academicYear: event.target.value,
                                 })
                              }>
                              <MenuItem value="">Choisir</MenuItem>
                              {years
                                 .filter((year) => year.status !== 'CLOSED')
                                 .map((year) => (
                                    <MenuItem key={year._id} value={year._id}>
                                       {year.label}
                                    </MenuItem>
                                 ))}
                           </TextField>
                           <TextField
                              select
                              fullWidth
                              size="small"
                              required
                              label="Programme"
                              value={classForm.program}
                              onChange={(event) =>
                                 setClassForm({
                                    ...classForm,
                                    program: event.target.value,
                                 })
                              }>
                              <MenuItem value="">Choisir</MenuItem>
                              {availablePrograms.map((program) => (
                                 <MenuItem key={program._id} value={program._id}>
                                    {program.name}
                                 </MenuItem>
                              ))}
                           </TextField>
                           <TextField
                              fullWidth
                              size="small"
                              required
                              label="Capacité"
                              type="number"
                              value={classForm.capacity}
                              onChange={(event) =>
                                 setClassForm({
                                    ...classForm,
                                    capacity: event.target.value,
                                 })
                              }
                              inputProps={{ min: 1, step: 1 }}
                           />
                           <Button type="submit" variant="contained" fullWidth disabled={busy}>
                              Créer la classe
                           </Button>
                        </Box>
                     </div>
                  )}
               </div>
            </ModalDialog>
         )}
         <ManagementTabs
            label="Catalogues scolaires"
            active={activeCatalog}
            onChange={setActiveCatalog}
            tabs={[
               ...(role === 'ADMIN'
                  ? [{ id: 'years', label: 'Années', count: years.length }]
                  : []),
               { id: 'programs', label: 'Programmes', count: programs.length },
               { id: 'classes', label: 'Classes', count: classes.length },
               { id: 'assets', label: 'Cachet & signature' },
            ]}
         />
         {role === 'ADMIN' && activeCatalog === 'years' && (
            <div className="panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                        CATALOGUE
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Années scolaires
                     </Typography>
                  </Box>
                  <ViewModeToggle
                     value={viewMode}
                     onChange={setViewMode}
                     label="Mode d’affichage du catalogue"
                     options={TABLE_CARD_OPTIONS}
                  />
               </Box>
               <ResponsiveTableView
                  viewMode={viewMode}
                  cards={
                     <RecordCardGrid
                        items={years}
                        getKey={(year) => year._id}
                        renderCard={(year) => (
                           <>
                              <div className="record-card-head">
                                 <div className="record-card-heading">
                                    <span className="record-card-title">
                                       {year.label}
                                    </span>
                                    <span className="record-card-subtitle">
                                       Année scolaire
                                    </span>
                                 </div>
                              </div>
                              <div className="record-card-badges">
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={formatAcademicYearStatus(year.status)}
                                    color={
                                       year.status === 'ACTIVE'
                                          ? 'success'
                                          : year.status === 'CLOSED'
                                            ? 'default'
                                            : 'warning'
                                    }
                                 />
                              </div>
                              <div className="record-card-actions">
                                 {year.status === 'PENDING' ? (
                                    <Button
                                       size="small"
                                       disabled={busy}
                                       onClick={() =>
                                          run(
                                             () =>
                                                apiRequest(
                                                   `/academic-years/${year._id}/status`,
                                                   {
                                                      token,
                                                      method: 'PATCH',
                                                      body: { status: 'ACTIVE' },
                                                   }
                                                ),
                                             'Année activée.'
                                          )
                                       }>
                                       Activer
                                    </Button>
                                 ) : year.status === 'ACTIVE' ? (
                                    <Button
                                       size="small"
                                       color="warning"
                                       disabled={busy}
                                       onClick={() =>
                                          run(
                                             () =>
                                                apiRequest(
                                                   `/academic-years/${year._id}/status`,
                                                   {
                                                      token,
                                                      method: 'PATCH',
                                                      body: { status: 'CLOSED' },
                                                   }
                                                ),
                                             'Année clôturée.'
                                          )
                                       }>
                                       Clôturer
                                    </Button>
                                 ) : (
                                    <span className="muted">
                                       Consultation uniquement
                                    </span>
                                 )}
                              </div>
                           </>
                        )}
                     />
                  }>
               <div className="table-wrap">
                  <table>
                     <thead>
                        <tr>
                           <th>Année</th>
                           <th>Statut</th>
                           <th>Action</th>
                        </tr>
                     </thead>
                     <tbody>
                        {years.map((year) => (
                           <tr key={year._id}>
                              <td>{year.label}</td>
                              <td>
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={formatAcademicYearStatus(year.status)}
                                    color={year.status === 'ACTIVE' ? 'success' : year.status === 'CLOSED' ? 'default' : 'warning'}
                                 />
                              </td>
                              <td>
                                 {year.status === 'PENDING' ? (
                                    <Button
                                       size="small"
                                       disabled={busy}
                                       onClick={() =>
                                          run(
                                             () =>
                                                apiRequest(
                                                   `/academic-years/${year._id}/status`,
                                                   {
                                                      token,
                                                      method: 'PATCH',
                                                      body: {
                                                         status: 'ACTIVE',
                                                      },
                                                   }
                                                ),
                                             'Année activée.'
                                          )
                                       }>
                                       Activer
                                    </Button>
                                 ) : year.status === 'ACTIVE' ? (
                                    <Button
                                       size="small"
                                       color="warning"
                                       disabled={busy}
                                       onClick={() =>
                                          run(
                                             () =>
                                                apiRequest(
                                                   `/academic-years/${year._id}/status`,
                                                   {
                                                      token,
                                                      method: 'PATCH',
                                                      body: {
                                                         status: 'CLOSED',
                                                      },
                                                   }
                                                ),
                                             'Année clôturée.'
                                          )
                                       }>
                                       Clôturer
                                    </Button>
                                 ) : (
                                    <span className="muted">
                                       Consultation uniquement
                                    </span>
                                 )}
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
               </ResponsiveTableView>
            </div>
         )}
         {activeCatalog === 'programs' && (
            <div className="panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                        CATALOGUE
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Programmes
                     </Typography>
                  </Box>
                  <ViewModeToggle
                     value={viewMode}
                     onChange={setViewMode}
                     label="Mode d’affichage du catalogue"
                     options={TABLE_CARD_OPTIONS}
                  />
               </Box>
               <ResponsiveTableView
                  viewMode={viewMode}
                  cards={
                     <RecordCardGrid
                        items={programs}
                        getKey={(program) => program._id}
                        renderCard={(program) => (
                           <>
                              <div className="record-card-head">
                                 <div className="record-card-heading">
                                    <span className="record-card-title">
                                       {program.name}
                                    </span>
                                    <span className="record-card-subtitle">
                                       Code {program.code || '—'}
                                    </span>
                                 </div>
                              </div>
                              <div className="record-card-badges">
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={program.isActive ? 'Actif' : 'Inactif'}
                                    color={
                                       program.isActive ? 'success' : 'default'
                                    }
                                 />
                              </div>
                              <div className="record-card-actions">
                                 <Button
                                    size="small"
                                    disabled={busy}
                                    onClick={() =>
                                       run(
                                          () =>
                                             apiRequest(
                                                `/programs/${program._id}/status`,
                                                {
                                                   token,
                                                   method: 'PATCH',
                                                   body: {
                                                      isActive: !program.isActive,
                                                   },
                                                }
                                             ),
                                          program.isActive
                                             ? 'Programme désactivé.'
                                             : 'Programme activé.'
                                       )
                                    }>
                                    {program.isActive
                                       ? 'Désactiver'
                                       : 'Activer'}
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
                           <th>Programme</th>
                           <th>Code</th>
                           <th>Statut</th>
                           <th />
                        </tr>
                     </thead>
                     <tbody>
                        {programs.map((program) => (
                           <tr key={program._id}>
                              <td>{program.name}</td>
                              <td>{program.code}</td>
                              <td>
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={program.isActive ? 'Actif' : 'Inactif'}
                                    color={program.isActive ? 'success' : 'default'}
                                 />
                              </td>
                              <td>
                                 <Button
                                    size="small"
                                    disabled={busy}
                                    onClick={() =>
                                       run(
                                          () =>
                                             apiRequest(
                                                `/programs/${program._id}/status`,
                                                {
                                                   token,
                                                   method: 'PATCH',
                                                   body: {
                                                      isActive:
                                                         !program.isActive,
                                                   },
                                                }
                                             ),
                                          program.isActive
                                             ? 'Programme désactivé.'
                                             : 'Programme activé.'
                                       )
                                    }>
                                    {program.isActive
                                       ? 'Désactiver'
                                       : 'Activer'}
                                 </Button>
                              </td>
                           </tr>
                        ))}
                        {!programs.length && (
                           <tr>
                              <td colSpan="4" className="empty-cell">
                                 Aucun programme.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               </ResponsiveTableView>
            </div>
         )}
         {activeCatalog === 'classes' && (
            <div className="panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 800, letterSpacing: '.12em' }}>
                        CATALOGUE
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                        Classes
                     </Typography>
                  </Box>
                  <ViewModeToggle
                     value={viewMode}
                     onChange={setViewMode}
                     label="Mode d’affichage du catalogue"
                     options={TABLE_CARD_OPTIONS}
                  />
               </Box>
               <ResponsiveTableView
                  viewMode={viewMode}
                  cards={
                     <RecordCardGrid
                        items={classes}
                        getKey={(schoolClass) => schoolClass._id}
                        renderCard={(schoolClass) => (
                           <>
                              <div className="record-card-head">
                                 <div className="record-card-heading">
                                    <span className="record-card-title">
                                       {schoolClass.name} · {schoolClass.level}
                                    </span>
                                    <span className="record-card-subtitle">
                                       {schoolClass.academicYear?.label} ·{' '}
                                       {schoolClass.program?.name}
                                    </span>
                                 </div>
                              </div>
                              <div className="record-card-badges">
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={
                                       schoolClass.isActive
                                          ? 'Active'
                                          : 'Inactive'
                                    }
                                    color={
                                       schoolClass.isActive
                                          ? 'success'
                                          : 'default'
                                    }
                                 />
                              </div>
                              <div className="record-card-actions">
                                 <Button
                                    size="small"
                                    disabled={
                                       busy ||
                                       schoolClass.academicYear?.status ===
                                          'CLOSED'
                                    }
                                    onClick={() =>
                                       run(
                                          () =>
                                             apiRequest(
                                                `/classes/${schoolClass._id}/status`,
                                                {
                                                   token,
                                                   method: 'PATCH',
                                                   body: {
                                                      isActive:
                                                         !schoolClass.isActive,
                                                   },
                                                }
                                             ),
                                          schoolClass.isActive
                                             ? 'Classe désactivée.'
                                             : 'Classe activée.'
                                       )
                                    }>
                                    {schoolClass.isActive
                                       ? 'Désactiver'
                                       : 'Activer'}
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
                           <th>Classe</th>
                           <th>Année · programme</th>
                           <th>Statut</th>
                           <th />
                        </tr>
                     </thead>
                     <tbody>
                        {classes.map((schoolClass) => (
                           <tr key={schoolClass._id}>
                              <td>
                                 {schoolClass.name} · {schoolClass.level}
                              </td>
                              <td>
                                 {schoolClass.academicYear?.label} ·{' '}
                                 {schoolClass.program?.name}
                              </td>
                              <td>
                                 <Chip
                                    size="small"
                                    variant="outlined"
                                    label={schoolClass.isActive ? 'Active' : 'Inactive'}
                                    color={schoolClass.isActive ? 'success' : 'default'}
                                 />
                              </td>
                              <td>
                                 <Button
                                    size="small"
                                    disabled={
                                       busy ||
                                       schoolClass.academicYear?.status ===
                                          'CLOSED'
                                    }
                                    onClick={() =>
                                       run(
                                          () =>
                                             apiRequest(
                                                `/classes/${schoolClass._id}/status`,
                                                {
                                                   token,
                                                   method: 'PATCH',
                                                   body: {
                                                      isActive:
                                                         !schoolClass.isActive,
                                                   },
                                                }
                                             ),
                                          schoolClass.isActive
                                             ? 'Classe désactivée.'
                                             : 'Classe activée.'
                                       )
                                    }>
                                    {schoolClass.isActive
                                       ? 'Désactiver'
                                       : 'Activer'}
                                 </Button>
                              </td>
                           </tr>
                        ))}
                        {!classes.length && (
                           <tr>
                              <td colSpan="4" className="empty-cell">
                                 Aucune classe.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
               </ResponsiveTableView>
            </div>
         )}
         {activeCatalog === 'assets' && <DocumentAssetsPanel token={token} />}
         <ConfirmDialog
            open={Boolean(pendingRun)}
            title="Confirmer ce changement de statut ?"
            description={pendingRun?.success}
            confirmLabel="Confirmer"
            severity={/clôturée|désactiv/i.test(pendingRun?.success || '') ? 'error' : 'success'}
            busy={busy}
            error={error}
            onClose={() => setPendingRun(null)}
            onConfirm={confirmPendingRun}
         />
      </Box>
   );
}

export { AdminSetupPanel };
