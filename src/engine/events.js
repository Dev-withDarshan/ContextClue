/**
 * Interaction event factory interface (prepared for Milestone 4/5 telemetry).
 * Uses deduplication-ready unique event IDs and ISO timestamps.
 */

let eventSeq = 0;

export function createInteractionEvent(type, payload = {}) {
  eventSeq += 1;
  return {
    eventId: `evt_${Date.now()}_${eventSeq}`,
    type,
    stepIndex: typeof payload.stepIndex === 'number' ? payload.stepIndex : null,
    fieldId: typeof payload.fieldId === 'string' ? payload.fieldId : null,
    timestamp: new Date().toISOString()
  };
}

export function appendUniqueEvent(events, nextEvent) {
  if (!nextEvent || !nextEvent.eventId) {
    return Array.isArray(events) ? events : [];
  }
  const list = Array.isArray(events) ? events : [];
  if (list.some((item) => item?.eventId === nextEvent.eventId)) {
    return list;
  }
  return [...list, nextEvent];
}
