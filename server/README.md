# Serveur Gestion des Notes

## Premier démarrage

1. Copiez `.env.example` vers `.env`, puis configurez MongoDB et un secret JWT aléatoire.
2. Renseignez temporairement `ADMIN_FIRST_NAME`, `ADMIN_LAST_NAME`, `ADMIN_EMAIL` et `ADMIN_PASSWORD`. Ce compte est le premier compte de l’application et son rôle est `ADMIN` (Administrateur général). Le mot de passe initial doit contenir au moins 12 caractères.
3. Depuis le dossier `server`, lancez `npm run bootstrap:admin` une seule fois, avant toute création d’autre compte.
4. Supprimez ensuite `ADMIN_PASSWORD` du fichier `.env`, puis lancez `npm run dev`.

Le bootstrap refuse une base qui contient déjà des utilisateurs sans ADMIN et n'écrase aucun compte. Le premier Administrateur général devra changer son mot de passe après sa première connexion.

### Migration des bases existantes

Si la base contient encore d'anciens dossiers en attente ou rejetés, lancez `npm run migrate:enrollments`. Cette migration non destructive active ces dossiers pour qu'ils apparaissent dans les classes, les résultats et les bulletins ; elle ne touche ni aux comptes ni aux notes. `npm run migrate:enrollments -- --dry-run` permet de prévisualiser le nombre de dossiers concernés.

## Routes d’authentification et comptes

- `POST /api/auth/login` : connexion avec email et mot de passe.
- `POST /api/auth/change-password` : changement du mot de passe courant.
- `POST /api/auth/forgot-password` et `POST /api/auth/reset-password` : demande et confirmation d’une réinitialisation par lien email à usage unique (valable une heure).
- Les comptes élèves sont créés par l'import (`POST /api/import/students`) ; il n'existe plus d'auto-inscription.
- `GET /api/students/me` : profil et dossiers scolaires actifs de l’élève connecté.
- `GET /api/students/roster` : annuaire en lecture seule des dossiers scolaires actifs, filtrable par classe, année et filière (ADMIN, scolarité, études, enseignant). La fiche élève inclut l'INA, utilisé par les résultats et les attestations.
- Les anciennes routes `/api/enrollments` et `/api/auth/register-student` ont été supprimées ; le modèle `Enrollment` reste une clé technique interne des notes et résultats.
- `GET /api/users` : liste des comptes, ADMIN uniquement.
- `POST /api/users` : création d’un compte du personnel par un ADMIN. La réponse contient le mot de passe temporaire, à transmettre de façon sécurisée.
- `PATCH /api/users/:id/status` : activation, blocage ou désactivation par un ADMIN.
- `POST /api/users/teachers` : création d’un compte enseignant par le Directeur des études.
- `GET /api/users/teachers` : liste des comptes enseignants actifs, ADMIN ou Directeur des études.
- `/api/subjects` et `PUT /api/subjects/configurations` : matières et paramètres par année, programme et niveau. Le barème d’une configuration ne peut plus changer une fois une évaluation créée pour cette matière.
- `PATCH /api/programs/:id/status` et `PATCH /api/classes/:id/status` : activation ou désactivation des référentiels par l’ADMIN ou le Directeur des études; les changements sont audités.
- `/api/academic-settings` : barème global, seuil d’admission et règles de calcul par année, programme et niveau.
- `/api/teaching-assignments` : affectations aux enseignants ; un enseignant ne voit que les siennes.
- `/api/evaluations` : évaluations `NORMAL` ou `RETAKE` liées à une affectation.
- `PATCH /api/evaluations/:id/close` : clôture d’une évaluation par le Directeur des études, avec audit.
- `GET /api/evaluations/:id/roster` : liste des élèves approuvés de la classe, visible au Directeur des études et à l’enseignant affecté.
- `/api/evaluations/:id/grades` et `/api/evaluations/:id/submit` : saisie et soumission des notes par l’enseignant affecté.
- `/api/grades/:id/review` et `/api/grades/:id/lock` : contrôle et verrouillage par le Directeur des études.
- `POST /api/grades/:id/correction-requests` : demande motivée de réouverture d’une note verrouillée par le Directeur des études.
- `GET /api/grades/correction-requests` et `PATCH /api/grades/:id/correction-requests/:requestId/review` : file des demandes réservée à l’ADMIN; l’autorisation rouvre la note à l’enseignant affecté, le refus la laisse verrouillée, et chaque décision est auditée.
- `/api/results/my` : résultats de l’élève connecté ; les résultats provisoires sont calculés avec les seules notes saisies, et les résultats définitifs exigent la validation complète.
- `GET /api/results/students/:id` : résultat d'un dossier scolaire actif (remplace l'ancien `/api/results/enrollments/:id`). La moyenne annuelle est la moyenne des deux modules ; la réponse expose aussi `annualAverage`, `appreciation`, `overallAverage` et `retakeAdjustedAverage`.
- `POST /api/results/finalize` : validation et verrouillage en lot par le Directeur des études, limités à une année et éventuellement une classe.
- `GET /api/audit-logs` : journal des actions sensibles, ADMIN uniquement.
- `GET /api/dashboard/me` : indicateurs adaptés au rôle de l’utilisateur connecté.

Toutes les routes protégées utilisent un jeton `Bearer`. Les comptes bloqués ou désactivés ne peuvent pas se connecter. Les comptes avec `mustChangePassword` ne peuvent pas utiliser les routes métier avant d’avoir changé leur mot de passe.

### Envoi des liens de réinitialisation

Configurez `RESEND_API_KEY` et `MAIL_FROM` dans le `.env` du serveur. `MAIL_FROM` doit être une adresse autorisée par Resend. Le `.env.example` contient les deux variables à compléter. La demande affiche toujours la même réponse afin de ne pas révéler si une adresse est enregistrée.

Le rattrapage est exposé à titre informatif via `retakeAdjustedAverage` (moyenne de la moyenne annuelle et des notes de rattrapage). La décision officielle et l'export restent calculés sur la moyenne annuelle des deux modules, comme dans le classeur fourni par l'école.
