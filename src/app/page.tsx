import Link from "next/link";
import { SkillCard } from "@/components/SkillCard";
import { listCategories, listSkills } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [categories, official, openSource] = await Promise.all([
    listCategories(),
    listSkills({ source: "OFFICIAL", take: 6 }),
    listSkills({ source: "OPEN_SOURCE", take: 6 }),
  ]);

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-3 py-6">
        <h1 className="text-3xl font-bold">让你的 AI Agent 学会新技能</h1>
        <p className="max-w-2xl text-zinc-600 dark:text-zinc-400">
          精选可直接安装的 Agent Skills。官方出品的专业技能包，加上经过筛选、保留署名的优质开源 Skills。
        </p>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">分类</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/skills?category=${c.slug}`}
              className="rounded-lg border border-zinc-200 p-3 hover:border-zinc-400 dark:border-zinc-800"
            >
              <div className="font-medium">
                {c.icon} {c.nameZh}
              </div>
              <div className="text-xs text-zinc-500">{c._count.skills} 个 Skills</div>
            </Link>
          ))}
        </div>
      </section>

      <SkillSection title="官方出品" href="/skills?source=OFFICIAL" skills={official} />
      <SkillSection title="开源精选（免费）" href="/skills?source=OPEN_SOURCE" skills={openSource} />
    </div>
  );
}

function SkillSection({ title, href, skills }: { title: string; href: string; skills: Awaited<ReturnType<typeof listSkills>> }) {
  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link href={href} className="text-sm text-zinc-500 hover:underline">
          查看全部
        </Link>
      </div>
      {skills.length === 0 ? (
        <p className="text-sm text-zinc-500">暂无内容</p>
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
