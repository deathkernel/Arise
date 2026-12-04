import type { BaselineDomain } from "@/system/baseline/baseline";

export interface BaselinePrompt {
  metricKey: string;
  domain: BaselineDomain;
  title: string;
  help: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  protocol: string;
}

/**
 * Self-reported starting-point protocol. It is descriptive, not a medical,
 * fitness, or cognitive diagnosis. The system owns the order and limits.
 */
export const BASELINE_PROTOCOL_VERSION = "1.1";
export const BASELINE_PROMPTS: readonly BaselinePrompt[] = [
  {
    metricKey: "comfortable-walk-minutes",
    domain: "physical",
    title: "How long can you comfortably walk without stopping?",
    help: "Use a normal, comfortable walk you have already completed. Do not test your limit for this assessment.",
    unit: "minutes",
    min: 0,
    max: 180,
    step: 1,
    protocol: "Self-reported duration of a comfortable completed walk; no exertion test required.",
  },
  {
    metricKey: "learning-days",
    domain: "learning",
    title: "On how many days did you do focused learning last week?",
    help: "Count days with at least one intentional study or learning session.",
    unit: "days in the last 7",
    min: 0,
    max: 7,
    step: 1,
    protocol: "Self-reported number of days with intentional learning in the previous seven days.",
  },
  {
    metricKey: "routine-days",
    domain: "discipline",
    title: "On how many days did you follow a planned routine last week?",
    help: "Count days when you followed a routine you had decided in advance.",
    unit: "days in the last 7",
    min: 0,
    max: 7,
    step: 1,
    protocol: "Self-reported number of days following a pre-planned routine in the previous seven days.",
  },
  {
    metricKey: "skill-practice-minutes",
    domain: "skill",
    title: "How many minutes did you spend practising a skill last week?",
    help: "Add up deliberate practice time. Enter zero if you did not practise.",
    unit: "minutes in the last 7",
    min: 0,
    max: 600,
    step: 5,
    protocol: "Self-reported deliberate skill-practice minutes in the previous seven days.",
  },
  {
    metricKey: "recovery-readiness",
    domain: "recovery",
    title: "How recovered and ready do you feel today?",
    help: "Rate your own current readiness: 1 means very low, 5 means very good. This is not a medical assessment.",
    unit: "rating from 1 to 5",
    min: 1,
    max: 5,
    step: 1,
    protocol: "Self-reported subjective readiness rating; not a clinical measure.",
  },
];

export const REQUIRED_BASELINE_DOMAINS: readonly BaselineDomain[] =
  BASELINE_PROMPTS.map((prompt) => prompt.domain);
