import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import categoriesRouter from './routes/categories.js';
import promptsRouter from './routes/prompts.js';
import imagesRouter from './routes/images.js';
import pngInfoRouter from './routes/png-info.js';
import backupRouter from './routes/backup.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json({ limit: '100mb' }));

// API routes
app.use('/api/categories', categoriesRouter);
app.use('/api/prompts', promptsRouter);
app.use('/api/images', imagesRouter);
app.use('/api/png-info', pngInfoRouter);
app.use('/api/backup', backupRouter);

// Serve built frontend in production
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(distPath, 'index.html'));
  }
});

app.listen(PORT, () => {
  console.log(`Prompt Vault server running on http://localhost:${PORT}`);
});
