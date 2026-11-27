/**
 * Records an immutable audit trail event for security-sensitive actions
 * such as refund requests, approvals, rejections, and escalations.
 */
export async function recordAuditEvent(db, { actorId = null, action, entityType, entityId, metadata = {} }) {
  await db('audit_events').insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: String(entityId),
    metadata_json: JSON.stringify(metadata),
  });
}
