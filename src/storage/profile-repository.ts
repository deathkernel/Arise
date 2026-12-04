import { appendDomainEvent } from "@/system/events/event-ledger";
import {
  createInitialPlayerProfile,
  type PlayerProfile,
} from "@/system/initialization/initialization";
import { ariseDb } from "@/storage/database";

export async function loadPlayerProfile(): Promise<PlayerProfile | null> {
  return (await ariseDb.profiles.get("player")) ?? null;
}

/**
 * Initializes exactly one local profile. Repeated calls return the existing
 * profile and never reset rank, XP, baseline state, or event history.
 */
export async function initializePlayerProfile(now = new Date().toISOString()): Promise<PlayerProfile> {
  return ariseDb.transaction("rw", ariseDb.profiles, ariseDb.events, async () => {
    const existing = await ariseDb.profiles.get("player");
    if (existing) return existing;

    const profile = createInitialPlayerProfile(now);
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const nextEvents = appendDomainEvent(history, {
      id: "system-initialized",
      type: "system.initialized",
      occurredAt: now,
      payload: { profileId: profile.id, schemaVersion: profile.schemaVersion },
    });

    await ariseDb.profiles.add(profile);
    await ariseDb.events.add(nextEvents[nextEvents.length - 1]);
    return profile;
  });
}
