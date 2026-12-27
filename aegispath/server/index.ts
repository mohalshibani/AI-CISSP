import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { getDb } from './db.js';
import { getAiStatus } from './ai.js';
import { createApiRouter } from './routes/api.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: true,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  // Initialize SQLite database eagerly
  getDb();

  app.use('/api', createApiRouter());

  // Serve production frontend build if present
  const distDir = path.resolve(process.cwd(), 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      next();
    });
  }

  return app;
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase().includes('index');

if (isMain) {
  const port = Number(process.env.PORT) || 3001;
  const app = createApp();
  app.listen(port, '127.0.0.1', () => {
    const ai = getAiStatus();
    console.log(`AegisPath API running at http://127.0.0.1:${port}`);
    console.log(`AI Mode: ${ai.label}`);
  });
}
