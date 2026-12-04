import Link from "next/link";
import { getSessionUser } from "@/lib/session";

/** 顶栏右侧：已登录显示「我的账户」，否则显示「登录」 */
export async function UserMenu() {
  const user = await getSessionUser().catch(() => null);
  const cls = "shrink-0 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-white";
  return user ? (
    <Link href="/account" className={cls} title={user.email}>
      我的账户
    </Link>
  ) : (
    <Link href="/login" className={cls}>
      登录
    </Link>
  );
}
