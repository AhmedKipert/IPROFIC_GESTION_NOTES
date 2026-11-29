import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { STATS_THEME } from '../constants/statsTheme.js';

const ROLE_LABELS = {
   ADMIN: 'Administration generale',
   DIRECTEUR_SCOLARITE: 'Direction de la scolarite',
   DIRECTEUR_ETUDES: 'Direction des etudes',
   ENSEIGNANT: 'Enseignant',
};

const toPdfText = (value) =>
   String(value ?? '')
      .replace(/<[^>]*>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/[’‘`]/g, "'")
      .replace(/[–—]/g, '-')
      .replace(/…/g, '...')
      .replace(/·/g, '-');

const hexToRgb = (hex) =>
   [1, 3, 5].map((index) => parseInt(String(hex).slice(index, index + 2), 16));

const formatNumber = (value) =>
   new Intl.NumberFormat('fr-FR').format(Number(value) || 0);

const getChart = (stats, key) =>
   (stats.charts || []).find((chart) => chart.key === key);

const sumValues = (chart) =>
   (chart?.data || []).reduce((total, item) => total + (Number(item.value) || 0), 0);

const sumKey = (chart, key) =>
   (chart?.data || []).reduce((total, item) => total + (Number(item?.[key]) || 0), 0);

const topItem = (chart) =>
   [...(chart?.data || [])].sort((a, b) => (b.value || 0) - (a.value || 0))[0];

const getMetric = (stats, label) =>
   Number(stats.metrics?.find((item) => item.label === label)?.value) || 0;

const buildSynthesis = (stats) => {
   const statusChart = getChart(stats, 'gradeStatuses');
   const activityChart = getChart(stats, 'activity');
   const notesTotal = sumValues(statusChart);
   const topStatus = topItem(statusChart);
   const peak = topItem(activityChart);
   const activityTotal = sumValues(activityChart);

   if (stats.role === 'ADMIN') {
      const topRole = topItem(getChart(stats, 'usersByRole'));
      return [
         `L'annee selectionnee compte ${formatNumber(getMetric(stats, 'Élèves'))} eleves, ${formatNumber(getMetric(stats, 'Classes'))} classes et ${formatNumber(getMetric(stats, 'Évaluations'))} evaluations suivies.`,
         `${formatNumber(getMetric(stats, 'Comptes actifs'))} comptes actifs sont recenses${topRole ? ` ; le profil "${topRole.label}" est le plus represente` : ''}.`,
         `${formatNumber(notesTotal)} notes sont enregistrees${topStatus ? `, dont ${formatNumber(topStatus.value)} au statut "${topStatus.label}"` : ''}.`,
         `${formatNumber(activityTotal)} evenements ont ete journalises sur 30 jours${peak ? `, avec un pic de ${formatNumber(peak.value)} le ${peak.label}` : ''}.`,
      ];
   }

   if (stats.role === 'DIRECTEUR_SCOLARITE') {
      const topProgram = topItem(getChart(stats, 'studentsByProgram'));
      const topGender = topItem(getChart(stats, 'gender'));
      const occupancy = getChart(stats, 'occupancy');
      const effectif = sumKey(occupancy, 'value');
      const capacity = sumKey(occupancy, 'capacity');
      const rate = capacity ? Math.round((effectif / capacity) * 100) : 0;
      return [
         `${formatNumber(getMetric(stats, 'Élèves'))} eleves sont repartis dans ${formatNumber(getMetric(stats, 'Classes'))} classes et ${formatNumber(getMetric(stats, 'Dossiers actifs'))} dossiers actifs.`,
         topProgram
            ? `La filiere "${topProgram.label}" accueille le plus d'eleves (${formatNumber(topProgram.value)}).`
            : 'Aucune repartition par filiere n est disponible pour cette annee.',
         topGender
            ? `Le genre "${topGender.label}" represente ${formatNumber(topGender.value)} eleves.`
            : 'La repartition par genre n est pas encore renseignee.',
         capacity
            ? `L occupation moyenne des classes est de ${rate} % (${formatNumber(effectif)} eleves pour ${formatNumber(capacity)} places).`
            : 'La capacite des classes n est pas renseignee.',
         `${formatNumber(getMetric(stats, 'Imports réalisés'))} imports ont ete enregistres ; ${formatNumber(activityTotal)} mouvements scolaires ont ete journalises sur 30 jours.`,
      ];
   }

   if (stats.role === 'DIRECTEUR_ETUDES') {
      const topPeriod = topItem(getChart(stats, 'evaluationsByPeriod'));
      const topSubject = topItem(getChart(stats, 'evaluationsBySubject'));
      return [
         `${formatNumber(getMetric(stats, 'Évaluations'))} evaluations sont pilotees pour ${formatNumber(getMetric(stats, 'Enseignants'))} enseignants et ${formatNumber(getMetric(stats, 'Matières'))} matieres.`,
         `${formatNumber(getMetric(stats, 'À contrôler'))} notes attendent encore un controle sur un total de ${formatNumber(notesTotal)} notes suivies.`,
         topPeriod
            ? `Le module "${topPeriod.label}" concentre le plus d'evaluations (${formatNumber(topPeriod.value)}).`
            : 'Aucune evaluation n est enregistree pour le moment.',
         topSubject ? `La matiere la plus active est "${topSubject.label}" avec ${formatNumber(topSubject.value)} evaluations.` : '',
         `${formatNumber(activityTotal)} actions de validation ont ete enregistrees sur 30 jours${peak ? `, avec un pic le ${peak.label}` : ''}.`,
      ].filter(Boolean);
   }

   const progressData = getChart(stats, 'progress')?.data || [];
   const avgProgress = progressData.length
      ? Math.round(progressData.reduce((total, item) => total + (Number(item.value) || 0), 0) / progressData.length)
      : 0;
   return [
      `Vous avez ${formatNumber(getMetric(stats, 'Affectations'))} affectations et ${formatNumber(getMetric(stats, 'Évaluations'))} evaluations dans votre espace de saisie.`,
      progressData.length
         ? `La progression moyenne de saisie est de ${avgProgress} % sur ${formatNumber(progressData.length)} evaluation(s) suivie(s).`
         : 'Aucune evaluation ouverte ne permet de calculer la progression de saisie.',
      `${formatNumber(getMetric(stats, 'À traiter'))} notes restent a traiter et ${formatNumber(getMetric(stats, 'Soumises'))} notes ont ete soumises au controle.`,
      `${formatNumber(notesTotal)} notes sont enregistrees${topStatus ? `, principalement au statut "${topStatus.label}"` : ''}.`,
      `${formatNumber(activityTotal)} actions ont ete journalisees sur votre espace ces 30 derniers jours.`,
   ];
};

