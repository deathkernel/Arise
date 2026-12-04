import type { Rank } from "@/system/progression/rank-engine";

export const WORKOUT_POLICY_VERSION = "1.0";

export interface WorkoutExercise {
  id: "wall-push-ups" | "bodyweight-squats" | "crunches" | "walk";
  name: string;
  instruction: string;
  target: number;
  unit: "reps" | "minutes";
}

export interface DailyWorkoutQuest {
  id: string;
  date: string;
  rank: Rank;
  policyVersion: string;
  kind: "training" | "recovery";
  title: string;
  instruction: string;
  exercises: WorkoutExercise[];
  completedSessionsBefore: number;
}

export type WorkoutAssignment =
  | { kind: "assigned"; quest: DailyWorkoutQuest }
  | { kind: "policy_unavailable"; rank: Rank; message: string };

function utcDay(value: string): number {
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed)) throw new RangeError("Workout date must be valid.");
  const date = new Date(parsed);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

/** Rank E is the only approved workout protocol. Higher ranks fail closed. */
export function assignDailyWorkout(
  rank: Rank,
  createdAt: string,
  completedSessions: number,
  now: string,
): WorkoutAssignment {
  if (rank !== "E") {
    return {
      kind: "policy_unavailable",
      rank,
      message: `No approved workout policy exists for Rank ${rank}. ARISE will not guess a harder workout.`,
    };
  }
  if (!Number.isInteger(completedSessions) || completedSessions < 0) {
    throw new RangeError("Completed workout count must be a non-negative integer.");
  }
  const start = utcDay(createdAt);
  const today = utcDay(now);
  const dayIndex = Math.max(0, Math.floor((today - start) / 86_400_000));
  const date = new Date(today).toISOString().slice(0, 10);
  const recoveryDay = dayIndex % 4 === 3;
  const progression = Math.min(7, Math.floor(completedSessions / 7));

  const exercises: WorkoutExercise[] = recoveryDay ? [] : [
    {
      id: "wall-push-ups",
      name: "Wall push-ups",
      instruction: "Stand facing a wall, place your palms at chest height, and perform controlled repetitions.",
      target: 5 + progression,
      unit: "reps",
    },
    {
      id: "bodyweight-squats",
      name: "Bodyweight squats",
      instruction: "Use a comfortable range, keep your feet stable, and move slowly without forcing depth.",
      target: 8 + progression * 2,
      unit: "reps",
    },
    {
      id: "crunches",
      name: "Basic crunches",
      instruction: "Use a small controlled movement; do not pull on your neck.",
      target: 5 + progression,
      unit: "reps",
    },
    {
      id: "walk",
      name: "Easy walk",
      instruction: "Walk at a comfortable pace on a safe, level route.",
      target: 5,
      unit: "minutes",
    },
  ];

  return {
    kind: "assigned",
    quest: {
      id: `rank-${rank.toLowerCase()}-${date}`,
      date,
      rank,
      policyVersion: WORKOUT_POLICY_VERSION,
      kind: recoveryDay ? "recovery" : "training",
      title: recoveryDay ? "Recovery Day" : "Daily Workout Quest",
      instruction: recoveryDay
        ? "No strength workout today. Allow your body to recover. Gentle normal movement is enough; do not add extra training."
        : "Complete the exercises exactly as assigned. Use controlled movement and rest between exercises as needed. This is one easy introductory round, not a timed challenge.",
      exercises,
      completedSessionsBefore: completedSessions,
    },
  };
}
