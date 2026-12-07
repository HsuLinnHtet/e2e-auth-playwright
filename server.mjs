// Production-style server for the dev and staging environments (Render).
// One process serves both:
//   - the built React app (dist/), with page routes like /signin falling back to index.html
//   - the mock API (json-server) on the same origin: /users, /users/:id
//   - /health, which reports the deployed commit so CI can wait for the new version
import jsonServer from 'json-server';
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const db = path.join(root, 'mock-api', 'db.json');

// Every start (deploy, restart, wake-up) begins from the seed data
copyFileSync(path.join(root, 'mock-api', 'db.seed.json'), db);

const server = jsonServer.create();

server.get('/health', (_req, res) => {
  res.json({ status: 'ok', commit: process.env.RENDER_GIT_COMMIT ?? 'local' });
});

server.use(jsonServer.defaults({ static: dist })); // static files, CORS, logging

// Page loads (the browser asks for HTML) go to the React app, e.g. /signin, /welcome
server.use((req, res, next) => {
  if (req.method === 'GET' && req.headers.accept?.includes('text/html')) {
    return res.sendFile(path.join(dist, 'index.html'));
  }
  next();
});

server.use(jsonServer.router(db)); // API: /users, /users/:id

const port = Number(process.env.PORT) || 3000;
server.listen(port, () => {
  console.log(`Server running on http://localhost:${port}`);
});
