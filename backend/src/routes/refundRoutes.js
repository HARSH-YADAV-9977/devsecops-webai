import { Router } from 'express';
import { authenticate } from '../auth/middleware.js';
import { evaluateAndProcessRefund } from '../refunds/service.js';
import { createRefundSchema, validateBody } from './validation.js';

export function createRefundRouter(db) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res, next) => {
    try {
      let query = db('refunds').orderBy('created_at', 'desc');
      if (req.user.role !== 'support_agent') {
        query = query.where({ requested_by: req.user.id });
      }
      const refunds = await query;
      return res.json({ refunds });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', validateBody(createRefundSchema), async (req, res, next) => {
    try {
      const { order_id, ticket_id, amount, reason, idempotency_key } = req.validatedBody;
      const headerKey = req.headers['idempotency-key'];
      const idempotencyKey =
        (typeof headerKey === 'string' && headerKey.trim()) || idempotency_key || undefined;

      const result = await evaluateAndProcessRefund(db, {
        actorUserId: req.user.id,
        orderId: order_id.trim().toUpperCase(),
        ticketId: ticket_id || null,
        amount,
        reason,
        idempotencyKey,
      });

      const status = result.outcome === 'rejected' ? 400 : result.deduplicated ? 200 : 201;
      return res.status(status).json(result);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
