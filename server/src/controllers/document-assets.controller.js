import {
   getDocumentAssets,
   saveDocumentAssets,
} from '../services/document-assets.service.js';

export const getDocumentAssetsController = async (req, res) => {
   const settings = await getDocumentAssets();
   return res.status(200).json({ success: true, data: settings });
};

export const saveDocumentAssetsController = async (req, res) => {
   const settings = await saveDocumentAssets(req.body, req.user._id);
   return res.status(200).json({ success: true, data: settings });
};
