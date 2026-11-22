import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { formatAcademicYearStatus } from '../../../shared/utils/format.js';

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

   const run = async (request, success) => {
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

   const availablePrograms = programs.filter((program) => program.isActive);

   return (
      <section className="studies-workspace">
         {error && !activeForm && <p className="alert alert-error">{error}</p>}
         {notice && <p className="alert alert-success">{notice}</p>}
         <div className="panel action-launcher">
            <div>
               <p className="eyebrow">PARAMÉTRAGE</p>
               <h3>Gérer les référentiels scolaires</h3>
            </div>
            <div className="launcher-actions">
               {role === 'ADMIN' && (
                  <button
                     className="button button-secondary"
                     onClick={() => {
                        setActiveCatalog('years');
                        setActiveForm('year');
                     }}>
                     Nouvelle année
                  </button>
               )}
               <button
                  className="button button-secondary"
                  onClick={() => {
                     setActiveCatalog('programs');
                     setActiveForm('program');
                  }}>
                  Nouveau programme
               </button>
               <button
                  className="button button-primary"
                  onClick={() => {
                     setActiveCatalog('classes');
                     setActiveForm('class');
                  }}>
                  Nouvelle classe
               </button>
            </div>
         </div>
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
               {error && <p className="alert alert-error">{error}</p>}
               <div className="content-grid">
                  {role === 'ADMIN' && activeForm === 'year' && (
                     <div className="panel">
                        <div className="panel-heading">
                           <div>
                              <p className="eyebrow">ANNÉES</p>
                              <h3>Créer une année scolaire</h3>
                           </div>
                        </div>
                        <form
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
                           <label>
                              Libellé
                              <input
                                 value={yearForm.label}
                                 onChange={(event) =>
                                    setYearForm({
                                       ...yearForm,
                                       label: event.target.value,
                                    })
                                 }
                                 placeholder="2026-2027"
                                 pattern="[0-9]{4}-[0-9]{4}"
                                 required
                              />
                           </label>
                           <label>
                              Date de début
                              <input
                                 type="date"
                                 value={yearForm.startDate}
                                 onChange={(event) =>
                                    setYearForm({
                                       ...yearForm,
                                       startDate: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <label>
                              Date de fin
                              <input
                                 type="date"
                                 value={yearForm.endDate}
                                 onChange={(event) =>
                                    setYearForm({
                                       ...yearForm,
                                       endDate: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <button
                              className="button button-primary"
                              disabled={busy}>
                              Créer l’année
                           </button>
                        </form>
                     </div>
                  )}
                  {activeForm === 'program' && (
                     <div className="panel">
                        <div className="panel-heading">
                           <div>
                              <p className="eyebrow">PROGRAMMES</p>
                              <h3>Créer un programme</h3>
                           </div>
                        </div>
                        <form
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
                           <label>
                              Nom
                              <input
                                 value={programForm.name}
                                 onChange={(event) =>
                                    setProgramForm({
                                       ...programForm,
                                       name: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Code
                              <input
                                 value={programForm.code}
                                 onChange={(event) =>
                                    setProgramForm({
                                       ...programForm,
                                       code: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Description
                              <input
                                 value={programForm.description}
                                 onChange={(event) =>
                                    setProgramForm({
                                       ...programForm,
                                       description: event.target.value,
                                    })
                                 }
                              />
                           </label>
                           <button
                              className="button button-primary"
                              disabled={busy}>
                              Créer le programme
                           </button>
                        </form>
                     </div>
                  )}
                  {activeForm === 'class' && (
                     <div className="panel">
                        <div className="panel-heading">
                           <div>
                              <p className="eyebrow">CLASSES</p>
                              <h3>Créer une classe</h3>
                           </div>
                        </div>
                        <form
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
                           <label>
                              Nom
                              <input
                                 value={classForm.name}
                                 onChange={(event) =>
                                    setClassForm({
                                       ...classForm,
                                       name: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Niveau
                              <input
                                 value={classForm.level}
                                 onChange={(event) =>
                                    setClassForm({
                                       ...classForm,
                                       level: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <label>
                              Année
                              <select
                                 value={classForm.academicYear}
                                 onChange={(event) =>
                                    setClassForm({
                                       ...classForm,
                                       academicYear: event.target.value,
                                    })
                                 }
                                 required>
                                 <option value="">Choisir</option>
                                 {years
                                    .filter((year) => year.status !== 'CLOSED')
                                    .map((year) => (
                                       <option key={year._id} value={year._id}>
                                          {year.label}
                                       </option>
                                    ))}
                              </select>
                           </label>
                           <label>
                              Programme
                              <select
                                 value={classForm.program}
                                 onChange={(event) =>
                                    setClassForm({
                                       ...classForm,
                                       program: event.target.value,
                                    })
                                 }
                                 required>
                                 <option value="">Choisir</option>
                                 {availablePrograms.map((program) => (
                                    <option
                                       key={program._id}
                                       value={program._id}>
                                       {program.name}
                                    </option>
                                 ))}
                              </select>
                           </label>
                           <label>
                              Capacité
                              <input
                                 type="number"
                                 min="1"
                                 step="1"
                                 value={classForm.capacity}
                                 onChange={(event) =>
                                    setClassForm({
                                       ...classForm,
                                       capacity: event.target.value,
                                    })
                                 }
                                 required
                              />
                           </label>
                           <button
                              className="button button-primary"
                              disabled={busy}>
                              Créer la classe
                           </button>
                        </form>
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
            ]}
         />
         {role === 'ADMIN' && activeCatalog === 'years' && (
            <div className="panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">CATALOGUE</p>
                     <h3>Années scolaires</h3>
                  </div>
               </div>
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
                                 <span className="status-pill">
                                    {formatAcademicYearStatus(year.status)}
                                 </span>
                              </td>
                              <td>
                                 {year.status === 'PENDING' ? (
                                    <button
                                       className="text-button"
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
                                    </button>
                                 ) : year.status === 'ACTIVE' ? (
                                    <button
                                       className="text-button danger-text"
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
                                    </button>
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
            </div>
         )}
         {activeCatalog === 'programs' && (
            <div className="panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">CATALOGUE</p>
                     <h3>Programmes</h3>
                  </div>
               </div>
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
                                 <span
                                    className={`status-pill ${program.isActive ? 'status-active' : 'status-muted'}`}>
                                    {program.isActive ? 'Actif' : 'Inactif'}
                                 </span>
                              </td>
                              <td>
                                 <button
                                    className="text-button"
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
                                 </button>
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
            </div>
         )}
         {activeCatalog === 'classes' && (
            <div className="panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">CATALOGUE</p>
                     <h3>Classes</h3>
                  </div>
               </div>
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
                                 <span
                                    className={`status-pill ${schoolClass.isActive ? 'status-active' : 'status-muted'}`}>
                                    {schoolClass.isActive
                                       ? 'Active'
                                       : 'Inactive'}
                                 </span>
                              </td>
                              <td>
                                 <button
                                    className="text-button"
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
                                 </button>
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
            </div>
         )}
      </section>
   );
}

export { AdminSetupPanel };
