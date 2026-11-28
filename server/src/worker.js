/**
 * Point d'entrée Cloudflare Workers.
 *
 * L'API Express existante est conservée telle quelle ; elle est simplement
 * exposée via httpServerHandler. Les secrets sont lus depuis le binding `env`
 * de Workers puis injectés dans la configuration du serveur.
 */

import { httpServerHandler } from 'cloudflare:node';

import app from './app.js';
import { connectDB } from './config/db.js';
import { configureEnv, validateEnv } from './config/env.js';

const PORT = 3000;
let connected = false;

app.listen(PORT);

const expressHandler = httpServerHandler({ port: PORT });

export default {
   async fetch(request, workerEnv, ctx) {
      configureEnv(workerEnv);
      validateEnv();

      if (!connected) {
         await connectDB();
         connected = true;
      }

      return expressHandler.fetch(request, workerEnv, ctx);
   },
};
