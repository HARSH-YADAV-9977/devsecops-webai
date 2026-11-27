import { Router } from 'express';
import { authenticate, requireRole } from '../auth/middleware.js';
import { RefundError, reviewEscalation } from '../refunds/service.js';
import { reviewEscalationSchema, validateBody } from './validation.js';

export function createEscalationRouter(db) {
  const router = Router();
  router.use(authenticate, requireRole('support_agent'));

  router.get('/', async (req, res, next) => {
    try {
      const { decision } = req.query;
      let query = db('escalations')
        .leftJoin('tickets', 'escalations.ticket_id', 'tickets.id')
        .leftJoin('refunds', 'escalations.refund_id', 'refunds.id')
        .select(
          'escalations.*',
          'tickets.subject as ticket_subject',
          'tickets.order_id as order_id',
          'tickets.status as ticket_status',
          'refunds.amount as refund_amount',
          'refunds.status as refund_status'
        )
        .orderBy('escalations.created_at', 'desc');

      if (decision) {
        query = query.where('escalations.decision', String(decision));
      }
      const escalations = await query;
      return res.json({ escalations });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/review', validateBody(reviewEscalationSchema), async (req, res, next) => {
    try {
      const escalationId = Number(req.params.id);
      if (!Number.isInteger(escalationId)) {
        return res.status(400).json({ error: 'Invalid escalation ID.' });
      }

      const updated = await reviewEscalation(db, {
        escalationId,
        staffUserId: req.user.id,
        decision: req.validatedBody.decision,
        internalNote: req.validatedBody.internal_note,
        customerMessage: req.validatedBody.customer_message,
      });

      return res.json({ escalation: updated });
    } catch (err) {
      if (err instanceof RefundError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return next(err);
    }
  });

  return router;
}
