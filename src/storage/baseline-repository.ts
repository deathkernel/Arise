import { appendDomainEvent } from "@/system/events/event-ledger";
import { baselineAssessmentSchema, evaluateBaseline, type BaselineAssessment } from "@/system/baseline/baseline";
import { BASELINE_PROTOCOL_VERSION, getBaselineProtocol } from "@/system/baseline/baseline-protocol";
import { ariseDb } from "@/storage/database";

type MeasurementInput = BaselineAssessment["measurements"];

export async function recordBaselineAssessment(
  measurements: MeasurementInput,
  now = new Date().toISOString(),
): Promise<BaselineAssessment> {
  return ariseDb.transaction("rw", ariseDb.profiles, ariseDb.baselines, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize the system before recording a baseline.");
    if (profile.baselineStatus === "complete") {
      throw new Error("A completed baseline already exists. Existing history is preserved.");
    }

    const assignedProtocol = getBaselineProtocol(profile.rank);
    if (!assignedProtocol) {
      throw new Error(`No approved baseline protocol exists for rank ${profile.rank}. The system will not guess an assessment.`);
    }

    const expected = assignedProtocol.map((prompt) => prompt.metricKey);
    const supplied = measurements.map((item) => item.metricKey);
    if (expected.length !== supplied.length || expected.some((key, index) => key !== supplied[index])) {
      throw new Error("Submitted measurements do not match the system-assigned rank protocol.");
    }
    for (const [index, measurement] of measurements.entries()) {
      const prompt = assignedProtocol[index];
      if (measurement.domain !== prompt.domain || measurement.unit !== prompt.unit ||
          measurement.protocol !== prompt.protocol || measurement.value < prompt.min ||
          measurement.value > prompt.max || (measurement.value - prompt.min) % prompt.step !== 0) {
        throw new Error("A submitted result does not match the assigned task or its limits.");
      }
    }

    const assessment = baselineAssessmentSchema.parse({
      id: crypto.randomUUID(),
      recordedAt: now,
      protocolVersion: BASELINE_PROTOCOL_VERSION,
      assignedRank: profile.rank,
      measurements,
    });
    const evaluation = evaluateBaseline(assessment, assignedProtocol.map((prompt) => prompt.domain));
    if (!evaluation.complete) throw new Error("The system-assigned baseline is incomplete.");

    const safetyClearance = measurements.find((item) => item.metricKey === "safety-clearance")?.value;
    if (safetyClearance !== 1) {
      throw new Error("A safety concern must be recorded as a system hold, not submitted as a completed baseline.");
    }
    const readiness = "ready";
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const nextEvents = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "baseline.recorded",
      occurredAt: now,
      payload: {
        assessmentId: assessment.id,
        protocolVersion: assessment.protocolVersion,
        assignedRank: profile.rank,
        measurementCount: assessment.measurements.length,
        readiness,
        source: "rank_assigned_task_results",
      },
    });

    await ariseDb.baselines.add(assessment);
    await ariseDb.profiles.update("player", { baselineStatus: "complete", readiness });
    await ariseDb.events.add(nextEvents[nextEvents.length - 1]);
    return assessment;
  });
}

/** Records a disclosed safety concern and places the system on hold. */
export async function recordBaselineSafetyHold(
  concernPresent: boolean,
  now = new Date().toISOString(),
): Promise<void> {
  if (!concernPresent) throw new Error("A safety hold requires a disclosed concern.");
  await ariseDb.transaction("rw", ariseDb.profiles, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize the system before the safety check.");
    if (profile.baselineStatus === "complete") {
      throw new Error("A completed baseline already exists. Existing history is preserved.");
    }
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const nextEvents = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "baseline.safety_hold",
      occurredAt: now,
      payload: { assignedRank: profile.rank, source: "player_safety_disclosure", concernPresent: true },
    });
    await ariseDb.profiles.update("player", { readiness: "blocked" });
    await ariseDb.events.add(nextEvents[nextEvents.length - 1]);
  });
}


/**
 * Corrects an accidental safety disclosure without deleting the original event.
 * The player must explicitly confirm that none of the listed concerns currently apply.
 */
export async function correctBaselineSafetyHold(
  confirmsNoCurrentConcern: boolean,
  now = new Date().toISOString(),
): Promise<void> {
  if (!confirmsNoCurrentConcern) {
    throw new Error("A safety hold can only be corrected after an explicit no-current-concern confirmation.");
  }
  await ariseDb.transaction("rw", ariseDb.profiles, ariseDb.events, async () => {
    const profile = await ariseDb.profiles.get("player");
    if (!profile) throw new Error("Initialize the system before correcting a safety disclosure.");
    if (profile.baselineStatus === "complete") {
      throw new Error("The baseline is already complete. Existing history is preserved.");
    }
    if (profile.readiness !== "blocked") {
      throw new Error("There is no active safety hold to correct.");
    }
    const history = await ariseDb.events.orderBy("sequence").toArray();
    const activeHold = [...history].reverse().find((event) => event.type === "baseline.safety_hold");
    if (!activeHold) {
      throw new Error("The original safety-hold event could not be found. The system remains blocked.");
    }
    const nextEvents = appendDomainEvent(history, {
      id: crypto.randomUUID(),
      type: "baseline.safety_hold_corrected",
      occurredAt: now,
      payload: {
        correctsEventId: activeHold.id,
        source: "explicit_player_correction",
        confirmsNoCurrentConcern: true,
      },
    });
    await ariseDb.profiles.update("player", { readiness: "ready" });
    await ariseDb.events.add(nextEvents[nextEvents.length - 1]);
  });
}
