# Contexte projet — IPROFIC Gestion des Notes

> Fichier de reprise : dans une nouvelle discussion, dire simplement
> **« Lis `CONTEXTE_PROJET.md` et continue depuis … »**.
> Dernière mise à jour : 29 novembre 2026 (analyse du dépôt et des sessions OpenCode).

## 1. Objectif et état actuel

Application de gestion scolaire recentrée sur les notes, les résultats et les
documents de l'IPROFIC Nelson Mandela (Guinée). L'application est **déployée et
fonctionnelle** : le front appelle l'API sans erreur CORS ni « failed to fetch ».

Architecture active :

```text
Navigateur
   ↓
Cloudflare Pages        → client React/Vite (statique)
   ↓ VITE_API_URL
Render (plan gratuit)   → API Express + Mongoose
   ↓ MONGODB_URI
MongoDB Atlas           → base de données
```

Le Worker Cloudflare (`server/wrangler.jsonc`, `server/src/worker.js`) est
**conservé intact pour plus tard**, mais le front ne l'utilise plus.

## 2. Repères principaux

| Élément | Valeur |
| --- | --- |
| Dépôt | `https://github.com/AhmedKipert/IPROFIC_GESTION_NOTES` |
| Branche | `main` |
| Dernier commit poussé | `4ffd4f9` — « Préparer le backend pour Render et stabiliser le Worker Cloudflare » |
| Pages production | `https://iprofic-gestion-notes.pages.dev` |
| API Render | `https://iprofic-gestion-notes-api.onrender.com` (`/api/health`) |
| Service Render | `srv-dc5u1h6i0phs73f56av0` (région Francfort, plan free, root `server`) |
| Dashboard Render | `https://dashboard.render.com/web/srv-dc5u1h6i0phs73f56av0` |
| API locale (dev) | `http://localhost:5000/api` |
| Front local (dev) | `http://localhost:5173` |

Commande de création du service Render déjà utilisée (ne pas relancer telle quelle) :

```powershell
render services create --name iprofic-gestion-notes-api --type web_service --runtime node --plan free --region frankfurt --repo https://github.com/AhmedKipert/IPROFIC_GESTION_NOTES --branch main --root-directory server --build-command "npm ci" --start-command "node src/server.js" --env-var "MONGODB_URI=..." --env-var "JWT_SECRET=..." --env-var "NODE_ENV=production" --env-var "CLIENT_URL=https://iprofic-gestion-notes.pages.dev" --confirm
```

Les secrets sont dans `server/.env` (non versionné) et dans les variables Render.
**Ne jamais les coller dans le chat ni dans un fichier versionné.**

## 3. Comptes et documents de référence

