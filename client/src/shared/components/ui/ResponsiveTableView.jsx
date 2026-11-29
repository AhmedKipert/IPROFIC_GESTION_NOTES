/**
 * Enveloppe un tableau et sa version cartes.
 *
 * Le tableau reste toujours dans le DOM (indispensable pour l’impression A4),
 * seule l’affichage écran est piloté par `data-view`.
 */
function ResponsiveTableView({
   viewMode = 'table',
   table,
   cards,
   children,
   className = '',
}) {
   const tableContent = table ?? children;
   return (
      <div className={`responsive-table ${className}`.trim()} data-view={viewMode}>
         <div className="responsive-table-table">{tableContent}</div>
         <div className="responsive-table-cards">{cards}</div>
      </div>
   );
}

/** Grille de cartes construite à partir de la même source de données que le tableau. */
function RecordCardGrid({
   items = [],
   renderCard,
   getKey,
   emptyMessage = 'Aucune donnée à afficher.',
}) {
   if (!items.length) {
      return <p className="record-card-empty">{emptyMessage}</p>;
   }

   return (
      <div className="record-card-grid">
         {items.map((item, index) => (
            <article
               className="record-card"
               key={
                  getKey
                     ? getKey(item, index)
                     : item?._id || item?.id || item?.enrollment || index
               }>
               {renderCard(item, index)}
            </article>
         ))}
      </div>
   );
}

export { RecordCardGrid, ResponsiveTableView };
