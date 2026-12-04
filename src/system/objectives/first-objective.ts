import type { PlayerProfile } from "@/system/initialization/initialization";

export type OutcomeSetupDecision =
  | { kind: "baseline_required"; message: string }
  | { kind: "safety_hold"; message: string }
  | { kind: "define_outcome"; objectiveId: "first-outcome-definition"; title: string; description: string; inputLabel: string; placeholder: string }
  | { kind: "define_evidence"; objectiveId: "success-evidence-definition"; title: string; description: string; inputLabel: string; placeholder: string }
  | { kind: "outcome_setup_complete"; message: string };

export const OUTCOME_SETUP_POLICY_VERSION = "1.1";

/** Sequential setup policy. It never guesses a goal domain from free text. */
export function decideOutcomeSetup(profile: PlayerProfile): OutcomeSetupDecision {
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
  if (!profile.primaryOutcome?.trim()) {
    return {
      kind: "define_outcome",
      objectiveId: "first-outcome-definition",
      title: "Define your primary real-world outcome",
      description: "State one meaningful result you want ARISE to help you work toward. The system will not infer your priorities from baseline measurements.",
      inputLabel: "YOUR INTENDED OUTCOME",
      placeholder: "Describe one real-world result you want to work toward...",
    };
  }
  if (!profile.primaryOutcomeEvidence?.trim()) {
    return {
      kind: "define_evidence",
      objectiveId: "success-evidence-definition",
      title: "Define how success will be evidenced",
      description: "Describe an observable result or reliable record that would show meaningful progress toward your outcome. Avoid vague measures such as simply feeling more successful.",
      inputLabel: "SUCCESS EVIDENCE",
      placeholder: "What observable result or record would demonstrate progress?",
    };
  }
  return {
    kind: "outcome_setup_complete",
    message: "Outcome and success evidence are recorded. A domain-specific objective engine is required before further tasks can be assigned.",
  };
}
