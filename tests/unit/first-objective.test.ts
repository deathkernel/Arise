import { describe, expect, it } from "vitest";
import { createInitialPlayerProfile } from "@/system/initialization/initialization";
import { decideOutcomeSetup } from "@/system/objectives/first-objective";

const baselineReady = () => ({
  ...createInitialPlayerProfile("2026-12-04T10:00:00.000Z"),
  baselineStatus: "complete" as const,
  readiness: "ready" as const,
});

describe("outcome setup policy", () => {
  it("requires a complete baseline", () => {
    expect(decideOutcomeSetup(createInitialPlayerProfile("2026-12-04T10:00:00.000Z")).kind).toBe("baseline_required");
  });
  it("holds assignment during recovery", () => {
    expect(decideOutcomeSetup({ ...baselineReady(), readiness: "recovery" }).kind).toBe("safety_hold");
  });
  it("assigns outcome definition without comparing incomparable baseline metrics", () => {
    expect(decideOutcomeSetup(baselineReady())).toMatchObject({ kind: "define_outcome", objectiveId: "first-outcome-definition" });
  });
  it("asks for observable evidence after the outcome is recorded", () => {
    expect(decideOutcomeSetup({ ...baselineReady(), primaryOutcome: "Prepare for a long-term professional examination" })).toMatchObject({ kind: "define_evidence", objectiveId: "success-evidence-definition" });
  });
  it("does not assign another setup objective after outcome and evidence are recorded", () => {
    expect(decideOutcomeSetup({ ...baselineReady(), primaryOutcome: "Prepare for a long-term professional examination", primaryOutcomeEvidence: "Complete a timed mock examination and retain the score report" }).kind).toBe("outcome_setup_complete");
  });
});
