import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "@tanstack/react-router";
import { DEFAULT_LANGUAGE, LANGUAGE_STORAGE_KEY, readLanguage, readUrlLanguage, translate, type Lang, type TranslationKey } from "@/lib/i18n";
export type { Lang } from "@/lib/i18n";

type Translator = (key: TranslationKey, values?: Record<string, string | number>) => string;
const COUNTRY_KEYS: Record<string, TranslationKey> = { USA: "country.usa", "Hong Kong": "country.hongKong", Europe: "country.europe", Kazakhstan: "country.kazakhstan" };
const Ctx = createContext<{ lang: Lang; setLang: (lang: Lang) => void; t: Translator; countryLabel: (country: string) => string }>({
  lang: DEFAULT_LANGUAGE,
  setLang: () => {},
  t: (key, values) => translate(DEFAULT_LANGUAGE, key, values),
  countryLabel: (country) => COUNTRY_KEYS[country] ? translate(DEFAULT_LANGUAGE, COUNTRY_KEYS[country]) : country,
});
export function useLanguage() { return useContext(Ctx); }
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANGUAGE);
  const searchStr = useLocation({ select: (loc) => loc.searchStr });

  useEffect(() => {
    const urlLang = readUrlLanguage(searchStr);
    if (urlLang) {
      setLangState(urlLang);
      try { localStorage.setItem(LANGUAGE_STORAGE_KEY, urlLang); } catch {}
      return;
    }
    try { setLangState(readLanguage(localStorage.getItem(LANGUAGE_STORAGE_KEY))); } catch {}
  }, [searchStr]);
  useEffect(() => { document.documentElement.lang = lang === "kz" ? "kk" : lang; }, [lang]);
  const setLang = (value: Lang) => {
    setLangState(value);
    try { localStorage.setItem(LANGUAGE_STORAGE_KEY, value); } catch {}
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("lang")) {
        params.set("lang", value);
        const query = params.toString();
        window.history.replaceState(window.history.state, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`);
      }
    }
  };
  const t: Translator = (key, values) => translate(lang, key, values);
  const countryLabel = (country: string) => COUNTRY_KEYS[country] ? t(COUNTRY_KEYS[country]) : country;
  return <Ctx.Provider value={{ lang, setLang, t, countryLabel }}>{children}</Ctx.Provider>;
}
