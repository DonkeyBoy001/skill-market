import { revalidateTag } from "next/cache";
import { z } from "zod";
import { isAdmin } from "@/lib/admin";
import { CATALOG_TAG } from "@/lib/catalog";
import { db } from "@/lib/db";
import { ImageError, MAX_SCREENSHOTS, readImageFile } from "@/lib/images";
import { readSkillPackage, slugify } from "@/lib/skill-package";

const Form = z.object({
  id: z.string().optional(),
  slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "网址名只能用小写字母、数字和连字符").max(60),
  title: z.string().trim().min(1, "请填写名称").max(80),
  summary: z.string().trim().min(1, "请填写一句话介绍").max(200),
  description: z.string().trim().min(1, "请填写详情介绍"),
  category: z.string().min(1, "请选择分类"),
  price: z.coerce.number().min(0, "价格不能为负").max(100000),
  currency: z.enum(["CNY", "USD"]),
  priceUsd: z.coerce.number().min(0, "美元价格不能为负").max(100000).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  version: z.string().trim().regex(/^\d+\.\d+\.\d+$/, "版本号格式如 1.0.0"),
  changelog: z.string().trim().optional(),
});

/** 后台保存 Skill（新建或修改）。上传了文件就新增一个版本并设为最新。 */
export async function POST(req: Request) {
  if (!(await isAdmin())) return fail("请先登录后台", 401);

  const form = await req.formData();
  const raw = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string" && v !== ""));
  const file = form.get("file");
  const hasFile = file instanceof File && file.size > 0;

  let pkg: ReturnType<typeof readSkillPackage> | undefined;
  try {
    if (hasFile) pkg = readSkillPackage(new Uint8Array(await file.arrayBuffer()), file.name);
  } catch (e) {
    return fail((e as Error).message);
  }

  // 封面（替换）和效果截图（追加，可选择先清空）
  const coverFile = form.get("cover");
  const shotFiles = form.getAll("screenshots").filter((f): f is File => f instanceof File && f.size > 0);
  let cover: Awaited<ReturnType<typeof readImageFile>> | undefined;
  const shots: Awaited<ReturnType<typeof readImageFile>>[] = [];
  try {
    if (coverFile instanceof File && coverFile.size > 0) cover = await readImageFile(coverFile, "封面");
    for (const f of shotFiles) shots.push(await readImageFile(f, `截图 ${f.name} `));
  } catch (e) {
    if (e instanceof ImageError) return fail(e.message);
    throw e;
  }
  const removeCover = form.get("removeCover") === "1";
  const clearShots = form.get("clearScreenshots") === "1";

  // 新建时，没填的名称/简介/网址名用 SKILL.md 里的 name / description 补上
  if (!raw.id && pkg) {
    raw.slug ??= slugify(pkg.name ?? "");
    raw.title ??= pkg.name ?? "";
    raw.summary ??= pkg.description?.slice(0, 200) ?? "";
    raw.description ??= pkg.description ?? "";
  }
  const parsed = Form.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const f = parsed.data;
  if (!f.id && !pkg) return fail("新建 Skill 需要上传文件");

  const [category, license, seller] = await Promise.all([
    db.category.findUnique({ where: { slug: f.category } }),
    db.license.findUnique({ where: { spdxId: "PROPRIETARY" } }),
    db.seller.findFirst({ where: { isOfficial: true } }),
  ]);
  if (!category || !license || !seller) return fail("分类、许可证或官方卖家不存在，请先运行 seed");

  const taken = await db.skill.findUnique({ where: { slug: f.slug } });
  if (taken && taken.id !== f.id) return fail(`网址名 ${f.slug} 已被占用`);

  const existing = f.id ? await db.skill.findUnique({ where: { id: f.id } }) : null;
  if (f.id && !existing) return fail("Skill 不存在");
  if (existing && existing.source !== "OFFICIAL") return fail("后台只能修改官方 Skill");

  const data = {
    slug: f.slug,
    title: f.title,
    summary: f.summary,
    description: f.description,
    priceCents: Math.round(f.price * 100),
    currency: f.currency,
    // 英文版和美元价格都是可选的，清空就存 null
    titleEn: optionalText(form, "titleEn", 80),
    summaryEn: optionalText(form, "summaryEn", 200),
    descriptionEn: optionalText(form, "descriptionEn"),
    priceUsdCents: f.currency === "CNY" && f.priceUsd ? Math.round(f.priceUsd * 100) : null,
    status: f.status,
    categoryId: category.id,
    publishedAt: f.status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : existing?.publishedAt,
  };

  try {
    await db.$transaction(async (tx) => {
      const skill = existing
        ? await tx.skill.update({ where: { id: existing.id }, data })
        : await tx.skill.create({ data: { ...data, source: "OFFICIAL", sellerId: seller.id, licenseId: license.id } });
      if (cover || removeCover) await tx.skillImage.deleteMany({ where: { skillId: skill.id, kind: "COVER" } });
      if (cover) {
        const { data, mime, width, height } = cover;
        await tx.skillImage.create({ data: { skillId: skill.id, kind: "COVER", data, mime, width, height } });
      }
      if (clearShots) await tx.skillImage.deleteMany({ where: { skillId: skill.id, kind: "SCREENSHOT" } });
      if (shots.length) {
        const existingShots = await tx.skillImage.count({ where: { skillId: skill.id, kind: "SCREENSHOT" } });
        if (existingShots + shots.length > MAX_SCREENSHOTS) throw new Error(`效果截图最多 ${MAX_SCREENSHOTS} 张，可勾选「清空已有截图」后重新上传`);
        for (const [i, { data, mime, width, height }] of shots.entries()) {
          await tx.skillImage.create({ data: { skillId: skill.id, kind: "SCREENSHOT", data, mime, width, height, sortOrder: existingShots + i } });
        }
      }
      if (pkg) {
        const dup = await tx.skillVersion.findUnique({ where: { skillId_version: { skillId: skill.id, version: f.version } } });
        if (dup) throw new Error(`版本 ${f.version} 已存在，请换一个版本号`);
        await tx.skillVersion.updateMany({ where: { skillId: skill.id }, data: { isLatest: false } });
        await tx.skillVersion.create({
          data: {
            skillId: skill.id,
            version: f.version,
            changelog: f.changelog,
            fileKey: `db:${skill.slug}/${f.version}.zip`,
            fileData: Buffer.from(pkg.zip),
            fileSize: pkg.zip.byteLength,
            sha256: pkg.sha256,
            isLatest: true,
          },
        });
      }
    });
  } catch (e) {
    return fail((e as Error).message);
  }
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return Response.json({ ok: true, message: `已保存：${f.title}` });
}

function optionalText(form: FormData, key: string, max?: number): string | null {
  const v = form.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s ? (max ? s.slice(0, max) : s) : null;
}

function fail(error: string, status = 400) {
  return Response.json({ error }, { status });
}
