import { ArrowRight, Check, FileSpreadsheet, FileText, GraduationCap, SquarePen } from 'lucide-react';

function OverviewHero({
   user,
   dashboard,
   roleLabel,
   selectedYearId,
   loadingYear,
   onYearChange,
   onNavigate,
}) {
   const settings = {
      ADMIN: {
         text: 'Gardez une vue claire sur les inscriptions et le fonctionnement de l’établissement.',
         action: 'Traiter les inscriptions',
         panel: 'enrollments',
         icon: Check,
      },
      DIRECTEUR_ETUDES: {
         text: 'Pilotez les classes, les évaluations et la progression pédagogique.',
         action: 'Ouvrir la pédagogie',
         panel: 'pedagogy',
         icon: GraduationCap,
      },
      DIRECTEUR_SCOLARITE: {
         text: 'Suivez les dossiers d’inscription et l’organisation des élèves.',
         action: 'Gérer les inscriptions',
         panel: 'enrollments',
         icon: FileText,
      },
      ENSEIGNANT: {
         text: 'Retrouvez vos évaluations et poursuivez la saisie des notes.',
         action: 'Accéder à mes évaluations',
         target: 'teacher-workspace',
         icon: SquarePen,
      },
      ELEVE: {
         text: 'Consultez vos résultats et retrouvez rapidement votre relevé scolaire.',
         action: 'Voir mes résultats',
         target: 'student-results',
         icon: FileSpreadsheet,
      },
   }[user.role];
   const pendingCount =
      user.role === 'ADMIN'
         ? dashboard.enrollments?.pending
         : user.role === 'DIRECTEUR_SCOLARITE'
           ? dashboard.enrollmentStatuses?.pending
           : user.role === 'DIRECTEUR_ETUDES'
             ? dashboard.gradeStatuses?.SUBMITTED
             : null;
   const action = () =>
      settings.target
         ? document
              .getElementById(settings.target)
              ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
         : onNavigate(settings.panel);

   return (
      <section className="overview-hero">
         <div className="overview-hero-copy">
            <p className="eyebrow">VOTRE ESPACE · {roleLabel.toUpperCase()}</p>
            <h2>Bonjour {user.firstName || 'et bienvenue'}.</h2>
            <p>{settings.text}</p>
         </div>
         <div className="overview-hero-side">
            {dashboard.academicYears?.length > 0 && (
               <label className="overview-year-picker">
                  Année scolaire
                  <select
                     value={selectedYearId}
                     disabled={loadingYear}
                     onChange={(event) => onYearChange(event.target.value)}>
                     {dashboard.academicYears.map((year) => (
                        <option key={year._id} value={year._id}>
                           {year.label}
                           {year.status === 'ACTIVE' ? ' · En cours' : ''}
                        </option>
                     ))}
                  </select>
               </label>
            )}
            <div className="overview-hero-action">
               <span aria-hidden="true">
                  <settings.icon size={18} strokeWidth={1.8} />
               </span>
               <div>
                  <small>
                     {pendingCount == null
                        ? 'ACCÈS RAPIDE'
                        : `${pendingCount} À SUIVRE`}
                  </small>
                  <strong>
                     {loadingYear
                        ? 'Actualisation…'
                        : pendingCount == null
                          ? settings.action
                          : pendingCount
                            ? 'Une action vous attend'
                            : 'Tout est à jour'}
                  </strong>
               </div>
               <button
                  type="button"
                  aria-label={settings.action}
                  onClick={action}>
                  <ArrowRight size={17} strokeWidth={2} />
               </button>
            </div>
         </div>
      </section>
   );
}

export { OverviewHero };
