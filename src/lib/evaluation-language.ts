import type { Lang } from "./i18n";

export type EvaluationClassification = "Safety" | "Match" | "Reach";

export type EvaluationCountry = {
  country: string;
  probability: number | null;
  classification: EvaluationClassification | null;
  comment: string;
};

export type EvaluationText = {
  summary: string;
  country_comments: Record<string, string>;
  strengths: string[];
  gaps: string[];
  missing_items: string[];
  benchmark_comment?: string;
};

export type StoredEvaluation = {
  holistic_score: number | null;
  summary: string | null;
  countries: unknown;
  strengths: unknown;
  gaps: unknown;
  missing_items: unknown;
  translations: unknown;
};

const LANGUAGE_NAMES: Record<Lang, string> = {
  en: "English",
  ru: "Russian",
  kz: "Kazakh",
};

export function evaluationLanguageInstruction(lang: Lang): string {
  return `The user's currently selected language is ${LANGUAGE_NAMES[lang]} (${lang}). Its translation will also populate the legacy single-language fields. Generate complete, natural text for all three languages now so the interface can switch languages without another AI request.`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

function readText(value: unknown): EvaluationText | null {
  if (!isRecord(value) || typeof value["summary"] !== "string") return null;
  const rawComments = value["country_comments"];
  const comments = isRecord(rawComments)
    ? Object.fromEntries(
        Object.entries(rawComments).filter(
          (entry): entry is [string, string] => typeof entry[1] === "string",
        ),
      )
    : {};
  const benchmark = value["benchmark_comment"];
  return {
    summary: value["summary"],
    country_comments: comments,
    strengths: stringArray(value["strengths"]),
    gaps: stringArray(value["gaps"]),
    missing_items: stringArray(value["missing_items"]),
    ...(typeof benchmark === "string" ? { benchmark_comment: benchmark } : {}),
  };
}

function readCountries(value: unknown): EvaluationCountry[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!isRecord(item)) return [];
    const country = item["country"];
    const probability = item["probability"];
    const classification = item["classification"];
    const comment = item["comment"];
    if (
      typeof country !== "string" ||
      (typeof probability !== "number" && probability !== null) ||
      (classification !== "Safety" && classification !== "Match" && classification !== "Reach" && classification !== null)
    ) {
      return [];
    }
    return [{
      country,
      probability,
      classification,
      comment: typeof comment === "string" ? comment : "",
    }];
  });
}

/** Selects saved generated text locally; changing language never calls an AI API. */
export function localizeEvaluation(evaluation: StoredEvaluation, lang: Lang) {
  const translations = isRecord(evaluation.translations) ? evaluation.translations : {};
  const translated = readText(translations[lang]);
  const countries = readCountries(evaluation.countries).map((country) => ({
    ...country,
    comment: translated?.country_comments[country.country] ?? country.comment,
  }));

  return {
    summary: translated?.summary ?? evaluation.summary ?? "",
    countries,
    strengths: translated?.strengths ?? stringArray(evaluation.strengths),
    gaps: translated?.gaps ?? stringArray(evaluation.gaps),
    missing_items: translated?.missing_items ?? stringArray(evaluation.missing_items),
    hasSavedTranslation: translated !== null,
  };
}
