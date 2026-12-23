import type { University } from "./universities";
import { estimateUniversityOdds, type Odds } from "./scoring";
import { scoringInputs, scoringUniversity } from "./scoring-adapter";
export type { Odds } from "./scoring";
export function estimateOdds(uni: University, profile: Record<string, unknown>, aps: Record<string, unknown>[] = [], honors: Record<string, unknown>[] = [], ecs: Record<string, unknown>[] = []): Odds {
  const inputs = scoringInputs({ profile, ap_exams: aps, olympiads_honors: honors, extracurriculars: ecs });
  return estimateUniversityOdds(scoringUniversity(uni), inputs.profile, inputs.aps, inputs.honors, inputs.ecs);
}
