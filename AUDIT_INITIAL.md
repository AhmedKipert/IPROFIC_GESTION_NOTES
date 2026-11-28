# Audit initial — Plateforme GESTION (IPROFIC Nelson Mandela)

> Document d'initialisation produit après lecture complète du code source.
> Aucune correction n'a encore été appliquée : ce document sert de base de travail.
> Date : 18 novembre 2026
>
> **Note historique (28 novembre 2026) :** le présent audit décrit l'état initial.
> Depuis, les parcours « Inscriptions » et « Effectifs » ont été supprimés côté
> front et backend. Les élèves arrivent uniquement par l'import Excel depuis
> « Classes et élèves ». Le modèle `Enrollment` subsiste uniquement comme clé
> technique interne des notes et résultats.
> Les modèles reçus (classement de fin d'année et quatre attestations) ont ensuite
> été intégrés : moyenne annuelle = moyenne des deux modules, rang avec ex æquo,
> appréciation `Admis`/`Ajourné`, export `.xlsx` officiel et attestations A4.

---

## 1. Contexte et périmètre

Application de gestion scolaire et de suivi des notes pour un établissement
d'enseignement supérieur privé en Guinée (IPROFIC Nelson Mandela).

Périmètre fonctionnel couvert :

- Années scolaires, filières (programmes), classes, matières et configurations.
- Comptes utilisateurs et rôles : `ADMIN`, `DIRECTEUR_SCOLARITE`,
  `DIRECTEUR_ETUDES`, `ENSEIGNANT`, `ELEVE`.
- Dossiers élèves, inscriptions (création → validation → resoumission).
- Affectations pédagogiques, évaluations (principales et rattrapage).
- Saisie, contrôle, validation et verrouillage des notes.
- Calcul des résultats, décisions d'admission, finalisation.
- Journal d'audit des actions sensibles.
- Tableaux de bord adaptés au rôle connecté.

## 2. Stack et architecture

| Couche    | Technologie |
|-----------|-------------|
| Frontend  | React 19 + Vite 7 (JavaScript, pas de TypeScript) |
| Backend   | Node.js (ESM) + Express 5 |
| Base      | MongoDB via Mongoose 9 |
| Auth      | JWT (`jsonwebtoken`), bcryptjs, `tokenVersion` |
| Divers    | helmet, cors, morgan, express-validator, nodemon |

Structure :

```
GESTION/
├─ client/   (React + Vite)
│  └─ src/   App.jsx (9 392 lignes), index.css (6 648 lignes), api.js, utils/
└─ server/   (Express)
   └─ src/  app.js, config/, constants/, controllers/, middleware/,
            models/, routes/, services/, utils/, validators/, scripts/
```

Le découpage serveur (models → services → controllers → routes, avec
middlewares `authenticate`/`authorize`/`validate`) est globalement propre et
cohérent pour les domaines récents (auth, notes, résultats).

---

## 3. Points forts

1. **Sécurité de base bien pensée** : helmet, CORS restrictif (allowlist
   d'origines), rate-limiting sur les routes sensibles, mots de passe hachés
   bcrypt (coût 12), `tokenVersion` pour invalider les sessions, `mustChangePassword`.
2. **Autorisations serveur systématiques** : chaque route protégée combine
   `authenticate` + `authorize(...roles)`. Les contrôles ne reposent pas
   uniquement sur le frontend.
3. **Validation d'entrée sérieuse** : `express-validator` sur toutes les routes
   d'écriture + validation Mongoose.
4. **Journal d'audit** sur les actions sensibles, avec rollback du log en cas
   d'échec de sauvegarde.
5. **Modélisation métier riche** : cycle de vie complet des notes
   (`DRAFT → SUBMITTED → VALIDATED → LOCKED` + corrections), règles de calcul
   configurables (moyenne arithmétique/pondérée, coefficients, barèmes).
6. **Intégrité référentielle vérifiée** dans les services (classe ↔ année ↔
   filière, affectation ↔ configuration matière, etc.).
7. **Suppression "logique"** des comptes (`deletedAt`, anonymisation) au lieu
   d'une suppression physique.
8. **Quelques tests unitaires** présents sur les utilitaires critiques
   (calculs de résultats, permissions, validation téléphone).

---

## 4. Faiblesses détectées

### 4.1 Sécurité

| Réf | Sévérité | Description | Emplacement |
|-----|----------|-------------|-------------|
| S1 | **Haute** | Jeton JWT stocké dans `localStorage`/`sessionStorage` → vol possible via XSS. Pas de cookie `httpOnly`. | `client/src/App.jsx` L9284-9346 |
| S2 | **Haute** | `console.log` de chaque requête **et de son body** → mots de passe en clair dans la console du navigateur. | `client/src/api.js` L7-21 |
| S3 | **Haute** | `JWT_SECRET` laissé à la valeur d'exemple ; `.env` contient des identifiants admin réels. Aucun `.env.example` alors que la doc y renvoie. | `server/.env` |
| S4 | Moyenne | Politique de mot de passe faible et incohérente : 8 caractères minimum partout, sauf le bootstrap admin qui en exige 12. Pas d'exigence de complexité ni de vérification contre les fuites connues. | `server/src/validators/auth.validator.js` |
| S5 | Moyenne | Rate-limiter basé sur `req.ip` sans `app.set('trust proxy', …)`. Derrière un reverse proxy, toutes les requêtes partagent l'IP du proxy → soit blocage global abusable (DoS sur le login), soit contournement. Limiteur en mémoire (non partagé entre instances, perdu au redémarrage). | `server/src/middleware/rate-limit.js`, `server/src/app.js` |
| S6 | Basse | Énumération/timing sur `login` : pas de `bcrypt.compare` si l'utilisateur n'existe pas. | `server/src/services/auth.service.js` L18-35 |
| S7 | Basse | Aucune trace d'audit des tentatives de connexion échouées. | `auth.service.js` |
| S8 | Basse | Sessions longues (7 jours) sans refresh ni rotation ; une déconnexion côté client ne révoque pas le jeton côté serveur (sauf changement de mot de passe). | `server/src/config/env.js`, `client/src/App.jsx` |

### 4.2 Fiabilité et intégrité des données

| Réf | Sévérité | Description | Emplacement |
|-----|----------|-------------|-------------|
| R1 | **Haute** | Un caractère `.` parasite en tête de fichier casse la suite de tests serveur (`npm test` échoue). | `server/src/utils/clientOrigin.test.js` L1 |
| R2 | Moyenne | Opérations multi-documents sans transaction (MongoDB non replica set) : création d'inscription (contrôle capacité + insert), `finalizeResults` (boucle validation+verrouillage), suppression élève (rollback manuel complexe). Incohérences possibles en cas d'échec partiel. | `enrollment.service.js`, `result.service.js`, `student.service.js` |
| R3 | Moyenne | Contrôle de capacité de classe racé : `countDocuments` puis `create` sans verrou. Deux inscriptions simultanées peuvent dépasser la capacité. | `enrollment.service.js` L82-101 |
| R4 | Moyenne | Index unique `(student, academicYear)` sur `Enrollment` : impossible de réinscrire un élève dans la même année (réorientation/redoublement intra-année). À confirmer côté métier. | `server/src/models/Enrollment.js` |
| R5 | Basse | `Student.email` non unique → deux élèves peuvent partager une adresse ; seul le premier pourra créer un compte. | `server/src/models/Student.js` |
| R6 | Basse | Les compteurs du tableau de bord admin/études incluent les comptes retirés (filtre `deletedAt` absent). | `dashboard.service.js` L44, L147-151 |
| R7 | Moyenne | **Incohérence doc/code sur les rattrapages** : le README indique qu'ils ne sont pas calculés, mais le code les calcule et les moyenne avec la moyenne générale → risque de décision d'admission erronée. | `README.md` serveur vs `utils/resultCalculations.js` L59-71 |
| R8 | Moyenne | `PUT /api/subjects/configurations` annoncé dans la doc mais **inexistant** → impossible de modifier une configuration matière (coefficient, module) après création. | `server/README.md` vs `routes/subject.routes.js` |

### 4.3 Performance

| Réf | Sévérité | Description | Emplacement |
|-----|----------|-------------|-------------|
| P1 | **Haute** | Calcul des résultats en N+1 requêtes par inscription, refait à chaque affichage. `finalizeResults` boucle `reviewGrade` + `lockGrade` par note (2 écritures d'audit + plusieurs requêtes chacune) → très lent voire timeout sur une promotion entière. | `result.service.js`, `grade.service.js` |
| P2 | Moyenne | Aucune pagination sur `GET /students`, `/enrollments`, `/evaluations`, `/users` → réponses potentiellement volumineuses. | `services/*` |
| P3 | Basse | Tableaux de bord enchaînant de nombreux `distinct`/`countDocuments` (acceptable, à surveiller à l'échelle). | `dashboard.service.js` |

### 4.4 Qualité et maintenabilité

| Réf | Sévérité | Description | Emplacement |
|-----|----------|-------------|-------------|
| Q1 | **Haute** | Monolithe frontend : `App.jsx` = 9 392 lignes, `index.css` = 6 648 lignes. Difficile à maintenir, tester et faire évoluer. | `client/src/` |
| Q2 | Moyenne | Logique de calcul de note dupliquée serveur/client avec de légères divergences (gestion de `''`/`null`). | `utils/resultCalculations.js` vs `client/src/utils/gradeUtils.js` |
| Q3 | Moyenne | Architecture incohérente : certains domaines ont controllers/services, d'autres ont toute la logique inline dans les routes. | `routes/academic-year.routes.js`, `class.routes.js`, `program.routes.js` |
| Q4 | Moyenne | Couverture de tests très faible : ~12 tests unitaires seulement, aucun test d'intégration API, tests front non exécutables (pas de script `test` côté client). | `server/src/**/*.test.js`, `client/src/utils/gradeUtils.test.js` |
| Q5 | Basse | Aucun ESLint côté serveur. | `server/package.json` |
| Q6 | Basse | Routes statiques parfois déclarées après des routes paramétrées (fragile). | `routes/subject.routes.js` |
| Q7 | Basse | Libellés d'audit redondants (`ACADEMIC_SETTINGS_UPDATED` et `GLOBAL_SETTINGS_UPDATED`). | `client/src/App.jsx`, `academic-settings.service.js` |

### 4.5 Configuration, DevOps et documentation

| Réf | Sévérité | Description |
|-----|----------|-------------|
| C1 | **Haute** | Aucun dépôt Git (pas de `.git`), pas de `.gitignore` racine, pas de CI → aucun historique ni rollback. |
| C2 | Moyenne | Pas de `README.md` racine (monorepo non documenté) et pas de `.env.example` malgré la doc. |
| C3 | Moyenne | Pas de scripts racine pour lancer client + serveur ensemble, pas de Docker/Compose, pas de procédure de déploiement. |
| C4 | Moyenne | Logs non structurés, `morgan` uniquement en format `dev`, pas de rotation ni de niveau par environnement. |
| C5 | Basse | Pas de `engines` Node déclaré ; dépendance Resend optionnelle non validée au démarrage (le reset de mot de passe échoue silencieusement si non configuré). |

### 4.6 Fonctionnel (métier établissement)

| Réf | Sévérité | Description |
|-----|----------|-------------|
| F1 | Moyenne | Pas de gestion des absences/assiduité, ni de délibération/jury. |
| F2 | Moyenne | Pas d'export/impression des bulletins et relevés (affichage à l'écran uniquement). |
| F3 | Basse | Inscription autonome élève sans vérification d'email ni anti-robot (captcha). |
| F4 | Basse | Règles de rattrapage non validées métier (cf. R7). |
| F5 | Basse | Périmètre de rôles limité aux 5 rôles actuels (pas de surveillant, bibliothèque, comptabilité, etc.). |

---

## 5. Bugs concrets identifiés

- **B1** — `server/src/utils/clientOrigin.test.js` : caractère `.` parasite ligne 1
  → `npm test` échoue (12/13 tests passent).
- **B2** — `server/README.md` documente `PUT /api/subjects/configurations` qui n'existe pas.
- **B3** — Tableau de bord admin/études : comptage des utilisateurs/enseignants sans filtre `deletedAt`.
- **B4** — README serveur : « les rattrapages ne sont pas calculés » alors que le code les calcule.

---

## 6. Plan d'action priorisé

### P0 — Bloquant / à traiter en premier (rapide, fort impact)

1. Corriger le test cassé **B1** (caractère `.` en tête de `clientOrigin.test.js`).
2. Retirer les `console.log` de `client/src/api.js` (**S2**).
3. Sécuriser la configuration : générer un vrai `JWT_SECRET`, retirer les
   identifiants réels du `.env`, créer `server/.env.example` (**S3/C2**).
4. Initialiser Git (`.git`), ajouter un `.gitignore` racine, faire un premier
   commit (**C1**).

### P1 — Sécurité et fiabilité (important)

5. Stocker le jeton dans un cookie `httpOnly`/`Secure`/`SameSite` **ou**
   durcir l'anti-XSS (CSP) et réduire la durée de vie du jeton (**S1/S8**).
6. Configurer `trust proxy` et rendre le rate-limiter fiable derrière un
   reverse proxy (**S5**).
7. Politique de mot de passe unifiée et renforcée (**S4**).
8. Trancher la règle des rattrapages et aligner code/doc (**R7/B4**).
9. Ajouter/valider l'endpoint de configuration matière (**R8/B2**).
10. Fiabiliser les opérations critiques : transactions MongoDB ou idempotence,
    verrou de capacité de classe (**R2/R3**).
11. Corriger les compteurs `deletedAt` des tableaux de bord (**R6/B3**).

### P2 — Maintenabilité et performance

12. Découper `App.jsx` et `index.css` en composants/pages/modules (**Q1**).
13. Unifier la logique de calcul des notes (une seule source de vérité) (**Q2**).
14. Migrer la logique inline des routes vers controllers/services (**Q3**).
15. Ajouter des tests d'intégration API et un runner de tests front (**Q4**).
16. Paginer les listes et optimiser `finalizeResults` (**P1/P2**).

### P3 — Confort et compléments

17. Logs structurés, CI/CD, Docker/Compose, procédure de déploiement (**C3/C4**).
18. ESLint côté serveur, conventions de routes, nettoyage des libellés (**Q5/Q6/Q7**).
19. Exports PDF des bulletins/relevés, gestion d'assiduité, délibération (**F1/F2**).

---

## 7. Prochaines étapes

1. Valider ce diagnostic et arbitrer les points métier (R4, R7, F1/F2/F5).
2. Définir le périmètre exact de la mission (sécurité seule, refonte front,
   fonctionnalités métier, déploiement…).
3. Traiter les P0 puis P1 par lots, avec vérification (`npm test`, `npm run lint`,
   `npm run build`) après chaque lot.
