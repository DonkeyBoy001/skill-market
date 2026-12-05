import Link from "next/link";
import type { SkillSource } from "@prisma/client";
import { SkillCard } from "@/components/SkillCard";
import { listCategories, listSkills } from "@/lib/catalog";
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
  const sort = sp.sort === "latest" ? "latest" : undefined;
  const limit = Math.min(Math.max(Number(sp.limit) || PAGE, PAGE), 960);
  const [categories, rows] = await Promise.all([
    listCategories(),
    listSkills({ category: sp.category, source, q: sp.q, sort, take: limit + 1 }),
  ]);
  const hasMore = rows.length > limit;
  const skills = rows.slice(0, limit);
  const current = categories.find((c) => c.slug === sp.category);
  const total = categories.reduce((n, c) => n + c._count.skills, 0);

  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { category: sp.category, source, q: sp.q, sort, ...patch };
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
      <nav className="flex shrink-0 flex-wrap gap-1.5 md:sticky md:top-20 md:h-fit md:w-52 md:flex-col md:flex-nowrap md:gap-0.5">
        {navItems.map((c) => {
          const active = c.slug === sp.category;
          return (
            <Link
              key={c.slug ?? "all"}
              href={link({ category: c.slug })}
              className={`flex items-center gap-1.5 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm transition md:gap-2 md:border-0 md:px-3 md:py-2 dark:border-zinc-800 ${
                active
                  ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900"
                  : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              }`}
            >
              {c.icon && <span>{c.icon}</span>}
              <span>{c.name}</span>
              <span className={`ml-auto pl-2 text-xs ${active ? "opacity-70" : "text-zinc-400"}`}>{c.count}</span>
            </Link>
          );
        })}
      </nav>

      <div className="min-w-0 flex-1">
        <header className="mb-6 flex flex-col gap-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {current ? `${current.icon} ${categoryName(current, locale)}` : t.allSkills}
          </h1>
          {current && categoryDescription(current, locale) && <p className="text-sm text-zinc-500">{categoryDescription(current, locale)}</p>}
          {sp.q && <p className="text-sm text-zinc-500">{t.searchFor(sp.q)}</p>}
        </header>

        <div className="mb-6 flex items-center gap-1 overflow-x-auto border-b border-zinc-100 text-sm dark:border-zinc-900">
          {SOURCES.map((s) => (
            <Link
              key={s.label}
              href={link({ source: s.id })}
              className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 ${
                s.id === source ? "border-zinc-900 font-medium dark:border-white" : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {s.label}
            </Link>
          ))}
          <Link
            href={link({ sort: sort ? undefined : "latest" })}
            className="ml-auto whitespace-nowrap px-1 py-2 text-xs text-zinc-400 hover:text-zinc-900 dark:hover:text-white"
          >
            {sort ? `${t.sortLatest} ✓` : t.sortLatest}
          </Link>
        </div>

        {skills.length === 0 ? (
          <p className="py-16 text-center text-sm text-zinc-400">{t.noSkills}</p>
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
