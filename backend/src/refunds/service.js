import crypto from 'crypto';
import { extractInsertedId } from '../db/helpers.js';
import { recordAuditEvent } from '../db/audit.js';
import { getCategoryReturnWindowDays } from '../policy/retriever.js';

export const AUTO_REFUND_LIMIT_INR = 5000;

export class RefundError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Simulated local payment/refund gateway. Never connects to real payment rails.
 */
function simulatePaymentRefund(orderId, amount) {
  const suffix = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `SIM-REF-${orderId}-${suffix}`;
}

/**
 * Deterministic backend authority for refund eligibility, idempotency, and ₹5,000 escalation.
 * AI agent decisions NEVER bypass this module.
 */
export async function evaluateAndProcessRefund(
  db,
  { actorUserId, orderId, ticketId = null, amount, reason, idempotencyKey }
) {
  const safeKey = idempotencyKey || `ref-${actorUserId}-${orderId}-${ticketId || 'direct'}-${Number(amount)}`;

  // 1. Idempotency check
  const existingByKey = await db('refunds').where({ idempotency_key: safeKey }).first();
  if (existingByKey) {
    if (existingByKey.requested_by !== actorUserId) {
      return {
        outcome: 'rejected',
        message: 'Order not found or inaccessible.',
      };
    }
    return {
      outcome: existingByKey.status === 'pending_escalation' ? 'escalated' : existingByKey.status,
      refund: existingByKey,
      deduplicated: true,
      message: 'Duplicate refund request detected; returning existing refund record.',
    };
  }

  // 2. Ownership & existence check (safe error without leaking other customers' orders)
  const order = await db('orders').where({ id: orderId }).first();
  if (!order || order.customer_id !== actorUserId) {
    return {
      outcome: 'rejected',
      message: 'Order not found or inaccessible for your account.',
    };
  }

  // 3. Delivery status check
  if (order.status !== 'delivered' || !order.delivery_date) {
    return {
      outcome: 'rejected',
      message: `Order ${order.id} is currently '${order.status}' and has not been delivered yet, so it cannot be refunded.`,
    };
  }

  // 4. Policy return window check
  const windowDays = getCategoryReturnWindowDays(order.category);
  if (windowDays === 0) {
    return {
      outcome: 'rejected',
      message: `Items in category '${order.category}' are non-returnable under our return policy. Please escalate if the item arrived damaged.`,
    };
  }

  const msPerDay = 1000 * 60 * 60 * 24;
  const daysSinceDelivery = (Date.now() - new Date(order.delivery_date).getTime()) / msPerDay;
  if (daysSinceDelivery > windowDays) {
    return {
      outcome: 'rejected',
      message: `Return window expired: '${order.category}' items must be returned within ${windowDays} days of delivery (delivered ${Math.floor(daysSinceDelivery)} days ago).`,
    };
  }

  // 5. Amount & duplicate-order refund check
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return { outcome: 'rejected', message: 'Refund amount must be greater than ₹0.' };
  }
  if (numericAmount > Number(order.total_amount)) {
    return {
      outcome: 'rejected',
      message: `Requested amount ₹${numericAmount} exceeds order total ₹${order.total_amount}.`,
    };
  }

  const existingOrderRefund = await db('refunds')
    .where({ order_id: order.id })
    .whereIn('status', ['approved', 'pending_escalation'])
    .first();
  if (existingOrderRefund) {
    return {
      outcome: existingOrderRefund.status === 'pending_escalation' ? 'escalated' : 'rejected',
      refund: existingOrderRefund,
      deduplicated: true,
      message: `A refund (${existingOrderRefund.status}) already exists for order ${order.id}.`,
    };
  }

  // 6. ₹5,000 Escalation Threshold
  if (numericAmount > AUTO_REFUND_LIMIT_INR) {
    const refundIds = await db('refunds')
      .insert({
        order_id: order.id,
        ticket_id: ticketId,
        amount: numericAmount,
        reason: reason || 'Customer requested refund',
        status: 'pending_escalation',
        idempotency_key: safeKey,
        requested_by: actorUserId,
      })
      .returning('id');
    const refundId = extractInsertedId(refundIds);
    const refund = await db('refunds').where({ id: refundId }).first();

    let escalation = null;
    if (ticketId) {
      escalation = await createEscalation(db, {
        ticketId,
        refundId,
        summary: `High-value refund request of ₹${numericAmount} for order ${order.id} (${order.item_name}) exceeds ₹${AUTO_REFUND_LIMIT_INR} auto-approval limit.`,
        priority: 'high',
        actorUserId,
      });
    }

    await recordAuditEvent(db, {
      actorId: actorUserId,
      action: 'refund_escalated',
      entityType: 'refund',
      entityId: refund.id,
      metadata: { orderId: order.id, amount: numericAmount, threshold: AUTO_REFUND_LIMIT_INR },
    });

    return {
      outcome: 'escalated',
      refund,
      escalation,
      message: `Refund request of ₹${numericAmount} for ${order.id} exceeds the ₹${AUTO_REFUND_LIMIT_INR} automatic limit and has been escalated for human support review.`,
    };
  }

  // 7. Eligible Auto-Approved Refund
  const simTxId = simulatePaymentRefund(order.id, numericAmount);
  const refundIds = await db('refunds')
    .insert({
      order_id: order.id,
      ticket_id: ticketId,
      amount: numericAmount,
      reason: reason || 'Customer requested refund',
      status: 'approved',
      idempotency_key: safeKey,
      requested_by: actorUserId,
    })
    .returning('id');
  const refundId = extractInsertedId(refundIds);
  const refund = await db('refunds').where({ id: refundId }).first();

  if (ticketId) {
    await db('tickets').where({ id: ticketId }).update({ status: 'resolved', updated_at: db.fn.now() });
  }

  await recordAuditEvent(db, {
    actorId: actorUserId,
    action: 'refund_approved',
    entityType: 'refund',
    entityId: refund.id,
    metadata: { orderId: order.id, amount: numericAmount, simulatedTransactionId: simTxId },
  });

  return {
    outcome: 'approved',
    refund,
    simulatedTransactionId: simTxId,
    message: `Refund of ₹${numericAmount} for order ${order.id} has been approved (Ref: ${simTxId}).`,
  };
}

