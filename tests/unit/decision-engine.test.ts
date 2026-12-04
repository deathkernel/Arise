import { describe, expect, it } from "vitest";
import { decideNextObjective, type SystemObjective } from "@/system/decision-engine";

const objective = (
  overrides: Partial<SystemObjective> = {},
): SystemObjective => ({
  id: "objective-1",
  title: "Verified baseline assessment",
  description: "Complete the system's baseline assessment.",
  priority: 10,
  dueAt: "2026-12-04T08:00:00.000Z",
  status: "pending",
  ...overrides,
});

const baseInput = {
  readiness: "ready" as const,
  activeObjective: null,
  objectives: [objective()],
  now: "2026-12-04T09:00:00.000Z",
};

describe("decideNextObjective", () => {
  it("returns a safety hold before considering objectives", () => {
    const result = decideNextObjective({
      ...baseInput,
      readiness: "recovery",
    });
    expect(result.kind).toBe("safety_hold");
  });

  it("continues the current active objective instead of offering alternatives", () => {
    const active = objective({ id: "active-1", status: "active" });
    const result = decideNextObjective({
      ...baseInput,
      activeObjective: active,
      objectives: [objective({ id: "other-1", priority: 100 })],
    });
    expect(result).toEqual({ kind: "continue", objective: active });
  });

  it("assigns only the highest-priority eligible objective", () => {
    const highest = objective({ id: "highest", priority: 20 });
    const result = decideNextObjective({
      ...baseInput,
      objectives: [objective(), highest],
    });
    expect(result).toEqual({ kind: "assign", objective: highest });
  });

  it("does not assign objectives scheduled for the future", () => {
    const result = decideNextObjective({
      ...baseInput,
      objectives: [objective({ dueAt: "2026-12-05T08:00:00.000Z" })],
    });
    expect(result.kind).toBe("no_objective_ready");
  });

  it("requires a verified baseline when no objective exists", () => {
    const result = decideNextObjective({ ...baseInput, objectives: [] });
    expect(result.kind).toBe("initialization_required");
  });

  it("rejects an invalid decision timestamp", () => {
    expect(() =>
      decideNextObjective({ ...baseInput, now: "not-a-date" }),
    ).toThrow(RangeError);
  });
});
