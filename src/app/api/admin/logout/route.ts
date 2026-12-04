import { ADMIN_COOKIE } from "@/lib/admin";

export async function POST() {
  return new Response(null, {
    status: 303,
    headers: { location: "/admin", "set-cookie": `${ADMIN_COOKIE}=; Path=/; Max-Age=0` },
  });
}
