import { describe, expect, it } from "vitest";
import {
  BASELINE_PROMPTS,
  BASELINE_PROTOCOL_VERSION,
  REQUIRED_BASELINE_DOMAINS,
} from "@/system/baseline/baseline-protocol";

describe("system baseline protocol", () => {
  it("covers each required domain exactly once", () => {
    expect(REQUIRED_BASELINE_DOMAINS).toEqual([
      "physical", "learning", "discipline", "skill", "recovery",
    ]);
    expect(new Set(BASELINE_PROMPTS.map((prompt) => prompt.domain)).size).toBe(5);
  });

  it("uses bounded, non-diagnostic self-reported measurements", () => {
    expect(BASELINE_PROTOCOL_VERSION).toBe("1.1");
    for (const prompt of BASELINE_PROMPTS) {
      expect(prompt.min).toBeGreaterThanOrEqual(0);
      expect(prompt.max).toBeGreaterThan(prompt.min);
      expect(prompt.step).toBeGreaterThan(0);
      expect(prompt.protocol.toLowerCase()).toContain("self-reported");
    }
  });

  it("keeps readiness scale bounded to one through five", () => {
    const readiness = BASELINE_PROMPTS.find((prompt) => prompt.metricKey === "recovery-readiness");
    expect(readiness).toMatchObject({ min: 1, max: 5, step: 1 });
  });
});
