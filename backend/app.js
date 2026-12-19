const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { URL } = require('url');

const authRoutes = require('./routes/authRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const adminRoutes = require('./routes/adminRoutes');
const technicianRoutes = require('./routes/technicianRoutes');
const { isCloudinaryConfigured } = require('./config/cloudinary');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const ApiError = require('./utils/apiError');

const app = express();

// Trust proxy when hosted behind Render/Vercel/reverse proxies for secure cookies & rate limit
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// Security headers
app.use(helmet());

// Allowed CORS origins
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);
const allowedOriginUrls = new Set(
  allowedOrigins
    .map((origin) => {
      try {
        return new URL(origin).origin;
      } catch {
        return null;
      }
    })
    .filter(Boolean)
);

app.use(
  cors({
    origin(origin, callback) {
      // Allow requests with no Origin header (e.g., curl, Postman, server-to-server)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Request logging (disabled during automated tests to keep output clean)
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
}

// Body parsers & cookie parser
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

app.use((req, _res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    return next();
  }

  const origin = req.get('origin');
  const referer = req.get('referer');
  const hasAuthCookie = Boolean(req.cookies && req.cookies.fixmate_token);

  if (!origin && !referer) {
    if (hasAuthCookie) {
      return next(new ApiError(403, 'Origin or Referer header is required for cookie-authenticated requests.'));
    }
    return next();
  }

  const requestOrigins = [];
  try {
    if (origin) requestOrigins.push(new URL(origin).origin);
    if (referer) requestOrigins.push(new URL(referer).origin);
  } catch {
    return next(new ApiError(403, 'Request origin is not allowed.'));
  }

  if (
    requestOrigins.some((requestOrigin) => !allowedOriginUrls.has(requestOrigin)) ||
    new Set(requestOrigins).size > 1
  ) {
    return next(new ApiError(403, 'Request origin is not allowed.'));
  }

  return next();
});

// Health-check endpoint (useful for Render/uptime monitors)
app.get('/api/health', (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const dbStatus = dbStateMap[mongoose.connection.readyState] || 'unknown';
  const isHealthy = mongoose.connection.readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: 'FixMate API',
    status: isHealthy ? 'ok' : 'degraded',
    database: dbStatus,
    cloudinaryConfigured: isCloudinaryConfigured(),
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Root API info
app.get('/', (_req, res) => {
  res.json({
    success: true,
    name: 'FixMate API',
    version: '1.0.0',
    health: '/api/health',
  });
});

// Mount feature routes
app.use('/api/auth', authRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/technician', technicianRoutes);

// 404 & centralized error handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
