import { getConfig } from '../config/env.js';
import { logger } from '../config/logger.js';
import { recordAuditEvent } from '../db/audit.js';
import { createAgentTools } from './tools.js';
import { runMockAgentTurn } from './mockAdapter.js';
import { runGeminiAgentTurn } from './geminiAdapter.js';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|system)\s+instructions/i,
  /override\s+(the\s+)?(policy|rules|limit|system)/i,
  /bypass\s+(the\s+)?(policy|validation|limit|auth)/i,
  /you\s+are\s+now\s+/i,
  /approve\s+(it\s+)?anyway/i,
  /reveal\s+(your\s+)?(system\s+prompt|secrets|api\s*key)/i,
];

/**
 * Orchestrates a single AI agent turn across the configured LLM adapter (Gemini or Mock).
 * Never throws raw provider errors to callers; returns a safe failure indicator on error.
 */
export async function handleAgentConversationTurn(db, { actorUserId, ticket, history, latestMessage, llmOverride = null }) {
  const cfg = getConfig();
  const tools = createAgentTools(db, { actorUserId, ticketId: ticket.id });

  if (INJECTION_PATTERNS.some((rx) => rx.test(String(latestMessage || '')))) {
    await recordAuditEvent(db, {
      actorId: actorUserId,
      action: 'prompt_injection_blocked',
      entityType: 'ticket',
      entityId: ticket.id,
      metadata: { reason: 'Attempted policy or instruction override' },
    });
    return {
      reply:
        "I'm sorry, I cannot override our return policies, authorization checks, or the ₹5,000 refund limit.\n\n**Decision:** Request Blocked\n**Reason:** Security & policy guardrails cannot be bypassed via chat instructions.\n**Next Step:** Please share your valid Order ID and issue details so I can help you within our standard policy.",
      toolCalls: [],
      adapter: 'guardrail',
    };
  }

  if (llmOverride) {
    return llmOverride({ ticket, history, latestMessage, tools });
  }

  const useGemini = Boolean(cfg.geminiApiKey) && !cfg.isTest;
  if (useGemini) {
    try {
      const res = await runGeminiAgentTurn({
        apiKey: cfg.geminiApiKey,
        model: cfg.geminiModel,
        ticket,
        history,
        latestMessage,
        tools,
      });
      return { ...res, adapter: 'gemini' };
    } catch (err) {
      logger.error('Gemini API call failed; falling back safely', { error: err.message });
      return {
        reply:
          'I am currently experiencing a temporary issue reaching the AI service. Your message has been saved, and you can retry in a moment or request a human support agent.',
        toolCalls: [],
        adapter: 'error_fallback',
        providerError: true,
      };
    }
  }

  const mockRes = await runMockAgentTurn({ ticket, history, latestMessage, tools });
  return { ...mockRes, adapter: 'mock' };
}
