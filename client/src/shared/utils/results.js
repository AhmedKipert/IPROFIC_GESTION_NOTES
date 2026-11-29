import { formatDecimal } from './format.js';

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
   Number.isFinite(score) ? `${formatDecimal(score)} / ${scale || '—'}` : '—';

/** Moyenne annuelle du modèle officiel (moyenne des deux modules). */
const getResultScore = (result) =>
   Number.isFinite(result?.annualAverage)
      ? result.annualAverage
      : result?.average;

const getAppreciation = (result) => {
   if (result?.appreciation) return result.appreciation;
   const score = getResultScore(result);
   if (!Number.isFinite(score)) return '—';
   return score > 9.99 ? 'Admis' : 'Ajourné';
};

const resultIdentity = (result) =>
   [
      result.student?._id || result.student || '',
      result.academicYear?._id || result.academicYear?.label || '',
      result.program?._id || result.program?.code || result.program?.name || '',
   ].join('|');

/** Un seul résultat par étudiant, année scolaire et filière. */
const dedupeResults = (results) => {
   const bestByKey = new Map();
   results.forEach((result) => {
      const key = resultIdentity(result);
      const current = bestByKey.get(key);
      const score = getResultScore(result) ?? -Infinity;
      const currentScore = getResultScore(current) ?? -Infinity;
      if (!current || score > currentScore) {
         bestByKey.set(key, result);
      }
   });
   return [...bestByKey.values()];
};

const byName = (first, second) =>
   `${first.student?.lastName || ''} ${first.student?.firstName || ''}`.localeCompare(
      `${second.student?.lastName || ''} ${second.student?.firstName || ''}`,
      'fr',
      { sensitivity: 'base' }
   );

const rankGroup = (items) => {
   const sorted = [...items].sort((first, second) => {
      const firstScore = getResultScore(first);
      const secondScore = getResultScore(second);
      if (Number.isFinite(firstScore) || Number.isFinite(secondScore)) {
         if (!Number.isFinite(firstScore)) return 1;
         if (!Number.isFinite(secondScore)) return -1;
         const delta = secondScore - firstScore;
         if (delta !== 0) return delta;
      }
      return byName(first, second);
   });

   let currentRank = 0;
   let previousScore = null;
   return sorted.map((result, index) => {
      const score = getResultScore(result);
      if (!Number.isFinite(score)) return { ...result, rank: null };
      if (previousScore === null || score < previousScore - 1e-9) {
         currentRank = index + 1;
      }
      previousScore = score;
      return { ...result, rank: currentRank };
   });
};

/**
 * Classement par année, filière et niveau, avec ex æquo : les élèves à égalité
 * partagent le même rang et le rang suivant saute du nombre d'égalités
 * (comme RANK() dans Excel).
 */
const rankResults = (results) => {
   const groups = new Map();
   results.forEach((result) => {
      const key = `${result.academicYear?._id || result.academicYear?.label || ''}|${
         result.program?.code || result.program?.name || ''
      }|${result.class?.level || ''}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(result);
   });

   return [...groups.values()]
      .flatMap(rankGroup)
      .sort((first, second) => {
         const scopeDelta =
            `${first.academicYear?.label || ''} ${first.program?.name || ''} ${first.class?.level || ''}`.localeCompare(
               `${second.academicYear?.label || ''} ${second.program?.name || ''} ${second.class?.level || ''}`,
               'fr',
               { sensitivity: 'base' }
            );
         if (scopeDelta !== 0) return scopeDelta;
         const firstScore = getResultScore(first);
         const secondScore = getResultScore(second);
         if (Number.isFinite(firstScore) && Number.isFinite(secondScore)) {
            const delta = secondScore - firstScore;
            if (delta !== 0) return delta;
         }
         return byName(first, second);
      });
};

const formatRank = (rank) =>
   Number.isFinite(rank) ? `${rank} ${rank === 1 ? 'er/ère' : 'ème'}` : '—';

export {
   compareResultsByClassAndMerit,
   resultHasEnteredGrades,
   formatScaledResult,
   getResultScore,
   getAppreciation,
   dedupeResults,
   rankResults,
   formatRank,
};
