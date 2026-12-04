import { describe, expect, it } from "vitest";
import { createInitialPlayerProfile } from "@/system/initialization/initialization";
import { decideFirstObjective } from "@/system/objectives/first-objective";

const baselineReady = () => ({
  ...createInitialPlayerProfile("2026-12-04T10:00:00.000Z"),
  baselineStatus: "complete" as const,
  readiness: "ready" as const,
});

describe("first objective policy", () => {
  it("requires a complete baseline", () => {
    expect(decideFirstObjective(createInitialPlayerProfile("2026-12-04T10:00:00.000Z")).kind).toBe("baseline_required");
  });
  it("holds assignment during recovery", () => {
    expect(decideFirstObjective({ ...baselineReady(), readiness: "recovery" }).kind).toBe("safety_hold");
  });
  it("assigns the goal-definition objective without comparing baseline metrics", () => {
    expect(decideFirstObjective(baselineReady())).toMatchObject({ kind: "define_outcome", objectiveId: "first-outcome-definition" });
  });
  it("does not assign another objective after an outcome is recorded", () => {
    expect(decideFirstObjective({ ...baselineReady(), primaryOutcome: "Prepare for a long-term professional examination" }).kind).toBe("outcome_defined");
  });
});
