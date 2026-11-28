import { Pagination } from '../../../components/Pagination.jsx';
import { usePagination } from '../../../utils/usePagination.js';
import { downloadCsv } from '../../utils/import.js';
import { TriangleAlert } from 'lucide-react';

function ImportReport({ report, title }) {
   const importPagination = usePagination(report.results, { pageSize: 20, resetKey: report.title });
   const stats = report.dryRun
      ? {
           created: report.results.filter((item) => item.status === 'WOULD_CREATE').length,
           updated: report.results.filter((item) => item.status === 'WOULD_UPDATE').length,
           failed: report.results.filter((item) => item.status === 'FAILED').length,
        }
      : report;

   return (
      <div className="import-report">
         <div className="import-report-heading">
            <h4>{title}</h4>
            <button
               type="button"
               className="button-link"
               onClick={() =>
                  downloadCsv(
                     `rapport-import-${report.dryRun ? 'simulation' : 'resultat'}.csv`,
                     [
                        ['Ligne', 'Matricule', 'Statut', 'Message', 'Avertissements'],
                        ...report.results.map((item) => [
                           item.row,
                           item.matricule || '',
                           item.status,
                           item.message || '',
                           (item.warnings || []).join(' ; '),
                        ]),
                     ]
                  )
               }>
               Télécharger le rapport
            </button>
         </div>
         <div className="import-stats">
            <span>{report.total} ligne(s)</span>
            <span className="stat-ok">{stats.created} à créer / créé(s)</span>
            <span>{stats.updated} à mettre à jour / mis à jour</span>
            <span className="stat-bad">{stats.failed} en échec</span>
            {report.accountsCreated > 0 && <span>{report.accountsCreated} compte(s) créé(s)</span>}
            {report.enrollmentsCreated > 0 && (
               <span>{report.enrollmentsCreated} dossier(s) scolaire(s) créé(s)</span>
            )}
         </div>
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
                                    : 'status-active'
                              }`}>
                              {item.status}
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
