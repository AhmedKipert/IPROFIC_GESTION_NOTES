# Client — Guide de maintenance

## Stack

- **React 19 + Vite 7**, JavaScript/JSX uniquement (pas de TypeScript).
- **React Router DOM 7** (mode `BrowserRouter`) pour le routing.
- **CSS maison** dans `src/index.css` (variables de design, typographie, impression A4).
  Pas de Tailwind, pas de Material UI. Les icônes SVG viennent de `lucide-react`.
- **SheetJS (`xlsx`)** pour l'import Excel côté navigateur.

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
│  ├─ users/        components/ + pages/UsersPage
│  ├─ audit/        components/ + pages/AuditPage
│  ├─ corrections/  components/ + pages/ExceptionsPage
│  ├─ schooling/    components/ + pages/Classes, Enrollments, Headcount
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
| `/connexion` | Connexion / inscription élève / mot de passe oublié |
| `/reinitialiser-mot-de-passe?resetToken=…` | Lien de réinitialisation |
| `/changer-mot-de-passe` | Mot de passe temporaire (obligatoire) |
| `/` | Vue d'ensemble |
| `/resultats`, `/guide` | Résultats, guide |
| `/documents`, `/classes`, `/effectifs`, `/inscriptions` | Scolarité |
| `/pedagogie?vue=…`, `/parametrage`, `/corrections` | Pédagogie et notes |
| `/utilisateurs`, `/audit` | Administration |

## Points d'attention

- `mustChangePassword` bloque toutes les rubriques tant que le mot de passe
  temporaire n'a pas été changé.
- Les films d'impression A4 vivent dans les composants de documents ; ne pas
  les remplacer par des utilitaires responsive.
- Le logo IPROFIC est servi depuis `public/logo.png`.
- `xlsx` vient du CDN SheetJS (versions npm plus anciennes et vulnérables).
