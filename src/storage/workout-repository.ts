import { appendDomainEvent } from "@/system/events/event-ledger";
import { ariseDb } from "@/storage/database";
import { assignDailyWorkout, type DailyWorkoutQuest, type WorkoutAssignment } from "@/system/workout/workout-engine";

type WorkoutEventPayload = {
  questId?: string;
  completed?: boolean;
  kind?: string;
};

function payloadOf(value: unknown): WorkoutEventPayload {
  return value && typeof value === "object" ? value as WorkoutEventPayload : {};
}

export async function ensureDailyWorkoutQuest(now = new Date().toISOString()): Promise<WorkoutAssignment> {
  return ariseDb.transaction("rw", ariseDb.profiles, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize ARISE before starting a workout.");
    if (profile.readiness === "blocked" || profile.readiness === "recovery") {
      throw new Error("The system is on a safety/recovery hold. No workout can be assigned.");
    }
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const completedSessions = history.filter((event) =>
      event.type === "workout.quest_completed" && payloadOf(event.payload).completed === true && payloadOf(event.payload).kind === "training",
    ).length;
    const assignment = assignDailyWorkout(profile.rank, profile.createdAt, completedSessions, now);
    if (assignment.kind !== "assigned") return assignment;

    const existing = history.find((event) =>
      event.type === "workout.quest_assigned" && payloadOf(event.payload).questId === assignment.quest.id,
    );
    if (existing) return assignment;

    const event = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "workout.quest_assigned",
      occurredAt: now,
      payload: {
        questId: assignment.quest.id,
        date: assignment.quest.date,
        rank: assignment.quest.rank,
        policyVersion: assignment.quest.policyVersion,
        kind: assignment.quest.kind,
        exercises: assignment.quest.exercises,
      },
    }).at(-1)!;
    await ariseDb.events.add(event);
    return assignment;
  });
}

export async function completeDailyWorkoutQuest(quest: DailyWorkoutQuest, now = new Date().toISOString()): Promise<void> {
  await ariseDb.transaction("rw", ariseDb.profiles, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize ARISE before completing a workout.");
    if (profile.readiness === "blocked" || profile.readiness === "recovery") throw new Error("The system is on hold. Workout completion is blocked.");
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const assigned = history.some((event) =>
      event.type === "workout.quest_assigned" && payloadOf(event.payload).questId === quest.id,
    );
    if (!assigned) throw new Error("This quest was not assigned by ARISE.");
    if (history.some((event) =>
      event.type === "workout.quest_completed" && payloadOf(event.payload).questId === quest.id,
    )) throw new Error("This daily quest has already been recorded as complete.");

    const event = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "workout.quest_completed",
      occurredAt: now,
      payload: {
        questId: quest.id,
        date: quest.date,
        rank: quest.rank,
        policyVersion: quest.policyVersion,
        kind: quest.kind,
        completed: true,
      },
    }).at(-1)!;
    await ariseDb.events.add(event);
  });
}

export async function pauseWorkoutForSafety(reason: "pain_or_discomfort" | "dizziness_or_illness", now = new Date().toISOString()): Promise<void> {
  await ariseDb.transaction("rw", ariseDb.profiles, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize ARISE first.");
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const event = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "workout.safety_hold",
      occurredAt: now,
      payload: { reason, source: "player_safety_report" },
    }).at(-1)!;
    await ariseDb.profiles.update("player", { readiness: "blocked" });
    await ariseDb.events.add(event);
  });
}
