export interface DomainEvent<TPayload = unknown> {
  readonly id: string;
  readonly sequence: number;
  readonly type: string;
  readonly occurredAt: string;
  readonly payload: TPayload;
}

export class EventLedgerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EventLedgerError";
  }
}

/**
 * Append-only event helper. Existing events are never edited or removed.
 * Persistence and cryptographic tamper evidence are separate infrastructure.
 */
export function appendDomainEvent<TPayload>(
  history: readonly DomainEvent[],
  event: Omit<DomainEvent<TPayload>, "sequence">,
): DomainEvent[] {
  if (!event.id.trim() || !event.type.trim()) {
    throw new EventLedgerError("Event id and type are required.");
  }
  if (!Number.isFinite(Date.parse(event.occurredAt))) {
    throw new EventLedgerError("Event timestamp must be valid.");
  }
  if (history.some((item) => item.id === event.id)) {
    throw new EventLedgerError(`Duplicate event id: ${event.id}`);
  }

  const last = history[history.length - 1];
  if (last && Date.parse(event.occurredAt) < Date.parse(last.occurredAt)) {
    throw new EventLedgerError("Events must be appended in chronological order.");
  }

  const record: DomainEvent<TPayload> = Object.freeze({
    ...event,
    sequence: (last?.sequence ?? 0) + 1,
  });
  return [...history, record];
}
