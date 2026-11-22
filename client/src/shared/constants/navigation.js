import {
   BarChart3,
   BookOpen,
   ClipboardList,
   FileText,
   GraduationCap,
   LayoutDashboard,
   School,
   ScrollText,
   Settings,
   SquarePen,
   UserCog,
   UsersRound,
} from 'lucide-react';
import {
   ALL_ROLES,
   DOCUMENT_ROLES,
   ENROLLMENT_ROLES,
   SCHOOLING_ROLES,
   SETUP_ROLES,
   TEACHING_ROLES,
} from './roles.js';

/** Identifiant de panneau => chemin URL (source unique de vérité). */
export const PANEL_ROUTES = {
   overview: '/',
   results: '/resultats',
   guide: '/guide',
   documents: '/documents',
   classes: '/classes',
   headcount: '/effectifs',
   enrollments: '/inscriptions',
   pedagogy: '/pedagogie',
   setup: '/parametrage',
   exceptions: '/corrections',
   users: '/utilisateurs',
   audit: '/audit',
};

export const NAVIGATION_GROUPS = [
   {
      label: 'Accueil',
      items: [
         {
            panel: 'overview',
            label: 'Vue d’ensemble',
            icon: LayoutDashboard,
            roles: ALL_ROLES,
            primary: true,
         },
         {
            panel: 'results',
            label: 'Résultats',
            icon: BarChart3,
            roles: TEACHING_ROLES,
            primary: true,
         },
         { panel: 'guide', label: 'Guide d’utilisation', icon: BookOpen, roles: ALL_ROLES },
      ],
   },
   {
      label: 'Scolarité',
      items: [
         ...(DOCUMENT_ROLES.includes('ADMIN')
            ? [{ panel: 'documents', label: 'Documents scolaires', icon: FileText, roles: DOCUMENT_ROLES }]
            : []),
         { panel: 'classes', label: 'Classes et élèves', icon: School, roles: SCHOOLING_ROLES },
         { panel: 'headcount', label: 'Effectifs', icon: UsersRound, roles: SCHOOLING_ROLES },
         {
            panel: 'enrollments',
            label: 'Inscriptions',
            icon: ClipboardList,
            roles: ENROLLMENT_ROLES,
         },
      ],
   },
   {
      label: 'Pédagogie et notes',
      items: [
         {
            panel: 'pedagogy',
            label: 'Pédagogie',
            icon: GraduationCap,
            roles: ['DIRECTEUR_ETUDES'],
         },
         { panel: 'setup', label: 'Paramétrage', icon: Settings, roles: SETUP_ROLES },
         {
            panel: 'exceptions',
            label: 'Corrections de notes',
            icon: SquarePen,
            roles: ['ADMIN'],
         },
      ],
   },
   {
      label: 'Administration',
      items: [
         { panel: 'users', label: 'Utilisateurs', icon: UserCog, roles: ['ADMIN'] },
         { panel: 'audit', label: 'Journal d’audit', icon: ScrollText, roles: ['ADMIN'] },
      ],
   },
];

export function getNavigationGroups(role) {
   return NAVIGATION_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) => item.roles.includes(role)),
   })).filter((group) => group.items.length);
}

const FLAT_ITEMS = NAVIGATION_GROUPS.flatMap((group) =>
   group.items.map((item) => ({ ...item, group: group.label }))
);

/** Chemin URL => identifiant de panneau. */
export const ROUTE_PANELS = Object.fromEntries(
   Object.entries(PANEL_ROUTES).map(([panel, path]) => [path, panel])
);

/** Chemin URL => rôles autorisés (garde côté client ; le backend reste souverain). */
export const ROUTE_ROLES = Object.fromEntries(
   FLAT_ITEMS.map((item) => [PANEL_ROUTES[item.panel], item.roles])
);

export function findNavigationItem(panel) {
   return FLAT_ITEMS.find((item) => item.panel === panel);
}
