import Grade from '../models/Grade.js';

const referenceId = (value) => value?._id ?? value ?? '';

/** Une inscription canonique par étudiant / année / filière. */
const enrollmentScopeKey = (enrollment) =>
   [
      referenceId(enrollment.student),
      referenceId(enrollment.academicYear),
      referenceId(enrollment.program),
   ].join('|');

const timestamp = (value) => (value ? new Date(value).getTime() : 0);

/**
 * Déduplique les dossiers scolaires qui représentent le même résultat final.
 * En cas de doublon historique, on garde celui qui a le plus de notes, puis le
 * plus récent. Les modules restent des détails du dossier canonique.
 */
const dedupeEnrollments = async (enrollments) => {
   if (enrollments.length < 2) return enrollments;

   const groups = new Map();
   enrollments.forEach((enrollment) => {
      const key = enrollmentScopeKey(enrollment);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(enrollment);
   });

   const duplicateIds = [...groups.values()]
      .filter((group) => group.length > 1)
      .flatMap((group) => group.map(({ _id }) => _id));
   if (!duplicateIds.length) return enrollments;

   const countRows = await Grade.aggregate([
      {
         $match: {
            enrollment: { $in: duplicateIds },
            score: { $ne: null },
         },
      },
      { $group: { _id: '$enrollment', count: { $sum: 1 } } },
   ]);
   const gradeCounts = new Map(
      countRows.map(({ _id, count }) => [_id.toString(), count])
   );

   return [...groups.values()].map((group) =>
      [...group].sort((first, second) => {
         const countDelta =
            (gradeCounts.get(second._id.toString()) || 0) -
            (gradeCounts.get(first._id.toString()) || 0);
         if (countDelta) return countDelta;

         const dateDelta =
            timestamp(second.createdAt) - timestamp(first.createdAt);
         if (dateDelta) return dateDelta;

         return String(second._id).localeCompare(String(first._id));
      })[0]
   );
};

export { dedupeEnrollments, enrollmentScopeKey };
