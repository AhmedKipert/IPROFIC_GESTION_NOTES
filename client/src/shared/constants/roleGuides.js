

const ROLE_GUIDES = {
   ADMIN: {
      label: 'Administrateur général',
      intro: 'Préparez le cadre scolaire, ouvrez les accès, puis suivez les dossiers et les opérations dans l’ordre.',
      steps: [
         {
            title: 'Préparer les référentiels',
            text: 'Dans Paramétrage, créez ou activez d’abord l’année scolaire, les programmes et les classes. La Direction des études pourra ensuite configurer les matières et les barèmes.',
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
            title: 'Traiter les inscriptions',
            text: 'Consultez les dossiers soumis, vérifiez les informations, puis approuvez-les ou rejetez-les avec un motif. Les élèves approuvés pourront apparaître dans les classes et les évaluations.',
            panel: 'enrollments',
            action: 'Traiter les dossiers',
         },
         {
            title: 'Vérifier les classes et les effectifs',
            text: 'Après le traitement des dossiers, consultez la liste des élèves par classe et leur statut d’inscription.',
            panel: 'classes',
            action: 'Parcourir les classes',
         },
         {
            title: 'Consulter les effectifs',
            text: 'Contrôlez le nombre d’élèves inscrits et leur répartition par programme et par classe.',
            panel: 'headcount',
            action: 'Voir les effectifs',
         },
         {
            title: 'Traiter les demandes de correction',
            text: 'Lorsque la Direction des études demande la réouverture d’une note verrouillée, examinez la demande et autorisez-la ou refusez-la.',
            panel: 'exceptions',
            action: 'Examiner les demandes',
         },
         {
            title: 'Consulter les résultats et les bulletins',
            text: 'Consultez les résultats par classe après leur validation par la Direction des études.',
            panel: 'results',
            action: 'Consulter les résultats',
         },
         {
            title: 'Rechercher un bulletin',
            text: 'Lorsque les résultats sont définitifs, recherchez le bulletin de l’élève concerné et utilisez son option d’impression.',
            panel: 'documents',
            action: 'Ouvrir les bulletins',
         },
         {
            title: 'Vérifier les opérations sensibles',
            text: 'Utilisez le journal d’audit pour retrouver les changements importants et les décisions prises dans l’application.',
            panel: 'audit',
            action: 'Ouvrir le journal',
         },
      ],
      tips: [
         'Respectez l’ordre année scolaire → programmes → classes avant de traiter les inscriptions.',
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
            title: 'Consulter les classes',
            text: 'Vérifiez les élèves inscrits dans les classes lorsque vous contrôlez une affectation ou une évaluation.',
            panel: 'classes',
            action: 'Parcourir les classes',
         },
         {
            title: 'Consulter les effectifs',
            text: 'Consultez la répartition des élèves par programme et par classe.',
            panel: 'headcount',
            action: 'Voir les effectifs',
         },
      ],
      tips: [
         'Vérifiez les coefficients et le barème avant de créer les évaluations.',
         'Seuls les élèves avec une inscription approuvée sont disponibles dans une classe.',
         'Une évaluation clôturée ne peut plus recevoir de notes ; les résultats définitifs ne peuvent pas être modifiés.',
      ],
   },
   DIRECTEUR_SCOLARITE: {
      label: 'Direction de la scolarité',
      intro: 'Vérifiez les référentiels disponibles, créez les dossiers d’élèves et suivez leur validation dans l’ordre.',
      steps: [
         {
            title: 'Vérifier les informations scolaires',
            text: 'Avant de créer un dossier, confirmez auprès de la Direction des études que l’année, le programme et la classe concernés sont disponibles.',
            panel: 'enrollments',
            action: 'Ouvrir les inscriptions',
         },
         {
            title: 'Enregistrer l’élève',
            text: 'Dans Inscriptions, créez son dossier personnel en renseignant soigneusement le matricule et les informations demandées.',
            panel: 'enrollments',
            action: 'Enregistrer un élève',
         },
         {
            title: 'Créer et soumettre son inscription',
            text: 'Sélectionnez l’élève, l’année scolaire, le programme et la classe. Vérifiez les informations puis soumettez le dossier à l’approbation.',
            panel: 'enrollments',
            action: 'Créer une inscription',
         },
         {
            title: 'Suivre la décision',
            text: 'Consultez l’état du dossier. Si l’inscription est rejetée, lisez le motif, corrigez les informations concernées et soumettez-la de nouveau.',
            panel: 'enrollments',
            action: 'Suivre les dossiers',
         },
         {
            title: 'Vérifier les classes et les effectifs',
            text: 'Une fois les inscriptions approuvées, consultez la liste des élèves de chaque classe et leur statut.',
            panel: 'classes',
            action: 'Parcourir les classes',
         },
         {
            title: 'Consulter les effectifs',
            text: 'Contrôlez le nombre d’élèves inscrits et leur répartition par programme et par classe.',
            panel: 'headcount',
            action: 'Voir les effectifs',
         },
      ],
      tips: [
         'Vérifiez le matricule et l’année avant de créer l’inscription.',
         'Un élève ne peut avoir qu’une inscription par année scolaire.',
         'Un dossier en attente ou rejeté ne donne pas accès aux évaluations de la classe.',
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
            title: 'Vérifier la liste puis saisir les notes',
            text: 'La liste comprend les élèves dont l’inscription est approuvée. Respectez le barème affiché et enregistrez chaque note.',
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
      ],
      tips: [
         'Enregistrez les notes avant de soumettre l’évaluation.',
         'Seuls les élèves dont l’inscription est approuvée figurent dans la liste.',
         'Une évaluation clôturée ou une note verrouillée ne peut pas être modifiée depuis votre espace.',
      ],
   },
   ELEVE: {
      label: 'Élève',
      intro: 'Retrouvez votre dossier, consultez les résultats par module et imprimez un relevé lorsque nécessaire.',
      steps: [
         {
            title: 'Vérifier votre dossier',
            text: 'Depuis le tableau de bord, vérifiez votre matricule, vos inscriptions et les classes associées.',
            panel: 'overview',
            action: 'Ouvrir mon tableau de bord',
         },
         {
            title: 'Ouvrir vos résultats',
            text: 'Accédez à vos relevés disponibles et choisissez l’année ou l’inscription que vous souhaitez consulter.',
            panel: 'overview',
            action: 'Revenir à mes résultats',
         },
         {
            title: 'Choisir le module et lire les notes',
            text: 'Consultez d’abord la moyenne générale et les moyennes par module, puis sélectionnez Module 1 ou Module 2 pour lire les résultats matière par matière.',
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
         'Si une inscription ou un résultat manque, adressez-vous à la scolarité de votre établissement.',
         'Le relevé imprimé indique s’il est provisoire ou définitif.',
      ],
   },
};

export { ROLE_GUIDES };
