const winston = require('winston');
const LokiTransport = require('winston-loki');

const lokiHost = process.env.LOKI_HOST || 'http://loki:3100';

const transports = [
  new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp(),
      winston.format.printf(({ timestamp, level, message, ...meta }) => {
        return `${timestamp} [${level}] ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
      })
    )
  })
];

if (process.env.NODE_ENV !== 'test') {
  transports.push(
    new LokiTransport({
      host: lokiHost,
      labels: { app: 'webmail', env: process.env.NODE_ENV || 'development' },
      json: true,
      format: winston.format.json(),
      onConnectionError: (err) => console.error('Loki connection error:', err)
    })
  );
}

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports
});

module.exports = { logger };
