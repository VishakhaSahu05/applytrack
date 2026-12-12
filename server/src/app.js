import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import { config } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { applicationRouter } from './routes/application.routes.js';
import { authRouter } from './routes/auth.routes.js';

const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');

/**
 * Builds the Express app without starting a server or connecting to the
 * database, so tests can drive it directly with Supertest.
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  // Behind a reverse proxy, req.ip (which the rate limiter keys on) is the
  // proxy's address unless Express knows which proxies to trust.
  app.set('trust proxy', config.trustProxy);
  app.use(helmet());
  // In development the Vite proxy makes requests same-origin; CORS covers
  // setups where the client is served from a different origin.
  app.use(cors({ origin: config.clientOrigin, credentials: true }));
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (!config.isTest) app.use(morgan(config.isProduction ? 'combined' : 'dev'));

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRouter);
  app.use('/api/applications', applicationRouter);
  app.use('/api', notFound);

  // In production the API also serves the built React app (single deployable).
  if (config.isProduction && existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('/{*splat}', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
