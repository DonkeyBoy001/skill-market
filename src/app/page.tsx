import Link from "next/link";
import { CategoryGrid } from "@/components/CategoryGrid";
import { SkillCard } from "@/components/SkillCard";
import { listCategories, listLatestOpenSource, listPopularOpenSource, listSkills } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [categories, official, popular, latest] = await Promise.all([
    listCategories(),
    listSkills({ source: "OFFICIAL", take: 6 }),
    listPopularOpenSource(6),
    listLatestOpenSource(6),
  ]);

  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col gap-2 pt-4">
        <h1 className="text-3xl font-bold tracking-tight">AI Agent Skills</h1>
        <p className="text-zinc-500">按用途找到合适的技能包，装进 Claude Code 等 Agent 就能用。</p>
      </section>

      <section>
        <SectionTitle title="按分类浏览" />
        <CategoryGrid categories={categories} />
      </section>

      <SkillSection title="官方出品" href="/skills?source=OFFICIAL" skills={official} />
      <SkillSection title="热门推荐" hint="GitHub 上最受欢迎的免费开源 Skill" href="/skills?source=OPEN_SOURCE" skills={popular} />
      <SkillSection title="最新收录" hint="每天自动从 GitHub 收集，只收允许再分发的开源协议" href="/skills?source=OPEN_SOURCE&sort=latest" skills={latest} />
    </div>
  );
}

function SectionTitle({ title, hint, href }: { title: string; hint?: string; href?: string }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="text-xs text-zinc-400">{hint}</p>}
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm text-zinc-400 hover:text-zinc-900 dark:hover:text-white">
          查看全部 →
        </Link>
      )}
    </div>
  );
}

function SkillSection({ title, hint, href, skills }: { title: string; hint?: string; href: string; skills: Awaited<ReturnType<typeof listSkills>> }) {
  return (
    <section>
      <SectionTitle title={title} hint={hint} href={href} />
      {skills.length === 0 ? (
        <p className="text-sm text-zinc-400">暂无内容</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((s) => (
            <SkillCard key={s.id} skill={s} />
          ))}
        </div>
      )}
    </section>
  );
}
