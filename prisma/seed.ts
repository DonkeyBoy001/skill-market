/**
 * 初始数据：8 个顶级分类、常用许可证、官方卖家、示例 Skills。
 * 可重复执行（全部 upsert）。示例 Skills 仅用于开发演示，上线前替换为真实内容。
 */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

const CATEGORIES = [
  { slug: "development", nameZh: "编程开发", nameEn: "Development", description: "写代码、调试、测试、部署", icon: "💻" },
  { slug: "documents", nameZh: "文档与办公", nameEn: "Documents & Office", description: "Word、PDF、表格、PPT 处理", icon: "📄" },
  { slug: "writing", nameZh: "写作与内容", nameEn: "Writing & Content", description: "文章、文案、翻译、润色", icon: "✍️" },
  { slug: "marketing", nameZh: "营销与增长", nameEn: "Marketing & Growth", description: "SEO、社媒运营、广告投放", icon: "📈" },
  { slug: "design", nameZh: "设计与创意", nameEn: "Design & Creative", description: "图片、UI、品牌素材", icon: "🎨" },
  { slug: "ecommerce", nameZh: "电商与销售", nameEn: "E-commerce & Sales", description: "商品上架、客服、销售话术", icon: "🛒" },
  { slug: "data", nameZh: "数据与研究", nameEn: "Data & Research", description: "数据分析、调研、报告", icon: "📊" },
  { slug: "productivity", nameZh: "效率与个人", nameEn: "Productivity", description: "日程、笔记、个人工作流", icon: "⚡" },
];

const LICENSES = [
  { spdxId: "MIT", name: "MIT License", url: "https://opensource.org/license/mit", allowsCommercial: true, requiresAttribution: true, isCopyleft: false },
  { spdxId: "Apache-2.0", name: "Apache License 2.0", url: "https://www.apache.org/licenses/LICENSE-2.0", allowsCommercial: true, requiresAttribution: true, isCopyleft: false },
  { spdxId: "BSD-3-Clause", name: "BSD 3-Clause", url: "https://opensource.org/license/bsd-3-clause", allowsCommercial: true, requiresAttribution: true, isCopyleft: false },
  { spdxId: "BSD-2-Clause", name: "BSD 2-Clause", url: "https://opensource.org/license/bsd-2-clause", allowsCommercial: true, requiresAttribution: true, isCopyleft: false },
  { spdxId: "ISC", name: "ISC License", url: "https://opensource.org/license/isc-license-txt", allowsCommercial: true, requiresAttribution: true, isCopyleft: false },
  { spdxId: "CC0-1.0", name: "CC0 1.0（公有领域）", url: "https://creativecommons.org/publicdomain/zero/1.0/", allowsCommercial: true, requiresAttribution: false, isCopyleft: false },
  { spdxId: "CC-BY-4.0", name: "CC BY 4.0", url: "https://creativecommons.org/licenses/by/4.0/", allowsCommercial: true, requiresAttribution: true, isCopyleft: false },
  { spdxId: "GPL-3.0-only", name: "GNU GPL v3", url: "https://www.gnu.org/licenses/gpl-3.0.html", allowsCommercial: true, requiresAttribution: true, isCopyleft: true, notes: "copyleft，不上架" },
  { spdxId: "AGPL-3.0-only", name: "GNU AGPL v3", url: "https://www.gnu.org/licenses/agpl-3.0.html", allowsCommercial: true, requiresAttribution: true, isCopyleft: true, notes: "copyleft，不上架" },
  { spdxId: "NOASSERTION", name: "无许可证", allowsCommercial: false, requiresAttribution: true, isCopyleft: false, notes: "默认保留所有权利，不上架" },
  { spdxId: "PROPRIETARY", name: "本站商业授权", allowsCommercial: true, requiresAttribution: false, isCopyleft: false, notes: "官方/第三方付费 Skill：购买者个人或团队内部使用，禁止转售" },
];

const TAGS = [
  { slug: "claude-code", name: "Claude Code", kind: "TOOL" as const },
  { slug: "cursor", name: "Cursor", kind: "TOOL" as const },
  { slug: "python", name: "Python", kind: "LANGUAGE" as const },
  { slug: "anthropic-official", name: "Anthropic 官方", kind: "SOURCE" as const },
  { slug: "beginner", name: "入门", kind: "DIFFICULTY" as const },
];

