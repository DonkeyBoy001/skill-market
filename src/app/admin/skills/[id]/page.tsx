import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SkillForm } from "@/components/admin/SkillForm";
import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { bumpPatch } from "@/lib/skill-package";

export const dynamic = "force-dynamic";
export const metadata = { title: "编辑 Skill", robots: { index: false } };

export default async function EditSkillPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin");
  const { id } = await params;
  const categories = await db.category.findMany({ where: { parentId: null }, orderBy: { sortOrder: "asc" } });
  const skill =
    id === "new"
      ? null
      : await db.skill.findFirst({
          where: { id, source: "OFFICIAL" },
          include: { category: true, images: { select: { id: true, kind: true }, orderBy: { sortOrder: "asc" } }, versions: { orderBy: { createdAt: "desc" }, select: { version: true, isLatest: true, fileSize: true, createdAt: true } } },
        });
  if (id !== "new" && !skill) notFound();
  const latest = skill?.versions.find((v) => v.isLatest);

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <nav className="text-sm text-zinc-400">
        <Link href="/admin" className="hover:text-zinc-900 dark:hover:text-white">管理后台</Link>
        <span className="mx-2">/</span>
        {skill ? skill.title : "新建 Skill"}
      </nav>
      <SkillForm
        categories={categories.map((c) => ({ slug: c.slug, name: `${c.icon ?? ""} ${c.nameZh}`.trim() }))}
        initial={
          skill
            ? {
                id: skill.id,
                slug: skill.slug,
                title: skill.title,
                summary: skill.summary,
                description: skill.description,
                category: skill.category.slug,
                price: skill.priceCents / 100,
                currency: skill.currency,
                priceUsd: skill.priceUsdCents ? skill.priceUsdCents / 100 : undefined,
                titleEn: skill.titleEn ?? "",
                summaryEn: skill.summaryEn ?? "",
                descriptionEn: skill.descriptionEn ?? "",
                coverId: skill.images.find((i) => i.kind === "COVER")?.id,
                screenshotIds: skill.images.filter((i) => i.kind === "SCREENSHOT").map((i) => i.id),
                status: skill.status === "IN_REVIEW" ? "DRAFT" : skill.status,
                nextVersion: bumpPatch(latest?.version),
                latestVersion: latest?.version,
              }
            : null
        }
      />
      {skill && skill.versions.length > 0 && (
        <section className="text-sm text-zinc-500">
          <h2 className="mb-2 font-semibold text-zinc-900 dark:text-white">历史版本</h2>
          <ul className="flex flex-col gap-1">
            {skill.versions.map((v) => (
              <li key={v.version}>
                {v.version}
                {v.isLatest && "（当前）"} · {v.fileSize ? `${Math.ceil(v.fileSize / 1024)} KB` : "无文件"} · {v.createdAt.toLocaleDateString("zh-CN")}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
