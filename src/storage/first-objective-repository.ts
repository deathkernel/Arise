import { appendDomainEvent } from "@/system/events/event-ledger";
import { decideOutcomeSetup, OUTCOME_SETUP_POLICY_VERSION } from "@/system/objectives/first-objective";
import { ariseDb } from "@/storage/database";
import type { SystemObjective } from "@/system/decision-engine";

export async function ensureCurrentObjective(now = new Date().toISOString()): Promise<SystemObjective | null> {
  return ariseDb.transaction("rw", ariseDb.profiles, ariseDb.objectives, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize the system before assigning objectives.");
    if (profile.activeObjectiveId) {
      const active = await ariseDb.objectives.get(profile.activeObjectiveId);
      if (!active || active.status !== "active") throw new Error("The active objective reference is inconsistent. Existing history was preserved.");
      return active;
    }

    const decision = decideOutcomeSetup(profile);
    if (decision.kind !== "define_outcome" && decision.kind !== "define_evidence") return null;
    const existing = await ariseDb.objectives.get(decision.objectiveId);
    if (existing) {
      if (existing.status === "active") {
        await ariseDb.profiles.update("player", { activeObjectiveId: existing.id });
        return existing;
      }
      throw new Error("This objective already has a history record. It will not be recreated.");
    }

    const objective: SystemObjective = {
      id: decision.objectiveId,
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
      payload: { objectiveId: objective.id, policyVersion: OUTCOME_SETUP_POLICY_VERSION, source: "system" },
    });
    await ariseDb.objectives.add(objective);
    await ariseDb.profiles.update("player", { activeObjectiveId: objective.id });
    await ariseDb.events.add(appended[appended.length - 1]);
    return objective;
  });
}

export async function completeCurrentObjective(result: string, now = new Date().toISOString()): Promise<void> {
  const normalized = result.trim();
  if (normalized.length < 12 || normalized.length > 240) {
    throw new Error("Enter a clear response between 12 and 240 characters.");
  }

  await ariseDb.transaction("rw", ariseDb.profiles, ariseDb.objectives, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile?.activeObjectiveId) throw new Error("There is no active objective. Existing history has been preserved.");
    const objective = await ariseDb.objectives.get(profile.activeObjectiveId);
    if (!objective || objective.status !== "active") throw new Error("The active objective could not be verified.");
    const update = objective.id === "first-outcome-definition"
      ? { primaryOutcome: normalized, activeObjectiveId: null }
      : objective.id === "success-evidence-definition" && profile.primaryOutcome
        ? { primaryOutcomeEvidence: normalized, activeObjectiveId: null }
        : null;
    if (!update) throw new Error("This objective has no supported completion handler.");

    const history = await ariseDb.events.orderBy("sequence").toArray();
    const appended = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "objective.completed",
      occurredAt: now,
      payload: { objectiveId: objective.id, result: normalized, policyVersion: OUTCOME_SETUP_POLICY_VERSION },
    });
    await ariseDb.profiles.update("player", update);
    await ariseDb.objectives.update(objective.id, { status: "completed" });
    await ariseDb.events.add(appended[appended.length - 1]);
  });
}
