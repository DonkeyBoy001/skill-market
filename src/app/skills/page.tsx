import Link from "next/link";
import type { SkillSource } from "@prisma/client";
import { Icon } from "@/components/Icons";
import { SearchBox } from "@/components/SearchBox";
import { SkillCard } from "@/components/SkillCard";
import { findSkills, listCategories } from "@/lib/catalog";
import { categoryDescription, categoryName, type Dict } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";
type SP = { category?: string; source?: string; q?: string; sort?: string; limit?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }) {
  const [{ locale, t }, sp, categories] = await Promise.all([getDict(), searchParams, listCategories()]);
  const current = categories.find((c) => c.slug === sp.category);
  const title = current ? categoryName(current, locale) : t.allSkills;
  return {
    title,
    description: (current && categoryDescription(current, locale)) || t.siteDescription,
    alternates: { canonical: current ? `/skills?category=${current.slug}` : "/skills" },
    // 搜索结果页不需要被收录
    robots: sp.q ? { index: false, follow: true } : undefined,
  };
}

const PAGE = 48;

const sources = (t: Dict): { id?: SkillSource; label: string }[] => [
  { label: t.sourceAll },
  { id: "OFFICIAL", label: t.navOfficial },
  { id: "OPEN_SOURCE", label: t.navOpenSource },
];

export default async function SkillsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const { locale, t } = await getDict();
  const SOURCES = sources(t);
  const source = SOURCES.find((s) => s.id && s.id === sp.source)?.id;
  const sort = sp.sort === "latest" || sp.sort === "popular" ? sp.sort : undefined;
  const q = sp.q?.trim().slice(0, 100) || undefined;
  const limit = Math.min(Math.max(Number(sp.limit) || PAGE, PAGE), 960);
  const [categories, { skills: rows, approximate }] = await Promise.all([
    listCategories(),
    findSkills({ category: sp.category, source, q, sort, take: limit + 1 }),
  ]);
  const hasMore = rows.length > limit;
  const skills = rows.slice(0, limit);
  const current = categories.find((c) => c.slug === sp.category);
  const total = categories.reduce((n, c) => n + c._count.skills, 0);

  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { category: sp.category, source, q, sort, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/skills${p.size ? `?${p}` : ""}`;
  };

  const navItems = [
    { slug: undefined, icon: "", name: t.navAll, count: total },
    ...categories.map((c) => ({ slug: c.slug, icon: c.icon, name: categoryName(c, locale), count: c._count.skills })),
  ];

  return (
    <div className="flex flex-col gap-6 md:flex-row md:gap-10">
      {/* 分类：桌面端左侧竖排，手机端顶部自动换行 */}
      <nav className="-mx-4 flex shrink-0 gap-1.5 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 md:pb-0 md:sticky md:top-20 md:h-fit md:w-52 md:flex-col md:flex-nowrap md:gap-0.5">
        {navItems.map((c) => {
          const active = c.slug === sp.category;
          return (
            <Link
              key={c.slug ?? "all"}
              href={link({ category: c.slug })}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm transition md:gap-2 md:border-0 md:px-3 md:py-2 dark:border-zinc-800 ${
                active
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              }`}
            >
              {c.slug && <Icon name={c.slug} fallback={c.icon} className="h-4 w-4 opacity-80" />}
              <span>{c.name}</span>
              <span className={`ml-auto pl-2 text-xs ${active ? "opacity-70" : "text-zinc-400"}`}>{c.count}</span>
            </Link>
          );
        })}
      </nav>

      <div className="min-w-0 flex-1">
        <header className="mb-6 flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {current ? categoryName(current, locale) : t.allSkills}
          </h1>
          {current && categoryDescription(current, locale) && <p className="text-sm text-zinc-500">{categoryDescription(current, locale)}</p>}
          {q && <p className="text-sm text-zinc-500">{t.searchFor(q)}</p>}
          <SearchBox
            placeholder={t.heroSearchPlaceholder}
            defaultValue={q}
            hidden={{ category: sp.category, source, sort }}
            className="mt-3 max-w-md"
          />
        </header>

        {/* 手机端来源和排序分两行，避免排序被挤到屏幕外 */}
        <div className="mb-6 flex flex-col border-zinc-100 text-sm sm:flex-row sm:items-center sm:border-b dark:border-zinc-900">
          <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-100 sm:-mb-px sm:border-0 dark:border-zinc-900">
            {SOURCES.map((s) => (
              <Link
                key={s.label}
                href={link({ source: s.id })}
                className={`whitespace-nowrap border-b-2 px-3 py-2 ${
                  s.id === source ? "border-zinc-900 font-medium dark:border-white" : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {s.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-1 whitespace-nowrap pt-3 text-zinc-500 sm:ml-auto sm:py-1.5">
            <span className="mr-auto text-xs text-zinc-400 sm:mr-2">{t.resultsCount(skills.length, hasMore)}</span>
            <span className="text-xs text-zinc-400">{t.sortBy}</span>
            {([undefined, "popular", "latest"] as const).map((k) => (
              <Link
                key={k ?? "default"}
                href={link({ sort: k })}
                aria-current={k === sort ? "true" : undefined}
                className={`rounded-md px-2 py-1 ${k === sort ? "bg-zinc-100 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-white" : "hover:text-zinc-900 dark:hover:text-white"}`}
              >
                {k === "popular" ? t.sortPopular : k === "latest" ? t.sortLatest : q ? t.sortRelevant : t.sortDefault}
              </Link>
            ))}
          </div>
        </div>

        {approximate && skills.length > 0 && <p className="mb-4 text-sm text-zinc-500">{t.approximateHint}</p>}

        {skills.length === 0 ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <p className="font-medium">{q ? t.noResultsTitle(q) : t.noSkills}</p>
            {q && (
              <>
                <p className="text-sm text-zinc-500">{t.noResultsHint}</p>
                <div className="flex max-w-lg flex-wrap justify-center gap-2">
                  {categories.map((c) => (
                    <Link
                      key={c.slug}
                      href={`/skills?category=${c.slug}`}
                      className="flex items-center gap-1.5 rounded-full border border-zinc-200 px-3 py-1 text-sm text-zinc-600 hover:border-zinc-900 dark:border-zinc-800 dark:text-zinc-400"
                    >
                      <Icon name={c.slug} fallback={c.icon} className="h-3.5 w-3.5" />
                      {categoryName(c, locale)}
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {skills.map((s) => (
              <SkillCard key={s.id} skill={s} showCategory={!current} locale={locale} t={t} />
            ))}
          </div>
        )}
        {hasMore && (
          <div className="mt-8 text-center">
            <Link
              href={link({ limit: String(limit + PAGE) })}
              scroll={false}
              className="inline-block rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-600 hover:border-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:border-zinc-400"
            >
              {t.showMore}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
