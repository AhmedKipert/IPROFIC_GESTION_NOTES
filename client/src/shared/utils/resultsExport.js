import JSZip from 'jszip';
import resultTemplateUrl from '../../fichiers-recu/RESULTAT FINAL DES CLASSE DE 1ERES ET 2EMES ANNEES DE L\'ECOLE DE SANTE IPROFIC.xlsx?url';

const INSTITUTION_LINES = [
   'REPUBLIQUE DE GUINEE',
   'TRAVAIL-JUSTICE-SOLIDARITE',
   "MINISTERE DE L'ENSEIGNEMENT TECHNIQUE DE LA FORMATION PROFESSIONELLE ET DE L'EMPLOI",
];

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const DRAWING_A14_NS = 'http://schemas.microsoft.com/office/drawing/2010/main';
const LOCAL_DPI_EXT_URI = '{28A0092B-C50C-407E-A947-70E740481C1C}';
const CONTENT_TYPES_NS = 'http://schemas.openxmlformats.org/package/2006/content-types';

const WORKSHEET_REL = `${REL_NS}/worksheet`;
const DRAWING_REL = `${REL_NS}/drawing`;
const IMAGE_REL = `${REL_NS}/image`;
const STYLES_REL = `${REL_NS}/styles`;
const THEME_REL = `${REL_NS}/theme`;
const SHARED_STRINGS_REL = `${REL_NS}/sharedStrings`;

const workbookMime =
   'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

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

const escapeXml = (value) =>
   String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

const columnName = (index) => {
   let name = '';
   let current = index;
   while (current >= 0) {
      name = String.fromCharCode((current % 26) + 65) + name;
      current = Math.floor(current / 26) - 1;
   }
   return name;
};

const cellRef = (columnIndex, row) => `${columnName(columnIndex)}${row}`;

const styleAttr = (style) => (style == null ? '' : ` s="${style}"`);

const blankCell = (ref, style) => `<c r="${ref}"${styleAttr(style)}/>`;

const inlineCell = (ref, value, style) =>
   `<c r="${ref}"${styleAttr(style)} t="inlineStr"><is><t xml:space="preserve">${escapeXml(
      value ?? ''
   )}</t></is></c>`;

const richInlineCell = (ref, runs, style) =>
   `<c r="${ref}"${styleAttr(style)} t="inlineStr"><is>${runs
      .map(
         ({ text, color }) =>
            `<r>${color ? `<rPr><color rgb="${color}"/></rPr>` : ''}<t xml:space="preserve">${escapeXml(
               text
            )}</t></r>`
      )
      .join('')}</is></c>`;

const numberCell = (ref, value, style) =>
   Number.isFinite(value)
      ? `<c r="${ref}"${styleAttr(style)}><v>${Number(value.toFixed(4))}</v></c>`
      : blankCell(ref, style);

const rowCells = (count, builder) =>
   Array.from({ length: count }, (_, index) => builder(index)).join('');

const scoreFor = (result, options) => {
   if (options.scopeType === 'MODULE') {
      return result.modules?.[options.module || 'MODULE_1'];
   }
   if (options.scopeType === 'SUBJECT') return result.average;
   return Number.isFinite(result.annualAverage)
      ? result.annualAverage
      : result.average;
};

const appreciationFor = (score) => (score > 9.99 ? 'Admis' : 'Ajourné');

/** Classement recalculé uniquement à l'intérieur de la classe générée. */
const rankClassGroup = (items, options) => {
   const sorted = [...items].sort((first, second) => {
      const firstScore = scoreFor(first, options);
      const secondScore = scoreFor(second, options);
      if (Number.isFinite(firstScore) || Number.isFinite(secondScore)) {
         if (!Number.isFinite(firstScore)) return 1;
         if (!Number.isFinite(secondScore)) return -1;
         const delta = secondScore - firstScore;
         if (delta !== 0) return delta;
      }
      return `${first.student?.lastName || ''} ${first.student?.firstName || ''}`.localeCompare(
         `${second.student?.lastName || ''} ${second.student?.firstName || ''}`,
         'fr',
         { sensitivity: 'base' }
      );
   });

   let currentRank = 0;
   let previousScore = null;
   return sorted.map((result, index) => {
      const score = scoreFor(result, options);
      if (!Number.isFinite(score)) {
         return { result, score, rankLabel: '—', appreciation: '—' };
      }
      if (previousScore === null || score < previousScore - 1e-9) {
         currentRank = index + 1;
      }
      previousScore = score;
      return {
         result,
         score,
         rankLabel: `${currentRank} ${currentRank === 1 ? 'er/ère' : 'ème'}`,
         appreciation: appreciationFor(score),
      };
   });
};

