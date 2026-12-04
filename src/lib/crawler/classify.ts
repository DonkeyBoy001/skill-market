/**
 * 自动分类：按关键词给 8 个顶级分类打分，取最高分。
 * 名称和简介权重高，正文只看开头一段、权重低。都没命中时归入「编程开发」（社区 Skill 大多是开发类）。
 * 想调整分类效果，直接改下面的关键词表即可。
 */
export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  development: [
    "code", "coding", "debug", "debugging", "bug", "graphql", "schema", "refactoring", "framework", "engineer", "engineering", "test", "testing", "refactor", "git", "github", "pull request", "commit", "api", "sdk",
    "typescript", "javascript", "python", "rust", "golang", "java", "react", "next.js", "vue", "frontend", "backend",
    "database", "sql", "docker", "kubernetes", "deploy", "ci/cd", "devops", "terraform", "aws", "mcp", "cli", "lint",
    "security", "vulnerability", "architecture", "programming", "developer", "编程", "代码", "调试", "测试", "部署", "开发",
  ],
  documents: [
    "pdf", "docx", "word document", "excel", "xlsx", "spreadsheet", "powerpoint", "pptx", "slides", "presentation",
    "office", "invoice", "form", "contract", "document", "文档", "表格", "幻灯片", "办公", "合同",
  ],
  writing: [
    "writing", "write", "writer", "copywriting", "blog", "article", "essay", "story", "novel", "fiction", "edit",
    "proofread", "grammar", "tone", "translate", "translation", "content", "newsletter", "humanize", "unslop",
    "写作", "文章", "润色", "翻译", "小说", "文案",
  ],
  marketing: [
    "marketing", "seo", "social media", "twitter", "linkedin", "instagram", "tiktok", "xiaohongshu", "ads", "advertising",
    "campaign", "growth", "brand", "audience", "engagement", "launch", "landing page", "营销", "推广", "小红书", "抖音", "增长", "运营",
  ],
  design: [
    "design", "ui", "ux", "figma", "css", "tailwind", "image", "illustration", "logo", "icon", "color", "palette",
    "typography", "animation", "video", "motion", "svg", "canvas", "art", "creative", "3d", "设计", "图片", "视频", "动画", "海报",
  ],
  ecommerce: [
    "ecommerce", "e-commerce", "shopify", "amazon", "store", "product listing", "sales", "sell", "customer", "crm",
    "lead", "pricing", "checkout", "order", "support ticket", "电商", "销售", "客服", "商品", "淘宝",
  ],
  data: [
    "data", "analysis", "analytics", "dataset", "csv", "chart", "visualization", "statistics", "research", "paper",
    "arxiv", "scientific", "finance", "financial", "stock", "report", "machine learning", "ml", "model training",
    "数据", "分析", "研究", "调研", "报告", "论文",
  ],
  productivity: [
    "productivity", "todo", "task", "calendar", "schedule", "meeting", "notes", "note-taking", "obsidian", "notion",
    "email", "inbox", "workflow", "automation", "personal", "habit", "journal", "planning", "效率", "日程", "笔记", "邮件", "待办",
  ],
};

export const FALLBACK_CATEGORY = "development";

export function classifySkill(input: { name: string; description: string; body?: string }): string {
  const head = `${input.name} ${input.name.replace(/[-_]/g, " ")} ${input.description}`.toLowerCase();
  const body = (input.body ?? "").slice(0, 1500).toLowerCase();
  let best = FALLBACK_CATEGORY;
  let bestScore = 0;
  for (const [slug, words] of Object.entries(CATEGORY_KEYWORDS)) {
    let score = 0;
    for (const w of words) {
      score += countHits(head, w) * 3 + Math.min(countHits(body, w), 3);
    }
    if (score > bestScore) {
      best = slug;
      bestScore = score;
    }
  }
  return best;
}

function countHits(text: string, word: string): number {
  // 英文按单词边界匹配，避免 "ui" 命中 "build"；中文直接子串匹配
  const re = /^[\x00-\x7f]+$/.test(word)
    ? new RegExp(`(?<![a-z0-9])${word.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}(?:s|es|ed|ing)?(?![a-z0-9])`, "g")
    : new RegExp(word, "g");
  return text.match(re)?.length ?? 0;
}
