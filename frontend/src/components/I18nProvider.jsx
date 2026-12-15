"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";

const I18nContext = createContext({
  language: null,
  languages: [],
  dict: {},
  alternates: null,
  setAlternates: () => {},
});

/**
 * Shares the current language, active languages and client-side UI labels
 * with client components (language switcher, forms, error page).
 */
export default function I18nProvider({ language, languages, dict, children }) {
  const [alternates, setAlternates] = useState(null);
  const value = useMemo(
    () => ({ language, languages, dict, alternates, setAlternates }),
    [language, languages, dict, alternates]
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}

/**
 * Render on a page to tell the language switcher where this page's
 * translations live: <Alternates paths={{ sv: "/om-oss", en: "/en/about" }} />
 */
export function Alternates({ paths }) {
  const { setAlternates } = useI18n();
  const key = JSON.stringify(paths);

  useEffect(() => {
    setAlternates(JSON.parse(key));
    return () => setAlternates(null);
  }, [key, setAlternates]);

  return null;
}
