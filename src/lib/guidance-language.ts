import { z } from "zod";
import { translate, type Lang, type TranslationKey } from "./i18n";

export const languageSchema = z.enum(["en", "ru", "kz"]);
const stepTextSchema = z.object({ title: z.string().min(1), description: z.string().min(1) });
export const roadmapStepSchema = z.object({
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.enum(["academics", "tests", "activities", "documents", "deadline"]),
  priority: z.enum(["high", "medium", "low"]),
  translations: z.object({ en: stepTextSchema, ru: stepTextSchema, kz: stepTextSchema }),
});
export const roadmapSchema = z.object({ steps: z.array(roadmapStepSchema).min(8).max(14) });
export type RoadmapStep = {
  title: string;
  description?: string;
  due_date?: string;
  category?: string;
  priority?: string;
  translations?: z.infer<typeof roadmapStepSchema>["translations"];
};

export function localizeStep(step: RoadmapStep, lang: Lang): RoadmapStep {
  const text = step.translations?.[lang];
  return text ? { ...step, ...text } : step;
}

const CATEGORY_KEYS: Record<string, TranslationKey> = {
  academics: "roadmap.academics", "Академика": "roadmap.academics",
  tests: "roadmap.tests", "Тесты": "roadmap.tests",
  activities: "roadmap.activities", "Активности": "roadmap.activities",
  documents: "roadmap.documents", "Документы": "roadmap.documents",
  deadline: "text.204", "Дедлайн": "text.204",
};
export function roadmapCategoryLabel(category: string, lang: Lang): string {
  const key = CATEGORY_KEYS[category];
  return key ? translate(lang, key) : category;
}

const matchTextSchema = z.object({ reason: z.string(), budget_fit: z.string() });
export const matchesSchema = z.object({
  matches: z.array(z.object({
    university: z.string(),
    country: z.enum(["USA", "Hong Kong", "Kazakhstan", "Europe"]),
    probability: z.number().min(0).max(100),
    classification: z.enum(["Safety", "Match", "Reach"]),
    translations: z.object({ en: matchTextSchema, ru: matchTextSchema, kz: matchTextSchema }),
  })),
  advice: z.object({ en: z.string(), ru: z.string(), kz: z.string() }),
});
type GeneratedMatches = z.infer<typeof matchesSchema>;
export type UniversityMatches = Omit<GeneratedMatches, 'matches'> & {
  matches: Array<Omit<GeneratedMatches['matches'][number], 'probability' | 'classification'> & {
    probability: number | null; classification: 'Safety' | 'Match' | 'Reach' | null;
    eligibility?: NonNullable<import('./scoring').Odds['eligibility']>;
    kz?: import('./scoring-kz').KzResult;
  }>;
};
export function localizeMatches(result: UniversityMatches, lang: Lang) {
  return {
    advice: result.advice[lang],
    matches: result.matches.map((match) => ({ ...match, ...match.translations[lang] })),
  };
}
export const chatTranslationsSchema = z.object({ en: z.string(), ru: z.string(), kz: z.string() });
export type ChatTranslations = z.infer<typeof chatTranslationsSchema>;