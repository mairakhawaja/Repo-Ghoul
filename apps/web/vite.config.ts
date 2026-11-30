import react from '@vitejs/plugin-react';
import type { Connect, Plugin } from 'vite';
import { defineConfig } from 'vite';
import { getPet } from './server/pet-handler.js';

/** Serves `/api/pet` from `vite` and `vite preview`, as Vercel does in production. */
const localApi: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith('/api/pet')) return next();
  const response = getPet(new Request(new URL(req.url, 'http://localhost')));
  res.statusCode = response.status;
  response.headers.forEach((value, key) => res.setHeader(key, value));
  res.end(await response.text());
};

const localApiPlugin: Plugin = {
  name: 'local-api-pet',
  configureServer: (server) => void server.middlewares.use(localApi),
  configurePreviewServer: (server) => void server.middlewares.use(localApi),
};

export default defineConfig({ plugins: [react(), localApiPlugin] });
