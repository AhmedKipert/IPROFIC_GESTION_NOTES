import { createElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { toCanvas } from 'html-to-image';
import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { BulletinDocument } from '../components/BulletinDocument.jsx';

const CAPTURE_WIDTH = 1500;
const EXPORT_MARGIN = 8;

const sanitizeFileName = (value) =>
   String(value ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 70) || 'sans-valeur';

const buildArchiveFileName = (label = 'bulletins') =>
   `bulletins-${sanitizeFileName(label)}-${new Date().toISOString().slice(0, 10)}.zip`;

const buildBulletinFileName = (result, index) => {
   const matricule = sanitizeFileName(
      result.student?.matricule || 'sans-matricule'
   );
   const student = sanitizeFileName(
      [result.student?.lastName, result.student?.firstName]
         .filter(Boolean)
         .join('-') || 'eleve'
   );
   const schoolClass = sanitizeFileName(result.class?.name || 'classe');
   const year = sanitizeFileName(result.academicYear?.label || 'annee');
   return `${String(index + 1).padStart(2, '0')}-bulletin-${matricule}-${student}-${schoolClass}-${year}.pdf`;
};

const renderBulletinCanvas = async (result) => {
   const host = document.createElement('div');
   host.style.position = 'fixed';
   host.style.left = '-20000px';
   host.style.top = '0';
   host.style.width = `${CAPTURE_WIDTH}px`;
   host.style.background = '#ffffff';
   host.style.pointerEvents = 'none';
   document.body.appendChild(host);

   let root;
   try {
      root = createRoot(host);
      flushSync(() => root.render(createElement(BulletinDocument, { result })));
      await new Promise((resolve) =>
         requestAnimationFrame(() => requestAnimationFrame(resolve))
      );
      if (document.fonts?.ready) await document.fonts.ready;

      const height = Math.max(host.scrollHeight, 900);
      return await toCanvas(host, {
         width: CAPTURE_WIDTH,
         height,
         pixelRatio: 1.5,
         backgroundColor: '#ffffff',
         skipFonts: true,
      });
   } finally {
      root?.unmount();
      host.remove();
   }
};

const canvasToPdfBlob = (canvas) => {
   const pdf = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
      compress: true,
   });
   const pageWidth = pdf.internal.pageSize.getWidth();
   const pageHeight = pdf.internal.pageSize.getHeight();
   const usableWidth = pageWidth - EXPORT_MARGIN * 2;
   const usableHeight = pageHeight - EXPORT_MARGIN * 2;
   const usableRatio = usableWidth / usableHeight;
   const sliceHeight = Math.max(1, Math.floor(canvas.width / usableRatio));

   let page = 0;
   for (let offset = 0; offset < canvas.height; offset += sliceHeight) {
      const slice = document.createElement('canvas');
      slice.width = canvas.width;
      slice.height = Math.min(sliceHeight, canvas.height - offset);
      slice
         .getContext('2d')
         .drawImage(
            canvas,
            0,
            offset,
            canvas.width,
            slice.height,
            0,
            0,
            canvas.width,
            slice.height
         );

      const ratio = slice.width / slice.height;
      let width = usableWidth;
      let height = width / ratio;
      if (height > usableHeight) {
         height = usableHeight;
         width = height * ratio;
      }

      if (page > 0) pdf.addPage();
      pdf.addImage(
         slice.toDataURL('image/jpeg', 0.9),
         'JPEG',
         (pageWidth - width) / 2,
         (pageHeight - height) / 2,
         width,
         height
      );
      page += 1;
   }

   return pdf.output('blob');
};

const downloadBlob = (blob, fileName) => {
   const url = URL.createObjectURL(blob);
   const link = document.createElement('a');
   link.href = url;
   link.download = fileName;
   document.body.appendChild(link);
   link.click();
   link.remove();
   window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** Exporte plusieurs bulletins en PDF dans une archive ZIP nommée et lisible. */
const exportBulletinsZip = async ({
   results = [],
   label = 'bulletins',
   onProgress = () => {},
}) => {
   if (!results.length) return;

   const zip = new JSZip();
   for (let index = 0; index < results.length; index += 1) {
      onProgress({
         phase: 'render',
         current: index + 1,
         total: results.length,
      });
      await new Promise((resolve) => window.setTimeout(resolve, 0));

      const canvas = await renderBulletinCanvas(results[index]);
      zip.file(
         buildBulletinFileName(results[index], index),
         canvasToPdfBlob(canvas)
      );
   }

   onProgress({
      phase: 'zip',
      current: results.length,
      total: results.length,
      percent: 0,
   });
   const archive = await zip.generateAsync(
      { type: 'blob', compression: 'DEFLATE' },
      (metadata) =>
         onProgress({
            phase: 'zip',
            current: results.length,
            total: results.length,
            percent: Math.round(metadata.percent),
         })
   );
   downloadBlob(archive, buildArchiveFileName(label));
   onProgress({
      phase: 'done',
      current: results.length,
      total: results.length,
      percent: 100,
   });
};

export { exportBulletinsZip, sanitizeFileName };
