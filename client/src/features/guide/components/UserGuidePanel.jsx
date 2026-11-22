import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { ROLE_GUIDES } from '../../../shared/constants/roleGuides.js';

function UserGuidePanel({ role, dashboard, onNavigate }) {
   const guide = ROLE_GUIDES[role];
   if (!guide) return null;

   let currentContext = '';
   if (role === 'ADMIN') {
      const pending = dashboard.enrollments?.pending || 0;
      currentContext = pending
         ? `${pending} inscription${pending === 1 ? '' : 's'} en attente de votre décision.`
         : 'Aucune inscription n’attend actuellement votre décision.';
   } else if (role === 'DIRECTEUR_ETUDES') {
      const submitted = dashboard.gradeStatuses?.SUBMITTED || 0;
      currentContext = submitted
         ? `${submitted} note${submitted === 1 ? '' : 's'} soumise${submitted === 1 ? '' : 's'} à contrôler.`
         : 'Aucune note soumise n’attend actuellement votre contrôle.';
   } else if (role === 'DIRECTEUR_SCOLARITE') {
      const pending = dashboard.enrollmentStatuses?.pending || 0;
      const rejected = dashboard.enrollmentStatuses?.rejected || 0;
      currentContext = `${pending} dossier${pending === 1 ? '' : 's'} en attente · ${rejected} correction${rejected === 1 ? '' : 's'} à reprendre.`;
   } else if (role === 'ENSEIGNANT') {
      const evaluationCount = dashboard.evaluations?.length || 0;
      currentContext = evaluationCount
         ? `${evaluationCount} évaluation${evaluationCount === 1 ? '' : 's'} disponible${evaluationCount === 1 ? '' : 's'} dans votre espace.`
         : 'Aucune évaluation disponible pour le moment. Vérifiez vos affectations ou contactez la direction des études.';
   } else {
      const results = dashboard.results || [];
      const provisional = results.filter(
         (result) => result.status === 'PROVISIONAL'
      ).length;
      currentContext = results.length
         ? `${results.length} relevé${results.length === 1 ? '' : 's'} disponible${results.length === 1 ? '' : 's'} · ${provisional} provisoire${provisional === 1 ? '' : 's'}.`
         : 'Aucun relevé n’est disponible pour le moment.';
   }

   return (
      <section className="guide-page">
         <div className="guide-hero">
            <div className="guide-hero-copy">
               <p className="eyebrow">GUIDE PERSONNALISÉ</p>
               <span className="guide-role-tag">{guide.label}</span>
               <h2>Bienvenue dans votre guide</h2>
               <p>{guide.intro}</p>
            </div>
            <div className="guide-context">
               <span className="guide-context-icon" aria-hidden="true"><Sparkles size={20} strokeWidth={1.7} /></span>
               <div>
                  <strong>Votre situation</strong>
                  <p>{currentContext}</p>
               </div>
            </div>
         </div>
         <div className="panel guide-access-note">
            <strong>Avant de commencer</strong>
            <p>
               Connectez-vous avec votre compte. Si vous utilisez un mot de
               passe provisoire, remplacez-le lors de la première connexion
               avant de suivre les étapes ci-dessous.
            </p>
         </div>
         <div className="guide-layout">
            <section className="panel guide-steps-panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">PARCOURS CONSEILLÉ</p>
                     <h3>Comment utiliser votre espace</h3>
                  </div>
                  <span className="guide-step-count">
                     {guide.steps.length} étapes
                  </span>
               </div>
               <div className="guide-steps">
                  {guide.steps.map((step, index) => (
                     <article className="guide-step" key={step.title}>
                        <span className="guide-step-number">
                           {String(index + 1).padStart(2, '0')}
                        </span>
                        <div className="guide-step-content">
                           <h4>{step.title}</h4>
                           <p>{step.text}</p>
                           <button
                              className="guide-link"
                              onClick={() =>
                                 onNavigate(step.panel, step.studyView)
                              }>
                              {step.action}
                              <span aria-hidden="true"><ArrowRight size={14} strokeWidth={2} /></span>
                           </button>
                        </div>
                     </article>
                  ))}
               </div>
            </section>
            <aside className="panel guide-tips-panel">
               <div className="panel-heading">
                  <div>
                     <p className="eyebrow">À GARDER EN TÊTE</p>
                     <h3>Conseils utiles</h3>
                  </div>
               </div>
               <ul>
                  {guide.tips.map((tip) => (
                     <li key={tip}>
                        <span aria-hidden="true"><Check size={14} strokeWidth={2.2} /></span>
                        {tip}
                     </li>
                  ))}
               </ul>
               <div className="guide-help-card">
                  <span>Besoin d’aide ?</span>
                  <p>
                     Contactez le responsable de votre service en précisant
                     votre rôle et l’écran concerné.
                  </p>
               </div>
            </aside>
         </div>
      </section>
   );
}

export { UserGuidePanel };
