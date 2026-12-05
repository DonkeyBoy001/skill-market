import { isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

/** 输出 Skill 封面 / 截图。图片换了 id 就变，所以可以长期缓存。 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const img = await db.skillImage.findUnique({
    where: { id: (await params).id },
    select: { mime: true, data: true, skill: { select: { status: true } } },
  });
  if (!img || (img.skill.status !== "PUBLISHED" && !(await isAdmin()))) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data), {
    headers: {
      "content-type": img.mime,
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    },
  });
}
