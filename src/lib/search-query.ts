/**
 * 把用户输入的搜索词拆成「词 + 同义词」，供 src/lib/search.ts 拼 SQL。
 * 纯函数，不连数据库，测试见 tests/search-query.test.ts。
 */

/**
 * 中英文同义词，每行一组，组内任意一个词都能搜到其它词。
 * 只放意思基本相同的词；放太宽会让结果变乱。新增一组直接加一行即可。
 */
const SYNONYMS: string[][] = [
  ["小红书", "xiaohongshu", "rednote", "xhs"],
  ["微信", "wechat", "weixin"],
  ["公众号", "wechat article", "official account"],
  ["抖音", "douyin", "tiktok"],
  ["代码审查", "代码评审", "代码审核", "code review", "code reviewer"],
  ["代码", "code", "coding"],
  ["编程", "programming", "coding"],
  ["开发", "development", "developer"],
  ["调试", "debug", "debugging"],
  ["测试", "test", "testing"],
  ["重构", "refactor", "refactoring"],
  ["部署", "deploy", "deployment"],
  ["前端", "frontend", "front-end"],
  ["后端", "backend", "back-end"],
  ["数据库", "database", "sql"],
  ["安全", "security"],
  ["浏览器", "browser"],
  ["爬虫", "抓取", "crawler", "scraper", "scraping"],
  ["自动化", "automation", "automate"],
  ["工作流", "workflow"],
  ["数据分析", "data analysis", "data analytics"],
  ["数据", "data"],
  ["分析", "analysis", "analyze", "analytics", "analyst"],
  ["审查", "评审", "审核", "review", "reviewer"],
  ["可视化", "图表", "visualization", "chart"],
  ["研究", "调研", "research"],
  ["报告", "report"],
  ["文档", "document", "documentation", "docs"],
  ["表格", "excel", "xlsx", "spreadsheet"],
  ["幻灯片", "演示文稿", "ppt", "pptx", "powerpoint", "slides", "presentation"],
  ["word", "docx"],
  ["文案", "copywriting", "copywriter"],
  ["写作", "writing", "writer"],
  ["翻译", "translate", "translation", "translator"],
  ["润色", "proofread", "proofreading"],
  ["博客", "blog"],
  ["邮件", "email"],
  ["简历", "resume", "cv"],
  ["营销", "marketing"],
  ["广告", "ads", "advertising"],
  ["搜索引擎优化", "seo"],
  ["社交媒体", "社媒", "social media"],
  ["设计", "design"],
  ["界面", "ui", "user interface"],
  ["图片", "图像", "image"],
  ["视频", "video"],
  ["品牌", "brand", "branding"],
  ["电商", "ecommerce", "e-commerce"],
  ["销售", "sales"],
  ["客服", "customer service", "customer support"],
  ["会议", "meeting"],
  ["笔记", "note", "notes"],
  ["日历", "日程", "calendar"],
  ["效率", "productivity"],
  ["头脑风暴", "brainstorm", "brainstorming"],
  ["规划", "计划", "plan", "planning"],
  ["总结", "摘要", "summarize", "summary"],
  ["提示词", "prompt"],
  ["智能体", "agent"],
];

/** 每个 Skill 都沾边、对搜索没有帮助的词。全部都是这类词时不过滤。 */
const STOP_WORDS = new Set([
  ..."的 了 和 与 或 在 用 把 帮 我 帮我 我要 想 怎么 如何 一个 工具 助手 技能 技能包 插件".split(" "),
  ..."a an the and or of for to in on with my me i how skill skills tool tools".split(" "),
]);

export type SearchTerm = {
  /** 用户输入的词（小写） */
  text: string;
  /** 同义词 / 另一种语言的说法，不含 text 本身 */
  synonyms: string[];
};

const HAN = /\p{Script=Han}/u;
const isWordChar = (c: string | undefined) => !!c && /[a-z0-9]/.test(c);

const synonymMap = new Map<string, string[]>();
for (const group of SYNONYMS) {
  for (const w of group) {
    synonymMap.set(w, [...new Set([...(synonymMap.get(w) ?? []), ...group.filter((x) => x !== w)])]);
  }
}
/** 长词优先，这样「代码审查」不会先被拆成「代码」 */
const PHRASES = [...synonymMap.keys()].sort((a, b) => b.length - a.length);

const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

export function normalizeQuery(q: string): string {
  // NFKC：全角字母数字转半角
  return q.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 100);
}

/** 「帮我做小红书SEO文案」→ 小红书 / seo / 文案，各自带上同义词。最多 8 个词。 */
export function parseQuery(q: string): SearchTerm[] {
  const s = normalizeQuery(q);
  const words: string[] = [];
  let rest = "";
  const flush = () => {
    for (const seg of segmenter.segment(rest)) if (seg.isWordLike) words.push(seg.segment);
    rest = "";
  };
  for (let i = 0; i < s.length; ) {
    const hit = PHRASES.find(
      (p) => s.startsWith(p, i) && (HAN.test(p) || (!isWordChar(s[i - 1]) && !isWordChar(s[i + p.length]))),
    );
    if (hit) {
      flush();
      words.push(hit);
      i += hit.length;
    } else {
      rest += s[i++];
    }
  }
  flush();

  const unique = [...new Set(words)];
  const useful = unique.filter((w) => !STOP_WORDS.has(w));
  // c++ / c# 之类被分词吃掉符号、或整句只有符号时，直接用原文
  const final = useful.length ? useful : unique.length ? unique : s ? [s] : [];
  return final.slice(0, 8).map((text) => ({ text, synonyms: synonymMap.get(text) ?? [] }));
}

/** 只差一步编辑（多/少/错一个字母，或相邻两个字母颠倒） */
function oneEditApart(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const ra = a.slice(i);
  const rb = b.slice(i);
  return (
    ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2))
  );
}

/** 把词组拆成单个词，放宽搜索时用：数据分析 → 数据 / 分析，code review → code / review */
export function splitPhrases(terms: SearchTerm[]): SearchTerm[] {
  const words = terms.flatMap((t) => {
    const parts = [...segmenter.segment(t.text)].filter((x) => x.isWordLike).map((x) => x.segment);
    // 拆出单个字就说明不是词组（小红书 → 小/红/书），保持原样
    return parts.length > 1 && parts.every((p) => p.length > 1) ? parts : [t.text];
  });
  return [...new Set(words)].slice(0, 8).map((text) => ({ text, synonyms: synonymMap.get(text) ?? [] }));
}

/** 英文词拼错时，把词典里最接近的词及其同义词加进来：desgin → design / 设计 */
export function withSpellingFixes(terms: SearchTerm[]): SearchTerm[] {
  return terms.map((t) => {
    if (t.synonyms.length || !/^[a-z]{5,}$/.test(t.text)) return t;
    const fixes = PHRASES.filter((p) => /^[a-z]{5,}$/.test(p) && oneEditApart(t.text, p));
    return { ...t, synonyms: [...new Set(fixes.flatMap((p) => [p, ...synonymMap.get(p)!]))] };
  });
}

/**
 * 词 → Postgres 正则（配合 ~* 用）。中文和较长的英文按「包含」匹配；
 * 短英文要卡单词边界，否则搜 ui 会匹配 build、搜 seo 会匹配 museo。
 */
export function termPattern(word: string): string {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (HAN.test(word) || !/^[a-z0-9]/.test(word) || word.length > 4) return esc;
  return `(^|[^a-z0-9])${esc}${word.length <= 2 ? "([^a-z0-9]|$)" : ""}`;
}
