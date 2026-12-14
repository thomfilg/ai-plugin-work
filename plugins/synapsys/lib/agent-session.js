'use strict';

/**
 * Per-agent ledger key (PROT-348).
 *
 * A subagent's hook payload carries `agent_id`, and the subagent runs in its own
 * context window. With the ledger keyed by session id alone, a `fire_mode: once`
 * memory shown in full to the main agent reached a subagent as the one-line
 * `[synapsys:active] … (fired earlier; full body in this session)` reminder,
 * although the subagent never saw that body. Keying the ledger (and the rest of
 * the per-session state) by session plus agent gives each subagent its own
 * "shown once" record. The main agent's key is unchanged.
 */
const { sanitizeSessionId } = require('./session-id');

function agentScopedSession(sessionId, payload) {
  const agent = payload && typeof payload.agent_id === 'string' ? payload.agent_id.trim() : '';
  if (!sessionId || !agent) return sessionId;
  return sanitizeSessionId(`${sessionId}-agent-${agent}`) || sessionId;
}

module.exports = { agentScopedSession };
