/**
 * 手工精选的开源 Skill（Joe 点名要上架的）。
 * 文件放在仓库 curated/<dir>/ 里（只能放 MIT / Apache 等允许再分发的开源 Skill，付费 Skill 走 /admin 上传）。
 * `npm run curated` 把它们写进数据库：打包 zip 存到 SkillVersion.fileData，网站上可直接下载。
 * Attribution.contentHash 留空，所以每天的自动抓取不会覆盖这里的内容。
 */
export type CuratedSkill = {
  slug: string;
  /** curated/ 下的文件夹，zip 里就是这个文件夹的全部文件（放在 zip 根目录） */
  dir: string;
  version: string;
  categorySlug: string;
  spdxId: string;
  title: string;
  summary: string;
  description: string;
  titleEn: string;
  summaryEn: string;
  descriptionEn: string;
  upstreamRepo: string;
  upstreamPath: string;
  upstreamCommit: string;
  authors: string[];
  copyrightNotice: string;
  tags: string[];
};

export const CURATED_SKILLS: CuratedSkill[] = [
  {
    slug: "grill-me",
    dir: "grill-me",
    version: "349eb10",
    categorySlug: "productivity",
    spdxId: "MIT",
    title: "Grill Me：把想法盘问清楚",
    summary: "像资深同事一样一轮轮追问你的想法或方案，直到每个决定都想清楚。不用代码仓库，产品、商业、写作都能用。",
    titleEn: "Grill Me",
    summaryEn: "A relentless interview that turns a loose idea into decisions you can defend. Works on anything: product, business, writing, code.",
    description: `## 能做什么

把一个还很模糊的想法交给它，它会一轮一轮地追问你，直到你能拍板。

- **按轮提问**：每一轮把「现在就能回答的问题」一次问完，每个问题都附上它的推荐答案，你回「是」就是采纳。
- **不会乱问**：依赖你还没回答的问题，会留到下一轮再问。
- **查事实是它的事，做决定是你的事**：能自己查到的信息它不会来问你。
- **不写任何文件**：结果就是你脑子里一个更清楚的方案。

## 什么时候用

有一个值得认真对待的想法（新功能、产品方向、商业决定、一篇文章）就可以开始，不用等想清楚。在 Claude Code 里输入 \`/grill-me\` 启动，Agent 不会自己调用它。建议开一个新对话，并关掉计划模式（plan mode）。

## 用好它的关键

- **你掌握范围**：不同意就反驳，范围跑偏就说出来，不知道就答「不知道」。一路「同意、同意」得到的只是 Agent 写的方案。
- **按轮数看进度**：四轮问四十几个问题是正常的。问了两百个，通常是题目太大，先拆小再分别盘问。
- **有些问题靠聊解决不了**（比如「这个交互感觉怎么样」），先做个粗糙原型看一眼再回来回答。

## 安装

点右侧「免费获取」后下载 zip，解压到 \`~/.claude/skills/grill-me/\`，重启 Claude Code 后输入 \`/grill-me\` 使用。

本站版本把原作者的 \`grill-me\` 和它调用的 \`grilling\` 合成了一个文件夹，单独安装就能用。

## 来源与许可

作者 Matt Pocock（[mattpocock/skills](https://github.com/mattpocock/skills)，[介绍页](https://www.aihero.dev/skills-grill-me)），MIT 许可证，免费使用。`,
    descriptionEn: `## What it does

Hand it a loose idea and it interviews you, round by round, until you can commit to it.

- **Asks in rounds**: each round covers every question you can already answer, each with a recommended answer, so "yes" accepts it.
- **Never asks out of order**: questions that depend on an open answer wait for a later round.
- **Facts are its job, decisions are yours**: it looks things up instead of asking you.
- **Writes no files**: the result is a clearer idea in your own head.

## When to use it

As soon as you have an idea worth taking seriously: a feature, a product direction, a business call, a piece of writing. Start it in Claude Code with \`/grill-me\` (the agent won't invoke it on its own), in a fresh conversation, with plan mode off.

## Getting good results

- **You own the scope**: push back, say when it drifts, answer "I don't know" when you don't.
- **Count rounds, not questions**: four rounds and forty-odd questions is normal. Two hundred usually means the scope is too big, so split it first.
- **Some questions can't be talked through** (e.g. "how should this feel?"). Build a throwaway prototype, then come back.

## Install

Click "Get it free", download the zip, unzip it into \`~/.claude/skills/grill-me/\`, restart Claude Code, then type \`/grill-me\`.

This copy merges the author's \`grill-me\` and the \`grilling\` skill it calls into one folder, so it works on its own.

## Source and license

By Matt Pocock ([mattpocock/skills](https://github.com/mattpocock/skills), [overview](https://www.aihero.dev/skills-grill-me)). MIT License, free to use.`,
    upstreamRepo: "https://github.com/mattpocock/skills",
    upstreamPath: "skills/productivity/grill-me",
    upstreamCommit: "349eb107553f051004ac8fb48323ba4e0e804193",
    authors: ["Matt Pocock"],
    copyrightNotice: "Copyright (c) 2026 Matt Pocock",
    tags: ["claude-code"],
  },
];
