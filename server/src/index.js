import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

import { seedDatabase } from './db/seedData.js';
import authRoutes from './routes/auth.js';
import lessonRoutes from './routes/lessons.js';
import exerciseRoutes from './routes/exercises.js';
import materialRoutes from './routes/materials.js';
import teacherRoutes from './routes/teacher.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3001;

// Initialize SQLite + Seed Data
seedDatabase();

app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    app: 'ScratchEdu VN',
    hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    time: new Date().toISOString()
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/exercises', exerciseRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/teacher', teacherRoutes);

// Serve local Google Drive synced materials folder
const materialsDir = path.resolve(__dirname, '../../materials');
fs.mkdirSync(materialsDir, { recursive: true });
app.use('/materials', express.static(materialsDir));

// Serve built React frontend if available
const clientDist = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/materials/')) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`🚀 ScratchEdu VN Server đang chạy tại: http://localhost:${PORT}`);
});
