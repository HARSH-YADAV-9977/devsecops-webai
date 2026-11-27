import { Router } from 'express';
import { authenticate } from '../auth/middleware.js';

export function createOrderRouter(db) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res, next) => {
    try {
      let query = db('orders').orderBy('created_at', 'desc');
      if (req.user.role !== 'support_agent') {
        query = query.where({ customer_id: req.user.id });
      }
      const orders = await query;
      return res.json({ orders });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const order = await db('orders').where({ id: req.params.id.toUpperCase() }).first();
      if (!order) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      if (req.user.role !== 'support_agent' && order.customer_id !== req.user.id) {
        return res.status(403).json({ error: 'Order not found or inaccessible.' });
      }
      const refunds = await db('refunds').where({ order_id: order.id }).orderBy('created_at', 'desc');
      return res.json({ order, refunds });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
