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
  {
    slug: "book-to-skill",
    dir: "book-to-skill",
    version: "9baabde",
    categorySlug: "productivity",
    spdxId: "MIT",
    title: "Book to Skill：把书变成 Skill",
    summary: "把你手头的书或文档（PDF、EPUB、Word 等）提炼成一个 Skill：核心框架、分章要点、术语表和速查表，以后让 AI 随时查、随时用。",
    titleEn: "Book to Skill",
    summaryEn: "Turn a book or document you own (PDF, EPUB, DOCX and more) into a skill: core frameworks, chapter notes, glossary and cheatsheet your agent can load on demand.",
    description: `## 能做什么

给它一本书或一个文档文件夹，它会提炼出一个新的 Skill。以后聊到相关话题，AI 会打开对应的章节来回答，不用你再翻书。

生成的 Skill 里有：

| 文件 | 内容 |
|---|---|
| \`SKILL.md\` | 核心框架和章节索引 |
| \`chapters/\` | 每章一个文件，用到才加载 |
| \`glossary.md\` | 关键术语 |
| \`patterns.md\` | 书里的方法和技巧 |
| \`cheatsheet.md\` | 决策规则速查表 |

支持 PDF、EPUB、DOCX、TXT、Markdown、HTML、RTF、MOBI/AZW。

## 什么时候用

- 读完一本好书，想在工作中真正用上里面的方法。
- 公司的内部文档、品牌手册、技术规范，经常要查又记不住。
- 一批论文加上自己的笔记，想合成一个可以提问的资料库。

## 怎么用

\`\`\`
/book-to-skill ~/books/my-book.pdf
/book-to-skill ~/work/docs/ project-docs
\`\`\`

它会先问你书的类型和用途，并估算要用多少 token，你确认后才开始生成。之后有新资料，可以并进已有的 Skill。

## 使用前要知道

- 需要电脑上有 **Python 3.9 以上**。部分格式要装额外的解析工具，缺什么它会提示；MOBI/AZW 需要先装 Calibre。
- 扫描版 PDF（整页是图片）要先做文字识别（OCR）。
- 厚书会用掉较多 token，请留意开始前的估算。
- **请只转换你有权使用的书和文档。** 用受版权保护的书生成的 Skill 只供自己使用，不要公开或转卖。

## 安装

点右侧「免费获取」后下载 zip，解压到 \`~/.claude/skills/book-to-skill/\`，重启 Claude Code 后输入 \`/book-to-skill\` 加文件路径使用。

## 来源与许可

作者 virgiliojr94（[virgiliojr94/book-to-skill](https://github.com/virgiliojr94/book-to-skill)），MIT 许可证，免费使用。

本站版本有改动：去掉了原版的「在线搜书」功能（它会引导安装第三方电子书库的工具，有版权风险），并省略了测试和开发文件。本地文件转换功能保持不变。`,
    descriptionEn: `## What it does

Give it a book or a folder of documents and it distills them into a new skill. When the topic comes up later, your agent opens the relevant chapter to answer, so you don't have to dig through the book again.

The generated skill contains:

| File | Contents |
|---|---|
| \`SKILL.md\` | Core frameworks and a chapter index |
| \`chapters/\` | One file per chapter, loaded only when needed |
| \`glossary.md\` | Key terms |
| \`patterns.md\` | Methods and techniques from the book |
| \`cheatsheet.md\` | Decision rules at a glance |

Works with PDF, EPUB, DOCX, TXT, Markdown, HTML, RTF and MOBI/AZW.

## When to use it

- You finished a good book and want to apply its methods at work.
- You keep looking things up in internal docs, a brand guide or a technical spec.
- You want to combine a stack of papers and your own notes into one source you can question.

## How to use it

\`\`\`
/book-to-skill ~/books/my-book.pdf
/book-to-skill ~/work/docs/ project-docs
\`\`\`

It asks about the type of book and your purpose, estimates the token cost, and generates only after you confirm. You can fold new material into an existing skill later.

## Before you start

- You need **Python 3.9 or later**. Some formats need extra parsers, and it tells you what is missing. MOBI/AZW requires Calibre.
- Scanned PDFs (pages that are images) need OCR first.
- Long books use a lot of tokens, so check the estimate before confirming.
- **Only convert books and documents you have the right to use.** Keep skills made from copyrighted books to yourself: don't publish or resell them.

## Install

Click "Get it free", download the zip, unzip it into \`~/.claude/skills/book-to-skill/\`, restart Claude Code, then type \`/book-to-skill\` followed by a file path.

## Source and license

By virgiliojr94 ([virgiliojr94/book-to-skill](https://github.com/virgiliojr94/book-to-skill)). MIT License, free to use.

This copy is modified: we removed the original's online book search (it guides you to install a tool for a third-party ebook library, which carries copyright risk) and left out test and development files. Local file conversion is unchanged.`,
    upstreamRepo: "https://github.com/virgiliojr94/book-to-skill",
    upstreamPath: "",
    upstreamCommit: "9baabdea8d47218fd7041d11df57949bd5da656e",
    authors: ["virgiliojr94"],
    copyrightNotice: "Copyright (c) 2025 virgiliojr94",
    tags: ["claude-code", "python"],
  },
];
