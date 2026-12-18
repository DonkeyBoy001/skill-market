import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LangSwitch } from "@/components/LangSwitch";
import { NavProgress } from "@/components/NavProgress";
import { SearchBox } from "@/components/SearchBox";
import { UserMenu } from "@/components/UserMenu";
import { isDemoMode } from "@/lib/demo";
import { getDict } from "@/lib/i18n-server";
import { PUBLIC_SITE_URL } from "@/lib/site";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getDict();
  return {
    metadataBase: new URL(PUBLIC_SITE_URL),
    title: { default: t.siteTitle, template: `%s · ${t.siteName}` },
    description: t.siteDescription,
    applicationName: t.siteName,
    openGraph: {
      type: "website",
      siteName: t.siteName,
      title: t.siteTitle,
      description: t.siteDescription,
      locale: locale === "en" ? "en_US" : "zh_CN",
      alternateLocale: locale === "en" ? "zh_CN" : "en_US",
    },
    twitter: { card: "summary", title: t.siteTitle, description: t.siteDescription },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, t } = await getDict();
  const navLink = "whitespace-nowrap hover:text-zinc-900 dark:hover:text-white";
  const links = (
    <>
      <Link href="/skills" className={navLink}>{t.navAll}</Link>
      <Link href="/skills?source=OFFICIAL" className={navLink}>{t.navOfficial}</Link>
      <Link href="/skills?source=OPEN_SOURCE" className={navLink}>{t.navOpenSource}</Link>
      <Link href="/guide" className={navLink}>{t.guide}</Link>
    </>
  );

  return (
    <html lang={locale === "en" ? "en" : "zh-CN"}>
      <body className="flex min-h-screen flex-col">
        <Suspense>
          <NavProgress />
        </Suspense>
        {isDemoMode() && (
          <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
            {t.demoBanner}
          </div>
        )}
        <header className="sticky top-0 z-10 border-b border-zinc-100 bg-white/90 backdrop-blur dark:border-zinc-900 dark:bg-zinc-950/90">
          <nav className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:gap-6">
            <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 text-xs font-bold text-white dark:bg-white dark:text-zinc-900">S</span>
              {t.siteName}
            </Link>
            <div className="hidden gap-5 text-sm text-zinc-500 md:flex">{links}</div>
            <SearchBox placeholder={t.searchPlaceholder} className="ml-auto hidden w-64 sm:block" />
            <div className="ml-auto flex items-center gap-3 sm:ml-0">
              <LangSwitch locale={locale} label={t.switchTo} title={t.switchToLabel} />
              <UserMenu loginLabel={t.login} accountLabel={t.myAccount} />
            </div>
          </nav>
          {/* 手机 / 平板：搜索框和分类入口放第二行 */}
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 pb-3 md:hidden">
            <SearchBox placeholder={t.searchPlaceholder} className="sm:hidden" />
            <div className="flex gap-5 overflow-x-auto text-sm text-zinc-500">{links}</div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="mt-10 border-t border-zinc-100 bg-zinc-50 dark:border-zinc-900 dark:bg-zinc-950">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-[2fr_1fr_1fr]">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-900 text-xs font-bold text-white dark:bg-white dark:text-zinc-900">S</span>
                {t.siteName}
              </div>
              <p className="max-w-sm text-zinc-500">{t.footerAbout}</p>
            </div>
            <div className="flex flex-col gap-2 text-zinc-500">
              <div className="font-medium text-zinc-900 dark:text-white">{t.footerBrowse}</div>
              <Link href="/skills" className="hover:text-zinc-900 dark:hover:text-white">{t.navAll}</Link>
              <Link href="/skills?source=OFFICIAL" className="hover:text-zinc-900 dark:hover:text-white">{t.navOfficial}</Link>
              <Link href="/skills?source=OPEN_SOURCE" className="hover:text-zinc-900 dark:hover:text-white">{t.navOpenSource}</Link>
            </div>
            <div className="flex flex-col gap-2 text-zinc-500">
              <div className="font-medium text-zinc-900 dark:text-white">{t.footerHelp}</div>
              <Link href="/guide" className="hover:text-zinc-900 dark:hover:text-white">{t.guide}</Link>
              <Link href="/account" className="hover:text-zinc-900 dark:hover:text-white">{t.myAccount}</Link>
            </div>
          </div>
          <div className="mx-auto max-w-6xl border-t border-zinc-200 px-4 py-4 text-xs text-zinc-400 dark:border-zinc-800">{t.footer}</div>
        </footer>
      </body>
    </html>
  );
}
