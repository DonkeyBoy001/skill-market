import { ADMIN_COOKIE, checkPassword } from "@/lib/admin";

export async function POST(req: Request) {
  const form = await req.formData();
  const token = checkPassword(String(form.get("password") ?? ""));
  const url = new URL(token ? "/admin" : "/admin?error=口令不对", req.url);
  const res = Response.redirect(url, 303);
  if (token) {
    const headers = new Headers(res.headers);
    headers.append(
      "set-cookie",
      `${ADMIN_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 14}${url.protocol === "https:" ? "; Secure" : ""}`,
    );
    return new Response(null, { status: 303, headers });
  }
  return res;
}
