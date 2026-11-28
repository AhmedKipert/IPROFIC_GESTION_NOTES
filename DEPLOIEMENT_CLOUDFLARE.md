# Déploiement Cloudflare — Pages + Workers + MongoDB Atlas

Architecture retenue :

```text
Navigateur
   ↓
Cloudflare Pages        → client React/Vite (statique)
   ↓ VITE_API_URL
Cloudflare Workers      → API Express existante
   ↓ MONGODB_URI
MongoDB Atlas           → base MongoDB hébergée
```

Le dépôt GitHub est déjà poussé sur `main`. Les fichiers de déploiement sont
préparés dans le dépôt :

- `client/public/_redirects` : fallback SPA pour React Router ;
- `server/wrangler.jsonc` : configuration du Worker ;
- `server/src/worker.js` : adaptateur Express → Workers ;
- `server/src/config/env.js` : lit les secrets depuis `.env` en local et depuis le binding `env` dans Workers.

---

## 1. Pré-requis

- Un compte Cloudflare.
- Un compte MongoDB Atlas.
- Node.js **20.19+** ou **22.12+** en local.
- Le dépôt `https://github.com/AhmedKipert/IPROFIC_GESTION_NOTES` accessible.
- Wrangler via `npx` : aucune installation globale nécessaire.

---

## 2. MongoDB Atlas

1. Crée un projet et un cluster gratuit `M0`.
2. Dans **Database Access**, crée un utilisateur avec le rôle **Read and write** sur la base `gestion_notes`.
3. Dans **Network Access**, autorise temporairement `0.0.0.0/0` pour les tests.  
   À restreindre ensuite dès que les adresses de sortie sont connues.
4. Copie l’URI de connexion, avec le nom de base inclus :

```text
mongodb+srv://UTILISATEUR:MOT_DE_PASSE@cluster.xxx.mongodb.net/gestion_notes?retryWrites=true&w=majority
```

Ne jamais committer cette URI.

---

## 3. Préparer la base avant le premier login

Le déploiement du Worker ne crée pas de compte administrateur. Il faut le faire
une fois depuis la machine locale, en pointant vers Atlas.

Dans `server/.env` :

```dotenv
MONGODB_URI=mongodb+srv://UTILISATEUR:MOT_DE_PASSE@cluster.xxx.mongodb.net/gestion_notes?retryWrites=true&w=majority
JWT_SECRET=une_valeur_aleatoire_longue
CLIENT_URL=http://localhost:5173
ADMIN_FIRST_NAME=Moussa
ADMIN_LAST_NAME=Condé
ADMIN_EMAIL=admin@iprof.gn
ADMIN_PASSWORD=UnMotDePasseTresLong123
```

Puis :

```powershell
cd server
npm install
npm run bootstrap:admin
```

Après le bootstrap, retire `ADMIN_PASSWORD` du `.env`.

Variantes :

- Base existante à conserver : `npm run migrate:enrollments`.
- Jeu de démonstration complet : `npm run seed`.  
  Attention : `npm run seed` supprime les comptes non-administrateurs.

---

## 4. Déployer l’API sur Cloudflare Workers

```powershell
cd server
npx wrangler login
npx wrangler secret put MONGODB_URI
npx wrangler secret put JWT_SECRET
npx wrangler secret put CLIENT_URL
npx wrangler deploy
```

Au premier passage, si l’URL Pages n’est pas encore connue, mets temporairement :

```text
CLIENT_URL=http://localhost:5173
```

Tu la remplaceras après le déploiement du front.

À la fin, Wrangler affiche l’URL du Worker, par exemple :

```text
https://iprofic-gestion-notes-api.<ton-sous-domaine>.workers.dev
```

Vérification rapide dans le navigateur :

```text
https://iprofic-gestion-notes-api.<ton-sous-domaine>.workers.dev/api/health
```

Tu dois voir `"status": "UP"`.

---

## 5. Déployer le client sur Cloudflare Pages

1. Ouvre le dashboard Cloudflare → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Autorise GitHub et sélectionne le dépôt `IPROFIC_GESTION_NOTES`.
3. Configure le build :

| Réglage | Valeur |
| --- | --- |
| Production branch | `main` |
| Root directory | `client` |
| Build command | `npm run build` |
| Build output directory | `dist` |

4. Ajoute les variables d’environnement de build, en **Production** et **Preview** si tu veux tester les branches :

| Variable | Valeur |
| --- | --- |
| `NODE_VERSION` | `22` |
| `VITE_API_URL` | `https://iprofic-gestion-notes-api.<ton-sous-domaine>.workers.dev/api` |

5. Clique sur **Save and Deploy**.

Tu obtiens une URL du type :

```text
https://iprofic-gestion-notes.pages.dev
```

Le fichier `client/public/_redirects` est déjà présent : les rafraîchissements
sur `/resultats`, `/classes`, `/documents`, etc. renverront bien `index.html`.

---

## 6. Finaliser le CORS

Reviens dans le dossier `server` et remplace le secret `CLIENT_URL` par l’origine
exacte de Pages, sans slash final :

```powershell
npx wrangler secret put CLIENT_URL
```

Valeur :

```text
https://iprofic-gestion-notes.pages.dev
```

Puis redéploie le Worker :

```powershell
npx wrangler deploy
```

Si tu utilises un domaine personnalisé plus tard, refais cette étape avec ce domaine.

---

## 7. Vérification en ligne

1. Ouvre `https://iprofic-gestion-notes.pages.dev`.
2. Connecte-toi avec le compte créé par `bootstrap:admin` sur Atlas.
3. Suis le parcours décrit dans `GUIDE_VALIDATION_MANUELLE.md`.
4. Vérifie notamment :
   - absence de **Inscriptions** et **Effectifs** ;
   - import Excel avec `Vérifier le fichier` puis import réel ;
   - classement avec INA, moyenne annuelle et appréciation ;
   - export `.xlsx` officiel ;
   - bulletins et 4 attestations en A4 ;
   - `Ctrl+P` sans menu ni pagination.

---

## 8. Pièges importants

- `VITE_API_URL` est remplacé au **build** du client : le modifier impose un redéploiement Pages.
- `CLIENT_URL` doit être exactement l’origine autorisée, sans `/` final, sinon le navigateur bloquera les appels API.
- Tout changement de code local doit être **commité et poussé** avant que Pages reconstruie automatiquement le site.
- `JWT_SECRET` doit être long et aléatoire. Le changer invalide toutes les sessions existantes.
- Les mots de passe démo ne doivent pas rester en production : change-les avant de partager le lien.
- Les secrets ne doivent jamais être prefixes par `VITE_` : ils seraient visibles dans le navigateur.
- Le tier gratuit d’Atlas met parfois le cluster en veille : la première requête peut être lente.
- Une connexion MongoDB directe depuis un Worker ajoute environ 300 ms par requête froide. Un Durable Object avec pool de connexion pourra être ajouté plus tard si le trafic augmente.
- `mustChangePassword` bloque toutes les rubriques métier tant que le mot de passe temporaire n’a pas été changé.

---

## 9. Récapitulatif des commandes

```powershell
# API locale / Atlas
cd server
npm install
npm run bootstrap:admin        # une seule fois sur une base neuve
npx wrangler login
npx wrangler secret put MONGODB_URI
npx wrangler secret put JWT_SECRET
npx wrangler secret put CLIENT_URL
npx wrangler deploy

# Client : configuration dans le dashboard Pages uniquement
# Root: client | Build: npm run build | Output: dist
# VITE_API_URL=https://<worker>.workers.dev/api
# NODE_VERSION=22
```
