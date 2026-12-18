"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * 顶部细进度条：点击站内链接后马上出现，新页面显示出来后消失。
 * 服务器慢的时候也能让人知道"已经点中了，正在打开"，不会以为没反应而重复点。
 */
export function NavProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);

  // 地址变了 = 新页面已经切换过来
  useEffect(() => setActive(false), [pathname, searchParams]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // 同一页（含 #锚点）
      setActive(true);
    };
    // 表单提交（首页搜索框）也算一次跳转
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (!e.defaultPrevented && form.method.toLowerCase() === "get") setActive(true);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  // 兜底：万一没有跳转（比如被拦截），10 秒后自动收起
  useEffect(() => {
    if (!active) return;
    const id = setTimeout(() => setActive(false), 10000);
    return () => clearTimeout(id);
  }, [active]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden">
      {active && <div className="nav-progress h-full bg-zinc-900 dark:bg-white" />}
    </div>
  );
}
