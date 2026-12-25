import type { University } from "./universities";
import { estimateUniversityOdds, type Odds } from "./scoring";
import { scoringInputs, scoringUniversity } from "./scoring-adapter";
import { ActivityPeriodError } from "./activity-period";
export type { Odds } from "./scoring";
export function estimateOdds(uni: University, profile: Record<string, unknown>, aps: Record<string, unknown>[] = [], honors: Record<string, unknown>[] = [], ecs: Record<string, unknown>[] = []): Odds {
  try {
    const inputs = scoringInputs({ profile, ap_exams: aps, olympiads_honors: honors, extracurriculars: ecs });
    return estimateUniversityOdds(scoringUniversity(uni), inputs.profile, inputs.aps, inputs.honors, inputs.ecs);
  } catch (error) {
    if (!(error instanceof ActivityPeriodError)) throw error;
    return { probability: null, classification: null, confidence: 'low', explanation: error.message, activityPeriodInvalid: true, breakdown: { baseOdds: 0, academicDelta: 0, testDelta: 0, honorsBonus: 0, ecBonus: 0, aidPenalty: 0 } };
  }
}
