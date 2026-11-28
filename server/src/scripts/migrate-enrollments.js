/**
 * Migration légère après la suppression du parcours « Inscriptions ».
 *
 * Les anciens dossiers en attente ou rejetés deviennent des dossiers scolaires
 * actifs, afin qu'ils soient visibles dans les classes, les résultats et les
 * bulletins. Les comptes, les notes et les autres données ne sont pas touchés.
 *
 * Lancement :  npm run migrate:enrollments   (depuis le dossier server)
 * Aperçu    :  npm run migrate:enrollments -- --dry-run
 */

import mongoose from 'mongoose';

import { env, validateEnv } from '../config/env.js';
import Enrollment from '../models/Enrollment.js';

const dryRun = process.argv.includes('--dry-run');

const countByStatus = async () => {
   const rows = await Enrollment.aggregate([
      {
         $group: {
            _id: { $ifNull: ['$status', 'SANS_STATUT'] },
            count: { $sum: 1 },
         },
      },
      { $sort: { _id: 1 } },
   ]);

   return rows.map((row) => `${row._id} : ${row.count}`).join(', ') || 'aucun dossier';
};

const run = async () => {
   validateEnv();
   await mongoose.connect(env.mongodbUri);

   try {
      console.log(`Avant migration : ${await countByStatus()}`);

      const filter = { status: { $ne: 'APPROVED' } };

      if (dryRun) {
         const preview = await Enrollment.countDocuments(filter);
         console.log(`Aperçu : ${preview} dossier(s) seraient activé(s). Aucune écriture effectuée.`);
         return;
      }

      const result = await Enrollment.updateMany(filter, {
         $set: { status: 'APPROVED', rejectionReason: '' },
      });

      console.log(
         `Dossiers activés : ${result.modifiedCount} (correspondances : ${result.matchedCount}).`
      );
      console.log(`Après migration : ${await countByStatus()}`);
   } finally {
      await mongoose.disconnect();
   }
};

run()
   .then(() => {
      console.log('Migration terminée.');
   })
   .catch((error) => {
      console.error('Échec de la migration :', error.message);
      process.exitCode = 1;
   });
