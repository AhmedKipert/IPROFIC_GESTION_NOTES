import { ArrowRight, CircleHelp, FileSpreadsheet, FileText, GraduationCap, School, SquarePen, UserRound, UsersRound } from 'lucide-react';

function OverviewShortcuts({ role, onNavigate }) {
   const shortcuts =
      {
         ADMIN: [
            {
               label: 'Inscriptions',
               detail: 'Examiner les dossiers',
               panel: 'enrollments',
               icon: FileText,
            },
            {
               label: 'Classes et élèves',
               detail: 'Parcourir les classes',
               panel: 'classes',
               icon: School,
            },
            {
               label: 'Effectifs',
               detail: 'Voir les répartitions',
               panel: 'headcount',
               icon: UsersRound,
            },
            {
               label: 'Utilisateurs',
               detail: 'Gérer les comptes',
               panel: 'users',
               icon: UserRound,
            },
         ],
         DIRECTEUR_ETUDES: [
            {
               label: 'Pédagogie',
               detail: 'Évaluations et notes',
               panel: 'pedagogy',
               icon: GraduationCap,
            },
            {
               label: 'Classes et élèves',
               detail: 'Consulter les classes',
               panel: 'classes',
               icon: School,
            },
            {
               label: 'Documents scolaires',
               detail: 'Rechercher un bulletin',
               panel: 'documents',
               icon: FileText,
            },
            {
               label: 'Effectifs',
               detail: 'Voir les répartitions',
               panel: 'headcount',
               icon: UsersRound,
            },
         ],
         DIRECTEUR_SCOLARITE: [
            {
               label: 'Inscriptions',
               detail: 'Suivre les dossiers',
               panel: 'enrollments',
               icon: FileText,
            },
            {
               label: 'Classes et élèves',
               detail: 'Consulter les classes',
               panel: 'classes',
               icon: School,
            },
            {
               label: 'Effectifs',
               detail: 'Voir les répartitions',
               panel: 'headcount',
               icon: UsersRound,
            },
         ],
         ENSEIGNANT: [
            {
               label: 'Mes évaluations',
               detail: 'Saisir et soumettre les notes',
               target: 'teacher-workspace',
               icon: SquarePen,
            },
            {
               label: 'Guide d’utilisation',
               detail: 'Consulter les étapes de saisie',
               panel: 'guide',
               icon: CircleHelp,
            },
         ],
         ELEVE: [
            {
               label: 'Mes résultats',
               detail: 'Consulter et imprimer mes relevés',
               target: 'student-results',
               icon: FileSpreadsheet,
            },
            {
               label: 'Guide d’utilisation',
               detail: 'Comprendre mes résultats',
               panel: 'guide',
               icon: CircleHelp,
            },
         ],
      }[role] || [];

   const activate = (shortcut) => {
      if (shortcut.target)
         document
            .getElementById(shortcut.target)
            ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      else onNavigate(shortcut.panel);
   };

   return (
      <section className="overview-shortcuts">
         <div className="overview-section-heading">
            <div>
               <p className="eyebrow">POUR ALLER PLUS VITE</p>
               <h3>Accès rapides</h3>
            </div>
         </div>
         <div className="overview-shortcut-grid">
            {shortcuts.map((shortcut) => (
               <button
                  type="button"
                  className="overview-shortcut"
                  key={shortcut.label}
                  onClick={() => activate(shortcut)}>
                  <span className="overview-shortcut-icon" aria-hidden="true">
                     <shortcut.icon size={18} strokeWidth={1.8} />
                  </span>
                  <span className="overview-shortcut-copy">
                     <strong>{shortcut.label}</strong>
                     <small>{shortcut.detail}</small>
                  </span>
                  <span className="overview-shortcut-arrow" aria-hidden="true">
                     <ArrowRight size={16} strokeWidth={2} />
                  </span>
               </button>
            ))}
         </div>
      </section>
   );
}

export { OverviewShortcuts };
