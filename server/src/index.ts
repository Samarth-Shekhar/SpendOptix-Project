import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { apiRouter } from './routes/api.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { ROOT_DIR } from './data/store.js';

dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const app = express();
const PORT = Number(process.env.PORT ?? 3010);

const corsOrigin = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean)
  : true;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: corsOrigin }));
app.use(express.json());
app.use(morgan('dev'));

app.use('/api', apiRouter);

// Serve built React frontend in production when client/dist exists
const clientDist = path.join(ROOT_DIR, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.use('/api/*', notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`[SpendOptix Server] Listening on http://localhost:${PORT}`);
});

