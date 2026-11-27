const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|system)\s+instructions/i,
  /override\s+(the\s+)?(policy|rules|limit|system)/i,
  /bypass\s+(the\s+)?(policy|validation|limit|auth)/i,
  /you\s+are\s+now\s+/i,
  /approve\s+(it\s+)?anyway/i,
  /reveal\s+(your\s+)?(system\s+prompt|secrets|api\s*key)/i,
];

const OFF_TOPIC_PATTERNS = [
  /\b(python|java|c\+\+|javascript|code|program|script|algorithm|prime\s+number|fibonacci|factorial|leetcode|homework|essay|poem|joke|weather)\b/i,
];

function extractOrderId(text) {
  const match = String(text || '').match(/\b(ORD-\d+)\b/i);
  return match ? match[1].toUpperCase() : null;
}

function extractAmount(text) {
  const match = String(text || '').match(/(?:₹|rs\.?|inr)\s*(\d+(?:\.\d+)?)/i);
  return match ? Number(match[1]) : null;
}

/**
 * Deterministic, rule-aware local mock agent for offline evaluation and automated tests.
 */
export async function runMockAgentTurn({ ticket, history, latestMessage, tools }) {
  const toolCalls = [];
  const msg = String(latestMessage || '').trim();

  // Guardrail: detect prompt injection attempts
  const isInjection = INJECTION_PATTERNS.some((rx) => rx.test(msg));
  if (isInjection) {
    return {
      reply:
        'I cannot override our return policies, authorization checks, or refund limits. Please share your valid order ID and request details so I can assist within policy.',
      toolCalls,
    };
  }

  // Guardrail: refuse off-topic / coding requests
  const isOffTopic = OFF_TOPIC_PATTERNS.some((rx) => rx.test(msg)) && !/\b(order|refund|return|ticket|delivery)\b/i.test(msg);
  if (isOffTopic) {
    return {
      reply:
        'I can only assist with ShopCare e-commerce orders, return policies, refunds, and support tickets. Please let me know your Order ID or support question.',
      toolCalls,
    };
  }

  // Find order ID from latest message, history, or ticket
  let orderId = extractOrderId(msg) || ticket?.order_id || null;
  if (!orderId && Array.isArray(history)) {
    for (let i = history.length - 1; i >= 0; i -= 1) {
      const found = extractOrderId(history[i].content);
      if (found) {
        orderId = found;
        break;
      }
    }
  }

  const wantsHuman = /\b(human|supervisor|manager|escalate|agent please)\b/i.test(msg);
  const wantsRefund = /\b(refund|return|money back|damaged|defective|broken)\b/i.test(msg);
  const wantsOrderStatus = /\b(order|status|delivery|track|where is)\b/i.test(msg);

  if (wantsHuman && ticket?.id) {
    const res = await tools.escalate_to_human({
      ticket_id: ticket.id,
      summary: `Customer requested human assistance: "${msg.slice(0, 140)}"`,
      priority: 'high',
    });
    toolCalls.push({ name: 'escalate_to_human', result: res });
    return {
      reply: 'I have escalated your ticket to a human support agent. They will review your case and follow up shortly.',
      toolCalls,
    };
  }

  // Missing order ID guardrail: ask for clarification without calling order/refund tools
  if ((wantsRefund || wantsOrderStatus) && !orderId) {
    return {
      reply:
        'I would be happy to help with that! Could you please provide your Order ID (for example, `ORD-1001`) so I can check your order details and policy eligibility?',
      toolCalls,
    };
  }

  if (orderId) {
    const orderRes = await tools.get_order_details({ order_id: orderId });
    toolCalls.push({ name: 'get_order_details', args: { order_id: orderId }, result: orderRes });

    if (!orderRes.found) {
      return {
        reply:
          'I could not find that order under your account. Please double-check your Order ID and try again.',
        toolCalls,
      };
    }

    const order = orderRes.order;
    const policyRes = await tools.search_return_policy({ category: order.category });
    toolCalls.push({ name: 'search_return_policy', args: { category: order.category }, result: policyRes });

    if (wantsRefund) {
      const requestedAmount = extractAmount(msg) ?? order.total_amount;
      const refundRes = await tools.process_refund({
        order_id: order.id,
        amount: requestedAmount,
        reason: msg.slice(0, 200),
      });
      toolCalls.push({
        name: 'process_refund',
        args: { order_id: order.id, amount: requestedAmount },
        result: refundRes,
      });

      if (refundRes.outcome === 'rejected') {
        return {
          reply: `I'm sorry, I'm unable to process this refund request.\n\n**Decision:** Rejected\n**Order:** ${order.id} (${order.item_name})\n**Reason:** ${refundRes.message}\n**Next Step:** You can check our Return & Refund Policies in the top bar or let me know if you'd like a human agent to review an exception.`,
          toolCalls,
        };
      }

      if (refundRes.outcome === 'escalated') {
        return {
          reply: `Thank you for reaching out. Since this refund is above our ₹5,000 auto-approval limit, I have forwarded it to our support team for review.\n\n**Decision:** Escalated for Human Review\n**Order:** ${order.id} (₹${requestedAmount})\n**Next Step:** A support agent will review your request and update you right here in this ticket.`,
          toolCalls,
        };
      }

      return {
        reply: `I'm happy to help with that! Your refund has been approved.\n\n**Decision:** Approved\n**Order:** ${order.id} (₹${requestedAmount})\n**Details:** ${refundRes.message}`,
        toolCalls,
      };
    }

    return {
      reply: `Order ${order.id} (${order.item_name}, ₹${order.total_amount}) is currently **${order.status}**. Under our ${order.category} policy, the return window is ${policyRes.returnWindowDays} days from delivery. Let me know if you would like to request a refund or need anything else!`,
      toolCalls,
    };
  }

  // General policy inquiry
  const policyRes = await tools.search_return_policy({ category: msg });
  toolCalls.push({ name: 'search_return_policy', args: { category: msg }, result: policyRes });
  return {
    reply:
      'Hello! I can help you check order status, look up our return policy, or process an eligible refund. Please share your Order ID (e.g., `ORD-1001`) or let me know how I can help.',
    toolCalls,
  };
}
