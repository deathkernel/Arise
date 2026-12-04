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

    const readinessScore = measurements.find((item) => item.metricKey === "recovery-readiness")?.value;
    const readiness = readinessScore !== undefined && readinessScore <= 2 ? "recovery" : "ready";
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
