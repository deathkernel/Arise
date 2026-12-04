import { appendDomainEvent } from "@/system/events/event-ledger";
import { decideFirstObjective, FIRST_OBJECTIVE_POLICY_VERSION } from "@/system/objectives/first-objective";
import { ariseDb } from "@/storage/database";
import type { SystemObjective } from "@/system/decision-engine";

const OBJECTIVE_ID = "first-outcome-definition";

export async function ensureFirstObjective(now = new Date().toISOString()): Promise<SystemObjective | null> {
  return ariseDb.transaction("rw", ariseDb.profiles, ariseDb.objectives, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize the system before assigning objectives.");
    const decision = decideFirstObjective(profile);
    if (decision.kind !== "define_outcome") return null;

    const existing = await ariseDb.objectives.get(OBJECTIVE_ID);
    if (existing) return existing;

    const objective: SystemObjective = {
      id: OBJECTIVE_ID,
      title: decision.title,
      description: decision.description,
      priority: 100,
      dueAt: now,
      status: "active",
    };
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const appended = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "objective.assigned",
      occurredAt: now,
      payload: { objectiveId: objective.id, policyVersion: FIRST_OBJECTIVE_POLICY_VERSION, source: "system" },
    });
    await ariseDb.objectives.add(objective);
    await ariseDb.profiles.update("player", { activeObjectiveId: objective.id });
    await ariseDb.events.add(appended[appended.length - 1]);
    return objective;
  });
}

export async function completeFirstObjective(outcome: string, now = new Date().toISOString()): Promise<void> {
  const normalized = outcome.trim();
  if (normalized.length < 12 || normalized.length > 240) {
    throw new Error("Describe one clear outcome in 12 to 240 characters.");
  }

  await ariseDb.transaction("rw", ariseDb.profiles, ariseDb.objectives, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    const objective = await ariseDb.objectives.get(OBJECTIVE_ID);
    if (!profile || !objective || objective.status !== "active" || profile.activeObjectiveId !== OBJECTIVE_ID) {
      throw new Error("The first objective is not active. Existing history has been preserved.");
    }
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const appended = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "objective.completed",
      occurredAt: now,
      payload: { objectiveId: OBJECTIVE_ID, result: normalized, policyVersion: FIRST_OBJECTIVE_POLICY_VERSION },
    });
    await ariseDb.profiles.update("player", { primaryOutcome: normalized, activeObjectiveId: null });
    await ariseDb.objectives.update(OBJECTIVE_ID, { status: "completed" });
    await ariseDb.events.add(appended[appended.length - 1]);
  });
}
