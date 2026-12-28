import pino from 'pino';
import { env } from '../config/env.js';

/**
 * Application logger. pino writes structured JSON to stdout so log
 * aggregators can index fields without parsing free-form text.
 * Authorization headers and anything shaped like a password are redacted.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', '*.password', '*.passwordHash', '*.token'],
    censor: '[redacted]',
  },
});
