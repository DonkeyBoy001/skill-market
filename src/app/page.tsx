import Link from "next/link";
import { CategoryGrid } from "@/components/CategoryGrid";
import { SkillCard } from "@/components/SkillCard";
import { listCategories, listLatestOpenSource, listPopularOpenSource, listSkills } from "@/lib/catalog";
import type { Dict, Locale } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { locale, t } = await getDict();
  const [categories, official, popular, latest] = await Promise.all([
    listCategories(),
    listSkills({ source: "OFFICIAL", take: 6 }),
    listPopularOpenSource(6),
    listLatestOpenSource(6),
  ]);

  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col gap-2 pt-4">
        <h1 className="text-3xl font-bold tracking-tight">{t.heroTitle}</h1>
        <p className="text-zinc-500">{t.heroSubtitle}</p>
      </section>

      <section>
        <SectionTitle title={t.browseByCategory} t={t} />
        <CategoryGrid categories={categories} locale={locale} t={t} />
      </section>

      <SkillSection title={t.sectionOfficial} href="/skills?source=OFFICIAL" skills={official} locale={locale} t={t} />
      <SkillSection title={t.sectionPopular} hint={t.sectionPopularHint} href="/skills?source=OPEN_SOURCE" skills={popular} locale={locale} t={t} />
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
