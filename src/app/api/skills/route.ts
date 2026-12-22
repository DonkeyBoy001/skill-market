import { z } from "zod";
import { listSkills } from "@/lib/catalog";

const Query = z.object({
  category: z.string().optional(),
  source: z.enum(["OFFICIAL", "OPEN_SOURCE", "THIRD_PARTY"]).optional(),
  q: z.string().max(100).optional(),
  sort: z.enum(["latest", "popular"]).optional(),
});

export async function GET(req: Request) {
  const parsed = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!parsed.success) return Response.json({ error: "参数错误" }, { status: 400 });
  return Response.json(await listSkills(parsed.data));
}
