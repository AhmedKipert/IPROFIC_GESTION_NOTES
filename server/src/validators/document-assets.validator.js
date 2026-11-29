import { body } from 'express-validator';

const MAX_DATA_URL_LENGTH = 3_000_000;
const IMAGE_DATA_URL = /^data:image\/(?:png|jpe?g);base64,[A-Za-z0-9+/=\s]+$/;

const assetShape = (value) =>
   value === undefined ||
   (value !== null && typeof value === 'object' && !Array.isArray(value));

const imageDataUrl = (value) => {
   if (typeof value !== 'string') return false;
   const dataUrl = value.trim();
   if (!dataUrl) return true;
   return (
      dataUrl.length <= MAX_DATA_URL_LENGTH && IMAGE_DATA_URL.test(dataUrl)
   );
};

const assetValidators = (kind) => [
   body(kind).custom(assetShape).withMessage('Configuration d’asset invalide.'),
   body(`${kind}.isActive`)
      .optional()
      .isBoolean()
      .withMessage('L’activation doit être vraie ou fausse.'),
   body(`${kind}.dataUrl`)
      .optional()
      .custom(imageDataUrl)
      .withMessage('Utilisez une image PNG ou JPEG de moins de 2 Mo.'),
];

export const saveDocumentAssetsValidator = [
   ...assetValidators('cachet'),
   ...assetValidators('signature'),
];