const buildGroups = (results) => {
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
            className,
            programLabel,
            sheetName: `${normalizeLevel(level).split(' ')[0]} ${programCode} ${className}`.trim(),
            results: [],
         });
      }
      groups.get(key).results.push(result);
   });
   return [...groups.values()];
};

const buildSheetXml = (group, options) => {
   const isClassScope = options.scopeType === 'CLASS' || !options.scopeType;
   const columnCount = isClassScope ? 9 : 7;
   const lastColumn = columnName(columnCount - 1);
   const yearLabel = String(options.academicYearLabel || '').toUpperCase();
   const programLabel = String(group.programLabel || '').toUpperCase();
   const levelLabel = normalizeLevel(group.level).toUpperCase();
   const classLabel = String(group.className || '').toUpperCase();
   const identityLine = [
      `FILIERE: ${programLabel}`,
      `NIVEAU: ${levelLabel}`,
      classLabel ? `CLASSE: ${classLabel}` : '',
   ]
      .filter(Boolean)
      .join('                    ');
   const ranked = rankClassGroup(group.results, options);
   const widths = isClassScope
      ? [6, 20, 26, 22, 13, 12, 15, 11, 18]
      : [6, 20, 26, 22, 16, 14, 18];
   const rows = [];
   const addRow = (rowNumber, cells, height) =>
      rows.push(
         `<row r="${rowNumber}"${height ? ` ht="${height}" customHeight="1"` : ''}>${cells}</row>`
      );

   rows.push(
      `<row r="1" spans="1:${columnCount}"><c r="A1"/><c r="${lastColumn}1"/></row>`
   );
   rows.push(
      `<row r="2" spans="1:${columnCount}"><c r="A2"/><c r="${lastColumn}2"/></row>`
   );
   addRow(
      3,
      rowCells(columnCount, (index) =>
         index === 0
            ? inlineCell(cellRef(index, 3), INSTITUTION_LINES[0], 181)
            : blankCell(cellRef(index, 3), 181)
      ),
      20.25
   );
   addRow(
      4,
      rowCells(columnCount, (index) =>
         index === 0
            ? richInlineCell(
                 cellRef(index, 4),
                 [
                    { text: 'TRAVAIL', color: 'FFC62828' },
                    { text: '-JUSTICE', color: 'FFEF8C00' },
                    { text: '-SOLIDARITE', color: 'FF16803C' },
                 ],
                 182
              )
            : blankCell(cellRef(index, 4), 182)
      ),
      15
   );
   addRow(
      5,
      rowCells(columnCount, (index) =>
         index === 0
            ? inlineCell(cellRef(index, 5), INSTITUTION_LINES[2], 183)
            : blankCell(cellRef(index, 5), 183)
      ),
      15
   );
   addRow(
      6,
      rowCells(columnCount, (index) => blankCell(cellRef(index, 6), 4)),
      15.75
   );
   addRow(
      7,
      rowCells(columnCount, (index) => blankCell(cellRef(index, 7), 4)),
      15
   );
   addRow(
      8,
      rowCells(columnCount, (index) =>
         index === 0
            ? richInlineCell(
                 cellRef(index, 8),
                 [
                    {
                       text: 'SERVICE EXAMEN CONCOURS ET EVALUATIONS DU COMPLEXE',
                       color: 'FF16803C',
                    },
                 ],
                 184
              )
            : blankCell(cellRef(index, 8), 184)
      ),
      27
   );
   addRow(
      9,
      rowCells(columnCount, (index) =>
         index === 0
            ? inlineCell(
                 cellRef(index, 9),
                 `RESULTATS DE FIN D'ANNEE (${yearLabel})`,
                 185
              )
            : blankCell(cellRef(index, 9), 185)
      ),
      22.5
   );
   addRow(
      10,
      rowCells(columnCount, (index) =>
         index === 0
            ? inlineCell(cellRef(index, 10), identityLine, 186)
            : blankCell(cellRef(index, 10), 186)
      ),
      20.25
   );

   const leadingHeaders = ['NO', 'INA', 'PRENOMS', 'NOMS'];
   const headerStyles = [192, 193, 193, 193];
   addRow(
      11,
      rowCells(columnCount, (index) => {
         if (index < 4) {
            return inlineCell(
               cellRef(index, 11),
               leadingHeaders[index],
               headerStyles[index]
            );
         }
         if (isClassScope) {
            return inlineCell(
               cellRef(index, 11),
               index === 4 ? 'RESULTAT ANNUEL' : '',
               index === 4 ? 188 : index === columnCount - 1 ? 190 : 189
            );
         }
         const labels = ['MOYENNE', 'RANG', 'APPRECIATION'];
         const label = labels[index - 4] || '';
         return inlineCell(
            cellRef(index, 11),
            label,
            index === 4 ? 188 : index === 5 ? 189 : 190
         );
      }),
      39.75
   );

   addRow(
      12,
      rowCells(columnCount, (index) => {
         if (index < 4) return blankCell(cellRef(index, 12), headerStyles[index]);
         if (isClassScope) {
            const labels = [
               '1er module',
               '2ème module',
               'M. annuelle',
               'RANG',
               'APPRECIATION',
            ];
            const styles = [28, 28, 9, 117, 30];
            const position = index - 4;
            return inlineCell(
               cellRef(index, 12),
               labels[position] || '',
               styles[position] || 30
            );
         }
         return blankCell(cellRef(index, 12), index === 4 ? 28 : 30);
      }),
      21
   );

   const dataStart = 13;
   ranked.forEach(({ result, score, rankLabel, appreciation }, offset) => {
      const row = dataStart + offset;
      const firstStyle = offset === 0;
      addRow(
         row,
         rowCells(columnCount, (index) => {
            if (index === 0) {
               return numberCell(cellRef(index, row), offset + 1, 118);
            }
            if (index === 1) {
               return inlineCell(cellRef(index, row), result.student?.ina || '', 36);
            }
            if (index === 2) {
               return inlineCell(
                  cellRef(index, row),
                  result.student?.firstName || '',
                  36
               );
            }
            if (index === 3) {
               return inlineCell(
                  cellRef(index, row),
                  result.student?.lastName || '',
                  36
               );
            }
            if (isClassScope && index === 4) {
               return numberCell(cellRef(index, row), round(result.modules?.MODULE_1), 105);
            }
            if (isClassScope && index === 5) {
               return numberCell(cellRef(index, row), round(result.modules?.MODULE_2), 105);
            }
            if (index === (isClassScope ? 6 : 4)) {
               return numberCell(
                  cellRef(index, row),
                  round(score),
                  firstStyle ? 119 : 121
               );
            }
            if (index === (isClassScope ? 7 : 5)) {
               return inlineCell(
                  cellRef(index, row),
                  rankLabel,
                  firstStyle ? 50 : 130
               );
            }
            return inlineCell(
               cellRef(index, row),
               appreciation,
               firstStyle ? 120 : 131
            );
         }),
         20.25
      );
   });

   const blankRow = dataStart + ranked.length;
   const blankStyles = isClassScope
      ? [133, 133, 133, 133, 134, 134, 46, 135, 135]
      : [133, 133, 133, 133, 134, 46, 135];
   addRow(
      blankRow,
      rowCells(columnCount, (index) =>
         blankCell(cellRef(index, blankRow), blankStyles[index] || 135)
      )
   );

   const dateRow = blankRow + 1;
   const dateColumn = isClassScope ? 5 : 4;
   const dateLabel = `Conakry, le ………/………./${new Date().getFullYear()}`;
   addRow(
      dateRow,
      rowCells(columnCount, (index) =>
         index === dateColumn
            ? inlineCell(cellRef(index, dateRow), dateLabel, 191)
            : blankCell(cellRef(index, dateRow), index < dateColumn ? 22 : 191)
      )
   );

   const directorRow = blankRow + 2;
   const directorColumn = isClassScope ? 6 : 5;
   addRow(
      directorRow,
      rowCells(columnCount, (index) => {
         if (index === 1) {
            return inlineCell(
               cellRef(index, directorRow),
               'Le Directeur des Etudes:',
               27
            );
         }
         if (index === directorColumn) {
            return inlineCell(cellRef(index, directorRow), 'Le Directeur du SEC', 27);
         }
         return blankCell(cellRef(index, directorRow), 27);
      })
   );

   addRow(
      directorRow + 1,
      rowCells(columnCount, (index) =>
         blankCell(cellRef(index, directorRow + 1), 27)
      )
   );

   const namesRow = blankRow + 4;
   addRow(
      namesRow,
      rowCells(columnCount, (index) => {
         if (index === 1) {
            return inlineCell(
               cellRef(index, namesRow),
               'P.O/ NORBERT KAMANO',
               27
            );
         }
         if (index === directorColumn) {
            return inlineCell(cellRef(index, namesRow), 'AMADOU KINDY DIALLO', 27);
         }
         return blankCell(cellRef(index, namesRow), 27);
      })
   );

   const merges = [
      `A3:${lastColumn}3`,
      `A4:${lastColumn}4`,
      `A5:${lastColumn}5`,
      `A8:${lastColumn}8`,
      `A9:${lastColumn}9`,
      `A10:${lastColumn}10`,
      'A11:A12',
      'B11:B12',
      'C11:C12',
      'D11:D12',
      isClassScope
         ? 'E11:I11'
         : ['E11:E12', 'F11:F12', 'G11:G12'].join('@'),
      `${columnName(dateColumn)}${dateRow}:${lastColumn}${dateRow}`,
   ]
      .flatMap((entry) => entry.split('@'))
      .filter(Boolean);

   const cols = widths
      .map(
         (width, index) =>
            `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`
      )
      .join('');
   const orientation = options.orientation === 'portrait' ? 'portrait' : 'landscape';
   const scale = orientation === 'portrait' ? 60 : 75;

   return `${XML_HEADER}<worksheet xmlns="${MAIN_NS}" xmlns:r="${REL_NS}"><dimension ref="A3:${lastColumn}${namesRow}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews><sheetFormatPr baseColWidth="10" defaultColWidth="11" defaultRowHeight="18.75"/><cols>${cols}</cols><sheetData>${rows.join('')}</sheetData><mergeCells count="${merges.length}">${merges
      .map((ref) => `<mergeCell ref="${ref}"/>`)
      .join('')}</mergeCells><pageMargins left="0.708661417322835" right="0.708661417322835" top="0.748031496062992" bottom="0.748031496062992" header="0.31496062992126" footer="0.31496062992126"/><pageSetup paperSize="9" scale="${scale}" orientation="${orientation}"/><drawing r:id="rId1"/></worksheet>`;
};

