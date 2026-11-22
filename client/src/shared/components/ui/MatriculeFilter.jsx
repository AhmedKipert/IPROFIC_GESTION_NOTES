

function MatriculeFilter({ value, onChange, id, count, total }) {
   return (
      <div className="matricule-filter-row">
         <label className="student-search" htmlFor={id}>
            Filtrer par matricule
            <input
               id={id}
               type="search"
               value={value}
               onChange={(event) => onChange(event.target.value)}
               placeholder="Ex. ETU-2026-001"
            />
         </label>
         {Number.isFinite(count) && Number.isFinite(total) && (
            <span className="muted matricule-filter-count">
               {count} / {total}
            </span>
         )}
      </div>
   );
}

export { MatriculeFilter };
