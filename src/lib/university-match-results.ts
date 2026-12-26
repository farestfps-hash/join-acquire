import { UNIVERSITIES } from './universities';
import { estimateUniversityOdds } from './scoring';
import { scoringUniversity, type scoringInputs } from './scoring-adapter';
import type { UniversityMatches } from './guidance-language';

/** Canonical catalogue results replace all model-generated numeric estimates. */
export function scoreMatches(matches: UniversityMatches['matches'], inputs: ReturnType<typeof scoringInputs>): UniversityMatches['matches'] {
  return matches.flatMap(match => {
    const uni = UNIVERSITIES.find(u => u.name === match.university && u.country === match.country);
    if (!uni) return [];
    const odds = estimateUniversityOdds(scoringUniversity(uni), inputs.profile, inputs.aps, inputs.honors, inputs.ecs);
    return [{ ...match, probability: odds.probability, classification: odds.classification, ...(odds.kz ? { kz: odds.kz } : {}), ...(odds.eligibility ? { eligibility: odds.eligibility } : {}) }];
  });
}