require('./tracing');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config();

const { logger } = require('./utils/logger');
const { setupMetrics } = require('./utils/metrics');
const authRoutes = require('./routes/auth');
const mailRoutes = require('./routes/mail');
const { requestLogger, errorHandler } = require('./middleware/middleware');

const app = express();
const PORT = process.env.PORT || 3000;

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
    }
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please try again later.'
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session
app.use(session({
  secret: process.env.SESSION_SECRET || 'changeme-use-strong-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000
  }
}));

// Static files
app.use(express.static(path.join(__dirname, 'public')));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Request logging middleware
app.use(requestLogger);

// Prometheus metrics endpoint
setupMetrics(app);

// Routes
app.use('/auth', authRoutes);
app.use('/mail', mailRoutes);

// Home redirect
app.get('/', (req, res) => {
  if (req.session.user) {
    return res.redirect('/mail/inbox');
  }
  res.redirect('/auth/login');
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Error handler
app.use(errorHandler);

// Only start listening when run directly, not when imported by tests
if (require.main === module) {
  app.listen(PORT, () => {
    logger.info(`Webmail server started on port ${PORT}`, { port: PORT, env: process.env.NODE_ENV });
  });
}

module.exports = app;
