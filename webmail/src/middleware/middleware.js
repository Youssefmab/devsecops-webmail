const { logger } = require('../utils/logger');
const { httpRequestDuration, httpRequestTotal } = require('../utils/metrics');

function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000;
    const route = req.route ? req.route.path : req.path;
    const labels = { method: req.method, route, status_code: res.statusCode };

    httpRequestDuration.observe(labels, duration);
    httpRequestTotal.inc(labels);

    logger.info('HTTP Request', {
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration.toFixed(3)}s`,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    });
  });
  next();
}

function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.redirect('/auth/login');
  }
  next();
}

function errorHandler(err, req, res, next) {
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  res.status(500).render('error', {
    message: 'An internal error occurred.',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
}

module.exports = { requestLogger, requireAuth, errorHandler };
