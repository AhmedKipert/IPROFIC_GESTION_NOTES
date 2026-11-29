# Client — Guide de maintenance

## Stack

- **React 19 + Vite 7**, JavaScript/JSX uniquement (pas de TypeScript).
- **React Router DOM 7** (mode `BrowserRouter`) pour le routing.
- **CSS maison** dans `src/index.css` : variables de design, typographie,
  structure historique et impression A4. Il reste la base et n'est pas supprimé.
- **Tailwind CSS 3** pour les utilitaires de mise en page : `tailwind.config.js`,
  `postcss.config.js`, directives en tête de `src/index.css`.
  **Preflight est désactivé** pour ne pas écraser le CSS maison.
- **Material UI 7** (`@mui/material` + Emotion) pour les composants interactifs.
  Thème aligné sur les couleurs IPROFIC dans `app/providers/ThemeProvider.jsx`,
  monté avec `StyledEngineProvider injectFirst` (le CSS maison garde la priorité).
- Icônes SVG : `lucide-react` uniquement (pas de `@mui/icons-material`).
- **Recharts** pour les graphiques de la page Statistiques (camemberts, barres, courbes).
- **SheetJS (`xlsx`)** pour l'import et l'export des classeurs côté navigateur.

## Commandes

```sh
npm run dev       # serveur de développement Vite
npm run build     # build de production
npm run preview   # prévisualisation du build
npm run lint      # ESLint
```

## Architecture

```
src/
├─ app/
│  ├─ App.jsx                  # BrowserRouter + AuthProvider + AppRoutes
│  ├─ router.jsx               # routes, gardes, chargement différé des pages
│  ├─ layouts/
│  │  ├─ AuthLayout.jsx        # écrans de connexion / mot de passe
│  │  └─ DashboardLayout.jsx   # sidebar + topbar + <Outlet />
│  └─ providers/
│     ├─ AuthProvider.jsx      # session, dashboard, login/logout
│     ├─ auth.context.js / auth.hooks.js
│     └─ dashboard.context.js / dashboard.hooks.js
├─ shared/
│  ├─ api/                     # client HTTP (api.js à la racine aujourd'hui)
│  ├─ components/              # ProtectedRoute, RoleRoute, Pagination, ui/
│  ├─ constants/               # roles, navigation, labels, import, domain
│  └─ utils/                   # format, results, import, gradeUtils, usePagination
├─ features/
│  ├─ auth/         components/  LoginForm, ResetPasswordForm, ChangePasswordForm
│  ├─ dashboard/    components/ + pages/OverviewPage
│  ├─ stats/        StatsPanel, StatsPage, rapport PDF direct (jsPDF + Recharts)
│  ├─ users/        components/ + pages/UsersPage
│  ├─ audit/        components/ + pages/AuditPage
│  ├─ corrections/  components/ + pages/ExceptionsPage
│  ├─ schooling/    components/ + pages/Classes (import Excel des élèves)
│  ├─ studies/      components/ + pages/PedagogyPage
│  ├─ results/      components/ + pages/ResultsPage
│  ├─ documents/    components/ + pages/DocumentsPage
│  ├─ setup/        components/ + pages/SetupPage
│  └─ guide/        components/ + pages/GuidePage
└─ components/, utils/, api.js  # compatibilité (Pagination, apiRequest, grades…)
```

Chaque **feature** est autonome : ses composants, ses pages et, le cas échéant,
ses appels API/hooks. Une page lit le contexte du layout via
`useDashboardLayout()` — elle ne reçoit plus de props en cascade.

## Convention pour ajouter une rubrique

1. Ajouter le panneau dans `shared/constants/navigation.js` (`PANEL_ROUTES`,
   `NAVIGATION_GROUPS`, `ROUTE_ROLES`). C'est la source unique de vérité pour
   le menu, les URLs et les rôles autorisés.
2. Créer `features/<domain>/components/…` puis
   `features/<domain>/pages/<Name>Page.jsx`.
3. Enregistrer la page dans `ROUTE_PAGES` de `app/router.jsx` (lazy import).
4. Le layout fournit automatiquement `token`, `user`, `dashboard`, etc.
5. Le backend reste souverain : les gardes côté client ne remplacent pas les
   vérifications de rôles dans `server/src/middlewares/`.

## Routes

| Chemin | Rubrique |
| --- | --- |
| `/connexion` | Connexion / mot de passe oublié |
| `/reinitialiser-mot-de-passe?resetToken=…` | Lien de réinitialisation |
| `/changer-mot-de-passe` | Mot de passe temporaire (obligatoire) |
| `/` | Vue d'ensemble |
| `/statistiques` | Statistiques (administration, directions, enseignants) |
| `/resultats`, `/guide` | Résultats, guide |
| `/documents`, `/classes` | Scolarité (import des élèves) |
| `/pedagogie?vue=…`, `/parametrage`, `/corrections` | Pédagogie et notes |
| `/utilisateurs`, `/audit` | Administration |

## Migration MUI + Tailwind

Sont modernisés : le thème, le shell responsive (`DashboardLayout` : Drawer +
AppBar), les écrans d'authentification (`LoginForm`, `ResetPasswordForm`,
`ChangePasswordForm`, `AuthLayout`), l'`OverviewPage` et ses composants, la
page `StatsPage` (Recharts), la `ResultsPage` (classement et export officiel),
les bulletins et attestations,
la scolarité (classes, import Excel),
la pédagogie (`StudiesPanel`, `TeacherWorkspace`), le paramétrage, les
utilisateurs, l'audit, les corrections et le guide, ainsi que les primitives
partagées (`Pagination`, `ModalDialog`, `MetricCard`, `ManagementTabs`,
`MatriculeFilter`, `SortableHeader`, `LoadingState`, `LoadingScreen`). Le
rafraîchissement visuel global est isolé dans un bloc `@media screen` en fin de
`index.css` pour ne jamais affecter l'impression A4. Quelques textes de
documents imprimables gardent volontairement leurs balises et classes
historiques. Pour une nouvelle page, utiliser les composants MUI du thème pour
les contrôles (`Alert`, `Chip`, `Avatar`, `IconButton`, `TextField`, `Button`…)
et les utilitaires Tailwind pour les écarts/grilles, tout en conservant les
classes CSS existantes là où l'impression ou la mise en page historique en
dépend.

## Points d'attention

- Les parcours « Inscriptions » et « Effectifs » ont été retirés : les élèves
  arrivent uniquement par l'import Excel depuis **Classes et élèves**.
- Le backend conserve un dossier scolaire interne (`Enrollment`) comme clé
  technique des notes et résultats ; il n'existe plus de route ni d'écran pour
  le créer, le valider ou le corriger manuellement.
- `mustChangePassword` bloque toutes les rubriques tant que le mot de passe
  temporaire n'a pas été changé.
- Les films d'impression A4 vivent dans les composants de documents ; ne pas
  les remplacer par des utilitaires responsive. Le modèle de classement et les
  quatre attestations sont reproduits dans `BulletinPanel`, `ResultsBoardPanel`
  et `AttestationPanel` ; l'export `.xlsx` est dans `shared/utils/resultsExport.js`.
- Le logo IPROFIC est servi depuis `public/logo.png`.
- `xlsx` vient du CDN SheetJS (versions npm plus anciennes et vulnérables).
