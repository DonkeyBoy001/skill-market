import { ADMIN_COOKIE, checkPassword } from "@/lib/admin";

// 跳转用相对地址：req.url 在 Render 上是内部地址（https://localhost:10000），不能拿来拼绝对 URL
export async function POST(req: Request) {
  const form = await req.formData();
  const token = checkPassword(String(form.get("password") ?? ""));
  const headers = new Headers({ location: token ? "/admin" : `/admin?error=${encodeURIComponent("口令不对")}` });
  if (token) {
    const secure = (req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "")) === "https";
    headers.append(
      "set-cookie",
      `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}${secure ? "; Secure" : ""}`,
    );
  }
  return new Response(null, { status: 303, headers });
}
