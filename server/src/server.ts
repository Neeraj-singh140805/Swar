import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

// Load environment variables immediately before any other module
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { EnvironmentConfig } from './config/env';

// Refuse to start if required JWT / Admin session signing secrets are missing
EnvironmentConfig.assertRequiredSecrets();

import express, { Request, Response } from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { authRouter } from './routes/auth.routes';
import { musiciansRouter } from './routes/musicians.routes';
import { collaborationsRouter } from './routes/collaborations.routes';
import { notificationsRouter } from './routes/notifications.routes';
import { setuRouter } from './routes/setu.routes';
import { stageRouter } from './routes/stage.routes';
import { adminAuthRouter } from './routes/admin.auth.routes';
import { adminDashboardRouter } from './routes/admin.dashboard.routes';
import { adminAiContentRouter } from './routes/admin.aiContent.routes';
import { dailyRouter } from './routes/daily.routes';
import { relayRouter } from './routes/relay.routes';
import { radioRouter } from './routes/radio.routes';
import { engagementRouter } from './routes/engagement.routes';
import { db } from './db/database';
import { hasPostgresUrl } from './db/postgresDirectory';
import { dailyScheduler } from './services/dailyScheduler';
import { MatcherService } from './services/matcher.service';

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5001;
const isVercel = Boolean(process.env.VERCEL);

app.set('trust proxy', 1);

// Standard Security Headers
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

// CORS setup
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-admin-token']
}));

app.use(cookieParser());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Request logger
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    if (req.path.startsWith('/api')) {
      console.log(`[SWAR-API] ${req.method} ${req.path} -> ${res.statusCode} (${duration}ms)`);
    }
  });
  next();
});

// Static files for uploaded audio/avatars
const uploadsDir = isVercel
  ? path.join('/tmp', 'swar-uploads')
  : path.join(__dirname, '../uploads');
try {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
} catch (err) {
  console.warn('[Server] Could not initialize uploads directory:', err);
}
app.use('/api/uploads', express.static(uploadsDir));
app.use('/uploads', express.static(uploadsDir));

// Healthcheck
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'online',
    platform: 'SWAR - AI-Powered Music Networking & Collaboration Platform',
    version: '1.0.0-phase2',
    timestamp: new Date().toISOString()
  });
});

// Synchronize PostgreSQL directory & collaborations before API routes (ensures cross-instance persistence on Vercel)
app.use('/api', async (req: Request, res: Response, next) => {
  if (req.path === '/health') {
    next();
    return;
  }
  if (process.env.VERCEL && !hasPostgresUrl()) {
    res.status(503).json({
      success: false,
      message: 'PostgreSQL DATABASE_URL is required for serverless directory and collaboration persistence.'
    });
    return;
  }
  try {
    await db.syncFromPostgres(Boolean(process.env.VERCEL));
    next();
  } catch (err: any) {
    console.error('[Server] PostgreSQL directory sync failed:', err);
    res.status(503).json({
      success: false,
      message: 'Database connection unavailable. Please verify PostgreSQL configuration.'
    });
  }
});

// Mount API routes
app.use('/api/admin', adminAuthRouter);
app.use('/api/admin', adminDashboardRouter);
app.use('/api/admin/ai-content', adminAiContentRouter);
app.use('/api/daily', dailyRouter);
app.use('/api/auth', authRouter);
app.use('/api/musicians', musiciansRouter);
app.use('/api/collaborations', collaborationsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/setu', setuRouter);
app.use('/api', stageRouter);
app.use('/api/stage', stageRouter);
app.use('/api/relay-tracks', relayRouter);
app.use('/api/radio', radioRouter);
app.use('/api/engagement', engagementRouter);

// Serve built frontend if available in client/dist
const possibleClientDistPaths = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(__dirname, '../../../client/dist'),
  path.resolve(process.cwd(), '../client/dist'),
  path.resolve(process.cwd(), 'client/dist')
];
const clientDistPath = possibleClientDistPaths.find(p => fs.existsSync(p));

if (clientDistPath && !isVercel) {
  console.log(`📦 Serving static frontend bundle from: ${clientDistPath}`);
  app.use(express.static(clientDistPath));
  app.get('*', (req: Request, res: Response) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(clientDistPath, 'index.html'));
    }
  });
}

// Global 404 for unmatched API routes
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({ success: false, message: `API route ${req.method} ${req.path} not found` });
});

// Start listening only outside test and serverless environments
if (process.env.NODE_ENV !== 'test' && !isVercel) {
  app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🎶 SWAR Backend API Server running on port ${PORT}`);
    console.log(`🌐 Base URL: http://localhost:${PORT}`);
    console.log(`✨ Phase 2: Musician Discovery & Collaboration Active`);
    console.log(`🤖 Daily AI Content Engine Initializing...`);
    dailyScheduler.init();
    console.log(`🤝 Weekly Collab Matcher Engine Initializing...`);
    MatcherService.runWeeklyCollabMatcherJob();
    // Re-run weekly collab matcher every 7 days
    setInterval(() => {
      try {
        MatcherService.runWeeklyCollabMatcherJob();
      } catch (err) {
        console.error('[MatcherService] Recurring job error:', err);
      }
    }, 7 * 24 * 60 * 60 * 1000);
    console.log(`====================================================`);
  });
}

export default app;