const nextAvailableNumber = (xml, pattern) => {
   const numbers = [...xml.matchAll(pattern)]
      .map((match) => Number(match[1]))
      .filter(Number.isFinite);
   return Math.max(0, ...numbers) + 1;
};

const assetShapeAnchor = (id, name, relId, from, to, width, height) => `
<xdr:twoCellAnchor><xdr:from><xdr:col>${from.col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${from.row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>${to.col}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${to.row}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:sp macro="" textlink=""><xdr:nvSpPr><xdr:cNvPr id="${id}" name="${escapeXml(
   name
)}"/><xdr:cNvSpPr txBox="1"/></xdr:nvSpPr><xdr:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${width}" cy="${height}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:blipFill dpi="0" rotWithShape="1"><a:blip xmlns:r="${REL_NS}" r:embed="${relId}" cstate="print"><a:extLst><a:ext uri="${LOCAL_DPI_EXT_URI}"><a14:useLocalDpi xmlns:a14="${DRAWING_A14_NS}" val="0"/></a:ext></a:extLst></a:blip><a:srcRect/><a:stretch><a:fillRect/></a:stretch></a:blipFill><a:ln w="6350"><a:solidFill><a:prstClr val="black"/></a:solidFill></a:ln></xdr:spPr><xdr:txBody><a:bodyPr/><a:lstStyle/><a:p><a:endParaRPr lang="fr-FR"/></a:p></xdr:txBody></xdr:sp><xdr:clientData/></xdr:twoCellAnchor>`;

