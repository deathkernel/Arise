import { describe, expect, it } from "vitest";
import { BASELINE_PROMPTS, BASELINE_PROTOCOL_VERSION, getBaselineProtocol, REQUIRED_BASELINE_DOMAINS } from "@/system/baseline/baseline-protocol";

describe("rank-assigned baseline protocol", () => {
  it("assigns one fixed protocol for Rank E", () => {
    expect(BASELINE_PROTOCOL_VERSION).toBe("2.0");
    expect(getBaselineProtocol("E")).toEqual(BASELINE_PROMPTS);
    expect(REQUIRED_BASELINE_DOMAINS).toEqual(["recovery", "physical", "learning", "discipline", "skill"]);
  });

  it("defines the task and measurement limits instead of asking the player to choose them", () => {
    for (const prompt of BASELINE_PROMPTS) {
      expect(prompt.assignment.length).toBeGreaterThan(10);
      expect(prompt.protocol.toLowerCase()).toContain("rank e system-assigned");
      expect(prompt.max).toBeGreaterThan(prompt.min);
      expect(prompt.step).toBeGreaterThan(0);
    }
    expect(BASELINE_PROMPTS.find((prompt) => prompt.metricKey === "comfortable-walk-minutes")).toMatchObject({ min: 0, max: 5, step: 1 });
  });

  it("keeps every assigned measurement unit within the baseline schema limit", () => {
    for (const prompt of BASELINE_PROMPTS) {
      expect(prompt.unit.length).toBeLessThanOrEqual(40);
      expect(prompt.protocol.length).toBeLessThanOrEqual(200);
    }
  });

  it("fails closed when a rank has no approved assessment policy", () => {
    expect(getBaselineProtocol("D")).toBeNull();
    expect(getBaselineProtocol("Monarch")).toBeNull();
  });

  it("uses a factual safety disclosure rather than a player-selected readiness score", () => {
    const safety = BASELINE_PROMPTS.find((prompt) => prompt.metricKey === "safety-clearance");
    expect(safety).toMatchObject({ min: 0, max: 1, step: 1 });
    expect(safety?.protocol).toContain("system determines hold");
    expect(safety?.title).not.toContain("readiness rating");
  });
});
