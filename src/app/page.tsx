import Link from "next/link";
import { CategoryGrid } from "@/components/CategoryGrid";
import { SkillCard } from "@/components/SkillCard";
import { Icon } from "@/components/Icons";
import { countSkills, listCategories, listLatestOpenSource, listPopularOpenSource, listSkills } from "@/lib/catalog";
import type { Dict, Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { locale, t } = await getDict();
  const [total, categories, official, popular, latest] = await Promise.all([
    countSkills(),
    listCategories(),
    listSkills({ source: "OFFICIAL", take: 6 }),
    listPopularOpenSource(6),
    listLatestOpenSource(6),
  ]);

  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col items-center gap-6 border-b border-zinc-100 pb-14 pt-8 text-center dark:border-zinc-900 sm:pt-14">
        <span className="rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-500 dark:border-zinc-800">
          {t.statSkills(total)} · {t.statCategories} · {t.statDaily}
        </span>
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{t.heroTitleBig}</h1>
        <p className="max-w-2xl text-base leading-relaxed text-zinc-500 sm:text-lg">{t.heroLead}</p>
        <form action="/skills" role="search" className="relative w-full max-w-xl">
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-zinc-400" />
          <input
            name="q"
            type="search"
            placeholder={t.heroSearchPlaceholder}
            aria-label={t.heroSearchPlaceholder}
            enterKeyHint="search"
            className="w-full rounded-xl border border-zinc-300 bg-white py-3.5 pl-12 pr-24 text-base shadow-sm outline-none transition focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:focus:border-zinc-400"
          />
          <button className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900">
            {t.searchPlaceholder.split(" ")[0]}
          </button>
        </form>
        <div className="flex flex-wrap items-center justify-center gap-2 text-sm text-zinc-500">
          <span className="text-zinc-400">{t.popularSearches}</span>
          {(locale === "en" ? ["SEO", "PDF", "Code review", "Copywriting", "Data"] : ["小红书", "SEO", "PDF", "代码审查", "数据分析"]).map((q) => (
            <Link
              key={q}
              href={`/skills?q=${encodeURIComponent(q)}`}
              className="rounded-full border border-zinc-200 px-3 py-1 hover:border-zinc-900 hover:text-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400 dark:hover:text-white"
            >
              {q}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionTitle title={t.browseByCategory} t={t} />
        <CategoryGrid categories={categories} locale={locale} t={t} />
      </section>

      <SkillSection title={t.sectionOfficial} href="/skills?source=OFFICIAL" skills={official} locale={locale} t={t} />
      <SkillSection title={t.sectionPopular} hint={t.sectionPopularHint} href="/skills?source=OPEN_SOURCE&sort=popular" skills={popular} locale={locale} t={t} />
      <SkillSection title={t.sectionLatest} hint={t.sectionLatestHint} href="/skills?source=OPEN_SOURCE&sort=latest" skills={latest} locale={locale} t={t} />
    </div>
  );
}

function SectionTitle({ title, hint, href, t }: { title: string; hint?: string; href?: string; t: Dict }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-xs text-zinc-400">{hint}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm text-zinc-400 hover:text-zinc-900 dark:hover:text-white">
          {t.viewAll}
        </Link>
      )}
    </div>
  );
}

function SkillSection({
  title,
  hint,
  href,
  skills,
  locale,
  t,
}: {
  title: string;
  hint?: string;
  href: string;
  skills: Awaited<ReturnType<typeof listSkills>>;
  locale: Locale;
  t: Dict;
}) {
  return (
    <section>
      <SectionTitle title={title} hint={hint} href={href} t={t} />
      {skills.length === 0 ? (
        <p className="text-sm text-zinc-400">{t.empty}</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((s) => (
            <SkillCard key={s.id} skill={s} locale={locale} t={t} />
          ))}
        </div>
      )}
    </section>
  );
}