const assignAssetRelationships = (templateRels, preparedAssets) => {
   let nextId = nextAvailableNumber(templateRels, /Id="rId(\d+)"/g);
   const assigned = {};
   Object.entries(preparedAssets || {}).forEach(([kind, asset]) => {
      assigned[kind] = { ...asset, relId: `rId${nextId}` };
      nextId += 1;
   });
   return assigned;
};

/** Réutilise le dessin d’origine du modèle : c’est la seule garantie que Excel affiche l’en-tête. */
const buildDrawingFromTemplate = (
   templateDrawing,
   templateRels,
   group,
   options,
   assignedAssets
) => {
   const isClassScope = options.scopeType === 'CLASS' || !options.scopeType;
   const columnCount = isClassScope ? 9 : 7;
   const dateRow = 13 + group.results.length; // 0-based
   let shapeId = nextAvailableNumber(templateDrawing, /<xdr:cNvPr id="(\d+)"/g);
   const anchors = [];

   if (assignedAssets.cachet) {
      anchors.push(
         assetShapeAnchor(
            shapeId,
            'Cachet officiel',
            assignedAssets.cachet.relId,
            { col: 1, row: dateRow },
            { col: 3, row: dateRow + 3 },
            900000,
            900000
         )
      );
      shapeId += 1;
   }
   if (assignedAssets.signature) {
      anchors.push(
         assetShapeAnchor(
            shapeId,
            'Signature autorisee',
            assignedAssets.signature.relId,
            { col: columnCount - 2, row: dateRow },
            { col: columnCount, row: dateRow + 3 },
            900000,
            900000
         )
      );
   }

   const extraRels = Object.values(assignedAssets)
      .map(
         ({ relId, mediaName }) =>
            `<Relationship Id="${relId}" Type="${IMAGE_REL}" Target="../media/${mediaName}"/>`
      )
      .join('');

   return {
      drawingXml: anchors.length
         ? templateDrawing.replace('</xdr:wsDr>', `${anchors.join('')}</xdr:wsDr>`)
         : templateDrawing,
      drawingRelsXml: extraRels
         ? templateRels.replace('</Relationships>', `${extraRels}</Relationships>`)
         : templateRels,
   };
};

