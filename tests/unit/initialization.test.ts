import { describe, expect, it } from "vitest";
import {
  createInitialPlayerProfile,
  getInitializationView,
} from "@/system/initialization/initialization";

describe("system initialization", () => {
  it("starts with neutral, unearned progression values", () => {
    const profile = createInitialPlayerProfile("2026-12-04T10:00:00.000Z");
    expect(profile).toMatchObject({
      id: "player",
      rank: "E",
      xp: 0,
      baselineStatus: "not_started",
      readiness: "unknown",
      activeObjectiveId: null,
    });
  });

  it("shows exactly one initial action when no profile exists", () => {
    expect(getInitializationView(null)).toEqual({
      kind: "initialize_system",
      title: "Your system is ready to initialize.",
      actionLabel: "INITIALIZE SYSTEM",
    });
  });

  it("requires a baseline before objective assignment", () => {
    const profile = createInitialPlayerProfile("2026-12-04T10:00:00.000Z");
    expect(getInitializationView(profile).kind).toBe("baseline_required");
  });

  it("keeps an active objective as the single next state", () => {
    const profile = {
      ...createInitialPlayerProfile("2026-12-04T10:00:00.000Z"),
      baselineStatus: "complete" as const,
      activeObjectiveId: "objective-1",
    };
    expect(getInitializationView(profile).kind).toBe("objective_active");
  });
});
