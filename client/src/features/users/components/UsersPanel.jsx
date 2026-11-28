import { useCallback, useEffect, useState } from 'react';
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
import { Plus, RefreshCw, Search, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { ROLE_LABELS } from '../../../shared/constants/roles.js';
import { STAFF_ROLES } from '../../../shared/constants/domain.js';
import { ModalDialog } from '../../../shared/components/ui/ModalDialog.jsx';
import { ManagementTabs } from '../../../shared/components/ui/ManagementTabs.jsx';
import { formatUserStatus } from '../../../shared/utils/format.js';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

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
      <Box component="section" className="users-workspace">
         {error && !createModalOpen && !deleteTarget && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}
         <Box component="div" className="panel users-panel">
            <Box className="panel-heading users-panel-heading">
               <Box>
                  <Typography component="p" sx={eyebrowSx}>
                     CATALOGUE
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                     Comptes utilisateurs
                  </Typography>
                  <Typography className="muted" sx={{ fontSize: 13 }}>
                     Gérez les accès et consultez les comptes par statut.
                  </Typography>
               </Box>
               <Box className="users-panel-actions">
                  <Button
                     variant="outlined"
                     startIcon={<RefreshCw size={17} />}
                     onClick={() =>
                        refresh().catch((requestError) =>
                           setError(requestError.message)
                        )
                     }>
                     Actualiser
                  </Button>
                  <Button
                     variant="contained"
                     startIcon={<UserPlus size={17} />}
                     onClick={() => {
                        setError('');
                        setNotice('');
                        setTemporaryPassword('');
                        setCreateModalOpen(true);
                     }}>
                     Créer un compte
                  </Button>
               </Box>
            </Box>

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

            <Box className="management-search" sx={{ px: 2.5, py: 1.5 }}>
               <TextField
                  size="small"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  label="Rechercher un compte"
                  placeholder="Nom, prénom ou adresse email"
                  sx={{ minWidth: 320 }}
                  InputProps={{
                     startAdornment: (
                        <InputAdornment position="start">
                           <Search size={16} />
                        </InputAdornment>
                     ),
                  }}
               />
            </Box>

            {createModalOpen && (
               <ModalDialog
                  eyebrow="ADMINISTRATION"
                  title="Créer un compte du personnel"
                  onClose={() => setCreateModalOpen(false)}>
                  <Box component="form" onSubmit={createUser}>
                     <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
                        <TextField
                           required
                           size="small"
                           label="Prénom"
                           value={form.firstName}
                           onChange={(event) =>
                              setForm({ ...form, firstName: event.target.value })
                           }
                        />
                        <TextField
                           required
                           size="small"
                           label="Nom"
                           value={form.lastName}
                           onChange={(event) =>
                              setForm({ ...form, lastName: event.target.value })
                           }
                        />
                        <TextField
                           required
                           size="small"
                           fullWidth
                           type="email"
                           label="Adresse email"
                           value={form.email}
                           onChange={(event) =>
                              setForm({ ...form, email: event.target.value })
                           }
                           sx={{ gridColumn: { sm: '1 / -1' } }}
                        />
                        <TextField
                           select
                           size="small"
                           fullWidth
                           label="Rôle"
                           value={form.role}
                           onChange={(event) =>
                              setForm({ ...form, role: event.target.value })
                           }
                           sx={{ gridColumn: { sm: '1 / -1' } }}>
                           {STAFF_ROLES.map((role) => (
                              <MenuItem key={role} value={role}>
                                 {ROLE_LABELS[role]}
                              </MenuItem>
                           ))}
                        </TextField>
                     </Box>
                     {error && (
                        <Alert severity="error" className="mt-4">
                           {error}
                        </Alert>
                     )}
                     {notice && (
                        <Alert severity="success" className="mt-4">
                           {notice}
                           {temporaryPassword && (
                              <Typography component="code" className="temporary-password" sx={{ display: 'block', mt: 1 }}>
                                 {temporaryPassword}
                              </Typography>
                           )}
                        </Alert>
                     )}
                     <Button
                        type="submit"
                        variant="contained"
                        fullWidth
                        disabled={busy}
                        startIcon={<Plus size={17} />}
                        sx={{ mt: 3, py: 1.2, borderRadius: 2.5 }}>
                        {busy ? 'Création…' : 'Créer le compte'}
                     </Button>
                  </Box>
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
                  <Typography>
                     Supprimer le compte <strong>{deleteTarget.email}</strong> ?
                     Son accès sera retiré.
                  </Typography>
                  <Typography className="muted" sx={{ fontSize: 13, mt: 1 }}>
                     Les notes, les résultats et les dossiers scolaires restent
                     conservés. Seul le compte utilisateur est supprimé.
                  </Typography>
                  {error && (
                     <Alert severity="error" className="mt-4">
                        {error}
                     </Alert>
                  )}
                  <Box className="modal-actions" sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, mt: 3 }}>
                     <Button
                        variant="outlined"
                        onClick={() => {
                           setDeleteTarget(null);
                           setError('');
                        }}>
                        Annuler
                     </Button>
                     <Button
                        variant="contained"
                        color="error"
                        startIcon={<Trash2 size={17} />}
                        disabled={busy}
                        onClick={deleteAccount}>
                        {busy ? 'Suppression…' : 'Supprimer le compte'}
                     </Button>
                  </Box>
               </ModalDialog>
            )}

            <Box className="table-wrap">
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
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                                 <Box
                                    sx={{
                                       width: 32,
                                       height: 32,
                                       borderRadius: 2,
                                       display: 'grid',
                                       placeItems: 'center',
                                       bgcolor: '#e7f4ef',
                                       color: '#15574f',
                                    }}>
                                    <ShieldCheck size={16} />
                                 </Box>
                                 <Typography sx={{ fontSize: 13, fontWeight: 700 }}>
                                    {user.firstName} {user.lastName}
                                 </Typography>
                              </Box>
                           </td>
                           <td>{user.email}</td>
                           <td>{ROLE_LABELS[user.role] || user.role}</td>
                           <td>
                              <Chip
                                 size="small"
                                 label={formatUserStatus(user.status)}
                                 color={user.status === 'ACTIVE' ? 'success' : 'default'}
                                 variant="outlined"
                              />
                           </td>
                           <td>
                              {user._id === currentUserId ? (
                                 <Typography className="muted" sx={{ fontSize: 12 }}>
                                    Compte actuel
                                 </Typography>
                              ) : (
                                 <Box className="row-actions">
                                    <Button size="small" onClick={() => updateStatus(user)}>
                                       {user.status === 'ACTIVE'
                                          ? 'Désactiver'
                                          : 'Activer'}
                                    </Button>
                                    <Button
                                       size="small"
                                       color="error"
                                       onClick={() => {
                                          setError('');
                                          setDeleteTarget(user);
                                       }}>
                                       Supprimer
                                    </Button>
                                 </Box>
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
            </Box>
            <Pagination pagination={usersPagination} label="comptes" />
         </Box>
      </Box>
   );
}

export { UsersPanel };
