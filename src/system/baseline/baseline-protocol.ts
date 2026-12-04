import type { BaselineDomain } from "@/system/baseline/baseline";
import { RANKS, type Rank } from "@/system/progression/rank-engine";

export interface BaselinePrompt {
  metricKey: string;
  domain: BaselineDomain;
  title: string;
  assignment: string;
  help: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  protocol: string;
}

/**
 * Rank owns the assessment assignment. The player reports the result only.
 * A rank without an approved protocol is deliberately blocked; no scaling is
 * guessed from rank names or XP.
 */
export const BASELINE_PROTOCOL_VERSION = "2.0";

const RANK_E_PROMPTS: readonly BaselinePrompt[] = [
  {
    metricKey: "safety-clearance",
    domain: "recovery",
    title: "Complete the system safety check",
    assignment: "Before any activity, report whether a safety concern is present.",
    help: "Choose YES if you currently have pain, dizziness, fever/illness, unusual discomfort, or any restriction that may make light activity unsafe. Choose NO only if none apply. This is a safety disclosure, not a fitness or readiness score.",
    unit: "1 = no listed concern; 0 = one or more concerns",
    min: 0,
    max: 1,
    step: 1,
    protocol: "Rank E system-assigned binary safety disclosure; player reports symptoms/restrictions, system determines hold.",
  },
  {
    metricKey: "comfortable-walk-minutes",
    domain: "physical",
    title: "Complete the assigned walking assessment",
    assignment: "Walk at a normal, comfortable pace for up to 5 minutes.",
    help: "This is not a maximum-effort test. Enter the actual minutes completed, from 0 to 5. Stop immediately if you feel pain, dizziness, or unusual discomfort. Do not begin if light walking is unsafe for you.",
    unit: "minutes actually completed",
    min: 0,
    max: 5,
    step: 1,
    protocol: "Rank E system-assigned easy walk, maximum 5 minutes; actual completed duration self-reported.",
  },
  {
    metricKey: "learning-session-minutes",
    domain: "learning",
    title: "Complete the assigned focus assessment",
    assignment: "Work on one learning activity selected by you for 10 minutes; the duration is set by ARISE.",
    help: "Record the actual focused minutes completed, from 0 to 10. The subject is not scored here; ARISE is measuring the completed session duration.",
    unit: "focused minutes actually completed",
    min: 0,
    max: 10,
    step: 1,
    protocol: "Rank E system-assigned 10-minute focused learning session; actual duration self-reported.",
  },
  {
    metricKey: "routine-task-completed",
    domain: "discipline",
    title: "Complete the assigned routine action",
    assignment: "Before the day ends, return one frequently used item to its usual place immediately after using it.",
    help: "Enter 1 only if you complete the assigned action today; otherwise enter 0. ARISE defines the action and the completion rule.",
    unit: "0 = not completed, 1 = completed",
    min: 0,
    max: 1,
    step: 1,
    protocol: "Rank E system-assigned single routine action; binary completion self-reported.",
  },
  {
    metricKey: "skill-practice-minutes",
    domain: "skill",
    title: "Complete the assigned deliberate-practice assessment",
    assignment: "Practise one familiar, safe skill for up to 5 minutes.",
    help: "Record actual deliberate-practice minutes, from 0 to 5. Do not choose a risky activity or push through pain.",
    unit: "practice minutes actually completed",
    min: 0,
    max: 5,
    step: 1,
    protocol: "Rank E system-assigned 5-minute familiar-skill practice; actual duration self-reported.",
  },
];

export const BASELINE_PROMPTS = RANK_E_PROMPTS;

const PROTOCOLS: Partial<Record<Rank, readonly BaselinePrompt[]>> = {
  E: RANK_E_PROMPTS,
};

export const REQUIRED_BASELINE_DOMAINS: readonly BaselineDomain[] =
  RANK_E_PROMPTS.map((prompt) => prompt.domain);

export function getBaselineProtocol(rank: Rank): readonly BaselinePrompt[] | null {
  return PROTOCOLS[rank] ?? null;
}

export function isSupportedBaselineRank(rank: string): rank is Rank {
  return (RANKS as readonly string[]).includes(rank) && getBaselineProtocol(rank as Rank) !== null;
}
