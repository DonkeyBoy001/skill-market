import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Skill Market · AI Agent 技能商店", template: "%s · Skill Market" },
  description: "精选 AI Agent Skills：官方出品 + 优质开源，一键安装到 Claude Code 等工具。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">
        <header className="border-b border-zinc-200 dark:border-zinc-800">
          <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-4">
            <Link href="/" className="text-lg font-semibold">
              Skill Market
            </Link>
            <Link href="/skills" className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              全部 Skills
            </Link>
            <Link href="/skills?source=OFFICIAL" className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              官方出品
            </Link>
            <Link href="/skills?source=OPEN_SOURCE" className="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white">
              开源精选
            </Link>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 py-8 text-xs text-zinc-500">
          开源 Skills 版权归原作者所有，本站按其许可证免费展示并保留署名。
        </footer>
      </body>
    </html>
  );
}