Mot de passe de démonstration commun : `demo1234` (voir `GUIDE_VALIDATION_MANUELLE.md`
pour la liste complète et le compte administrateur d'origine).

| Email | Rôle |
| --- | --- |
| `admin@iprof.gn` | ADMIN |
| `scolarite@iprof.gn` | DIRECTEUR_SCOLARITE |
| `etudes@iprof.gn` | DIRECTEUR_ETUDES |
| `alpha.barry@iprof.gn` | ENSEIGNANT |
| `mohamedlamine.fofana@iprof.gn` | ELEVE |

Documents à la racine :

- `GUIDE_VALIDATION_MANUELLE.md` : 11 scénarios de validation à suivre à la souris ;
- `GUIDE_ROLES.md` : qui fait quoi, matrice des permissions, dépannage ;
- `IMPORT_ELEVES.md` : format Excel/CSV et règles de l'import ;
- `AUDIT_INITIAL.md` : audit initial (attention : décrit l'état avant les correctifs) ;
- `DEPLOIEMENT_CLOUDFLARE.md` : **à mettre à jour** (décrit encore le Worker comme API active) ;
- `client/AGENTS.md` : conventions de maintenance du front.

## 4. Décisions métier figées

- Suppression définitive des parcours **Inscriptions** et **Effectifs** (front + routes).
  Les élèves arrivent uniquement par l'import Excel/CSV depuis **Classes et élèves**.
- Le modèle `Enrollment` ne subsiste que comme clé technique interne des notes/results.
- **Moyenne annuelle = (MODULE_1 + MODULE_2) / 2**.
- Rang calculé avec **ex æquo** (comme `RANK()` dans Excel).
- Appréciation : **Admis** si la moyenne est strictement supérieure à **9,99**, sinon **Ajourné**.
- Le rattrapage est informatif (`retakeAdjustedAverage`) et ne remplace pas la décision officielle.
- INA affiché dans les résultats, bulletins et attestations ; sinon mention « INA non renseigné ».
- Bulletins sans matière dupliquée ; 4 attestations A4 ; export `.xlsx` au modèle officiel
  (un onglet par filière/niveau) ; `Ctrl+P` sans menu ni pagination.
- Aucune notion de « salle ». Icônes `lucide-react` uniquement.
- `mustChangePassword` bloque toutes les rubriques tant que le mot de passe temporaire
  n'a pas été changé.

## 5. État technique vérifié le 29/11/2026

- `git status` propre, `main` aligné sur `origin/main`.
- `GET /api/health` sur Render répond `200` avec `{"status":"UP"}` et l'en-tête
  CORS `Access-Control-Allow-Origin: https://iprofic-gestion-notes.pages.dev`.
- Pages répond `200` ; le build contenu dans `client/dist` pointe bien vers
  `onrender.com` (ni `localhost`, ni `workers.dev`).
- `client/src/api.js` ne log plus les requêtes ni les bodies (correctif S2 appliqué).
- Tests unitaires serveur : le caractère `.` parasite de `clientOrigin.test.js` est corrigé.
- Front refactorisé : `src/app`, `src/shared`, `src/features` ; pages en `React.lazy`.
  les fichiers les plus gros sont désormais `StudiesPanel.jsx` (~2190 lignes),
  `ResultsBoardPanel.jsx` (~876), `TeacherWorkspace.jsx` (~726), `index.css` (~6254).
- MUI 7 + Tailwind 3 + CSS historique coexistent ; le CSS d'impression A4 est isolé
  dans `@media print` et la pagination est masquée à l'impression.

Points encore ouverts relevés dans le code (cf. `AUDIT_INITIAL.md`) :

- JWT toujours stocké dans `localStorage`/`sessionStorage` (`client/src/app/providers/AuthProvider.jsx`) ;
- rate-limiter en mémoire, basé sur `req.ip`, sans `app.set('trust proxy', …)` ;
- `server/src/scripts/seed-demo.js` affiche l'URI MongoDB complète (`console.log`) ;
- `JWT_SECRET` local semble aléatoire (64 caractères) et `.env` n'est pas versionné → à confirmer côté Render ;
- `PUT /api/subjects/configurations` annoncé dans `server/README.md` mais inexistant
  (il existe `PATCH /api/subjects/:id` et `GET /api/subjects/configurations`) ;
- healthCheckPath affiché vide lors de la création du service Render, alors que
  `render.yaml` prévoit `/api/health` ;
- `GUIDE_VALIDATION_MANUELLE.md` décrit encore un lancement local alors que la
  validation peut se faire directement en ligne.

## 6. Reste à faire (ordre proposé)

1. **Figer `VITE_API_URL` dans Cloudflare Pages** → Settings → Environment variables
   → Production : `https://iprofic-gestion-notes-api.onrender.com/api`, puis redéployer.
   (Le build actuel est correct, mais un rebuild sans cette variable retomberait sur localhost.)
2. **Validation manuelle réelle** avec les 11 scénarios de `GUIDE_VALIDATION_MANUELLE.md`
   (connexion par rôle, import, notes, moyenne annuelle, rang, `.xlsx`, bulletins,
   attestations, impression A4, anciens parcours, correction de note).
3. **Diagnostic sécurité** : changer les mots de passe démo, vérifier/renouveler
   `JWT_SECRET` sur Render, masquer l'URI Atlas affichée par le seed, restreindre
   l'accès réseau Atlas (limité tant que Render free n'a pas d'IP sortante fixe).
4. **Finitions** : renseigner le healthcheck `/api/health` sur Render, mettre à jour
   `DEPLOIEMENT_CLOUDFLARE.md` (API active = Render), aligner la doc sur
   `PATCH /api/subjects/:id`, adapter le guide de validation à l'URL en ligne.
5. **Plus tard, si besoin** : cookies `httpOnly` ou CSP, rate-limiter partagé,
   transactions MongoDB, pagination/performance, tests d'intégration.

## 7. Règles de travail

- Répondre en français.
- Ne pas committer ni pousser sans demande explicite.
- Ne pas lancer de tests sans consigne explicite.
- Ne jamais coller de secret dans le chat.
- Faire les actions directement quand les outils sont disponibles ; ne demander
  une intervention manuelle que si elle est réellement nécessaire (dashboard, CLI externe).
- Le backend reste souverain : les gardes front ne remplacent pas les rôles serveur.
