import { Alert, Avatar, Box, Button, Chip, Typography } from '@mui/material';
import { ArrowRight, Check, Sparkles } from 'lucide-react';
import { ROLE_GUIDES } from '../../../shared/constants/roleGuides.js';

const eyebrowSx = {
   color: 'primary.main',
   fontSize: 11,
   fontWeight: 800,
   letterSpacing: '.12em',
};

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
      <Box component="section" className="guide-page">
         <Box className="guide-hero">
            <Box className="guide-hero-copy">
               <Typography component="p" sx={eyebrowSx}>
                  GUIDE PERSONNALISÉ
               </Typography>
               <Chip className="guide-role-tag" label={guide.label} color="primary" sx={{ fontWeight: 700 }} />
               <Typography component="h2" sx={{ fontSize: 26, fontWeight: 800, letterSpacing: '-.02em' }}>
                  Bienvenue dans votre guide
               </Typography>
               <Typography sx={{ color: 'text.secondary', fontSize: 14 }}>{guide.intro}</Typography>
            </Box>
            <Box className="guide-context">
               <Avatar variant="rounded" className="guide-context-icon" sx={{ bgcolor: '#d6eee7', color: '#15574f', width: 44, height: 44 }}>
                  <Sparkles size={20} strokeWidth={1.7} />
               </Avatar>
               <Box>
                  <Typography component="strong" sx={{ fontSize: 14, fontWeight: 800 }}>
                     Votre situation
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{currentContext}</Typography>
               </Box>
            </Box>
         </Box>

         <Alert severity="info" className="panel guide-access-note">
            <Typography component="strong" sx={{ fontWeight: 800 }}>
               Avant de commencer
            </Typography>
            <Typography sx={{ fontSize: 13 }}>
               Connectez-vous avec votre compte. Si vous utilisez un mot de
               passe provisoire, remplacez-le lors de la première connexion
               avant de suivre les étapes ci-dessous.
            </Typography>
         </Alert>

         <Box className="guide-layout">
            <Box component="section" className="panel guide-steps-panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={eyebrowSx}>
                        PARCOURS CONSEILLÉ
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                        Comment utiliser votre espace
                     </Typography>
                  </Box>
                  <Chip className="guide-step-count" label={`${guide.steps.length} étapes`} size="small" variant="outlined" />
               </Box>
               <Box className="guide-steps">
                  {guide.steps.map((step, index) => (
                     <Box component="article" className="guide-step" key={step.title}>
                        <Typography component="span" className="guide-step-number">
                           {String(index + 1).padStart(2, '0')}
                        </Typography>
                        <Box className="guide-step-content">
                           <Typography component="h4" sx={{ fontSize: 15, fontWeight: 800 }}>
                              {step.title}
                           </Typography>
                           <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>{step.text}</Typography>
                           <Button
                              className="guide-link"
                              endIcon={<ArrowRight size={14} strokeWidth={2} />}
                              onClick={() => onNavigate(step.panel, step.studyView)}>
                              {step.action}
                           </Button>
                        </Box>
                     </Box>
                  ))}
               </Box>
            </Box>

            <Box component="aside" className="panel guide-tips-panel">
               <Box className="panel-heading">
                  <Box>
                     <Typography component="p" sx={eyebrowSx}>
                        À GARDER EN TÊTE
                     </Typography>
                     <Typography component="h3" sx={{ fontSize: 18, fontWeight: 800 }}>
                        Conseils utiles
                     </Typography>
                  </Box>
               </Box>
               <Box component="ul">
                  {guide.tips.map((tip) => (
                     <Box component="li" key={tip}>
                        <Avatar sx={{ width: 22, height: 22, bgcolor: '#e7f4ef', color: '#15574f' }}>
                           <Check size={14} strokeWidth={2.2} />
                        </Avatar>
                        {tip}
                     </Box>
                  ))}
               </Box>
               <Box className="guide-help-card">
                  <Typography component="span" sx={{ fontWeight: 800, fontSize: 13 }}>
                     Besoin d’aide ?
                  </Typography>
                  <Typography sx={{ color: 'text.secondary', fontSize: 13 }}>
                     Contactez le responsable de votre service en précisant
                     votre rôle et l’écran concerné.
                  </Typography>
               </Box>
            </Box>
         </Box>
      </Box>
   );
}

export { UserGuidePanel };
