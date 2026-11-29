import * as XLSX from 'xlsx';
import { formatRank, getAppreciation, rankResults } from './results.js';

const INSTITUTION_LINES = [
   'REPUBLIQUE DE GUINEE',
   'TRAVAIL-JUSTICE-SOLIDARITE',
   "MINISTERE DE L'ENSEIGNEMENT TECHNIQUE DE LA FORMATION PROFESSIONELLE ET DE L'EMPLOI",
];

const round = (value) =>
   Number.isFinite(value) ? Number(value.toFixed(2)) : '';

const normalizeLevel = (level) => {
   const raw = String(level || '').toUpperCase();
   const match = raw.match(/[123]/);
   if (!match) return raw || 'ANNEE';
   const digit = match[0];
   return `${digit}${digit === '1' ? 'ERE' : 'EME'} ANNEE`;
};

const safeSheetName = (value) =>
   String(value || 'RESULTATS')
      .replace(/[\\/*?:[\]]/g, ' ')
      .trim()
      .slice(0, 31) || 'RESULTATS';

const buildSheet = (group, options) => {
   const rows = rankResults(group.results);
   const yearLabel = String(options.academicYearLabel || '').toUpperCase();
   const programLabel = String(group.programLabel || '').toUpperCase();
   const levelLabel = normalizeLevel(group.level).toUpperCase();

   const aoa = [
      [],
      [],
      [INSTITUTION_LINES[0]],
      [INSTITUTION_LINES[1]],
      [INSTITUTION_LINES[2]],
      [],
      ['SERVICE EXAMEN CONCOURS ET EVALUATIONS DU COMPLEXE'],
      [`RESULTATS DE FIN D'ANNEE (${yearLabel})`],
      [`FILIERE: ${programLabel}                         NIVEAU: ${levelLabel}`],
      [],
      ['NO', 'INA', 'PRENOMS', 'NOMS', 'RESULTAT ANNUEL'],
      ['', '', '', '', 'MOY. 1ER MOD', 'MOY. 2E MOD', 'M. ANNUELLE', 'RANG', 'APPRECIATION'],
   ];

   rows.forEach((result, index) => {
      aoa.push([
         index + 1,
         result.student?.ina || '',
         result.student?.firstName || '',
         result.student?.lastName || '',
         round(result.modules?.MODULE_1),
         round(result.modules?.MODULE_2),
         round(result.annualAverage ?? result.average),
         formatRank(result.rank),
         getAppreciation(result),
      ]);
   });

   const dateRow = aoa.length + 1;
   aoa.push([]);
   aoa.push(['', '', '', '', '', `Conakry, le ………/………./${new Date().getFullYear()}`]);
   aoa.push([]);
   aoa.push(['', 'Le Directeur des Etudes:', '', '', '', 'Le Directeur du SEC']);
   aoa.push([]);
   aoa.push(['', 'P.O/ NORBERT KAMANO', '', '', '', 'AMADOU KINDY DIALLO']);

   const sheet = XLSX.utils.aoa_to_sheet(aoa);
   sheet['!merges'] = [
      { s: { r: 10, c: 0 }, e: { r: 11, c: 0 } },
      { s: { r: 10, c: 1 }, e: { r: 11, c: 1 } },
      { s: { r: 10, c: 2 }, e: { r: 11, c: 2 } },
      { s: { r: 10, c: 3 }, e: { r: 11, c: 3 } },
      { s: { r: 10, c: 4 }, e: { r: 10, c: 8 } },
      { s: { r: dateRow, c: 5 }, e: { r: dateRow, c: 7 } },
   ];
   sheet['!cols'] = [
      { wch: 6 },
      { wch: 20 },
      { wch: 26 },
      { wch: 22 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 14 },
      { wch: 16 },
   ];
   return sheet;
};

/** Construit un classeur conforme au modèle reçu, un onglet par classe. */
const buildResultsWorkbook = (results, options = {}) => {
   const workbook = XLSX.utils.book_new();
   const groups = new Map();

   results.forEach((result) => {
      const programLabel =
         result.program?.name || result.program?.code || 'FILIERE';
      const programCode = result.program?.code || programLabel;
      const level = result.class?.level || '';
      const className = result.class?.name || '';
      const classId =
         result.class?._id || result.class?.id || className || 'CLASSE';
      const key = `${programCode}|${level}|${classId}`;
      if (!groups.has(key)) {
         groups.set(key, {
            level,
            programLabel,
            sheetName: `${normalizeLevel(level).split(' ')[0]} ${programCode} ${className}`.trim(),
            results: [],
         });
      }
      groups.get(key).results.push(result);
   });

   const usedNames = new Set();
   groups.forEach((group) => {
      let name = safeSheetName(group.sheetName);
      let suffix = 2;
      while (usedNames.has(name)) {
         const base = safeSheetName(group.sheetName).slice(0, 28);
         name = `${base} ${suffix}`;
         suffix += 1;
      }
      usedNames.add(name);
      XLSX.utils.book_append_sheet(
         workbook,
         buildSheet(group, options),
         name
      );
   });

   return workbook;
};

const downloadResultsWorkbook = (results, options = {}) => {
   const workbook = buildResultsWorkbook(results, options);
   const data = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
   const blob = new Blob([data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
   });
   const url = URL.createObjectURL(blob);
   const link = document.createElement('a');
   const suffix = String(options.academicYearLabel || 'resultats')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .toLowerCase();
   link.href = url;
   link.download = `resultats-fin-annee-${suffix}.xlsx`;
   document.body.appendChild(link);
   link.click();
   link.remove();
   URL.revokeObjectURL(url);
};

export { buildResultsWorkbook, downloadResultsWorkbook };
