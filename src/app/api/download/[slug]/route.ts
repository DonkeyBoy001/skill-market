import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

/**
 * 下载最新版本。付费 Skill 需要 Entitlement；免费 Skill 需要登录（用于统计和后续通知更新）。
 * 后台上传的 Skill 文件存在 SkillVersion.fileData，直接返回 zip。
 * TODO(存储)：接入对象存储（Cloudflare R2 / 阿里云 OSS）后，这里返回短时效签名 URL。
 */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "请先登录" }, { status: 401 });

  const skill = await db.skill.findFirst({
    where: { slug: (await params).slug, status: "PUBLISHED" },
    include: { versions: { where: { isLatest: true }, take: 1 } },
  });
  const version = skill?.versions[0];
  if (!skill || !version) return Response.json({ error: "未找到可下载版本" }, { status: 404 });

  if (skill.priceCents > 0) {
    const owned = await db.entitlement.findUnique({ where: { userId_skillId: { userId: user.id, skillId: skill.id } } });
    if (!owned) return Response.json({ error: "请先购买" }, { status: 403 });
  }

  await db.$transaction([
    db.download.create({ data: { userId: user.id, versionId: version.id } }),
    db.skill.update({ where: { id: skill.id }, data: { downloadCount: { increment: 1 } } }),
  ]);
  const file = await db.skillVersion.findUnique({ where: { id: version.id }, select: { fileData: true } });
  if (file?.fileData) {
    return new Response(new Uint8Array(file.fileData), {
      headers: {
        "content-type": "application/zip",
        "content-disposition": `attachment; filename="${skill.slug}-${version.version}.zip"`,
        "cache-control": "private, no-store",
      },
    });
  }
  return Response.json({ version: version.version, fileKey: version.fileKey, url: null, todo: "对象存储未接入" });
}
