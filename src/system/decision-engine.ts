export type SystemReadiness = "ready" | "recovery" | "blocked";

export type ObjectiveStatus = "pending" | "active" | "completed" | "blocked";

export interface SystemObjective {
  id: string;
  title: string;
  description: string;
  priority: number;
  dueAt: string;
  status: ObjectiveStatus;
}

export type SystemDecision =
  | { kind: "safety_hold"; message: string }
  | { kind: "continue"; objective: SystemObjective }
  | { kind: "assign"; objective: SystemObjective }
  | { kind: "no_objective_ready"; message: string }
  | { kind: "initialization_required"; message: string };

export interface DecisionInput {
  readiness: SystemReadiness;
  activeObjective: SystemObjective | null;
  objectives: SystemObjective[];
  now: string;
}

/**
 * Returns exactly one system decision. It never creates objectives or invents
 * progress; objective candidates must come from a trusted system engine.
 */
export function decideNextObjective(input: DecisionInput): SystemDecision {
  if (input.readiness !== "ready") {
    return {
      kind: "safety_hold",
      message:
        input.readiness === "recovery"
          ? "Recovery is required. The system will not assign a training objective."
          : "Progression is paused until the blocking condition is resolved.",
    };
  }

  if (
    input.activeObjective &&
    input.activeObjective.status !== "completed" &&
    input.activeObjective.status !== "blocked"
  ) {
    return { kind: "continue", objective: input.activeObjective };
  }

  const now = Date.parse(input.now);
  if (!Number.isFinite(now)) {
    throw new RangeError("Decision time must be a valid ISO date.");
  }

  const eligible = input.objectives
    .filter(
      (objective) =>
        objective.status === "pending" &&
        Number.isFinite(Date.parse(objective.dueAt)) &&
        Date.parse(objective.dueAt) <= now,
    )
    .sort(
      (a, b) =>
        b.priority - a.priority ||
        Date.parse(a.dueAt) - Date.parse(b.dueAt) ||
        a.id.localeCompare(b.id),
    );

  const selected = eligible[0];
  if (selected) return { kind: "assign", objective: selected };

  if (input.objectives.length === 0) {
    return {
      kind: "initialization_required",
      message: "The system needs a verified baseline before assigning objectives.",
    };
  }

  return {
    kind: "no_objective_ready",
    message: "No eligible objective is ready. The system will reassess at the next trigger.",
  };
}
