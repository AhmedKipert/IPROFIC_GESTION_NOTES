const ROLE_GUIDES = {
   ADMIN: {
      label: 'Administrateur général',
      intro: 'Préparez le cadre scolaire, ouvrez les accès, puis suivez les notes et les résultats.',
      steps: [
         {
            title: 'Préparer les référentiels',
            text: 'Dans Paramétrage, créez ou activez d’abord l’année scolaire, les programmes et les classes. La Direction des études configurera ensuite les matières et les barèmes.',
            panel: 'setup',
            action: 'Ouvrir le paramétrage',
         },
         {
            title: 'Créer les comptes du personnel',
            text: 'Dans Utilisateurs, créez les comptes nécessaires et attribuez à chacun le rôle correspondant à ses responsabilités.',
            panel: 'users',
            action: 'Gérer les comptes',
         },
         {
            title: 'Importer les élèves',
            text: 'Depuis Classes et élèves, téléchargez le modèle, remplissez-le puis importez la liste. Les comptes et les dossiers scolaires sont créés automatiquement.',
            panel: 'classes',
            action: 'Ouvrir classes et élèves',
         },
         {
            title: 'Traiter les demandes de correction',
            text: 'Lorsque la Direction des études demande la réouverture d’une note verrouillée, examinez la demande et autorisez-la ou refusez-la.',
            panel: 'exceptions',
            action: 'Examiner les demandes',
         },
         {
            title: 'Consulter les résultats et les bulletins',
            text: 'Consultez les résultats par classe après leur validation par la Direction des études, puis recherchez le bulletin d’un élève.',
            panel: 'results',
            action: 'Consulter les résultats',
         },
         {
            title: 'Suivre les statistiques',
            text: 'Ouvrez Statistiques pour suivre les comptes, les classes, les notes et l’activité récente de l’application.',
            panel: 'stats',
            action: 'Ouvrir les statistiques',
         },
         {
            title: 'Vérifier les opérations sensibles',
            text: 'Utilisez le journal d’audit pour retrouver les changements importants et les décisions prises dans l’application.',
            panel: 'audit',
            action: 'Ouvrir le journal',
         },
      ],
      tips: [
         'Respectez l’ordre année scolaire → programmes → classes avant d’importer les élèves.',
         'Attribuez uniquement le rôle nécessaire à chaque compte et transmettez les accès de façon sécurisée.',
         'Une année clôturée reste consultable, mais ses données ne peuvent plus être modifiées.',
      ],
   },
   DIRECTEUR_ETUDES: {
      label: 'Direction des études',
      intro: 'Préparez l’organisation pédagogique, puis suivez le cycle complet des notes jusqu’aux résultats définitifs.',
      steps: [
         {
            title: 'Vérifier l’année, les programmes et les classes',
            text: 'Avant de configurer les matières, confirmez que l’année scolaire, les programmes et les classes ont été créés et activés dans Paramétrage.',
            panel: 'setup',
            action: 'Vérifier le paramétrage',
         },
         {
            title: 'Définir les règles générales de calcul',
            text: 'Définissez une seule fois le barème, le seuil et la méthode de calcul communs à toutes les classes, tous les programmes et tous les niveaux.',
            panel: 'pedagogy',
            studyView: 'settings',
            action: 'Définir le barème commun',
         },
         {
            title: 'Créer les matières et leurs paramètres',
            text: 'À la création, renseignez l’année, le programme, le niveau, le coefficient et les règles de calcul. Le même barème général s’applique à toutes les matières.',
            panel: 'pedagogy',
            studyView: 'subjects',
            action: 'Créer les matières',
         },
         {
            title: 'Créer les comptes enseignants',
            text: 'Créez les comptes des enseignants avant de les affecter. Vérifiez leur adresse e-mail pour distinguer les homonymes.',
            panel: 'pedagogy',
            studyView: 'evaluations',
            action: 'Gérer les enseignants',
         },
         {
            title: 'Créer les affectations',
            text: 'Associez chaque enseignant à l’année, au programme, à la classe et à une matière. Créez les affectations nécessaires pour ses autres matières ou classes.',
            panel: 'pedagogy',
            studyView: 'evaluations',
            action: 'Gérer les affectations',
         },
         {
            title: 'Créer et suivre les évaluations',
            text: 'Créez les évaluations à partir des affectations, puis suivez leur état. Clôturez une évaluation lorsqu’elle ne doit plus recevoir de notes.',
            panel: 'pedagogy',
            studyView: 'evaluations',
            action: 'Gérer les évaluations',
         },
         {
            title: 'Contrôler les notes soumises',
            text: 'Ouvrez Notes à contrôler, vérifiez les notes, puis validez-les ou retournez-les à l’enseignant avec un motif. Une note validée peut être verrouillée.',
            panel: 'pedagogy',
            studyView: 'grades',
            action: 'Ouvrir les notes à contrôler',
         },
         {
            title: 'Finaliser les résultats',
            text: 'Après avoir vérifié que toutes les notes requises sont traitées, validez et verrouillez les résultats pour l’année ou la classe concernée.',
            panel: 'results',
            action: 'Finaliser les résultats',
         },
         {
            title: 'Consulter les bulletins',
            text: 'Une fois les résultats définitifs disponibles, recherchez et consultez les bulletins des élèves.',
            panel: 'documents',
            action: 'Ouvrir les bulletins',
         },
         {
            title: 'Suivre les statistiques pédagogiques',
            text: 'Consultez la répartition des notes, les évaluations par module et l’activité de validation dans Statistiques.',
            panel: 'stats',
            action: 'Ouvrir les statistiques',
         },
         {
            title: 'Vérifier les classes',
            text: 'Consultez les élèves d’une classe lorsque vous contrôlez une affectation ou une évaluation.',
            panel: 'classes',
            action: 'Parcourir les classes',
         },
      ],
      tips: [
         'Vérifiez les coefficients et le barème avant de créer les évaluations.',
         'Les élèves disponibles dans une classe proviennent de l’import de la scolarité.',
         'Une évaluation clôturée ne peut plus recevoir de notes ; les résultats définitifs ne peuvent pas être modifiés.',
      ],
   },
   DIRECTEUR_SCOLARITE: {
      label: 'Direction de la scolarité',
      intro: 'Tenez la liste des élèves à jour par import Excel, puis consultez les classes et les résultats.',
      steps: [
         {
            title: 'Vérifier les référentiels',
            text: 'Confirmez auprès de la Direction des études que l’année, le programme et la classe concernés existent avant d’importer.',
            panel: 'setup',
            action: 'Vérifier le paramétrage',
         },
         {
            title: 'Importer la liste des élèves',
            text: 'Dans Classes et élèves, téléchargez le modèle si besoin, choisissez votre fichier, vérifiez la correspondance des colonnes puis lancez l’import.',
            panel: 'classes',
            action: 'Importer des élèves',
         },
         {
            title: 'Contrôler les résultats',
            text: 'Après l’import, ouvrez une classe et vérifiez que les élèves et leurs informations sont correctement renseignés.',
            panel: 'classes',
            action: 'Parcourir les classes',
         },
         {
            title: 'Consulter les résultats',
            text: 'Suivez les moyennes et décisions par classe, puis ouvrez les bulletins individuels lorsque les résultats sont disponibles.',
            panel: 'results',
            action: 'Consulter les résultats',
         },
         {
            title: 'Suivre les effectifs',
            text: 'La page Statistiques présente les élèves par filière, la répartition par genre et l’occupation des classes.',
            panel: 'stats',
            action: 'Ouvrir les statistiques',
         },
         {
            title: 'Retrouver un bulletin',
            text: 'Recherchez un élève par matricule dans Documents scolaires et imprimez son bulletin au format A4.',
            panel: 'documents',
            action: 'Ouvrir les bulletins',
         },
      ],
      tips: [
         'Vérifiez le matricule avant chaque import : une ligne existante met à jour la fiche au lieu de la dupliquer.',
         'Un élève est rattaché à une seule classe par année scolaire.',
         'Le rapport d’import signale ligne par ligne les réussites, les avertissements et les échecs.',
      ],
   },
   ENSEIGNANT: {
      label: 'Enseignant',
      intro: 'Suivez ce parcours pour vérifier vos affectations, saisir les notes et les transmettre au contrôle.',
      steps: [
         {
            title: 'Vérifier vos affectations',
            text: 'Depuis votre tableau de bord, vérifiez les années, classes et matières qui vous sont confiées. Si une affectation manque, contactez la Direction des études.',
            panel: 'overview',
            action: 'Revenir à mon tableau de bord',
         },
         {
            title: 'Choisir une évaluation ouverte',
            text: 'Dans votre espace de travail, sélectionnez la classe, la matière et l’évaluation à traiter. Une évaluation clôturée ne peut plus être modifiée.',
            panel: 'overview',
            action: 'Ouvrir mon espace de travail',
         },
         {
            title: 'Saisir les notes',
            text: 'La liste affiche les élèves de la classe. Respectez le barème affiché et enregistrez chaque note.',
            panel: 'overview',
            action: 'Revenir à la saisie',
         },
         {
            title: 'Soumettre l’évaluation',
            text: 'Lorsque la saisie est terminée, soumettez les notes au contrôle de la Direction des études. Vérifiez le statut après l’envoi.',
            panel: 'overview',
            action: 'Revenir à mon espace',
         },
         {
            title: 'Traiter les retours de contrôle',
            text: 'Si une note vous est retournée, lisez le motif, corrigez-la et soumettez-la de nouveau. Pour une note verrouillée, contactez la Direction des études.',
            panel: 'overview',
            action: 'Consulter mon espace de travail',
         },
         {
            title: 'Suivre votre progression',
            text: 'Ouvrez Statistiques pour voir la répartition de vos notes, la saisie par évaluation et votre activité récente.',
            panel: 'stats',
            action: 'Ouvrir mes statistiques',
         },
      ],
      tips: [
         'Enregistrez les notes avant de soumettre l’évaluation.',
         'Une classe vide signale généralement un import d’élèves manquant : contactez la scolarité.',
         'Une évaluation clôturée ou une note verrouillée ne peut pas être modifiée depuis votre espace.',
      ],
   },
   ELEVE: {
      label: 'Élève',
      intro: 'Retrouvez votre classe, consultez les résultats par module et imprimez un relevé lorsque nécessaire.',
      steps: [
         {
            title: 'Vérifier votre dossier',
            text: 'Depuis le tableau de bord, vérifiez votre matricule et la classe associée à votre compte.',
            panel: 'overview',
            action: 'Ouvrir mon tableau de bord',
         },
         {
            title: 'Ouvrir vos résultats',
            text: 'Accédez à vos relevés disponibles et choisissez l’année que vous souhaitez consulter.',
            panel: 'overview',
            action: 'Revenir à mes résultats',
         },
         {
            title: 'Choisir le module et lire les notes',
            text: 'Consultez d’abord la moyenne générale et les moyennes par module, puis sélectionnez 1er module ou 2ème module pour lire les résultats matière par matière.',
            panel: 'overview',
            action: 'Consulter mon relevé',
         },
         {
            title: 'Vérifier le statut puis imprimer',
            text: 'Un relevé provisoire peut signaler des notes manquantes ou en attente de validation. Utilisez le bouton d’impression du relevé lorsque vous souhaitez le conserver.',
            panel: 'overview',
            action: 'Revenir à mes relevés',
         },
      ],
      tips: [
         'Gardez votre matricule pour toute demande auprès de la scolarité.',
         'Si une classe ou un résultat manque, adressez-vous à la scolarité de votre établissement.',
         'Le relevé imprimé indique s’il est provisoire ou définitif.',
      ],
   },
};

export { ROLE_GUIDES };
