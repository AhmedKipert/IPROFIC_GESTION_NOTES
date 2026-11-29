import mongoose from 'mongoose';
import { env } from './env.js';
import Student from '../models/Student.js';

const ensureStudentIndexes = async () => {
   let indexes;
   try {
      indexes = await Student.collection.indexes();
   } catch (error) {
      if (error.code !== 26) throw error;
      await Student.createCollection();
      indexes = await Student.collection.indexes();
   }
   const matriculeIndex = indexes.find(
      (index) => index.key.matricule === 1 && index.unique
   );

   if (!matriculeIndex) {
      await Student.collection.createIndex(
         { matricule: 1 },
         { name: 'matricule_1', unique: true }
      );
   }

   const userIndex = indexes.find((index) => index.key.user === 1);
   const isCorrectUserIndex =
      userIndex?.unique &&
      userIndex.partialFilterExpression?.user?.$type === 'objectId';

   if (userIndex && !isCorrectUserIndex) {
      await Student.collection.dropIndex(userIndex.name);
   }

   if (!isCorrectUserIndex) {
      await Student.collection.createIndex(
         { user: 1 },
         {
            name: 'user_1',
            unique: true,
            partialFilterExpression: { user: { $type: 'objectId' } },
         }
      );
   }
};

let pendingConnection = null;

/**
 * Garantit une connexion MongoDB active.
 * Dans Cloudflare Workers, la socket ne persiste pas entre les requêtes :
 * il faut donc pouvoir se reconnecter à la demande.
 */
export const ensureConnected = async () => {
   if (mongoose.connection.readyState === 1) return;

   if (!pendingConnection) {
      pendingConnection = (async () => {
         await mongoose.connect(env.mongodbUri, {
            serverSelectionTimeoutMS: 10000,
         });
         await ensureStudentIndexes();
      })().finally(() => {
         pendingConnection = null;
      });
   }

   await pendingConnection;
};

export const connectDB = async () => {
   try {
      await ensureConnected();

      console.log('MongoDB connecté');
      console.log(`Base de données : ${mongoose.connection.name}`);
   } catch (error) {
      console.error('Erreur de connexion MongoDB');
      console.error(error.message);

      process.exit(1);
   }
};
