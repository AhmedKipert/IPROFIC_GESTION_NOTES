const identifier = (value) => value?._id ?? value ?? '';

export const buildResultScopeKey = ({
   academicYearId,
   programId,
   level,
   classId,
   scopeType,
   module = '',
   subjectId = '',
   enrollmentId,
}) =>
   [
      identifier(academicYearId),
      identifier(programId),
      level || '',
      identifier(classId),
      scopeType,
      module || '',
      identifier(subjectId),
      identifier(enrollmentId),
   ].join('|');
