import { notFound } from "next/navigation";
import { BuyButton } from "@/components/BuyButton";
import { SOURCE_LABEL } from "@/components/SkillCard";
import { getSkill } from "@/lib/catalog";
import { formatPrice } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const skill = await getSkill((await params).slug);
  return { title: skill?.title ?? "未找到" };
}

export default async function SkillPage({ params }: { params: Promise<{ slug: string }> }) {
  const skill = await getSkill((await params).slug);
  if (!skill) notFound();
  const latest = skill.versions[0];

  return (
    <div className="grid gap-8 md:grid-cols-[1fr_280px]">
      <article className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-sm text-zinc-500">
          <span className="rounded bg-zinc-100 px-1.5 py-0.5 dark:bg-zinc-800">{SOURCE_LABEL[skill.source]}</span>
          <span>{skill.category.nameZh}</span>
          {skill.tags.map((t) => (
            <span key={t.tagId}>#{t.tag.name}</span>
          ))}
        </div>
        <h1 className="text-2xl font-bold">{skill.title}</h1>
        <p className="text-zinc-600 dark:text-zinc-400">{skill.summary}</p>
        {/* TODO：接入 Markdown 渲染（react-markdown + 安全过滤） */}
        <div className="whitespace-pre-wrap rounded-lg bg-zinc-50 p-4 text-sm dark:bg-zinc-900">{skill.description}</div>

        {skill.attribution && (
          <section className="rounded-lg border border-zinc-200 p-4 text-sm dark:border-zinc-800">
            <h2 className="mb-2 font-semibold">来源与署名</h2>
            <p>
              上游仓库：
              <a className="underline" href={skill.attribution.upstreamRepo} target="_blank" rel="noreferrer">
                {skill.attribution.upstreamRepo}
              </a>
              {skill.attribution.upstreamPath && ` / ${skill.attribution.upstreamPath}`}
            </p>
            {skill.attribution.authors.length > 0 && <p>作者：{skill.attribution.authors.join("、")}</p>}
            {skill.attribution.copyrightNotice && <p>{skill.attribution.copyrightNotice}</p>}
            <p>
              许可证：
              {skill.attribution.license.url ? (
                <a className="underline" href={skill.attribution.license.url} target="_blank" rel="noreferrer">
                  {skill.attribution.license.name}
                </a>
              ) : (
                skill.attribution.license.name
              )}
            </p>
          </section>
        )}
      </article>

      <aside className="flex h-fit flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
        <div className="text-2xl font-bold">{formatPrice(skill.priceCents, skill.currency)}</div>
        <BuyButton skillId={skill.id} slug={skill.slug} free={skill.priceCents === 0} />
        <dl className="grid grid-cols-2 gap-y-1 text-sm text-zinc-500">
          <dt>作者</dt>
          <dd>{skill.seller.displayName}</dd>
          <dt>版本</dt>
          <dd>{latest?.version ?? "-"}</dd>
          <dt>许可证</dt>
          <dd>{skill.license.spdxId}</dd>
          <dt>下载</dt>
          <dd>{skill.downloadCount}</dd>
        </dl>
      </aside>
    </div>
  );
}
