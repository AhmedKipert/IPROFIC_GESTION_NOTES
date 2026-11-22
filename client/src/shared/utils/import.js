import { IMPORT_FIELDS } from '../constants/import.js';
import { IMPORT_ALIASES } from '../constants/import.js';

const normalizeImportHeader = (value) =>
   String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

const detectImportMapping = (headers) => {
   const mapping = {};
   for (const header of headers) {
      const normalized = normalizeImportHeader(header);
      for (const field of IMPORT_FIELDS) {
         if (mapping[field.key]) continue;
         const aliases = (IMPORT_ALIASES[field.key] || []).map(normalizeImportHeader);
         const matched = aliases.some(
            (alias) => normalized === alias || normalized.startsWith(`${alias} `)
         );
         if (matched) {
            mapping[field.key] = header;
            break;
         }
      }
   }
   return mapping;
};

const downloadCsv = (filename, rows) => {
   const content =
      '\uFEFF' +
      rows
         .map((row) =>
            row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';')
         )
         .join('\r\n');
   const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
   const link = document.createElement('a');
   link.href = url;
   link.download = filename;
   link.click();
   URL.revokeObjectURL(url);
};

export { normalizeImportHeader, detectImportMapping, downloadCsv };
