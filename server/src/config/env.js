import dotenv from 'dotenv';

try {
   dotenv.config();
} catch {
   // Dans Cloudflare Workers, les secrets arrivent via le binding "env".
}

let workerEnv = {};

/**
 * Injecte les bindings Cloudflare Workers.
 * À appeler avant la première lecture de `env`.
 */
export const configureEnv = (binding = {}) => {
   workerEnv = binding ?? {};
};

const fromProcess = (name) =>
   typeof process !== 'undefined' ? process.env?.[name] : undefined;

const read = (name, fallback = '') => {
   const value = workerEnv[name] ?? fromProcess(name) ?? fallback;
   return value === undefined || value === null ? fallback : value;
};

export const validateEnv = () => {
   const missing = ['MONGODB_URI', 'JWT_SECRET'].filter((name) => !read(name));

   if (missing.length) {
      throw new Error(
         `La (ou les) variable(s) d'environnement ${missing.join(', ')} est/sont obligatoire(s).`
      );
   }
};

export const env = {
   get port() {
      return Number(read('PORT', '5000')) || 5000;
   },

   get mongodbUri() {
      return String(read('MONGODB_URI'));
   },

   get jwtSecret() {
      return String(read('JWT_SECRET'));
   },

   get jwtExpiresIn() {
      return String(read('JWT_EXPIRES_IN', '7d'));
   },

   get clientUrl() {
      return String(read('CLIENT_URL', 'http://localhost:5173'));
   },

   get resendApiKey() {
      return String(read('RESEND_API_KEY'));
   },

   get mailFrom() {
      return String(read('MAIL_FROM'));
   },

   get nodeEnv() {
      return String(read('NODE_ENV', 'development'));
   },
};