const buildWorksheetRels = (sheetNumber) =>
   `${XML_HEADER}<Relationships xmlns="${PACKAGE_REL_NS}"><Relationship Id="rId1" Type="${DRAWING_REL}" Target="../drawings/drawing${sheetNumber}.xml"/></Relationships>`;

const buildWorkbookXml = (sheetNames) =>
   `${XML_HEADER}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}"><workbookPr/><bookViews><workbookView xWindow="0" yWindow="0" windowWidth="19890" windowHeight="7620" activeTab="0"/></bookViews><sheets>${sheetNames
      .map(
         (name, index) =>
            `<sheet name="${escapeXml(name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`
      )
      .join('')}</sheets><calcPr calcId="0"/></workbook>`;

const buildWorkbookRels = (sheetCount) => {
   const relationships = Array.from(
      { length: sheetCount },
      (_, index) =>
         `<Relationship Id="rId${index + 1}" Type="${WORKSHEET_REL}" Target="worksheets/sheet${index + 1}.xml"/>`
   );
   const offset = sheetCount + 1;
   relationships.push(
      `<Relationship Id="rId${offset}" Type="${STYLES_REL}" Target="styles.xml"/>`,
      `<Relationship Id="rId${offset + 1}" Type="${THEME_REL}" Target="theme/theme1.xml"/>`,
      `<Relationship Id="rId${offset + 2}" Type="${SHARED_STRINGS_REL}" Target="sharedStrings.xml"/>`
   );
   return `${XML_HEADER}<Relationships xmlns="${PACKAGE_REL_NS}">${relationships.join('')}</Relationships>`;
};

const buildContentTypes = (sheetCount) => {
   const sheetOverrides = Array.from(
      { length: sheetCount },
      (_, index) =>
         `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
   );
   const drawingOverrides = Array.from(
      { length: sheetCount },
      (_, index) =>
         `<Override PartName="/xl/drawings/drawing${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`
   );
   return `${XML_HEADER}<Types xmlns="${CONTENT_TYPES_NS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="jpg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheetOverrides.join('')}<Override PartName="/xl/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>${drawingOverrides.join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/><Override PartName="/docProps/custom.xml" ContentType="application/vnd.openxmlformats-officedocument.custom-properties+xml"/></Types>`;
};

const dataUrlToBytes = async (dataUrl) => {
   const response = await fetch(dataUrl);
   if (!response.ok) throw new Error('Impossible de charger le logo ou les signatures.');
   return new Uint8Array(await response.arrayBuffer());
};

const prepareAssets = async (assets) => {
   const prepared = {};
   for (const kind of ['cachet', 'signature']) {
      const dataUrl = assets?.[kind];
      if (!dataUrl || !String(dataUrl).startsWith('data:image/')) continue;
      const mime = String(dataUrl).slice(5, String(dataUrl).indexOf(';'));
      const extension = mime === 'image/jpeg' || mime === 'image/jpg' ? 'jpeg' : 'png';
      prepared[kind] = {
         bytes: await dataUrlToBytes(dataUrl),
         mediaName: `${kind}.${extension}`,
      };
   }
   return prepared;
};

