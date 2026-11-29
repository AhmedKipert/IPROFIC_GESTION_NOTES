const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const emptyEntry = () => ({ dataUrl: '', isActive: false, updatedAt: null });

export const EMPTY_DOCUMENT_ASSETS = Object.freeze({
   cachet: emptyEntry(),
   signature: emptyEntry(),
});

const normalizeEntry = (entry) => {
   const dataUrl =
      typeof entry?.dataUrl === 'string' && entry.dataUrl.startsWith('data:image/')
         ? entry.dataUrl
         : '';
   return {
      dataUrl,
      isActive: Boolean(entry?.isActive) && Boolean(dataUrl),
      updatedAt: entry?.updatedAt || null,
   };
};

export const normalizeDocumentAssets = (data) => ({
   cachet: normalizeEntry(data?.cachet),
   signature: normalizeEntry(data?.signature),
});

export const activeAssetDataUrls = (assets) => ({
   cachet: assets?.cachet?.isActive ? assets.cachet.dataUrl : '',
   signature: assets?.signature?.isActive ? assets.signature.dataUrl : '',
});

export const readDocumentImage = (file) =>
   new Promise((resolve, reject) => {
      if (!file) {
         resolve('');
         return;
      }
      if (!file.type.startsWith('image/')) {
         reject(new Error('Choisissez une image PNG ou JPEG.'));
         return;
      }
      if (file.size > MAX_IMAGE_SIZE) {
         reject(new Error('Image trop volumineuse (2 Mo maximum).'));
         return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Lecture de l’image impossible.'));
      reader.readAsDataURL(file);
   });
