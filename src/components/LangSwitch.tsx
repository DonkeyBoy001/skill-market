"use client";

import { LOCALE_COOKIE, type Locale } from "@/lib/i18n";

/** 中 / EN 切换：写 cookie 后刷新页面 */
export function LangSwitch({ locale, label, title }: { locale: Locale; label: string; title: string }) {
  const next: Locale = locale === "zh" ? "en" : "zh";
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        // 去掉网址里的 ?lang=，否则刷新后又会切回去
        const url = new URL(window.location.href);
        url.searchParams.delete("lang");
        window.location.replace(url.toString());
      }}
      className="shrink-0 rounded-md border border-zinc-200 px-2 py-1 text-xs text-zinc-500 hover:border-zinc-900 hover:text-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400 dark:hover:text-white"
    >
      {label}
    </button>
  );
}
