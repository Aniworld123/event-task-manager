"use client";

import { useI18n } from "@/components/I18nProvider";
import { LOCALES, type Locale } from "@/lib/i18n";

const LOCALE_LABEL: Record<Locale, string> = {
  vi: "VI",
  en: "EN",
};

export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <div
      role="group"
      aria-label={t("common.language")}
      className={`inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 ${className}`}
    >
      {LOCALES.map((item) => {
        const active = locale === item;
        return (
          <button
            key={item}
            type="button"
            onClick={() => setLocale(item)}
            aria-pressed={active}
            title={item === "vi" ? "Tiếng Việt" : "English"}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              active ? "bg-orange-600 text-white" : "text-slate-600 hover:bg-orange-50 hover:text-orange-700"
            }`}
          >
            {LOCALE_LABEL[item]}
          </button>
        );
      })}
    </div>
  );
}
