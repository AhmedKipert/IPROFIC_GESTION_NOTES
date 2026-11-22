import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../../api.js';
import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { History, Search } from 'lucide-react';
import { auditActionLabel } from '../../../shared/utils/format.js';
import { auditEntityLabel } from '../../../shared/utils/format.js';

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
      <section className="audit-workspace">
         <header className="audit-hero">
            <div>
               <p className="eyebrow">ADMINISTRATION · SÉCURITÉ</p>
               <h2>Journal d’audit</h2>
               <p>
                  Consultez les opérations réalisées dans l’application et leurs
                  détails.
               </p>
            </div>
            <span className="audit-hero-icon" aria-hidden="true">
               <History size={20} strokeWidth={1.7} />
            </span>
         </header>
         {error && <p className="alert alert-error">{error}</p>}
         <div className="audit-overview">
            <div>
               <strong>{logs.length}</strong>
               <span>Événements affichés</span>
            </div>
            <div>
               <strong>{uniqueActors}</strong>
               <span>Utilisateurs concernés</span>
            </div>
            <div>
               <strong>{lastActivity}</strong>
               <span>Activité la plus récente</span>
            </div>
         </div>
         <section className="panel audit-filter-panel">
            <div className="audit-filter-heading">
               <div>
                  <p className="eyebrow">RECHERCHE</p>
                  <h3>Filtrer le journal</h3>
               </div>
               <span>Jusqu’à 100 événements</span>
            </div>
            <form className="audit-filters" onSubmit={search}>
               <label>
                  Utilisateur
                  <select
                     value={filters.actor}
                     onChange={(event) =>
                        setFilters({ ...filters, actor: event.target.value })
                     }>
                     <option value="">Tous les utilisateurs</option>
                     {actors.map((actor) => (
                        <option key={actor._id} value={actor._id}>
                           {actor.firstName} {actor.lastName}
                        </option>
                     ))}
                  </select>
               </label>
               <label>
                  Action
                  <input
                     value={filters.action}
                     onChange={(event) =>
                        setFilters({ ...filters, action: event.target.value })
                     }
                     placeholder="Ex. GRADE_VALIDATED"
                  />
               </label>
               <label>
                  Type d’élément
                  <input
                     value={filters.entityType}
                     onChange={(event) =>
                        setFilters({
                           ...filters,
                           entityType: event.target.value,
                        })
                     }
                     placeholder="Ex. Grade"
                  />
               </label>
               <div className="audit-filter-actions">
                  <button
                     className="button button-secondary"
                     type="button"
                     onClick={resetFilters}
                     disabled={busy}>
                     Réinitialiser
                  </button>
                  <button className="button button-primary" disabled={busy}>
                     {busy ? 'Recherche…' : 'Appliquer les filtres'}
                  </button>
               </div>
            </form>
         </section>
         <section className="panel audit-events-panel">
            <div className="audit-events-heading">
               <div>
                  <p className="eyebrow">HISTORIQUE</p>
                  <h3>Événements</h3>
               </div>
               <span>
                  {busy
                     ? 'Actualisation…'
                     : `${logs.length} résultat${logs.length === 1 ? '' : 's'}`}
               </span>
            </div>
            <div className="audit-event-list">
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
                        <div className="audit-event-body">
                           <div className="audit-event-top">
                              <span className="audit-action-label">
                                 {auditActionLabel(log.action)}
                              </span>
                              <time>
                                 {new Date(log.createdAt).toLocaleString(
                                    'fr-FR',
                                    { dateStyle: 'medium', timeStyle: 'short' }
                                 )}
                              </time>
                           </div>
                           <div className="audit-event-meta">
                              <span className="audit-actor-avatar">
                                 {initials}
                              </span>
                              <strong>{actorName}</strong>
                              <span className="audit-event-separator">·</span>
                              <span>
                                 {auditEntityLabel(log.entityType)}{' '}
                                 <small>
                                    #{String(log.entityId).slice(-8)}
                                 </small>
                              </span>
                           </div>
                           <details className="audit-event-details">
                              <summary>Consulter les détails</summary>
                              <pre className="audit-json">
                                 {JSON.stringify(details, null, 2)}
                              </pre>
                           </details>
                        </div>
                     </article>
                  );
               })}
               {!logs.length && (
                  <div className="audit-empty-state">
                     <span aria-hidden="true"><Search size={26} strokeWidth={1.5} /></span>
                     <strong>
                        {busy
                           ? 'Recherche en cours…'
                           : 'Aucun événement à afficher'}
                     </strong>
                     <p>
                        Modifiez vos critères ou réinitialisez les filtres pour
                        consulter le journal.
                     </p>
                  </div>
               )}
            </div>
            <Pagination pagination={logsPagination} label="événements" />
         </section>
      </section>
   );
}

export { AuditPanel };
