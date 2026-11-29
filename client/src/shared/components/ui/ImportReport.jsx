import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { downloadCsv } from '../../utils/import.js';
import { TriangleAlert } from 'lucide-react';

const STATUS_LABELS = {
   WOULD_CREATE: 'Sera créé',
   WOULD_UPDATE: 'Sera mis à jour',
   CREATED: 'Créé',
   UPDATED: 'Mis à jour',
};

const statusLabel = (status, dryRun) => {
   if (status === 'FAILED') return dryRun ? 'Sera rejeté' : 'En échec';
   return STATUS_LABELS[status] || status;
};

function ImportReport({ report, title }) {
   const results = report.results || [];
   const importPagination = usePagination(results, {
      pageSize: 20,
      resetKey: report.title || title,
   });

   const stats = report.dryRun
      ? {
           created: results.filter((item) => item.status === 'WOULD_CREATE').length,
           updated: results.filter((item) => item.status === 'WOULD_UPDATE').length,
           failed: results.filter((item) => item.status === 'FAILED').length,
        }
      : {
           created: report.created || 0,
           updated: report.updated || 0,
           failed: report.failed || 0,
        };
   const warningCount = results.filter((item) => item.warnings?.length).length;

   const summaryItems = [
      {
         value: report.total,
         label: 'lignes analysées',
         className: '',
      },
      {
         value: stats.created,
         label: report.dryRun ? 'à créer' : 'créés',
         className: 'stat-ok',
      },
      {
         value: stats.updated,
         label: report.dryRun ? 'à mettre à jour' : 'mis à jour',
         className: 'stat-ok',
      },
      {
         value: stats.failed,
         label: report.dryRun ? 'à rejeter' : 'en échec',
         className: 'stat-bad',
      },
   ];

   if (warningCount) {
      summaryItems.push({
         value: warningCount,
         label: 'avec avertissement',
         className: '',
      });
   }

   return (
      <div className="import-report">
         <div className="import-report-heading">
            <div>
               <h4>{title}</h4>
               <p className="import-report-subtitle">
                  {report.dryRun
                     ? 'Prévision avant validation — aucune écriture en base.'
                     : 'Import terminé — les écritures ont été appliquées en base.'}
               </p>
            </div>
            <button
               type="button"
               className="button-link"
               onClick={() =>
                  downloadCsv(
                     `rapport-import-${report.dryRun ? 'simulation' : 'resultat'}.csv`,
                     [
                        ['Ligne', 'Matricule', 'Statut', 'Message', 'Avertissements'],
                        ...results.map((item) => [
                           item.row,
                           item.matricule || '',
                           statusLabel(item.status, report.dryRun),
                           item.message || '',
                           (item.warnings || []).join(' ; '),
                        ]),
                     ]
                  )
               }>
               Télécharger le rapport
            </button>
         </div>

         <div className="import-summary" role="group" aria-label="Résumé des opérations">
            {summaryItems.map((item) => (
               <div key={item.label} className={`import-summary-item ${item.className}`}>
                  <strong>{item.value}</strong>
                  <span>{item.label}</span>
               </div>
            ))}
         </div>

         {!report.dryRun &&
            (report.accountsCreated > 0 || report.enrollmentsCreated > 0) && (
               <div className="import-report-extras">
                  {report.accountsCreated > 0 && (
                     <span>{report.accountsCreated} compte(s) créé(s)</span>
                  )}
                  {report.enrollmentsCreated > 0 && (
                     <span>{report.enrollmentsCreated} dossier(s) scolaire(s) créé(s)</span>
                  )}
               </div>
            )}

         <div className="table-scroll">
            <table className="data-table import-table">
               <thead>
                  <tr>
                     <th>Ligne</th>
                     <th>Matricule</th>
                     <th>Statut</th>
                     <th>Message / avertissements</th>
                  </tr>
               </thead>
               <tbody>
                  {importPagination.pageItems.map((item) => (
                     <tr key={item.row}>
                        <td>{item.row}</td>
                        <td>{item.matricule || '—'}</td>
                        <td>
                           <span
                              className={`status-pill ${
                                 item.status === 'FAILED'
                                    ? 'status-rejected'
                                    : report.dryRun
                                      ? 'status-pending'
                                      : 'status-active'
                              }`}>
                              {statusLabel(item.status, report.dryRun)}
                           </span>
                        </td>
                        <td>
                           {item.message || '—'}
                           {item.warnings?.length ? (
                              <>
                                 {' '}
                                 <TriangleAlert size={13} strokeWidth={1.8} aria-hidden="true" />{' '}
                                 {item.warnings.join(' ; ')}
                              </>
                           ) : ''}
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
         <Pagination pagination={importPagination} label="lignes" />
      </div>
   );
}

export { ImportReport };
