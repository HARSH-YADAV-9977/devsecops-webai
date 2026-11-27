import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { getConfig } from './config/env.js';
import { logger } from './config/logger.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createOrderRouter } from './routes/orderRoutes.js';
import { createTicketRouter } from './routes/ticketRoutes.js';
import { createRefundRouter } from './routes/refundRoutes.js';
import { createEscalationRouter } from './routes/escalationRoutes.js';
import { createPolicyRouter } from './routes/policyRoutes.js';
import { createAuditRouter } from './routes/auditRoutes.js';
import { openApiSpec } from './routes/openapi.js';

/**
 * Creates a configured Express application bound to the provided Knex DB instance.
 */
export function createApp(db, options = {}) {
  const cfg = getConfig();
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: cfg.corsOrigin,
      credentials: false,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      logger.info('http_request', {
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - start,
      });
    });
    next();
  });

  app.get('/api/health', async (_req, res) => {
    try {
      await db.raw('SELECT 1');
      return res.json({ status: 'ok', database: 'connected' });
    } catch {
      return res.status(503).json({ status: 'error', database: 'unavailable' });
    }
  });

  app.get('/api/openapi.json', (_req, res) => res.json(openApiSpec));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/orders', createOrderRouter(db));
  app.use('/api/tickets', createTicketRouter(db, { llmOverride: options.llmOverride }));
  app.use('/api/refunds', createRefundRouter(db));
  app.use('/api/escalations', createEscalationRouter(db));
  app.use('/api/policies', createPolicyRouter());
  app.use('/api/audit-events', createAuditRouter(db));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  app.use((err, _req, res, _next) => {
    logger.error('unhandled_error', { error: err.message });
    res.status(err.statusCode || 500).json({
      error: 'An unexpected server error occurred. Please try again later.',
    });
  });

  return app;
}
