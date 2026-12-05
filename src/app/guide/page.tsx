import Link from "next/link";
import { CopyCommand } from "@/components/CopyButton";
import { getDict } from "@/lib/i18n-server";

export async function generateMetadata() {
  const { locale, t } = await getDict();
  return {
    title: t.guide,
    description: locale === "en" ? "What agent skills are, how to install them in Claude Code, and how buying works." : "什么是 Agent Skill、怎么装进 Claude Code、怎么购买和下载。",
  };
}

const CONTENT = {
  zh: {
    title: "使用指南",
    lead: "第一次用？三分钟看懂什么是 Skill，以及怎么装进你的 AI Agent。",
    sections: [
      {
        h: "什么是 Skill？",
        p: "Skill 是一个文件夹，里面有一份 SKILL.md 说明书（有时还带脚本和模板）。Agent 读到它，就学会了一项新本事，比如写小红书文案、审查代码、做 SEO 检查。装好之后不用每次重新交代，Agent 会在合适的时候自动用上。",
      },
      {
        h: "支持哪些工具？",
        p: "Claude Code、Claude 桌面版和网页版都支持 Skills；其它兼容 SKILL.md 格式的 Agent 也可以使用。",
      },
      {
        h: "安装开源 Skill",
        p: "在每个开源 Skill 的页面上都有一行安装命令，复制到终端运行即可。命令会把 Skill 下载到 Claude Code 的个人 Skills 文件夹：",
        cmd: "npx degit 作者/仓库/skills/名字 ~/.claude/skills/名字",
      },
      {
        h: "安装购买的 Skill",
        p: "付款成功后，在 Skill 页面或「我的账户」里点「下载」，把 zip 解压到下面的文件夹，然后重启 Claude Code：",
        cmd: "~/.claude/skills/",
      },
      {
        h: "怎么付款？安全吗？",
        p: "付款通过 Stripe 收银台完成，支持银行卡、支付宝和微信支付。本站不保存你的卡号。英文界面下，部分 Skill 会以美元标价。",
      },
      {
        h: "开源 Skill 的版权",
        p: "开源 Skill 来自 GitHub，只收录允许再分发的许可证（如 MIT、Apache-2.0），免费展示并在页面上保留原作者署名和许可证链接。",
      },
    ],
    cta: "开始逛逛",
  },
  en: {
    title: "Guide",
    lead: "New here? Learn what a skill is and how to add one to your AI agent in three minutes.",
    sections: [
      {
        h: "What is a skill?",
        p: "A skill is a folder with a SKILL.md instruction file, sometimes with scripts and templates. Once your agent has it, it knows how to do a new job, such as writing marketing copy, reviewing code or running an SEO audit, and uses it automatically when it fits.",
      },
      {
        h: "Which tools support skills?",
        p: "Claude Code, the Claude desktop app and claude.ai all support skills. Other agents that read the SKILL.md format work too.",
      },
      {
        h: "Installing an open-source skill",
        p: "Every open-source skill page has a one-line install command. Run it in your terminal and the skill lands in your personal Claude Code skills folder:",
        cmd: "npx degit owner/repo/skills/name ~/.claude/skills/name",
      },
      {
        h: "Installing a skill you bought",
        p: "After paying, click Download on the skill page or in My account, unzip it into this folder, and restart Claude Code:",
        cmd: "~/.claude/skills/",
      },
      {
        h: "How does payment work?",
        p: "Checkout runs on Stripe and accepts cards, Alipay and WeChat Pay. We never store your card number.",
      },
      {
        h: "Open-source licensing",
        p: "Open-source skills come from GitHub and are only included under licenses that allow redistribution, such as MIT and Apache-2.0. They are free, and each page credits the original author and links the license.",
      },
    ],
    cta: "Browse skills",
  },
};

export default async function GuidePage() {
  const { locale, t } = await getDict();
  const c = CONTENT[locale];
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10 py-4">
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{c.title}</h1>
        <p className="text-lg text-zinc-500">{c.lead}</p>
      </header>
      <ol className="flex flex-col gap-8">
        {c.sections.map((s, i) => (
          <li key={s.h} className="flex gap-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-white dark:text-zinc-900">
              {i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h2 className="font-semibold">{s.h}</h2>
              <p className="leading-relaxed text-zinc-600 dark:text-zinc-400">{s.p}</p>
              {"cmd" in s && s.cmd && <CopyCommand command={s.cmd} copyLabel={t.copy} copiedLabel={t.copied} />}
            </div>
          </li>
        ))}
      </ol>
      <Link href="/skills" className="self-start rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900">
        {c.cta} →
      </Link>
    </div>
  );
}
