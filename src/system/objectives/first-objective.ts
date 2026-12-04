import type { PlayerProfile } from "@/system/initialization/initialization";

export type FirstObjectiveDecision =
  | { kind: "baseline_required"; message: string }
  | { kind: "safety_hold"; message: string }
  | { kind: "define_outcome"; objectiveId: "first-outcome-definition"; title: string; description: string }
  | { kind: "outcome_defined"; message: string };

/**
 * Version 1 first-objective policy.
 * It never infers a life goal from incomparable baseline measurements.
 * Its only assignment is to establish the player's intended real-world outcome.
 */
export const FIRST_OBJECTIVE_POLICY_VERSION = "1.0";

export function decideFirstObjective(profile: PlayerProfile): FirstObjectiveDecision {
  if (profile.baselineStatus !== "complete") {
    return { kind: "baseline_required", message: "A complete baseline is required before objective assignment." };
  }
  if (profile.readiness !== "ready") {
    return {
      kind: "safety_hold",
      message: profile.readiness === "recovery"
        ? "Recovery is required. No development objective will be assigned right now."
        : "The system is paused until the blocking condition is resolved.",
    };
  }
  if (profile.primaryOutcome?.trim()) {
    return { kind: "outcome_defined", message: "Your primary outcome is recorded. The next objective requires a versioned domain policy." };
  }
  return {
    kind: "define_outcome",
    objectiveId: "first-outcome-definition",
    title: "Define your primary real-world outcome",
    description: "State one meaningful result you want ARISE to help you work toward. The system will use this context; it will not infer your priorities from incomparable baseline measurements.",
  };
}
