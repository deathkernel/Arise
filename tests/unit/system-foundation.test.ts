import { describe, expect, it } from "vitest";
import { baselineAssessmentSchema, evaluateBaseline } from "@/system/baseline/baseline";
import { appendDomainEvent, EventLedgerError } from "@/system/events/event-ledger";
import { evaluatePromotion, RANKS } from "@/system/progression/rank-engine";

const baseline = {
  id: "8e03978d-3d1c-4c7e-9c1e-0e2e3b2a5a11",
  recordedAt: "2026-12-04T08:00:00.000Z",
  protocolVersion: "1.0",
  measurements: [
    { metricKey: "study-accuracy", domain: "learning", value: 72, unit: "%", protocol: "Verified 50-question assessment" },
    { metricKey: "walk-distance", domain: "physical", value: 1000, unit: "m", protocol: "Recorded comfortable walk distance" },
  ],
};

describe("baseline assessment", () => {
  it("validates and identifies missing system-required domains", () => {
    const parsed = baselineAssessmentSchema.parse(baseline);
    const result = evaluateBaseline(parsed, ["learning", "physical", "discipline"]);
    expect(result.complete).toBe(false);
    expect(result.missingDomains).toEqual(["discipline"]);
  });
  it("accepts and preserves the rank assigned to a new assessment", () => {
    expect(baselineAssessmentSchema.parse({ ...baseline, assignedRank: "E" }).assignedRank).toBe("E");
  });
  it("rejects duplicate metric keys", () => {
    expect(() => baselineAssessmentSchema.parse({ ...baseline, measurements: [...baseline.measurements, baseline.measurements[0]] })).toThrow();
  });
  it("rejects negative measurements", () => {
    expect(() => baselineAssessmentSchema.parse({ ...baseline, measurements: [{ ...baseline.measurements[0], value: -1 }] })).toThrow();
  });
});

describe("append-only event ledger", () => {
  it("assigns sequential numbers without mutating prior history", () => {
    const first = appendDomainEvent([], { id: "evt-1", type: "baseline.recorded", occurredAt: "2026-12-04T08:00:00.000Z", payload: { score: 72 } });
    const second = appendDomainEvent(first, { id: "evt-2", type: "objective.assigned", occurredAt: "2026-12-04T08:01:00.000Z", payload: { objectiveId: "obj-1" } });
    expect(first).toHaveLength(1);
    expect(second.map((event) => event.sequence)).toEqual([1, 2]);
  });
  it("rejects duplicate IDs and out-of-order events", () => {
    const first = appendDomainEvent([], { id: "evt-1", type: "baseline.recorded", occurredAt: "2026-12-04T08:00:00.000Z", payload: {} });
    expect(() => appendDomainEvent(first, { id: "evt-1", type: "duplicate", occurredAt: "2026-12-04T08:01:00.000Z", payload: {} })).toThrow(EventLedgerError);
    expect(() => appendDomainEvent(first, { id: "evt-2", type: "old", occurredAt: "2026-12-03T08:00:00.000Z", payload: {} })).toThrow(EventLedgerError);
  });
});

describe("rank promotion review", () => {
  const policy = { minimumDays: 90, minimumConsistencyRate: 0.8, minimumMasteryScore: 0.85, minimumVerifiedEvidence: 10, minimumXp: 1000 };
  const evidence = { daysAtCurrentRank: 120, consistencyRate: 0.9, masteryScore: 0.9, verifiedEvidenceCount: 12, earnedXp: 1500 };
  it("requires every promotion gate", () => {
    expect(evaluatePromotion("E", evidence, policy)).toMatchObject({ nextRank: "D", eligible: true, reasons: [] });
    expect(evaluatePromotion("E", { ...evidence, earnedXp: 0 }, policy).eligible).toBe(false);
  });
  it("does not allow XP alone to grant promotion", () => {
    const result = evaluatePromotion("E", { daysAtCurrentRank: 0, consistencyRate: 0, masteryScore: 0, verifiedEvidenceCount: 0, earnedXp: 999999 }, policy);
    expect(result.eligible).toBe(false);
    expect(result.reasons).toHaveLength(4);
    expect(result.reasons).not.toContain("XP requirement not met.");
  });
  it("keeps the final rank terminal", () => {
    const result = evaluatePromotion(RANKS[RANKS.length - 1], evidence, policy);
    expect(result.nextRank).toBeNull();
    expect(result.eligible).toBe(false);
  });
});
