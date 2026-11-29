import { USER_STATUS_LABELS } from '../constants/labels.js';
import { ACADEMIC_YEAR_STATUS_LABELS } from '../constants/labels.js';
import { GRADE_STATUS_LABELS } from '../constants/labels.js';
import { AUDIT_ACTION_LABELS } from '../constants/labels.js';
import { AUDIT_ENTITY_LABELS } from '../constants/labels.js';
import { EVALUATION_PERIOD_LABELS } from '../constants/domain.js';
import { EVALUATION_TYPE_LABELS } from '../constants/domain.js';

const formatDecimal = (value, digits = 2) => {
   const numeric = Number(value);
   if (!Number.isFinite(numeric)) return '—';
   return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
   }).format(numeric);
};

const formatUserStatus = (status) => USER_STATUS_LABELS[status] || status;

const formatAcademicYearStatus = (status) =>
   ACADEMIC_YEAR_STATUS_LABELS[status] || status;

const formatGradeStatus = (status) =>
   GRADE_STATUS_LABELS[status] || status || 'Non saisie';

const gradeStatusClass = (status) =>
   status === 'VALIDATED'
      ? 'status-active'
      : status === 'SUBMITTED'
        ? 'status-info'
        : status === 'NEEDS_CORRECTION'
          ? 'status-pending'
          : status === 'LOCKED'
            ? 'status-muted'
            : '';

const formatEvaluationStatus = (status) =>
   status === 'OPEN' ? 'Ouverte' : status === 'CLOSED' ? 'Clôturée' : '—';

const formatEvaluationPeriod = (period) =>
   EVALUATION_PERIOD_LABELS[period] || period || 'Module non défini';

const formatEvaluationType = (type) =>
   EVALUATION_TYPE_LABELS[type] || type || 'Évaluation';

const auditActionLabel = (action) =>
   AUDIT_ACTION_LABELS[action] ||
   action.replaceAll('_', ' ').toLocaleLowerCase('fr');

const auditEntityLabel = (entityType) =>
   AUDIT_ENTITY_LABELS[entityType] || entityType;

export { formatDecimal, formatUserStatus, formatAcademicYearStatus, formatGradeStatus, gradeStatusClass, formatEvaluationStatus, formatEvaluationPeriod, formatEvaluationType, auditActionLabel, auditEntityLabel };