const loadDataUrl = async (path) => {
   const response = await fetch(path);
   if (!response.ok) throw new Error(`Ressource indisponible : ${path}`);
   const blob = await response.blob();
   return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
   });
};

const cropImageToRatio = (image, ratio) => {
   const canvas = document.createElement('canvas');
   const targetWidth = 1200;
   const targetHeight = Math.max(1, Math.round(targetWidth / ratio));
   canvas.width = targetWidth;
   canvas.height = targetHeight;

   const context = canvas.getContext('2d');
   const sourceWidth = image.naturalWidth || image.width || 1;
   const sourceHeight = image.naturalHeight || image.height || 1;
   const sourceRatio = sourceWidth / sourceHeight;
   let sourceX = 0;
   let sourceY = 0;
   let sourceWidthUsed = sourceWidth;
   let sourceHeightUsed = sourceHeight;

   if (sourceRatio > ratio) {
      sourceWidthUsed = sourceHeight * ratio;
      sourceX = (sourceWidth - sourceWidthUsed) / 2;
   } else {
      sourceHeightUsed = sourceWidth / ratio;
      sourceY = (sourceHeight - sourceHeightUsed) / 2;
   }

   context.drawImage(
      image,
      sourceX,
      sourceY,
      sourceWidthUsed,
      sourceHeightUsed,
      0,
      0,
      targetWidth,
      targetHeight
   );

   return {
      dataUrl: canvas.toDataURL('image/jpeg', 0.92),
      format: 'JPEG',
      width: targetWidth,
      height: targetHeight,
   };
};

const loadImageAsset = async (path, format, boxRatio) => {
   try {
      const dataUrl = await loadDataUrl(path);
      const image = new Image();
      await new Promise((resolve, reject) => {
         image.onload = resolve;
         image.onerror = reject;
         image.src = dataUrl;
      });
      const asset = {
         dataUrl,
         format,
         width: image.naturalWidth || 1,
         height: image.naturalHeight || 1,
      };
      return boxRatio ? cropImageToRatio(image, boxRatio) : asset;
   } catch {
      return null;
   }
};

const drawCoverImage = (doc, image, x, y, width, height) => {
   doc.addImage(image.dataUrl, image.format, x, y, width, height);
};

