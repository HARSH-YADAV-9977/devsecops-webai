import { Router } from 'express';
import { authenticate, requireRole } from '../auth/middleware.js';
import { extractInsertedId } from '../db/helpers.js';
import { handleAgentConversationTurn } from '../agent/orchestrator.js';
import {
  createMessageSchema,
  createTicketSchema,
  updateTicketSchema,
  validateBody,
} from './validation.js';

export function createTicketRouter(db, { llmOverride = null } = {}) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res, next) => {
    try {
      const { status, priority, q } = req.query;
      let query = db('tickets')
        .leftJoin('users', 'tickets.customer_id', 'users.id')
        .select('tickets.*', 'users.name as customer_name', 'users.email as customer_email')
        .orderBy('tickets.updated_at', 'desc');

      if (req.user.role !== 'support_agent') {
        query = query.where('tickets.customer_id', req.user.id);
      }
      if (status) {
        query = query.where('tickets.status', String(status));
      }
      if (priority) {
        query = query.where('tickets.priority', String(priority));
      }
      if (q) {
        const term = `%${String(q).trim()}%`;
        query = query.where((qb) => {
          qb.where('tickets.subject', 'like', term)
            .orWhere('tickets.description', 'like', term)
            .orWhere('tickets.order_id', 'like', term);
        });
      }

      const tickets = await query;
      return res.json({ tickets });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/', validateBody(createTicketSchema), async (req, res, next) => {
    try {
      const { subject, description, category, order_id, priority } = req.validatedBody;
      let cleanOrderId = order_id ? order_id.trim().toUpperCase() : null;

      if (cleanOrderId) {
        const order = await db('orders').where({ id: cleanOrderId }).first();
        if (!order || (req.user.role !== 'support_agent' && order.customer_id !== req.user.id)) {
          return res.status(403).json({ error: 'Order not found or inaccessible.' });
        }
      }

      const inserted = await db('tickets')
        .insert({
          customer_id: req.user.id,
          order_id: cleanOrderId,
          subject,
          description,
          category,
          status: 'open',
          priority,
        })
        .returning('id');
      const ticketId = extractInsertedId(inserted);
      const ticket = await db('tickets').where({ id: ticketId }).first();

      await db('messages').insert({
        ticket_id: ticketId,
        sender_type: 'customer',
        content: description,
      });

      const agentTurn = await handleAgentConversationTurn(db, {
        actorUserId: req.user.id,
        ticket,
        history: [],
        latestMessage: description,
        llmOverride,
      });

      await db('messages').insert({
        ticket_id: ticketId,
        sender_type: 'agent',
        content: agentTurn.reply,
        metadata_json: JSON.stringify({
          adapter: agentTurn.adapter,
          toolCalls: agentTurn.toolCalls?.map((t) => t.name) || [],
        }),
      });

      const updatedTicket = await db('tickets').where({ id: ticketId }).first();
      const messages = await db('messages').where({ ticket_id: ticketId }).orderBy('created_at', 'asc');
      return res.status(201).json({ ticket: updatedTicket, messages });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      if (!Number.isInteger(ticketId)) {
        return res.status(400).json({ error: 'Invalid ticket ID.' });
      }

      const ticket = await db('tickets')
        .leftJoin('users', 'tickets.customer_id', 'users.id')
        .select('tickets.*', 'users.name as customer_name', 'users.email as customer_email')
        .where('tickets.id', ticketId)
        .first();

      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found.' });
      }
      if (req.user.role !== 'support_agent' && ticket.customer_id !== req.user.id) {
        return res.status(403).json({ error: 'You do not have access to this ticket.' });
      }

      const messages = await db('messages').where({ ticket_id: ticketId }).orderBy('created_at', 'asc');
      const order = ticket.order_id ? await db('orders').where({ id: ticket.order_id }).first() : null;
      const refunds = await db('refunds').where({ ticket_id: ticketId }).orderBy('created_at', 'desc');
      let escalations = await db('escalations').where({ ticket_id: ticketId }).orderBy('created_at', 'desc');

      if (req.user.role !== 'support_agent') {
        escalations = escalations.map(({ internal_note, ...rest }) => rest);
      }

      return res.json({ ticket, messages, order, refunds, escalations });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/:id', requireRole('support_agent'), validateBody(updateTicketSchema), async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      const existing = await db('tickets').where({ id: ticketId }).first();
      if (!existing) {
        return res.status(404).json({ error: 'Ticket not found.' });
      }

      const updates = { updated_at: db.fn.now() };
      if (req.validatedBody.status) updates.status = req.validatedBody.status;
      if (req.validatedBody.priority) updates.priority = req.validatedBody.priority;

      await db('tickets').where({ id: ticketId }).update(updates);
      const updated = await db('tickets').where({ id: ticketId }).first();
      return res.json({ ticket: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/messages', validateBody(createMessageSchema), async (req, res, next) => {
    try {
      const ticketId = Number(req.params.id);
      const ticket = await db('tickets').where({ id: ticketId }).first();
      if (!ticket) {
        return res.status(404).json({ error: 'Ticket not found.' });
      }
      if (req.user.role !== 'support_agent' && ticket.customer_id !== req.user.id) {
        return res.status(403).json({ error: 'You do not have access to this ticket.' });
      }

      const senderType = req.user.role === 'support_agent' ? 'staff' : 'customer';
      const { content } = req.validatedBody;
      const history = await db('messages').where({ ticket_id: ticketId }).orderBy('created_at', 'asc');

      await db('messages').insert({
        ticket_id: ticketId,
        sender_type: senderType,
        content,
      });

      let agentTurn = null;
      if (senderType === 'customer') {
        agentTurn = await handleAgentConversationTurn(db, {
          actorUserId: req.user.id,
          ticket,
          history,
          latestMessage: content,
          llmOverride,
        });

        await db('messages').insert({
          ticket_id: ticketId,
          sender_type: 'agent',
          content: agentTurn.reply,
          metadata_json: JSON.stringify({
            adapter: agentTurn.adapter,
            toolCalls: agentTurn.toolCalls?.map((t) => t.name) || [],
          }),
        });
      }

      const updatedTicket = await db('tickets').where({ id: ticketId }).first();
      const messages = await db('messages').where({ ticket_id: ticketId }).orderBy('created_at', 'asc');
      return res.status(201).json({
        ticket: updatedTicket,
        messages,
        agentMeta: agentTurn ? { adapter: agentTurn.adapter, toolCalls: agentTurn.toolCalls } : null,
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
