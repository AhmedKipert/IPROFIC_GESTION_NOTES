import mongoose from 'mongoose';

const documentAssetSchema = new mongoose.Schema(
   {
      key: {
         type: String,
         enum: ['RESULTS_STAMP', 'RESULTS_SIGNATURE'],
         required: true,
         unique: true,
      },
      dataUrl: {
         type: String,
         default: '',
      },
      isActive: {
         type: Boolean,
         default: false,
      },
      updatedBy: {
         type: mongoose.Schema.Types.ObjectId,
         ref: 'User',
         default: null,
      },
   },
   { timestamps: true }
);

const DocumentAsset = mongoose.model('DocumentAsset', documentAssetSchema);

export default DocumentAsset;