const drawHeader = (doc, { banner, logo, roleLabel, yearLabel, generatedAt }) => {
   const pageWidth = doc.internal.pageSize.getWidth();
   const headerHeight = 42;
   const margin = 14;

   doc.setFillColor(...hexToRgb(STATS_THEME.header));
   doc.rect(0, 0, pageWidth, headerHeight, 'F');
   if (banner) drawCoverImage(doc, banner, 0, 0, pageWidth, headerHeight);

   doc.saveGraphicsState();
   doc.setGState(new doc.GState({ opacity: 0.84 }));
   doc.setFillColor(...hexToRgb(STATS_THEME.header));
   doc.rect(0, 0, pageWidth, headerHeight, 'F');
   doc.restoreGraphicsState();

   if (logo) {
      const maxWidth = 38;
      const maxHeight = 25;
      const scale = Math.min(maxWidth / logo.width, maxHeight / logo.height);
      const width = logo.width * scale;
      const height = logo.height * scale;
      const x = margin;
      const y = (headerHeight - height) / 2;
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(x - 2, y - 2, width + 4, height + 4, 2, 2, 'F');
      doc.addImage(logo.dataUrl, logo.format, x, y, width, height);
   }

   const textX = logo ? margin + 44 : margin;
   doc.setTextColor(255, 255, 255);
   doc.setFont('helvetica', 'normal');
   doc.setFontSize(8);
   doc.text('IPROFIC Nelson Mandela - Gestion des notes', textX, 13);
   doc.setFont('helvetica', 'bold');
   doc.setFontSize(19);
   doc.text('Rapport statistique', textX, 23);
   doc.setFont('helvetica', 'normal');
   doc.setFontSize(9);
   doc.text(`${roleLabel} - ${yearLabel}`, textX, 31);
   doc.setFontSize(8);
   doc.text(`Genere le ${generatedAt}`, textX, 37);
   doc.setTextColor(33, 63, 57);
   return headerHeight + 9;
};

const drawSectionTitle = (doc, title, y) => {
   doc.setFillColor(...hexToRgb(STATS_THEME.primary));
   doc.rect(14, y - 4, 1.4, 5, 'F');
   doc.setFont('helvetica', 'bold');
   doc.setFontSize(11);
   doc.setTextColor(...hexToRgb(STATS_THEME.primaryDark));
   doc.text(title, 18, y);
   return y + 7;
};

const drawSynthesis = (doc, stats, y, pageWidth, ensureSpace) => {
   y = drawSectionTitle(doc, 'Synthese', y);
   const items = buildSynthesis(stats).map((item) =>
      doc.splitTextToSize(toPdfText(item), pageWidth - 28 - 12)
   );
   const lineCount = items.reduce((total, lines) => total + lines.length, 0);
   const panelHeight = lineCount * 5 + items.length * 2 + 8;
   ensureSpace(panelHeight + 4);

   doc.setFillColor(...hexToRgb(STATS_THEME.soft));
   doc.roundedRect(14, y, pageWidth - 28, panelHeight, 2.5, 2.5, 'F');
   doc.setFillColor(...hexToRgb(STATS_THEME.primary));
   doc.rect(14, y, 1.4, panelHeight, 'F');

   let textY = y + 7;
   items.forEach((lines) => {
      doc.setFillColor(...hexToRgb(STATS_THEME.primary));
      doc.circle(20, textY - 1.2, 0.8, 'F');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(...hexToRgb(STATS_THEME.text));
      doc.text(lines, 24, textY);
      textY += lines.length * 5 + 2;
   });
   return y + panelHeight + 8;
};

const drawMetrics = (doc, stats, y, ensureSpace) => {
   ensureSpace(26);
   y = drawSectionTitle(doc, 'Indicateurs cles', y);
   const gap = 3;
   const cardWidth = (182 - gap * 3) / 4;
   const cardHeight = 18;

   stats.metrics.forEach((metric, index) => {
      const x = 14 + index * (cardWidth + gap);
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...hexToRgb(STATS_THEME.border));
      doc.setLineWidth(0.3);
      doc.roundedRect(x, y, cardWidth, cardHeight, 2, 2, 'FD');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...hexToRgb(STATS_THEME.muted));
      doc.text(toPdfText(metric.label), x + 4, y + 6);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(...hexToRgb(STATS_THEME.primaryDark));
      doc.text(formatNumber(metric.value), x + 4, y + 14);
   });
   return y + cardHeight + 8;
};

const getBodyRatio = (element) => {
   const rect = element?.getBoundingClientRect?.();
   return rect?.width > 0 && rect?.height > 0
      ? rect.height / rect.width
      : 260 / 500;
};

