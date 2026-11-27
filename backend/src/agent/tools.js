import { searchReturnPolicy } from '../policy/retriever.js';
import { createEscalation, evaluateAndProcessRefund } from '../refunds/service.js';

/**
 * Creates server-authorized tool executors bound to the authenticated customer and ticket.
 */
export function createAgentTools(db, { actorUserId, ticketId }) {
  return {
    async get_order_details({ order_id }) {
      const cleanId = String(order_id || '').trim().toUpperCase();
      if (!cleanId) {
        return { found: false, error: 'Order ID is required.' };
      }
      const order = await db('orders').where({ id: cleanId }).first();
      if (!order || order.customer_id !== actorUserId) {
        return {
          found: false,
          error: 'Order not found or not accessible for your account.',
        };
      }
      return {
        found: true,
        order: {
          id: order.id,
          status: order.status,
          delivery_date: order.delivery_date,
          total_amount: Number(order.total_amount),
          item_name: order.item_name,
          category: order.category,
        },
      };
    },

    async search_return_policy({ category }) {
      return searchReturnPolicy(category || 'general');
    },

    async process_refund({ order_id, amount, reason }) {
      const cleanId = String(order_id || '').trim().toUpperCase();
      const order = await db('orders').where({ id: cleanId }).first();
      const requestedAmount =
        amount !== undefined && amount !== null
          ? Number(amount)
          : order && order.customer_id === actorUserId
            ? Number(order.total_amount)
            : 0;

      return evaluateAndProcessRefund(db, {
        actorUserId,
        orderId: cleanId,
        ticketId,
        amount: requestedAmount,
        reason: reason || 'Customer requested refund via support chat',
        idempotencyKey: `chat-${actorUserId}-${cleanId}-${ticketId}-${requestedAmount}`,
      });
    },

    async escalate_to_human({ ticket_id, summary, priority = 'high' }) {
      const targetTicketId = ticketId || Number(ticket_id);
      const existing = await db('escalations')
        .where({ ticket_id: targetTicketId, decision: 'pending' })
        .first();
      if (existing) {
        return {
          alreadyEscalated: true,
          escalation: existing,
          message: 'This ticket is already escalated and awaiting human review.',
        };
      }
      const escalation = await createEscalation(db, {
        ticketId: targetTicketId,
        summary: summary || 'Customer requested human support review.',
        priority: priority || 'high',
        actorUserId,
      });
      return {
        alreadyEscalated: false,
        escalation,
        message: 'Ticket escalated to a human support agent.',
      };
    },
  };
}
