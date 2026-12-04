import Dexie, { type Table } from "dexie";
import type { PlayerProfile } from "@/system/initialization/initialization";
import type { BaselineAssessment } from "@/system/baseline/baseline";
import type { DomainEvent } from "@/system/events/event-ledger";
import type { SystemObjective } from "@/system/decision-engine";

export interface AppMetadata {
  key: string;
  value: string;
}

class AriseDatabase extends Dexie {
  profiles!: Table<PlayerProfile, string>;
  baselines!: Table<BaselineAssessment, string>;
  events!: Table<DomainEvent, string>;
  objectives!: Table<SystemObjective, string>;
  metadata!: Table<AppMetadata, string>;

  constructor() {
    super("arise-local");
    this.version(1).stores({
      profiles: "id, createdAt",
      baselines: "id, recordedAt",
      events: "id, sequence, type, occurredAt",
      objectives: "id, status, priority, dueAt",
      metadata: "key",
    });
  }
}

export const ariseDb = new AriseDatabase();
