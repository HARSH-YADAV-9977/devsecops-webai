const SENSITIVE_KEYS = new Set([
  'password',
  'password_hash',
  'authorization',
  'token',
  'jwt',
  'apikey',
  'api_key',
  'gemini_api_key',
  'secret',
]);

/**
 * Recursively redacts sensitive fields before writing structured logs.
 */
export function redactSensitive(value) {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (typeof value !== 'object') return value;

  const clean = {};
  for (const [key, val] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      clean[key] = '[REDACTED]';
    } else {
      clean[key] = redactSensitive(val);
    }
  }
  return clean;
}

function writeLog(level, message, meta = {}) {
  if (process.env.NODE_ENV === 'test' && level !== 'error') {
    return;
  }
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...redactSensitive(meta),
  };
  const line = JSON.stringify(entry);
  if (level === 'error') {
    console.error(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  info: (message, meta) => writeLog('info', message, meta),
  warn: (message, meta) => writeLog('warn', message, meta),
  error: (message, meta) => writeLog('error', message, meta),
};
