import { getSkill } from "@/lib/catalog";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const skill = await getSkill((await params).slug);
  if (!skill) return Response.json({ error: "未找到" }, { status: 404 });
  return Response.json(skill);
}
