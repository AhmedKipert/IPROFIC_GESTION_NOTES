import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { ROLE_LABELS } from '../../../shared/constants/roles.js';
import { STAFF_ROLES } from '../../../shared/constants/domain.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { formatUserStatus } from '../../../shared/utils/format.js';

function UsersPanel({ token, currentUserId }) {
   const [users, setUsers] = useState([]);
   const [createModalOpen, setCreateModalOpen] = useState(false);
   const [form, setForm] = useState({
      firstName: '',
      lastName: '',
      email: '',
      role: 'DIRECTEUR_SCOLARITE',
   });
   const [temporaryPassword, setTemporaryPassword] = useState('');
   const [statusFilter, setStatusFilter] = useState('all');
   const [search, setSearch] = useState('');
   const [error, setError] = useState('');
   const [notice, setNotice] = useState('');
   const [busy, setBusy] = useState(false);
   const [deleteTarget, setDeleteTarget] = useState(null);

   const refresh = useCallback(async () => {
      setUsers(await apiRequest('/users', { token }));
   }, [token]);

   useEffect(() => {
      refresh().catch((requestError) => setError(requestError.message));
   }, [refresh]);

   const createUser = async (event) => {
      event.preventDefault();
      setError('');
      setNotice('');
      setTemporaryPassword('');
      setBusy(true);
      try {
         const result = await apiRequest('/users', {
            token,
            method: 'POST',
            body: form,
         });
         setTemporaryPassword(result.temporaryPassword);
         setNotice(
            'Compte créé. Transmettez le mot de passe temporaire de façon sécurisée.'
         );
         setForm({
            firstName: '',
            lastName: '',
            email: '',
            role: 'DIRECTEUR_SCOLARITE',
         });
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const updateStatus = async (user) => {
      const status = user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE';
      setError('');
      try {
         await apiRequest(`/users/${user._id}/status`, {
            token,
            method: 'PATCH',
            body: { status },
         });
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      }
   };

   const deleteAccount = async () => {
      if (!deleteTarget) return;
      setError('');
      setBusy(true);
      try {
         await apiRequest(`/users/${deleteTarget._id}`, {
            token,
            method: 'DELETE',
         });
         setDeleteTarget(null);
         setNotice('Compte supprimé.');
         await refresh();
      } catch (requestError) {
         setError(requestError.message);
      } finally {
         setBusy(false);
      }
   };

   const normalizedSearch = search.trim().toLocaleLowerCase('fr');
   const staffUsers = users.filter((user) => user.role !== 'ELEVE');
   const visibleUsers = staffUsers.filter(
      (user) =>
         (statusFilter === 'all' || user.status === statusFilter) &&
         (!normalizedSearch ||
            `${user.firstName} ${user.lastName} ${user.email}`
               .toLocaleLowerCase('fr')
               .includes(normalizedSearch))
   );
   const activeUsers = staffUsers.filter(
      (user) => user.status === 'ACTIVE'
   ).length;
   const disabledUsers = staffUsers.length - activeUsers;
   const usersPagination = usePagination(visibleUsers, {
      pageSize: 20,
      resetKey: `${statusFilter}|${normalizedSearch}`,
   });

   return (
      <section className="users-workspace">
         {error && !createModalOpen && !deleteTarget && (
            <p className="alert alert-error">{error}</p>
         )}
         <div className="panel users-panel">
            <div className="panel-heading users-panel-heading">
               <div>
                  <p className="eyebrow">CATALOGUE</p>
                  <h3>Comptes utilisateurs</h3>
                  <p className="muted">
                     Gérez les accès et consultez les comptes par statut.
                  </p>
               </div>
               <div className="users-panel-actions">
                  <button
                     className="button button-secondary"
                     onClick={() =>
                        refresh().catch((requestError) =>
                           setError(requestError.message)
                        )
                     }>
                     Actualiser
                  </button>
                  <button
                     className="button button-primary"
                     onClick={() => {
                        setError('');
                        setNotice('');
                        setTemporaryPassword('');
                        setCreateModalOpen(true);
                     }}>
                     Créer un compte
                  </button>
               </div>
            </div>
            <ManagementTabs
               label="Statut des comptes"
               active={statusFilter}
               onChange={setStatusFilter}
               tabs={[
                  { id: 'all', label: 'Tous', count: staffUsers.length },
                  { id: 'ACTIVE', label: 'Actifs', count: activeUsers },
                  { id: 'DISABLED', label: 'Désactivés', count: disabledUsers },
               ]}
            />
            <label className="management-search">
               Rechercher un compte
               <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Nom, prénom ou adresse email"
               />
            </label>
            {createModalOpen && (
               <ModalDialog
                  eyebrow="ADMINISTRATION"
                  title="Créer un compte du personnel"
                  onClose={() => setCreateModalOpen(false)}>
                  <form className="form-grid" onSubmit={createUser}>
                     <label>
                        Prénom
                        <input
                           value={form.firstName}
                           onChange={(event) =>
                              setForm({
                                 ...form,
                                 firstName: event.target.value,
                              })
                           }
                           required
                        />
                     </label>
                     <label>
                        Nom
                        <input
                           value={form.lastName}
                           onChange={(event) =>
                              setForm({ ...form, lastName: event.target.value })
                           }
                           required
                        />
                     </label>
                     <label className="span-2">
                        Email
                        <input
                           type="email"
                           value={form.email}
                           onChange={(event) =>
                              setForm({ ...form, email: event.target.value })
                           }
                           required
                        />
                     </label>
                     <label className="span-2">
                        Rôle
                        <select
                           value={form.role}
                           onChange={(event) =>
                              setForm({ ...form, role: event.target.value })
                           }>
                           {STAFF_ROLES.map((role) => (
                              <option key={role} value={role}>
                                 {ROLE_LABELS[role]}
                              </option>
                           ))}
                        </select>
                     </label>
                     {error && (
                        <p className="alert alert-error span-2">{error}</p>
                     )}
                     {notice && (
                        <p className="alert alert-success span-2">
                           {notice}
                           {temporaryPassword && (
                              <code className="temporary-password">
                                 {temporaryPassword}
                              </code>
                           )}
                        </p>
                     )}
                     <button
                        className="button button-primary span-2"
                        disabled={busy}>
                        {busy ? 'Création…' : 'Créer le compte'}
                     </button>
                  </form>
               </ModalDialog>
            )}
            {deleteTarget && (
               <ModalDialog
                  eyebrow="SUPPRESSION DE COMPTE"
                  title={`${deleteTarget.firstName} ${deleteTarget.lastName}`}
                  onClose={() => {
                     setDeleteTarget(null);
                     setError('');
                  }}>
                  <div className="confirmation-content">
                     <p>
                        Supprimer le compte{' '}
                        <strong>{deleteTarget.email}</strong> ? Son acces sera
                        retire.
                     </p>
                     <p className="muted">
                        Les inscriptions, notes et dossiers scolaires restent
                        conserves. Seul le compte utilisateur est supprime.
                     </p>
                     {error && <p className="alert alert-error">{error}</p>}
                     <div className="modal-actions">
                        <button
                           className="button button-secondary"
                           type="button"
                           onClick={() => {
                              setDeleteTarget(null);
                              setError('');
                           }}>
                           Annuler
                        </button>
                        <button
                           className="button button-danger"
                           type="button"
                           disabled={busy}
                           onClick={deleteAccount}>
                           {busy ? 'Suppression…' : 'Supprimer le compte'}
                        </button>
                     </div>
                  </div>
               </ModalDialog>
            )}
            <div className="table-wrap">
               <table>
                  <thead>
                     <tr>
                        <th>Nom</th>
                        <th>Email</th>
                        <th>Rôle</th>
                        <th>Statut</th>
                        <th>Actions</th>
                     </tr>
                  </thead>
                  <tbody>
                     {usersPagination.pageItems.map((user) => (
                        <tr key={user._id}>
                           <td>
                              {user.firstName} {user.lastName}
                           </td>
                           <td>{user.email}</td>
                           <td>{ROLE_LABELS[user.role] || user.role}</td>
                           <td>
                              <span
                                 className={`status-pill ${user.status === 'ACTIVE' ? 'status-active' : 'status-muted'}`}>
                                 {formatUserStatus(user.status)}
                              </span>
                           </td>
                           <td>
                              {user._id === currentUserId ? (
                                 <span className="muted">Compte actuel</span>
                              ) : (
                                 <div className="row-actions">
                                    <button
                                       className="text-button"
                                       onClick={() => updateStatus(user)}>
                                       {user.status === 'ACTIVE'
                                          ? 'Désactiver'
                                          : 'Activer'}
                                    </button>
                                    <button
                                       className="text-button danger-text"
                                       onClick={() => {
                                          setError('');
                                          setDeleteTarget(user);
                                       }}>
                                       Supprimer
                                    </button>
                                 </div>
                              )}
                           </td>
                        </tr>
                     ))}
                     {!visibleUsers.length && (
                        <tr>
                           <td colSpan="5" className="empty-cell">
                              {staffUsers.length
                                 ? 'Aucun compte ne correspond à votre recherche.'
                                 : 'Aucun compte à afficher.'}
                           </td>
                        </tr>
                     )}
                  </tbody>
               </table>
            </div>
            <Pagination pagination={usersPagination} label="comptes" />
         </div>
      </section>
   );
}

export { UsersPanel };
