import { Router } from 'express';
import { authenticate, requireRole } from '../auth/middleware.js';

export function createAuditRouter(db) {
  const router = Router();
  router.use(authenticate, requireRole('support_agent'));

  router.get('/', async (_req, res, next) => {
    try {
      const events = await db('audit_events')
        .leftJoin('users', 'audit_events.actor_id', 'users.id')
        .select(
          'audit_events.*',
          'users.name as actor_name',
          'users.email as actor_email',
          'users.role as actor_role'
        )
        .orderBy('audit_events.created_at', 'desc')
        .limit(100);
      return res.json({ events });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
