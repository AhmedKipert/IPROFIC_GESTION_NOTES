

function TeacherOverview({
   user,
   dashboard,
   token,
   selectedYearId,
   loadingYear,
   onYearChange,
   onRefresh,
}) {
   const assignments = dashboard.assignments || [];
   const evaluations = dashboard.evaluations || [];
   const classCount = new Set(
      assignments.map((assignment) => assignment.class?._id).filter(Boolean)
   ).size;
   const openCount = evaluations.filter(
      (evaluation) => evaluation.status === 'OPEN'
   ).length;
   const pendingCount =
      (dashboard.grades?.DRAFT || 0) +
      (dashboard.grades?.NEEDS_CORRECTION || 0);

   return (
      <div className="teacher-overview" aria-busy={loadingYear}>
         <header className="teacher-overview-hero">
            <div className="teacher-overview-copy">
               <p className="eyebrow">ESPACE ENSEIGNANT</p>
               <h2>Bonjour {user.firstName || 'et bienvenue'}.</h2>
               <p>
                  {classCount
                     ? `${classCount} classe${classCount === 1 ? '' : 's'} affectée${classCount === 1 ? 'e' : 's'} · ${openCount} évaluation${openCount === 1 ? '' : 's'} ouverte${openCount === 1 ? '' : 's'}`
                     : 'Aucune classe affectée pour cette année scolaire.'}
               </p>
            </div>
            <label className="teacher-year-picker">
               Année scolaire
               <select
                  value={selectedYearId}
                  disabled={loadingYear}
                  onChange={(event) => onYearChange(event.target.value)}>
                  {dashboard.academicYears?.map((year) => (
                     <option key={year._id} value={year._id}>
                        {year.label}
                        {year.status === 'ACTIVE' ? ' · En cours' : ''}
                     </option>
                  ))}
               </select>
            </label>
         </header>
         <div
            className="teacher-overview-stats"
            aria-label="Activité pédagogique">
            <article>
               <span>CLASSES</span>
               <strong>{classCount}</strong>
               <small>affectées</small>
            </article>
            <article>
               <span>ÉVALUATIONS</span>
               <strong>{openCount}</strong>
               <small>ouvertes</small>
            </article>
            <article>
               <span>NOTES À TRAITER</span>
               <strong>{pendingCount}</strong>
               <small>brouillons ou corrections</small>
            </article>
            <article>
               <span>NOTES SOUMISES</span>
               <strong>{dashboard.grades?.SUBMITTED || 0}</strong>
               <small>en attente de contrôle</small>
            </article>
         </div>
         {loadingYear && (
            <p className="teacher-overview-loading" role="status">
               Actualisation de l’année scolaire…
            </p>
         )}
         <fieldset
            className="teacher-workspace-fieldset"
            disabled={loadingYear}>
            <TeacherWorkspace
               key={selectedYearId}
               token={token}
               assignments={assignments}
               evaluations={evaluations}
               onRefresh={onRefresh}
            />
         </fieldset>
      </div>
   );
}

export { TeacherOverview };
