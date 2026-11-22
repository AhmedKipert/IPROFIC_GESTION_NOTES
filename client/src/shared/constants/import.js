

const IMPORT_FIELDS = [
   { key: 'matricule', label: 'Matricule *' },
   { key: 'firstName', label: 'Prénom *' },
   { key: 'lastName', label: 'Nom *' },
   { key: 'email', label: 'Email' },
   { key: 'dateOfBirth', label: 'Date de naissance' },
   { key: 'gender', label: 'Genre' },
   { key: 'phone', label: 'Téléphone' },
   { key: 'placeOfBirth', label: 'Lieu de naissance' },
   { key: 'academicYear', label: 'Année scolaire' },
   { key: 'program', label: 'Filière' },
   { key: 'className', label: 'Classe' },
   { key: 'registrationNumber', label: 'Numéro d’inscription' },
   { key: 'registrationDate', label: 'Date d’inscription' },
   { key: 'observation', label: 'Observation' },
   { key: 'password', label: 'Mot de passe initial' },
];

const IMPORT_ALIASES = {
   matricule: ['matricule', 'matricule eleve', 'ine', 'id'],
   firstName: ['prenom', 'firstname', 'first name', 'prenoms'],
   lastName: ['nom', 'nom de famille', 'lastname', 'last name'],
   email: ['email', 'e mail', 'mail', 'courriel'],
   dateOfBirth: ['date de naissance', 'datenaissance', 'date naissance', 'naissance', 'birthdate'],
   gender: ['genre', 'sexe', 'gender'],
   phone: ['telephone', 'tel', 'phone', 'numero telephone'],
   placeOfBirth: ['lieu de naissance', 'lieunaissance', 'lieu naissance', 'birthplace'],
   academicYear: ['annee scolaire', 'annee', 'year', 'promotion'],
   program: ['filiere', 'programme', 'program', 'section'],
   className: ['classe', 'class'],
   registrationNumber: ['numero inscription', 'numero d inscription', 'inscription'],
   registrationDate: ['date inscription', 'date d inscription'],
   observation: ['observation', 'remarque', 'commentaire'],
   password: ['mot de passe', 'password', 'mdp'],
};

const IMPORT_TEMPLATE = [
   [
      'Matricule',
      'Prénom',
      'Nom',
      'Email',
      'Date de naissance',
      'Genre',
      'Téléphone',
      'Lieu de naissance',
      'Année scolaire',
      'Filière',
      'Classe',
      'Numéro inscription',
      'Observation',
   ],
   [
      'IPR-26-031',
      'Jean',
      'Dupont',
      'jean.dupont@iprof.gn',
      '10/05/2002',
      'M',
      '+224 620000000',
      'Conakry',
      '2026-2027',
      'GI',
      'GI-L1-A',
      'INS-26-031',
      '',
   ],
];

export { IMPORT_FIELDS, IMPORT_ALIASES, IMPORT_TEMPLATE };
