import DocumentAsset from '../models/DocumentAsset.js';
import AuditLog from '../models/AuditLog.js';
import AppError from '../utils/AppError.js';

const ASSET_KEYS = Object.freeze({
   cachet: 'RESULTS_STAMP',
   signature: 'RESULTS_SIGNATURE',
});

const LABELS = Object.freeze({
   cachet: 'le cachet',
   signature: 'la signature',
});

const MAX_DATA_URL_LENGTH = 3_000_000;
const IMAGE_DATA_URL = /^data:image\/(?:png|jpe?g);base64,[A-Za-z0-9+/=\s]+$/;

const serializeAsset = (document) => ({
   dataUrl: document?.dataUrl || '',
   isActive: Boolean(document?.isActive),
   updatedAt: document?.updatedAt || null,
});

const auditValue = (document) => ({
   isActive: Boolean(document?.isActive),
   hasImage: Boolean(document?.dataUrl),
   updatedAt: document?.updatedAt || null,
});

export const getDocumentAssets = async () => {
   const documents = await DocumentAsset.find({
      key: { $in: Object.values(ASSET_KEYS) },
   });
   const byKey = new Map(documents.map((document) => [document.key, document]));

   return {
      cachet: serializeAsset(byKey.get(ASSET_KEYS.cachet)),
      signature: serializeAsset(byKey.get(ASSET_KEYS.signature)),
   };
};

const normalizeAssetInput = (input, kind) => {
   if (input === undefined) return {};
   if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new AppError(`Configuration de ${LABELS[kind]} invalide.`, 400);
   }

   const patch = {};
   if (Object.prototype.hasOwnProperty.call(input, 'isActive')) {
      if (typeof input.isActive !== 'boolean') {
         throw new AppError(`Activation de ${LABELS[kind]} invalide.`, 400);
      }
      patch.isActive = input.isActive;
   }

   if (Object.prototype.hasOwnProperty.call(input, 'dataUrl')) {
      if (typeof input.dataUrl !== 'string') {
         throw new AppError(`Image de ${LABELS[kind]} invalide.`, 400);
      }
      const dataUrl = input.dataUrl.trim();
      if (
         dataUrl &&
         (dataUrl.length > MAX_DATA_URL_LENGTH || !IMAGE_DATA_URL.test(dataUrl))
      ) {
         throw new AppError(
            `L’image de ${LABELS[kind]} doit être un PNG ou un JPEG de moins de 2 Mo.`,
            400
         );
      }
      patch.dataUrl = dataUrl;
   }

   return patch;
};

export const saveDocumentAssets = async (payload = {}, actorId) => {
   const plans = Object.entries(ASSET_KEYS)
      .map(([kind, key]) => ({ kind, key, patch: normalizeAssetInput(payload?.[kind], kind) }))
      .filter((plan) => Object.keys(plan.patch).length > 0);

   if (!plans.length) return getDocumentAssets();

   const documents = await DocumentAsset.find({
      key: { $in: plans.map((plan) => plan.key) },
   });
   const byKey = new Map(documents.map((document) => [document.key, document]));
   const before = {};
   const rawBefore = {};

   plans.forEach(({ kind, key, patch }) => {
      const document = byKey.get(key) || new DocumentAsset({ key });
      before[kind] = auditValue(document);
      rawBefore[kind] = document.dataUrl || '';

      if (Object.prototype.hasOwnProperty.call(patch, 'dataUrl')) {
         document.dataUrl = patch.dataUrl;
      }
      if (Object.prototype.hasOwnProperty.call(patch, 'isActive')) {
         document.isActive = patch.isActive;
      }
      if (document.isActive && !document.dataUrl) {
         throw new AppError(
            `Chargez une image avant d’activer ${LABELS[kind]}.`,
            400
         );
      }
      document.updatedBy = actorId || null;
      byKey.set(key, document);
   });

   const after = {};
   const changed = plans.some(({ kind }) => {
      const document = byKey.get(ASSET_KEYS[kind]);
      const next = auditValue(document);
      after[kind] = next;
      return (
         next.isActive !== before[kind].isActive ||
         next.hasImage !== before[kind].hasImage ||
         (document.dataUrl || '') !== rawBefore[kind]
      );
   });

   if (!changed) return getDocumentAssets();

   const log = await AuditLog.create({
      actor: actorId,
      action: 'DOCUMENT_ASSETS_UPDATED',
      entityType: 'DocumentAsset',
      entityId: byKey.get(plans[0].key)._id,
      oldValue: before,
      newValue: after,
   });

   try {
      await Promise.all(
         plans.map(({ key }) => {
            const document = byKey.get(key);
            document.updatedBy = actorId || null;
            return document.save();
         })
      );
   } catch (error) {
      await AuditLog.deleteOne({ _id: log._id });
      throw error;
   }

   return getDocumentAssets();
};
