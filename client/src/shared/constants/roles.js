export const ROLES = {
   ADMIN: 'ADMIN',
   SCOLARITE: 'DIRECTEUR_SCOLARITE',
   ETUDES: 'DIRECTEUR_ETUDES',
   ENSEIGNANT: 'ENSEIGNANT',
   ELEVE: 'ELEVE',
};

export const ROLE_LABELS = {
   ADMIN: 'Administrateur général',
   DIRECTEUR_SCOLARITE: 'Direction de la scolarité',
   DIRECTEUR_ETUDES: 'Direction des études',
   ENSEIGNANT: 'Enseignant',
   ELEVE: 'Élève',
};

export const ALL_ROLES = Object.keys(ROLE_LABELS);

export const TEACHING_ROLES = [
   'ADMIN',
   'DIRECTEUR_ETUDES',
   'DIRECTEUR_SCOLARITE',
   'ENSEIGNANT',
];

export const SCHOOLING_ROLES = [
   'ADMIN',
   'DIRECTEUR_ETUDES',
   'DIRECTEUR_SCOLARITE',
];

export const DOCUMENT_ROLES = ['ADMIN', 'DIRECTEUR_ETUDES'];
export const ENROLLMENT_ROLES = ['ADMIN', 'DIRECTEUR_SCOLARITE'];
export const SETUP_ROLES = ['ADMIN', 'DIRECTEUR_ETUDES'];
