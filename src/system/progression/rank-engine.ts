export const RANKS = [
  "E", "D", "C", "B", "A", "S", "SS", "SSS", "SSS+", "National", "Monarch",
] as const;

export type Rank = (typeof RANKS)[number];

export interface PromotionEvidence {
  daysAtCurrentRank: number;
  consistencyRate: number;
  masteryScore: number;
  verifiedEvidenceCount: number;
  earnedXp: number;
}

export interface PromotionPolicy {
  minimumDays: number;
  minimumConsistencyRate: number;
  minimumMasteryScore: number;
  minimumVerifiedEvidence: number;
  minimumXp: number;
}

export interface PromotionReview {
  currentRank: Rank;
  nextRank: Rank | null;
  eligible: boolean;
  reasons: string[];
}

/**
 * Rank never changes from XP alone. All thresholds come from a versioned
 * system policy; this module deliberately invents no promotion thresholds.
 */
export function evaluatePromotion(
  currentRank: Rank,
  evidence: PromotionEvidence,
  policy: PromotionPolicy,
): PromotionReview {
  const index = RANKS.indexOf(currentRank);
  const nextRank = RANKS[index + 1] ?? null;
  if (!nextRank) {
    return {
      currentRank,
      nextRank: null,
      eligible: false,
      reasons: ["Maximum rank reached; no further promotion is defined."],
    };
  }

  const reasons: string[] = [];
  if (evidence.daysAtCurrentRank < policy.minimumDays) reasons.push("Minimum time at current rank not met.");
  if (evidence.consistencyRate < policy.minimumConsistencyRate) reasons.push("Consistency requirement not met.");
  if (evidence.masteryScore < policy.minimumMasteryScore) reasons.push("Mastery assessment requirement not met.");
  if (evidence.verifiedEvidenceCount < policy.minimumVerifiedEvidence) reasons.push("Insufficient verified evidence.");
  if (evidence.earnedXp < policy.minimumXp) reasons.push("XP requirement not met.");

  return { currentRank, nextRank, eligible: reasons.length === 0, reasons };
}
