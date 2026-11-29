import * as XLSX from 'xlsx';
import { IMPORT_FIELDS } from '../constants/import.js';
import { IMPORT_ALIASES } from '../constants/import.js';
import { repairMojibake } from './text.js';

const stripBom = (value) => String(value ?? '').replace(/^\uFEFF/, '');

const normalizeImportHeader = (value) =>
   stripBom(value)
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

const detectDelimiter = (text) => {
   const sample = stripBom(text)
      .split(/\r?\n/)
      .filter((line) => line.trim())
      .slice(0, 5)
      .join('\n');
   let delimiter = ';';
   let bestCount = 0;
   for (const candidate of ['\t', ';', ',']) {
      const count = sample.split(candidate).length - 1;
      if (count > bestCount) {
         bestCount = count;
         delimiter = candidate;
      }
   }
   return delimiter;
};

const decodeImportBuffer = (buffer) => {
   const bytes = new Uint8Array(buffer);
   if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder('utf-16le').decode(bytes.subarray(2));
   }
   if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      return new TextDecoder('utf-16be').decode(bytes.subarray(2));
   }
   return new TextDecoder('utf-8').decode(bytes);
};

const parseImportText = (source) => {
   let content = stripBom(
      typeof source === 'string' ? source : decodeImportBuffer(source)
   );
   const sepLine = content.match(/^sep\s*=\s*(.)\r?\n/i);
   const delimiter = sepLine ? sepLine[1] : detectDelimiter(content);
   if (sepLine) content = content.slice(sepLine[0].length);
   return XLSX.read(content, {
      type: 'string',
      raw: false,
      cellDates: true,
      FS: delimiter,
   });
};

const normalizeImportRecord = (record) =>
   Object.fromEntries(
      Object.entries(record).map(([key, value]) => [
         stripBom(key),
         repairMojibake(value),
      ])
   );

const escapeCsvCell = (cell) => {
   const value = String(cell ?? '');
   return /[;"\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
};

const downloadCsv = (filename, rows) => {
   const content =
      '\uFEFF' + rows.map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
   const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8;' }));
   const link = document.createElement('a');
   link.href = url;
   link.download = filename;
   link.click();
   URL.revokeObjectURL(url);
};

export {
   stripBom,
   normalizeImportHeader,
   detectImportMapping,
   detectDelimiter,
   parseImportText,
   normalizeImportRecord,
   downloadCsv,
};
