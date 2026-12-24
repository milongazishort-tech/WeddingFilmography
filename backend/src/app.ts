import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import adminAuthRoutes from './routes/admin/auth.routes.js';
import adminRoutes from './routes/admin/admin.routes.js';
import publicRoutes from './routes/public.routes.js';
import roomRoutes from './routes/room.routes.js';
import localStorageRoutes from './routes/localStorage.routes.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { LOCAL_STORAGE_ROOT } from './services/localStorage.service.js';
import { R2_CONFIG } from './config/s3.js';
import path from 'path';

dotenv.config();

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:', '*.r2.dev', '*.cloudflare.com'],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'", 'https:', '*.r2.dev', '*.cloudflare.com']
      }
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    },
    frameguard: {
      action: 'deny'
    }
  })
);
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Idempotency-Key', 'X-Revalidate-Secret', 'X-File-Name']
  })
);
app.use(cookieParser());

// Local storage fallback (used when Cloudflare R2 is not configured)
app.use('/api/v1/local-storage', localStorageRoutes);
app.use(
  '/media',
  express.static(path.join(LOCAL_STORAGE_ROOT, R2_CONFIG.publicBucket), {
    fallthrough: false,
    maxAge: '7d',
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    }
  })
);

app.use(express.json());

// Routes
app.use('/api/v1/public', publicRoutes);
app.use('/api/v1/admin/auth', adminAuthRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/rooms', roomRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Centralized error handling
app.use(errorHandler);

export default app;
