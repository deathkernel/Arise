import { z } from "zod";
import { RANKS } from "@/system/progression/rank-engine";

export const baselineMeasurementSchema = z.object({
  metricKey: z.string().trim().min(1).max(80),
  domain: z.enum(["physical", "learning", "discipline", "skill", "recovery"]),
  value: z.number().finite().nonnegative(),
  unit: z.string().trim().min(1).max(40),
  protocol: z.string().trim().min(3).max(200),
});

export const baselineAssessmentSchema = z.object({
  id: z.string().uuid(),
  recordedAt: z.string().datetime({ offset: true }),
  protocolVersion: z.string().trim().min(1).max(32),
  assignedRank: z.enum(RANKS).optional(),
  measurements: z.array(baselineMeasurementSchema).min(1).max(100),
}).superRefine((assessment, context) => {
  const keys = assessment.measurements.map((item) => item.metricKey);
  if (new Set(keys).size !== keys.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "A baseline metric can only be recorded once per assessment.",
      path: ["measurements"],
    });
  }
});

export type BaselineAssessment = z.infer<typeof baselineAssessmentSchema>;
export type BaselineDomain = BaselineAssessment["measurements"][number]["domain"];

export interface BaselineEvaluation {
  complete: boolean;
  recordedDomains: BaselineDomain[];
  missingDomains: BaselineDomain[];
  measurementCount: number;
}

export function evaluateBaseline(
  assessment: BaselineAssessment,
  requiredDomains: readonly BaselineDomain[],
): BaselineEvaluation {
  const recordedDomains = [...new Set(assessment.measurements.map((item) => item.domain))];
  const missingDomains = requiredDomains.filter((domain) => !recordedDomains.includes(domain));
  return {
    complete: missingDomains.length === 0,
    recordedDomains,
    missingDomains,
    measurementCount: assessment.measurements.length,
  };
}
