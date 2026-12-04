import { appendDomainEvent } from "@/system/events/event-ledger";
import {
  baselineAssessmentSchema,
  evaluateBaseline,
  type BaselineAssessment,
} from "@/system/baseline/baseline";
import {
  BASELINE_PROTOCOL_VERSION,
  REQUIRED_BASELINE_DOMAINS,
} from "@/system/baseline/baseline-protocol";
import { ariseDb } from "@/storage/database";

type MeasurementInput = BaselineAssessment["measurements"];

export async function recordBaselineAssessment(
  measurements: MeasurementInput,
  now = new Date().toISOString(),
): Promise<BaselineAssessment> {
  return ariseDb.transaction(
    "rw",
    ariseDb.profiles,
    ariseDb.baselines,
    ariseDb.events,
    async () => {
      const profile = await ariseDb.profiles.get("player");
      if (!profile) throw new Error("Initialize the system before recording a baseline.");
      if (profile.baselineStatus === "complete") {
        throw new Error("A completed baseline already exists. Existing history is preserved.");
      }

      const assessment = baselineAssessmentSchema.parse({
        id: crypto.randomUUID(),
        recordedAt: now,
        protocolVersion: BASELINE_PROTOCOL_VERSION,
        measurements,
      });
      const evaluation = evaluateBaseline(assessment, REQUIRED_BASELINE_DOMAINS);
      if (!evaluation.complete) {
        throw new Error("The baseline is incomplete. The system must collect every required domain.");
      }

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
          measurementCount: assessment.measurements.length,
          readiness,
          source: "self_report",
        },
      });

      await ariseDb.baselines.add(assessment);
      await ariseDb.profiles.update("player", {
        baselineStatus: "complete",
        readiness,
      });
      await ariseDb.events.add(nextEvents[nextEvents.length - 1]);
      return assessment;
    },
  );
}
