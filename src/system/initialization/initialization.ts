import { z } from "zod";
import { RANKS } from "@/system/progression/rank-engine";

export const playerProfileSchema = z.object({
  id: z.literal("player"),
  schemaVersion: z.literal(1),
  createdAt: z.string().datetime({ offset: true }),
  rank: z.enum(RANKS),
  xp: z.number().int().nonnegative(),
  baselineStatus: z.enum(["not_started", "in_progress", "complete"]),
  readiness: z.enum(["unknown", "ready", "recovery", "blocked"]),
  activeObjectiveId: z.string().nullable(),
  primaryOutcome: z.string().trim().min(12).max(240).nullable().optional(),
  primaryOutcomeEvidence: z.string().trim().min(12).max(240).nullable().optional(),
});
export type PlayerProfile = z.infer<typeof playerProfileSchema>;
export type InitializationView =
  | { kind: "initialize_system"; title: string; actionLabel: string }
  | { kind: "baseline_required"; title: string; actionLabel: null }
  | { kind: "awaiting_objective"; title: string; actionLabel: null }
  | { kind: "objective_active"; title: string; actionLabel: null };

export function createInitialPlayerProfile(now: string): PlayerProfile {
  return playerProfileSchema.parse({
    id: "player", schemaVersion: 1, createdAt: now, rank: "E", xp: 0,
    baselineStatus: "not_started", readiness: "unknown", activeObjectiveId: null,
    primaryOutcome: null, primaryOutcomeEvidence: null,
  });
}

export function getInitializationView(profile: PlayerProfile | null): InitializationView {
  if (!profile) return { kind: "initialize_system", title: "Your system is ready to initialize.", actionLabel: "INITIALIZE SYSTEM" };
  if (profile.activeObjectiveId) return { kind: "objective_active", title: "Your current objective is active.", actionLabel: null };
  if (profile.baselineStatus !== "complete") return { kind: "baseline_required", title: "System initialized. A rank-assigned baseline is required next.", actionLabel: null };
  return { kind: "awaiting_objective", title: "Baseline recorded. The system is preparing your next objective.", actionLabel: null };
}
