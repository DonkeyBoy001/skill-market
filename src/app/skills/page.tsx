import Link from "next/link";
import type { SkillSource } from "@prisma/client";
import { SkillCard } from "@/components/SkillCard";
import { listCategories, listSkills } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "全部 Skills" };

const SOURCES: SkillSource[] = ["OFFICIAL", "OPEN_SOURCE", "THIRD_PARTY"];

export default async function SkillsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; source?: string; q?: string }>;
}) {
  const sp = await searchParams;
  const source = SOURCES.includes(sp.source as SkillSource) ? (sp.source as SkillSource) : undefined;
  const [categories, skills] = await Promise.all([
    listCategories(),
    listSkills({ category: sp.category, source, q: sp.q }),
  ]);

  const link = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    const merged = { category: sp.category, source, q: sp.q, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, v);
    return `/skills${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <aside className="flex shrink-0 flex-wrap gap-2 md:w-48 md:flex-col">
        <Link href={link({ category: undefined })} className={!sp.category ? "font-semibold" : "text-zinc-600 dark:text-zinc-400"}>
          全部分类
        </Link>
        {categories.map((c) => (
          <Link
            key={c.id}
            href={link({ category: c.slug })}
            className={sp.category === c.slug ? "font-semibold" : "text-zinc-600 dark:text-zinc-400"}
          >
            {c.nameZh}
          </Link>
        ))}
      </aside>
      <div className="flex-1">
        <form className="mb-6">
          {sp.category && <input type="hidden" name="category" value={sp.category} />}
          {source && <input type="hidden" name="source" value={source} />}
          <input
            name="q"
            defaultValue={sp.q}
            placeholder="搜索 Skills…"
            className="w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 dark:border-zinc-700"
          />
        </form>
        {skills.length === 0 ? (
          <p className="text-zinc-500">没有找到匹配的 Skills</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {skills.map((s) => (
              <SkillCard key={s.id} skill={s} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
