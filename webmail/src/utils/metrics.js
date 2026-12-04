const client = require('prom-client');

const register = new client.Registry();
client.collectDefaultMetrics({ register, prefix: 'webmail_' });

// Custom metrics
const httpRequestDuration = new client.Histogram({
  name: 'webmail_http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.001, 0.005, 0.01, 0.05, 0.1, 0.5, 1, 2, 5],
  registers: [register]
});

const httpRequestTotal = new client.Counter({
  name: 'webmail_http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status_code'],
  registers: [register]
});

const activeUsers = new client.Gauge({
  name: 'webmail_active_sessions',
  help: 'Number of active user sessions',
  registers: [register]
});

const emailsSent = new client.Counter({
  name: 'webmail_emails_sent_total',
  help: 'Total number of emails sent',
  labelNames: ['status'],
  registers: [register]
});

const loginAttempts = new client.Counter({
  name: 'webmail_login_attempts_total',
  help: 'Total number of login attempts',
  labelNames: ['status'],
  registers: [register]
});

function setupMetrics(app) {
  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', register.contentType);
    res.end(await register.metrics());
  });
}

module.exports = {
  setupMetrics,
  httpRequestDuration,
  httpRequestTotal,
  activeUsers,
  emailsSent,
  loginAttempts,
  register
};