const drawCharts = async (doc, stats, y, ensureSpace, chartBodies = []) => {
   ensureSpace(60);
   y = drawSectionTitle(doc, 'Graphiques', y);
   const pageWidth = doc.internal.pageSize.getWidth();
   const contentWidth = pageWidth - 28;
   const gap = 4;
   const cardWidth = (contentWidth - gap) / 2;
   const chartWidth = cardWidth - 8;

   const prepared = (stats.charts || [])
      .map((chart, index) => {
         const element = chartBodies[index] || null;
         const chartHeight = chartWidth * getBodyRatio(element);
         return { chart, element, chartHeight, cardHeight: chartHeight + 12 };
      })
      .filter((entry) => entry.element && entry.chart.data?.length);

   for (let index = 0; index < prepared.length; index += 2) {
      const row = prepared.slice(index, index + 2);
      const rowHeight = Math.max(...row.map((entry) => entry.cardHeight));
      ensureSpace(rowHeight + 4);

      for (let column = 0; column < row.length; column += 1) {
         const { chart, element, chartHeight } = row[column];
         const x = 14 + column * (cardWidth + gap);

         doc.setFillColor(255, 255, 255);
         doc.setDrawColor(...hexToRgb(STATS_THEME.border));
         doc.setLineWidth(0.3);
         doc.roundedRect(x, y, cardWidth, rowHeight, 2.5, 2.5, 'FD');
         doc.setFont('helvetica', 'bold');
         doc.setFontSize(9);
         doc.setTextColor(...hexToRgb(STATS_THEME.primaryDark));
         doc.text(toPdfText(chart.title), x + 4, y + 6);

         const dataUrl = await toPng(element, {
            backgroundColor: '#ffffff',
            pixelRatio: 2,
            skipFonts: true,
         });
         doc.addImage(dataUrl, 'PNG', x + 4, y + 9, chartWidth, chartHeight);
      }

      y += rowHeight + 4;
   }
   return y;
};

const drawFooters = (doc, roleLabel, yearLabel) => {
   const pageWidth = doc.internal.pageSize.getWidth();
   const pageHeight = doc.internal.pageSize.getHeight();
   const total = doc.getNumberOfPages();

   for (let page = 1; page <= total; page += 1) {
      doc.setPage(page);
      doc.setDrawColor(...hexToRgb(STATS_THEME.border));
      doc.setLineWidth(0.3);
      doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(...hexToRgb(STATS_THEME.muted));
      doc.text('Rapport genere automatiquement depuis GESTION', 14, pageHeight - 7);
      doc.text(`${toPdfText(roleLabel)} - ${toPdfText(yearLabel)}`, pageWidth - 14, pageHeight - 7, {
         align: 'right',
      });
      doc.text(`${page} / ${total}`, pageWidth / 2, pageHeight - 7, { align: 'center' });
   }
};

export const exportStatsReport = async ({ stats, chartBodies = [] }) => {
   if (!stats) return;

   const roleLabel = ROLE_LABELS[stats.role] || stats.role || 'Utilisateur';
   const yearLabel =
      stats.academicYears?.find(
         (year) => year._id === stats.selectedAcademicYearId
      )?.label || 'Annee en cours';
   const generatedAt = new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
      timeStyle: 'short',
   }).format(new Date());

   const [banner, logo] = await Promise.all([
      loadImageAsset('/banner.jpg', 'JPEG', 210 / 42),
      loadImageAsset('/logo.png', 'PNG'),
   ]);

   const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
   const pageWidth = doc.internal.pageSize.getWidth();
   const pageHeight = doc.internal.pageSize.getHeight();
   const margin = 14;
   let y = drawHeader(doc, { banner, logo, roleLabel, yearLabel, generatedAt });

   const ensureSpace = (needed) => {
      if (y + needed > pageHeight - margin - 6) {
         doc.addPage();
         doc.setFillColor(255, 255, 255);
         doc.rect(0, 0, pageWidth, pageHeight, 'F');
         doc.setFont('helvetica', 'bold');
         doc.setFontSize(9);
         doc.setTextColor(...hexToRgb(STATS_THEME.primaryDark));
         doc.text('Rapport statistique (suite)', margin, 10);
         y = margin + 8;
      }
   };

   y = drawSynthesis(doc, stats, y, pageWidth, ensureSpace);
   y = drawMetrics(doc, stats, y, ensureSpace);
   await drawCharts(doc, stats, y, ensureSpace, chartBodies);
   drawFooters(doc, roleLabel, yearLabel);

   const date = new Date().toISOString().slice(0, 10);
   const safeRole = String(stats.role).toLowerCase().replace(/[^a-z0-9]+/g, '-');
   doc.save(`rapport-statistique-${safeRole}-${date}.pdf`);
};