const fetchBytes = async (url, label) => {
   const response = await fetch(url);
   if (!response.ok) throw new Error(`Impossible de charger ${label}.`);
   return new Uint8Array(await response.arrayBuffer());
};

/** Construit un classeur fidèle au modèle reçu, sans onglet vide résiduel. */
const buildResultsWorkbookBlob = async (results, options = {}) => {
   if (!results?.length) throw new Error('Aucun résultat à exporter.');
   const groups = buildGroups(results);
   const templateBytes = await fetchBytes(resultTemplateUrl, 'le modèle de résultats');
   const zip = await JSZip.loadAsync(templateBytes);

   // Le dessin d’origine est conservé tel quel : c’est lui qui rend l’en-tête
   // visible dans Excel. Les images ajoutées sont greffées dessus.
   const templateDrawing = await zip
      .file('xl/drawings/drawing1.xml')
      .async('string');
   const templateDrawingRels = await zip
      .file('xl/drawings/_rels/drawing1.xml.rels')
      .async('string');
   const referencedMedia = new Set(
      [...templateDrawingRels.matchAll(/Target="\.\.\/media\/([^"]+)"/g)].map(
         (match) => match[1]
      )
   );

   Object.keys(zip.files).forEach((name) => {
      const isReferencedMedia =
         name.startsWith('xl/media/') &&
         referencedMedia.has(name.split('/').pop());
      if (isReferencedMedia) return;
      if (
         name.startsWith('xl/worksheets/') ||
         name.startsWith('xl/drawings/') ||
         name.startsWith('xl/externalLinks/') ||
         name.startsWith('xl/printerSettings/') ||
         name.startsWith('xl/media/') ||
         name === 'xl/calcChain.xml'
      ) {
         zip.remove(name);
      }
   });

   const preparedAssets = await prepareAssets(options.assets);
   const assignedAssets = assignAssetRelationships(
      templateDrawingRels,
      preparedAssets
   );
   Object.values(assignedAssets).forEach(({ bytes, mediaName }) => {
      zip.file(`xl/media/${mediaName}`, bytes);
   });

   const usedNames = new Set();
   const sheetNames = groups.map((group) => {
      const base = safeSheetName(group.sheetName);
      let name = base;
      let suffix = 2;
      while (usedNames.has(name)) {
         name = `${base.slice(0, 28)} ${suffix}`;
         suffix += 1;
      }
      usedNames.add(name);
      return name;
   });

   sheetNames.forEach((name, index) => {
      const sheetNumber = index + 1;
      zip.file(
         `xl/worksheets/sheet${sheetNumber}.xml`,
         buildSheetXml(groups[index], options)
      );
      zip.file(
         `xl/worksheets/_rels/sheet${sheetNumber}.xml.rels`,
         buildWorksheetRels(sheetNumber)
      );
      const drawing = buildDrawingFromTemplate(
         templateDrawing,
         templateDrawingRels,
         groups[index],
         options,
         assignedAssets
      );
      zip.file(`xl/drawings/drawing${sheetNumber}.xml`, drawing.drawingXml);
      zip.file(
         `xl/drawings/_rels/drawing${sheetNumber}.xml.rels`,
         drawing.drawingRelsXml
      );
   });

   zip.file('xl/workbook.xml', buildWorkbookXml(sheetNames));
   zip.file('xl/_rels/workbook.xml.rels', buildWorkbookRels(sheetNames.length));
   zip.file('[Content_Types].xml', buildContentTypes(sheetNames.length));

   return zip.generateAsync({
      type: 'blob',
      mimeType: workbookMime,
      compression: 'DEFLATE',
      compressionOptions: { level: 6 },
   });
};

const downloadResultsWorkbook = async (results, options = {}) => {
   const blob = await buildResultsWorkbookBlob(results, options);
   const url = URL.createObjectURL(blob);
   const link = document.createElement('a');
   const suffix = String(options.academicYearLabel || 'resultats')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase();
   link.href = url;
   link.download = `resultats-fin-annee-${suffix || 'resultats'}.xlsx`;
   document.body.appendChild(link);
   link.click();
   link.remove();
   URL.revokeObjectURL(url);
};

export {
   buildGroups,
   buildResultsWorkbookBlob as buildResultsWorkbook,
   downloadResultsWorkbook,
};
