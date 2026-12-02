"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_LOCALE, LOCALE_COOKIE, translate, type Locale, type Vars } from "@/lib/i18n";

interface I18nContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, vars?: Vars) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/**
 * Giữ ngôn ngữ hiện tại. Giá trị khởi tạo đến từ server (cookie) nên HTML render
 * trên server và lúc hydrate luôn cùng một ngôn ngữ.
 */
export function I18nProvider({
  locale: serverLocale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(serverLocale);

  useEffect(() => {
    setLocaleState(serverLocale);
  }, [serverLocale]);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; SameSite=Lax`;
      router.refresh();
    },
    [router]
  );

  const t = useCallback((key: string, vars?: Vars) => translate(locale, key, vars), [locale]);

  const value = useMemo(() => ({ locale, setLocale, t }), [locale, setLocale, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n chỉ dùng được bên trong I18nProvider");
  }
  return ctx;
}

export function useTranslate(): (key: string, vars?: Vars) => string {
  return useI18n().t;
}

export { DEFAULT_LOCALE };