/**
 * Creates a human escalation record and marks the ticket as escalated.
 */
export async function createEscalation(db, { ticketId, refundId = null, summary, priority = 'high', actorUserId = null }) {
  const inserted = await db('escalations')
    .insert({
      ticket_id: ticketId,
      refund_id: refundId,
      summary,
      priority: ['low', 'medium', 'high'].includes(priority) ? priority : 'high',
      decision: 'pending',
    })
    .returning('id');
  const escalationId = extractInsertedId(inserted);

  await db('tickets')
    .where({ id: ticketId })
    .update({ status: 'escalated', priority: 'high', updated_at: db.fn.now() });

  await recordAuditEvent(db, {
    actorId: actorUserId,
    action: 'escalation_created',
    entityType: 'escalation',
    entityId: escalationId,
    metadata: { ticketId, refundId, priority },
  });

  return db('escalations').where({ id: escalationId }).first();
}

/**
 * Allows an authorized support agent to approve, reject, or request more info on an escalation.
 */
export async function reviewEscalation(
  db,
  { escalationId, staffUserId, decision, internalNote = '', customerMessage = '' }
) {
  const escalation = await db('escalations').where({ id: escalationId }).first();
  if (!escalation) {
    throw new RefundError('Escalation not found.', 404);
  }

  if (!['approved', 'rejected', 'more_info_requested'].includes(decision)) {
    throw new RefundError('Invalid decision. Must be approved, rejected, or more_info_requested.', 400);
  }

  await db('escalations')
    .where({ id: escalationId })
    .update({
      decision,
      assigned_to: staffUserId,
      internal_note: internalNote || escalation.internal_note,
      updated_at: db.fn.now(),
    });

  let nextTicketStatus = 'in_progress';
  let defaultStaffMessage = '';

  if (decision === 'approved') {
    nextTicketStatus = 'resolved';
    if (escalation.refund_id) {
      await db('refunds')
        .where({ id: escalation.refund_id })
        .update({ status: 'approved', reviewed_by: staffUserId });
      const refund = await db('refunds').where({ id: escalation.refund_id }).first();
      const simTxId = simulatePaymentRefund(refund.order_id, refund.amount);
      defaultStaffMessage = `Your escalated refund of ₹${refund.amount} for order ${refund.order_id} has been approved by our support team (Ref: ${simTxId}).`;

      await recordAuditEvent(db, {
        actorId: staffUserId,
        action: 'refund_approved_by_staff',
        entityType: 'refund',
        entityId: refund.id,
        metadata: { escalationId, simulatedTransactionId: simTxId },
      });
    } else {
      defaultStaffMessage = 'Your escalated support case has been approved and resolved by our support team.';
    }
  } else if (decision === 'rejected') {
    nextTicketStatus = 'closed';
    if (escalation.refund_id) {
      await db('refunds')
        .where({ id: escalation.refund_id })
        .update({ status: 'rejected', reviewed_by: staffUserId });
      await recordAuditEvent(db, {
        actorId: staffUserId,
        action: 'refund_rejected_by_staff',
        entityType: 'refund',
        entityId: escalation.refund_id,
        metadata: { escalationId },
      });
    }
    defaultStaffMessage = 'After reviewing your escalated request, our support team could not approve the refund.';
  } else {
    nextTicketStatus = 'in_progress';
    defaultStaffMessage = 'Our support team needs a bit more information to review your request. Please reply with additional details.';
  }

  await db('tickets')
    .where({ id: escalation.ticket_id })
    .update({ status: nextTicketStatus, updated_at: db.fn.now() });

  const msgToPost = customerMessage?.trim() || defaultStaffMessage;
  if (msgToPost) {
    await db('messages').insert({
      ticket_id: escalation.ticket_id,
      sender_type: 'staff',
      content: msgToPost,
    });
  }

  await recordAuditEvent(db, {
    actorId: staffUserId,
    action: `escalation_${decision}`,
    entityType: 'escalation',
    entityId: escalationId,
    metadata: { ticketId: escalation.ticket_id, decision },
  });

  return db('escalations').where({ id: escalationId }).first();
}
