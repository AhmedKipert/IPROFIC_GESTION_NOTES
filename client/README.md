# Client — Gestion des notes

Interface React 19 construite avec Vite. Les écrans et les actions disponibles
dépendent du rôle connecté (administrateur, direction des études, direction de
la scolarité, enseignant ou élève).

## Démarrage local

1. Configurez et démarrez d’abord l’API en suivant les instructions de
   [`server/README.md`](../server/README.md).
2. Depuis le dossier `client`, installez les dépendances puis démarrez Vite :

   ```sh
   npm install
   npm run dev
   ```

3. Ouvrez l’adresse indiquée par Vite. Par défaut, l’API utilisée est
   `http://localhost:5000/api`.

Pour utiliser une autre adresse d’API, définissez `VITE_API_URL` dans un fichier
`.env` du client, par exemple :

```env
VITE_API_URL=http://localhost:5000/api
```

En développement, l’API accepte les ports locaux Vite de `5173` à `5199`.
Pour une autre origine ou en production, configurez `CLIENT_URL` dans le
`.env` du serveur.

## Vérifications

- `npm run lint` : analyse ESLint du client.
- `npm run build` : génération de la version de production dans `dist/`.
- `npm run preview` : prévisualisation locale du build.

Le guide fonctionnel destiné aux utilisateurs est intégré à l’application sous
**Guide d’utilisation** et présente le parcours correspondant au rôle connecté.

## Organisation du code

L’interface est modulaire : `src/app/` contient le routeur, les layouts et les
contextes ; `src/shared/` les primitives réutilisables ; `src/features/` un
dossier par domaine métier avec ses composants et ses pages. Voir
[`AGENTS.md`](AGENTS.md) pour les conventions et la liste des routes.

Les pages sont chargées à la demande (`React.lazy`). Les URLs sont stables et
partageables, par exemple `/resultats`, `/classes` ou `/pedagogie?vue=notes`.

L'interface combine le CSS maison historique, Tailwind (utilitaires, Preflight
désactivé) et Material UI (composants interactifs, thème IPROFIC). Sont déjà
modernisés : le shell responsive (Drawer/AppBar), la vue générale, les écrans
d'authentification, les résultats (classement officiel et export `.xlsx`), les
bulletins et attestations A4, la scolarité (classes et import des élèves), la
pédagogie, l'espace enseignant, le paramétrage, les utilisateurs, l'audit, les
corrections et le guide, ainsi que les composants
partagés (pagination, onglets, filtres, cartes, tri, modales, alertes, états de
chargement). Les documents imprimables conservent leur CSS A4 historique. Voir
[`AGENTS.md`](AGENTS.md) pour les règles de coexistence des trois systèmes.
