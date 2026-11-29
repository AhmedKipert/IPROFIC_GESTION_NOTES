/**
 * Point d'entrée Cloudflare Workers.
 *
 * L'API Express est exposée via handleAsNodeRequest. Les secrets sont lus
 * depuis le binding `env` de Workers et la connexion MongoDB est vérifiée
 * avant chaque requête par un middleware dans app.js.
 */

import http from 'node:http';

import { env as cfEnv } from 'cloudflare:workers';
import { handleAsNodeRequest } from 'cloudflare:node';

import app from './app.js';
import { configureEnv, validateEnv } from './config/env.js';

configureEnv(cfEnv);
validateEnv();

const PORT = 3000;

const server = http.createServer(app);
server.listen(PORT);

export default {
   async fetch(request) {
      return handleAsNodeRequest(PORT, request);
   },
};
