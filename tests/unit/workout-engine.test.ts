import { describe, expect, it } from "vitest";
import { assignDailyWorkout } from "@/system/workout/workout-engine";

describe("Rank E workout assignment", () => {
  it("assigns one system-defined beginner workout without asking the player to set targets", () => {
    const result = assignDailyWorkout("E", "2026-12-01T08:00:00.000Z", 0, "2026-12-01T09:00:00.000Z");
    expect(result.kind).toBe("assigned");
    if (result.kind !== "assigned") return;
    expect(result.quest.kind).toBe("training");
    expect(result.quest.exercises.map((exercise) => [exercise.id, exercise.target])).toEqual([
      ["wall-push-ups", 5], ["bodyweight-squats", 8], ["crunches", 5], ["walk", 5],
    ]);
  });

  it("assigns a recovery day every fourth day", () => {
    const result = assignDailyWorkout("E", "2026-12-01T08:00:00.000Z", 0, "2026-12-04T09:00:00.000Z");
    expect(result.kind).toBe("assigned");
    if (result.kind === "assigned") {
      expect(result.quest.kind).toBe("recovery");
      expect(result.quest.exercises).toHaveLength(0);
    }
  });

  it("increases targets only after seven completed sessions", () => {
    const before = assignDailyWorkout("E", "2026-12-01T08:00:00.000Z", 6, "2026-12-02T09:00:00.000Z");
    const after = assignDailyWorkout("E", "2026-12-01T08:00:00.000Z", 7, "2026-12-02T09:00:00.000Z");
    expect(before.kind).toBe("assigned");
    expect(after.kind).toBe("assigned");
    if (before.kind === "assigned" && after.kind === "assigned") {
      expect(after.quest.exercises[0].target).toBe(before.quest.exercises[0].target + 1);
      expect(after.quest.exercises[1].target).toBe(before.quest.exercises[1].target + 2);
    }
  });

  it("does not invent a workout protocol for higher ranks", () => {
    expect(assignDailyWorkout("D", "2026-12-01T08:00:00.000Z", 20, "2026-12-02T09:00:00.000Z").kind).toBe("policy_unavailable");
  });

  it("rejects invalid completion counts and dates", () => {
    expect(() => assignDailyWorkout("E", "bad", 0, "2026-12-01T09:00:00.000Z")).toThrow(RangeError);
    expect(() => assignDailyWorkout("E", "2026-12-01T08:00:00.000Z", -1, "2026-12-01T09:00:00.000Z")).toThrow(RangeError);
  });
});
