import type { Metadata } from "next";
import Link from "next/link";
import { SearchBox } from "@/components/SearchBox";
import { UserMenu } from "@/components/UserMenu";
import { isDemoMode } from "@/lib/demo";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Skill Market · AI Agent 技能商店", template: "%s · Skill Market" },
  description: "精选 AI Agent Skills：官方出品 + 优质开源，一键安装到 Claude Code 等工具。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="flex min-h-screen flex-col">
        {isDemoMode() && (
          <div className="bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
            预览演示站：未配置收款密钥时为模拟支付，不会真实扣款；未登录时你会自动获得一个游客账号。
          </div>
        )}
        <header className="sticky top-0 z-10 border-b border-zinc-100 bg-white/90 backdrop-blur dark:border-zinc-900 dark:bg-zinc-950/90">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
            <Link href="/" className="font-semibold tracking-tight">
              Skill Market
            </Link>
            <div className="hidden gap-5 text-sm text-zinc-500 sm:flex">
              <Link href="/skills" className="hover:text-zinc-900 dark:hover:text-white">全部分类</Link>
              <Link href="/skills?source=OFFICIAL" className="hover:text-zinc-900 dark:hover:text-white">官方出品</Link>
              <Link href="/skills?source=OPEN_SOURCE" className="hover:text-zinc-900 dark:hover:text-white">免费开源</Link>
            </div>
            <SearchBox className="ml-auto w-40 sm:w-64" />
            <UserMenu />
          </nav>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-zinc-100 dark:border-zinc-900">
          <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-zinc-400">
            开源 Skills 版权归原作者所有，本站按其许可证免费展示并保留署名。
          </div>
        </footer>
      </body>
    </html>
  );
}