async function main() {
  for (const [i, c] of CATEGORIES.entries()) {
    await db.category.upsert({ where: { slug: c.slug }, create: { ...c, sortOrder: i }, update: { ...c, sortOrder: i } });
  }
  for (const l of LICENSES) await db.license.upsert({ where: { spdxId: l.spdxId }, create: l, update: l });
  for (const t of TAGS) await db.tag.upsert({ where: { slug: t.slug }, create: t, update: t });

  // 官方卖家（平台自营）。邮箱为占位，上线前改成真实管理员账号。
  const admin = await db.user.upsert({
    where: { email: "admin@example.com" },
    create: { email: "admin@example.com", name: "Skill Market 官方", role: "ADMIN" },
    update: {},
  });
  const official = await db.seller.upsert({
    where: { slug: "official" },
    create: { userId: admin.id, slug: "official", displayName: "Skill Market 官方", isOfficial: true, status: "ACTIVE", commissionBps: 0 },
    update: {},
  });
  // 开发用买家：浏览器里设置 cookie dev_user_email=buyer@example.com 即可模拟登录
  await db.user.upsert({ where: { email: "buyer@example.com" }, create: { email: "buyer@example.com", name: "测试买家" }, update: {} });

  const cat = Object.fromEntries((await db.category.findMany()).map((c) => [c.slug, c.id]));
  const lic = Object.fromEntries((await db.license.findMany()).map((l) => [l.spdxId, l.id]));
  const tag = Object.fromEntries((await db.tag.findMany()).map((t) => [t.slug, t.id]));

  // 示例：官方付费 Skill（占位，等 Joe 提供真实 Skill 后替换）
  const paid = await db.skill.upsert({
    where: { slug: "xiaohongshu-copywriter" },
    create: {
      slug: "xiaohongshu-copywriter",
      title: "小红书爆款文案助手（示例）",
      summary: "按小红书风格生成标题、正文和标签，附带违禁词检查。",
      description: "## 能做什么\n- 生成 10 个候选标题\n- 正文分段 + emoji\n- 自动补充话题标签\n\n（示例数据，上线前替换）",
      source: "OFFICIAL",
      status: "PUBLISHED",
      priceCents: 2900,
      currency: "CNY",
      sellerId: official.id,
      categoryId: cat.marketing,
      licenseId: lic.PROPRIETARY,
      publishedAt: new Date(),
      tags: { create: [{ tagId: tag["claude-code"] }] },
      versions: { create: { version: "1.0.0", fileKey: "skills/xiaohongshu-copywriter/1.0.0.zip", isLatest: true } },
    },
    update: {},
  });

  // 示例：开源精选（免费，保留署名）
  // 注意：anthropics/skills 里 docx/pdf/pptx/xlsx 文档类 Skills 是 source-available 授权（非 Apache-2.0），不要收录。
  await db.skill.upsert({
    where: { slug: "anthropic-mcp-builder" },
    create: {
      slug: "anthropic-mcp-builder",
      title: "MCP Server 构建助手",
      summary: "指导 Agent 设计并实现高质量的 MCP Server，含工具设计规范和评测方法。",
      description: "来自 Anthropic 官方 skills 仓库的 mcp-builder Skill。",
      source: "OPEN_SOURCE",
      status: "PUBLISHED",
      priceCents: 0,
      sellerId: official.id,
      categoryId: cat.development,
      licenseId: lic["Apache-2.0"],
      publishedAt: new Date(),
      tags: { create: [{ tagId: tag["claude-code"] }, { tagId: tag["anthropic-official"] }] },
      versions: { create: { version: "upstream", fileKey: "skills/anthropic-mcp-builder/upstream.zip", isLatest: true } },
      attribution: {
        create: {
          upstreamRepo: "https://github.com/anthropics/skills",
          upstreamPath: "skills/mcp-builder",
          authors: ["Anthropic"],
          copyrightNotice: "Copyright Anthropic, PBC",
          licenseId: lic["Apache-2.0"],
        },
      },
    },
    update: {},
  });

  console.log(`Seeded: ${CATEGORIES.length} categories, ${LICENSES.length} licenses, sample skill ${paid.slug}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
