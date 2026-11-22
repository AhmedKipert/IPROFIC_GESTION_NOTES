

const compareResultsByClassAndMerit = (first, second, module = 'ALL') => {
   const classNameDelta =
      `${first.class?.name || ''} ${first.class?.level || ''}`.localeCompare(
         `${second.class?.name || ''} ${second.class?.level || ''}`,
         'fr',
         { sensitivity: 'base' }
      );
   if (classNameDelta !== 0) return classNameDelta;
   const firstScore =
      module === 'ALL' ? first.average : first.modules?.[module];
   const secondScore =
      module === 'ALL' ? second.average : second.modules?.[module];
   if (Number.isFinite(firstScore) || Number.isFinite(secondScore)) {
      if (!Number.isFinite(firstScore)) return 1;
      if (!Number.isFinite(secondScore)) return -1;
      const averageDelta = secondScore - firstScore;
      if (averageDelta !== 0) return averageDelta;
   }
   return `${first.student?.lastName || ''} ${first.student?.firstName || ''}`.localeCompare(
      `${second.student?.lastName || ''} ${second.student?.firstName || ''}`,
      'fr',
      { sensitivity: 'base' }
   );
};

const resultHasEnteredGrades = (result) =>
   result.subjects?.some((subject) =>
      subject.evaluations?.some((evaluation) =>
         Number.isFinite(evaluation.score)
      )
   ) ?? false;

const formatScaledResult = (score, scale) =>
   Number.isFinite(score) ? `${score.toFixed(2)} / ${scale || '—'}` : '—';

export { compareResultsByClassAndMerit, resultHasEnteredGrades, formatScaledResult };
