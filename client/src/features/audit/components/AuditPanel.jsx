import { useCallback, useEffect, useState } from 'react';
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
import { History, RotateCcw, Search } from 'lucide-react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { LoadingState } from '../../../shared/components/ui/LoadingState.jsx';
import { auditActionLabel } from '../../../shared/utils/format.js';
import { auditEntityLabel } from '../../../shared/utils/format.js';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

function AuditPanel({ token }) {
   const [actors, setActors] = useState([]);
   const [logs, setLogs] = useState([]);
   const [filters, setFilters] = useState({
      actor: '',
      action: '',
      entityType: '',
   });
   const [error, setError] = useState('');
   const [busy, setBusy] = useState(false);

   const loadActors = useCallback(async () => {
      setActors(await apiRequest('/users', { token }));
   }, [token]);

   const loadLogs = useCallback(
      async (filterValues = filters) => {
         setBusy(true);
         setError('');
         try {
            const params = new URLSearchParams({ limit: '100' });
            Object.entries(filterValues).forEach(([key, value]) => {
               if (value.trim()) params.set(key, value.trim());
            });
            setLogs(await apiRequest(`/audit-logs?${params}`, { token }));
         } catch (requestError) {
            setError(requestError.message);
         } finally {
            setBusy(false);
         }
      },
      [filters, token]
   );

   const search = (event) => {
      event.preventDefault();
      loadLogs();
   };

   const resetFilters = () => {
      const emptyFilters = { actor: '', action: '', entityType: '' };
      setFilters(emptyFilters);
      loadLogs(emptyFilters);
   };

   const uniqueActors = new Set(
      logs.map((log) => log.actor?._id).filter(Boolean)
   ).size;
   const lastActivity = logs[0]?.createdAt
      ? new Date(logs[0].createdAt).toLocaleString('fr-FR', {
           dateStyle: 'medium',
           timeStyle: 'short',
        })
      : 'Aucune activité';
   const logsPagination = usePagination(logs, {
      pageSize: 20,
      resetKey: JSON.stringify(filters),
   });

   useEffect(() => {
      loadActors().catch((requestError) => setError(requestError.message));
      apiRequest('/audit-logs?limit=100', { token })
         .then(setLogs)
         .catch((requestError) => setError(requestError.message));
   }, [loadActors, token]);

   return (
      <Box component="section" className="audit-workspace">
         <Box
            component="header"
            className="audit-hero"
            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 3 }}>
            <Box>
               <Typography component="p" sx={eyebrowSx}>
                  ADMINISTRATION · SÉCURITÉ
               </Typography>
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Journal d’audit
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>
                  Consultez les opérations réalisées dans l’application et leurs
                  détails.
               </Typography>
            </Box>
            <Avatar
               variant="rounded"
               className="audit-hero-icon"
               sx={{ width: 54, height: 54, bgcolor: '#d6eee7', color: '#15574f', flexShrink: 0 }}>
               <History size={24} strokeWidth={1.7} />
            </Avatar>
         </Box>

         {error && (
            <Alert severity="error" className="mb-4">
               {error}
            </Alert>
         )}

         <Box className="audit-overview">
            {[
               { value: logs.length, label: 'Événements affichés' },
               { value: uniqueActors, label: 'Utilisateurs concernés' },
               { value: lastActivity, label: 'Activité la plus récente' },
            ].map((item) => (
               <Box key={item.label}>
                  <Typography component="strong" sx={{ display: 'block', fontSize: 20, fontWeight: 800 }}>
                     {item.value}
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', fontSize: 12 }}>
                     {item.label}
                  </Typography>
               </Box>
            ))}
         </Box>

         <Box component="section" className="panel audit-filter-panel">
            <Box className="audit-filter-heading">
               <Box>
                  <Typography component="p" sx={eyebrowSx}>
                     RECHERCHE
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                     Filtrer le journal
                  </Typography>
               </Box>
               <Chip label="Jusqu’à 100 événements" size="small" variant="outlined" />
            </Box>
            <Box component="form" className="audit-filters" onSubmit={search}>
               <TextField
                  select
                  size="small"
                  fullWidth
                  label="Utilisateur"
                  value={filters.actor}
                  onChange={(event) =>
                     setFilters({ ...filters, actor: event.target.value })
                  }>
                  <MenuItem value="">Tous les utilisateurs</MenuItem>
                  {actors.map((actor) => (
                     <MenuItem key={actor._id} value={actor._id}>
                        {actor.firstName} {actor.lastName}
                     </MenuItem>
                  ))}
               </TextField>
               <TextField
                  size="small"
                  fullWidth
                  label="Action"
                  value={filters.action}
                  onChange={(event) =>
                     setFilters({ ...filters, action: event.target.value })
                  }
                  placeholder="Ex. GRADE_VALIDATED"
               />
               <TextField
                  size="small"
                  fullWidth
                  label="Type d’élément"
                  value={filters.entityType}
                  onChange={(event) =>
                     setFilters({
                        ...filters,
                        entityType: event.target.value,
                     })
                  }
                  placeholder="Ex. Grade"
               />
               <Box className="audit-filter-actions">
                  <Button
                     variant="outlined"
                     startIcon={<RotateCcw size={16} />}
                     type="button"
                     onClick={resetFilters}
                     disabled={busy}>
                     Réinitialiser
                  </Button>
                  <Button
                     type="submit"
                     variant="contained"
                     startIcon={<Search size={16} />}
                     disabled={busy}>
                     {busy ? 'Recherche…' : 'Appliquer les filtres'}
                  </Button>
               </Box>
            </Box>
         </Box>

         <Box component="section" className="panel audit-events-panel">
            <Box className="audit-events-heading">
               <Box>
                  <Typography component="p" sx={eyebrowSx}>
                     HISTORIQUE
                  </Typography>
                  <Typography component="h3" sx={{ fontSize: 17, fontWeight: 800 }}>
                     Événements
                  </Typography>
               </Box>
               <Chip
                  size="small"
                  variant="outlined"
                  label={
                     busy
                        ? 'Actualisation…'
                        : `${logs.length} résultat${logs.length === 1 ? '' : 's'}`
                  }
               />
            </Box>

            <Box className="audit-event-list">
               {busy && !logs.length ? (
                  <LoadingState message="Recherche en cours…" variant="list" rows={4} />
               ) : (
                  <>
                     {logsPagination.pageItems.map((log) => {
                        const actorName = log.actor
                           ? `${log.actor.firstName} ${log.actor.lastName}`
                           : 'Compte supprimé';
                        const initials = log.actor
                           ? `${log.actor.firstName?.[0] || ''}${log.actor.lastName?.[0] || ''}`
                           : '—';
                        const details = {
                           anciennesValeurs: log.oldValue,
                           nouvellesValeurs: log.newValue,
                           motif: log.reason,
                        };
                        return (
                           <article className="audit-event" key={log._id}>
                              <span className="audit-event-rail" aria-hidden="true">
                                 <i />
                              </span>
                              <Box className="audit-event-body">
                                 <Box className="audit-event-top">
                                    <Chip
                                       size="small"
                                       label={auditActionLabel(log.action)}
                                       color="primary"
                                       variant="outlined"
                                    />
                                    <Typography component="time" sx={{ fontSize: 12, color: 'text.secondary' }}>
                                       {new Date(log.createdAt).toLocaleString(
                                          'fr-FR',
                                          { dateStyle: 'medium', timeStyle: 'short' }
                                       )}
                                    </Typography>
                                 </Box>
                                 <Box className="audit-event-meta">
                                    <Avatar className="audit-actor-avatar" sx={{ width: 30, height: 30, fontSize: 12, bgcolor: '#e7f4ef', color: '#15574f' }}>
                                       {initials}
                                    </Avatar>
                                    <Typography component="strong" sx={{ fontSize: 13 }}>
                                       {actorName}
                                    </Typography>
                                    <span className="audit-event-separator">·</span>
                                    <Typography sx={{ fontSize: 13 }}>
                                       {auditEntityLabel(log.entityType)}{' '}
                                       <Box component="small">#{String(log.entityId).slice(-8)}</Box>
                                    </Typography>
                                 </Box>
                                 <details className="audit-event-details">
                                    <summary>Consulter les détails</summary>
                                    <pre className="audit-json">
                                       {JSON.stringify(details, null, 2)}
                                    </pre>
                                 </details>
                              </Box>
                           </article>
                        );
                     })}
                     {!logs.length && (
                        <Box className="audit-empty-state">
                           <Avatar variant="rounded" sx={{ bgcolor: '#eef5f2', color: '#15574f', width: 48, height: 48 }}>
                              <Search size={24} strokeWidth={1.5} />
                           </Avatar>
                           <Typography component="strong" sx={{ fontWeight: 800 }}>
                              Aucun événement à afficher
                           </Typography>
                           <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                              Modifiez vos critères ou réinitialisez les filtres pour
                              consulter le journal.
                           </Typography>
                        </Box>
                     )}
                  </>
               )}
            </Box>
            <Pagination pagination={logsPagination} label="événements" />
         </Box>
      </Box>
   );
}

export { AuditPanel };
