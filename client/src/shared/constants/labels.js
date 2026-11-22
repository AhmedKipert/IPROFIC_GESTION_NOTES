

const USER_STATUS_LABELS = {
   ACTIVE: 'Actif',
   BLOCKED: 'Bloqué',
   DISABLED: 'Désactivé',
};

const ENROLLMENT_STATUS_LABELS = {
   PENDING: 'En attente',
   APPROVED: 'Approuvée',
   REJECTED: 'Rejetée · à corriger',
};

const ACADEMIC_YEAR_STATUS_LABELS = {
   PENDING: 'À venir',
   ACTIVE: 'En cours',
   CLOSED: 'Clôturée',
};

const GRADE_STATUS_LABELS = {
   DRAFT: 'Brouillon',
   SUBMITTED: 'Soumise',
   NEEDS_CORRECTION: 'À corriger',
   VALIDATED: 'Validée',
   LOCKED: 'Verrouillée',
   NOT_ENTERED: 'Non saisie',
};

const AUDIT_ACTION_LABELS = {
   USER_CREATED: 'Compte créé',
   USER_DELETED: 'Compte supprimé',
   USER_STATUS_CHANGED: 'Statut du compte modifié',
   STUDENT_CREATED: 'Élève enregistré',
   STUDENT_DELETED: 'Dossier élève supprimé',
   ENROLLMENT_CREATED: 'Inscription créée',
   ENROLLMENT_APPROVED: 'Inscription approuvée',
   ENROLLMENT_REJECTED: 'Inscription rejetée',
   ENROLLMENT_RESUBMITTED: 'Inscription renvoyée',
   ACADEMIC_YEAR_CREATED: 'Année scolaire créée',
   ACADEMIC_YEAR_STATUS_CHANGED: 'Statut de l’année modifié',
   PROGRAM_CREATED: 'Programme créé',
   CLASS_CREATED: 'Classe créée',
   SUBJECT_CREATED: 'Matière créée',
   SUBJECT_UPDATED: 'Matière modifiée',
   SUBJECT_CONFIGURATION_CREATED: 'Configuration matière créée',
   SUBJECT_CONFIGURATION_UPDATED: 'Configuration matière modifiée',
   TEACHING_ASSIGNMENT_CREATED: 'Affectation créée',
   ACADEMIC_SETTINGS_UPDATED: 'Règles générales modifiées',
   GLOBAL_SETTINGS_UPDATED: 'Règles générales modifiées',
   GLOBAL_SCALE_UPDATED: 'Barème général commun modifié',
   EVALUATION_CREATED: 'Évaluation créée',
   EVALUATION_CLOSED: 'Évaluation clôturée',
   GRADE_DRAFT_CREATED: 'Notes saisies',
   GRADE_DRAFT_UPDATED: 'Notes modifiées',
   GRADE_SUBMITTED: 'Notes soumises',
   GRADE_VALIDATED: 'Note validée',
   GRADE_RETURNED: 'Note renvoyée en correction',
   GRADE_LOCKED: 'Note verrouillée',
   GRADE_CORRECTION_REQUESTED: 'Correction demandée',
   GRADE_CORRECTION_APPROVED: 'Correction autorisée',
   GRADE_CORRECTION_REJECTED: 'Correction refusée',
};

const AUDIT_ENTITY_LABELS = {
   User: 'Compte utilisateur',
   Student: 'Élève',
   Enrollment: 'Inscription',
   AcademicYear: 'Année scolaire',
   Program: 'Programme',
   Class: 'Classe',
   Subject: 'Matière',
   TeachingAssignment: 'Affectation',
   AcademicSettings: 'Règles générales',
   GlobalScale: 'Règles générales',
   Evaluation: 'Évaluation',
   Grade: 'Note',
};

const gradeStatusLabels = GRADE_STATUS_LABELS;

export { USER_STATUS_LABELS, ENROLLMENT_STATUS_LABELS, ACADEMIC_YEAR_STATUS_LABELS, GRADE_STATUS_LABELS, AUDIT_ACTION_LABELS, AUDIT_ENTITY_LABELS, gradeStatusLabels };
