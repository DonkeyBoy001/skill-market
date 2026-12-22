/**
 * 中英文界面文字。客户端、服务端都可以引入（不依赖 next/headers）。
 * 服务端读取当前语言见 src/lib/i18n-server.ts。
 *
 * 语言选择顺序：网址上的 ?lang=en / ?lang=zh（会写入 cookie，方便把英文链接发给海外买家）
 * → cookie `lang` → 浏览器 Accept-Language → 默认中文。
 */
export const LOCALES = ["zh", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "zh";
export const LOCALE_COOKIE = "lang";
/** proxy 在同一请求里把 ?lang= 传给页面用的请求头 */
export const LOCALE_HEADER = "x-sm-lang";

export function isLocale(v: unknown): v is Locale {
  return typeof v === "string" && (LOCALES as readonly string[]).includes(v);
}

/** 从 Accept-Language 里挑：中文优先级更高就用中文，英文更高就用英文，都没有用默认 */
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  if (!header) return DEFAULT_LOCALE;
  const langs = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().toLowerCase().split(";");
      const q = Number(params.find((p) => p.trim().startsWith("q="))?.split("=")[1] ?? 1);
      return { tag, q: Number.isFinite(q) ? q : 0 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of langs) {
    if (tag.startsWith("zh")) return "zh";
    if (tag.startsWith("en")) return "en";
  }
  return DEFAULT_LOCALE;
}

const zh = {
  siteName: "Skill Market",
  siteTitle: "Skill Market · AI Agent 技能商店",
  siteDescription: "精选 AI Agent Skills：官方出品 + 优质开源，一键安装到 Claude Code 等工具。",
  demoBanner: "预览演示站：未配置收款密钥时为模拟支付，不会真实扣款；未登录时你会自动获得一个游客账号。",
  navAll: "全部分类",
  navOfficial: "官方出品",
  navOpenSource: "免费开源",
  searchPlaceholder: "搜索 Skills",
  login: "登录",
  myAccount: "我的账户",
  footer: "开源 Skills 版权归原作者所有，本站按其许可证免费展示并保留署名。",
  switchTo: "English",
  switchToLabel: "Switch to English",

  heroTitle: "AI Agent Skills",
  heroSubtitle: "按用途找到合适的技能包，装进 Claude Code 等 Agent 就能用。",
  browseByCategory: "按分类浏览",
  sectionOfficial: "官方出品",
  sectionPopular: "热门推荐",
  sectionPopularHint: "GitHub 上最受欢迎的免费开源 Skill",
  sectionLatest: "最新收录",
  sectionLatestHint: "每天自动从 GitHub 收集，只收允许再分发的开源协议",
  viewAll: "查看全部 →",
  empty: "暂无内容",
  countSuffix: (n: number) => `${n} 个`,

  allSkills: "全部 Skills",
  sourceAll: "全部",
  searchFor: (q: string) => `搜索“${q}”`,
  sortLatest: "最新",
  noSkills: "这里还没有 Skills",
  showMore: "显示更多",

  free: "免费",
  sourceOfficial: "官方",
  sourceOpenSource: "开源",
  sourceThirdParty: "第三方",
  attribution: "来源与署名",
  upstreamRepo: "上游仓库",
  author: "作者",
  copyright: "版权",
  stars: "Star",
  license: "许可证",
  commercialLicense: "商业授权",
  viewOnGithub: "在 GitHub 查看源文件",
  source: "来源",
  version: "版本",
  downloads: "下载",
  notFoundTitle: "未找到",

  claimFree: "免费获取",
  claimed: "已加入你的 Skills",
  buyNow: "立即购买",
  redirecting: "正在跳转…",
  payMethods: "支持银行卡 · 支付宝 · 微信支付",
  genericError: "出错了，请稍后再试",

  loginTitle: "登录 Skill Market",
  loginSubtitle: "登录后可购买、领取和下载 Skills。",
  register: "注册",
  withGithub: (action: string) => `使用 GitHub ${action}`,
  orEmail: "或使用邮箱",
  nicknameOptional: "昵称（可选）",
  email: "邮箱",
  password: "密码",
  passwordNew: "密码（至少 8 位）",
  pleaseWait: "请稍候…",
  registerAndLogin: "注册并登录",
  logout: "退出登录",

  mySkills: "我的 Skills",
  noSkillsYet: "还没有 Skill，去",
  browse: "逛逛",
  download: "下载",
  orders: "订单",
  noOrders: "暂无订单。",
  orderTitle: (no: string) => `订单 ${no}`,
  orderDetail: "订单详情",
  status: "状态：",
  total: "合计",
  paidHint1: "已发放下载权限，可在",
  paidHint2: "或 Skill 详情页下载。",
  confirmingPayment: "正在确认付款结果，请稍后刷新本页。",
  orderStatus: { PENDING: "待支付", PAID: "已支付", CANCELLED: "已取消", REFUNDED: "已退款" },

  pageNotFound: "页面不存在",
  pageNotFoundHint: "这个链接可能已失效，或 Skill 已下架。",
  backHome: "回到首页",
  browseAll: "浏览全部 Skills",

  heroTitleBig: "找到能直接用的 AI Agent Skills",
  heroLead: "精选官方 Skill 和优质开源 Skill，按用途分类。下载后放进 Claude Code 等 Agent，马上就能用。",
  heroSearchPlaceholder: "搜索技能，例如：小红书、SEO、PDF、代码审查",
  popularSearches: "热门：",
  statSkills: (n: number) => `${n} 个 Skills`,
  statCategories: "8 大分类",
  statDaily: "每天自动更新",
  guide: "使用指南",
  resultsCount: (n: number, more: boolean) => `找到 ${n}${more ? "+" : ""} 个`,
  sortBy: "排序：",
  sortDefault: "综合",
  sortRelevant: "相关度",
  approximateHint: "没有完全匹配的结果，下面是相近的 Skill：",
  sortPopular: "热度",
  noResultsTitle: (q: string) => `没有找到“${q}”相关的 Skill`,
  noResultsHint: "换个关键词试试，或者从分类开始逛：",
  install: "安装方法",
  installOpenSource: "在终端运行下面的命令，把这个 Skill 装进 Claude Code：",
  installPaid: "购买后下载 zip，解压到下面的文件夹，重启 Claude Code 即可使用：",
  installFree: "领取后下载 zip，解压到下面的文件夹，重启 Claude Code 即可使用：",
  copy: "复制",
  copied: "已复制",
  related: "同类推荐",
  footerAbout: "AI Agent Skills 商店。官方出品 + 精选开源，按用途分类。",
  footerBrowse: "浏览",
  footerHelp: "帮助",
  starsShort: (n: string) => `★ ${n}`,
  ratingShort: (avg: number, n: number) => `${avg.toFixed(1)} 分 · ${n} 条评价`,
  reviews: "买家评价",
  noReviews: "还没有评价。",
  writeReview: "写评价",
  yourRating: "你的评分",
  reviewPlaceholder: "说说效果怎么样（可选）",
  submitReview: "提交评价",
  reviewSaved: "感谢评价！",
  reviewNeedOwn: "购买或领取后可以评价。",
  screenshots: "效果截图",
  anonymous: "匿名用户",
  installHintAccount: "下载后解压到 ~/.claude/skills/，重启 Claude Code 即可使用。",
  viewDetails: "查看",
  rateIt: "评价",

  categoryDescription: {} as Record<string, string>, // 中文用数据库里的描述
  /** 英文界面下按 HTTP 状态码给出的提示；中文直接显示后端返回的文字 */
  apiErrors: {} as Record<number, string>,
};

export type Dict = typeof zh;

const en: Dict = {
  siteName: "Skill Market",
  siteTitle: "Skill Market · AI Agent Skills Store",
  siteDescription: "Curated AI agent skills: official releases plus the best open-source skills, ready to install in Claude Code and other agents.",
  demoBanner: "Preview site: payments are simulated until payment keys are configured, so nothing is charged. You get a guest account automatically.",
  navAll: "Categories",
  navOfficial: "Official",
  navOpenSource: "Free & open source",
  searchPlaceholder: "Search skills",
  login: "Log in",
  myAccount: "My account",
  footer: "Open-source skills remain the property of their authors and are shown free of charge under their licenses, with attribution.",
  switchTo: "中文",
  switchToLabel: "切换到中文",

  heroTitle: "AI Agent Skills",
  heroSubtitle: "Find the right skill for the job and drop it into Claude Code or any other agent.",
  browseByCategory: "Browse by category",
  sectionOfficial: "Official",
  sectionPopular: "Popular",
  sectionPopularHint: "The most-starred free open-source skills on GitHub",
  sectionLatest: "Just added",
  sectionLatestHint: "Collected from GitHub daily, only under licenses that allow redistribution",
  viewAll: "View all →",
  empty: "Nothing here yet",
  countSuffix: (n: number) => `${n} ${n === 1 ? "skill" : "skills"}`,

  allSkills: "All skills",
  sourceAll: "All",
  searchFor: (q: string) => `Results for “${q}”`,
  sortLatest: "Newest",
  noSkills: "No skills here yet",
  showMore: "Show more",

  free: "Free",
  sourceOfficial: "Official",
  sourceOpenSource: "Open source",
  sourceThirdParty: "Third party",
  attribution: "Source & attribution",
  upstreamRepo: "Repository",
  author: "Author",
  copyright: "Copyright",
  stars: "Stars",
  license: "License",
  commercialLicense: "Commercial",
  viewOnGithub: "View source on GitHub",
  source: "Source",
  version: "Version",
  downloads: "Downloads",
  notFoundTitle: "Not found",

  claimFree: "Get it free",
  claimed: "Added to your skills",
  buyNow: "Buy now",
  redirecting: "Redirecting…",
  payMethods: "Card · Alipay · WeChat Pay",
  genericError: "Something went wrong. Please try again.",

  loginTitle: "Log in to Skill Market",
  loginSubtitle: "Log in to buy, claim and download skills.",
  register: "Sign up",
  withGithub: (action: string) => `${action} with GitHub`,
  orEmail: "or use email",
  nicknameOptional: "Name (optional)",
  email: "Email",
  password: "Password",
  passwordNew: "Password (8+ characters)",
  pleaseWait: "Please wait…",
  registerAndLogin: "Sign up",
  logout: "Log out",

  mySkills: "My skills",
  noSkillsYet: "No skills yet.",
  browse: "Browse",
  download: "Download",
  orders: "Orders",
  noOrders: "No orders yet.",
  orderTitle: (no: string) => `Order ${no}`,
  orderDetail: "Order",
  status: "Status: ",
  total: "Total",
  paidHint1: "Your download is ready in",
  paidHint2: "or on the skill page.",
  confirmingPayment: "Confirming your payment. Please refresh in a moment.",
  orderStatus: { PENDING: "Awaiting payment", PAID: "Paid", CANCELLED: "Cancelled", REFUNDED: "Refunded" },

  pageNotFound: "Page not found",
  pageNotFoundHint: "This link may be out of date, or the skill has been removed.",
  backHome: "Back to home",
  browseAll: "Browse all skills",

  heroTitleBig: "Ready-to-use skills for your AI agent",
  heroLead: "Official and hand-picked open-source skills, sorted by what they do. Download one, drop it into Claude Code or another agent, and it just works.",
  heroSearchPlaceholder: "Search skills, e.g. SEO, PDF, code review",
  popularSearches: "Popular:",
  statSkills: (n: number) => `${n} skills`,
  statCategories: "8 categories",
  statDaily: "Updated daily",
  guide: "Guide",
  resultsCount: (n: number, more: boolean) => `${n}${more ? "+" : ""} found`,
  sortBy: "Sort:",
  sortDefault: "Featured",
  sortRelevant: "Best match",
  approximateHint: "No exact matches. Here are some close ones:",
  sortPopular: "Popular",
  noResultsTitle: (q: string) => `No skills found for “${q}”`,
  noResultsHint: "Try another keyword, or start from a category:",
  install: "How to install",
  installOpenSource: "Run this in your terminal to add the skill to Claude Code:",
  installPaid: "After buying, download the zip and unzip it into this folder, then restart Claude Code:",
  installFree: "After claiming, download the zip and unzip it into this folder, then restart Claude Code:",
  copy: "Copy",
  copied: "Copied",
  related: "More like this",
  footerAbout: "The AI agent skills store. Official releases plus hand-picked open source, sorted by use.",
  footerBrowse: "Browse",
  footerHelp: "Help",
  starsShort: (n: string) => `★ ${n}`,
  ratingShort: (avg: number, n: number) => `${avg.toFixed(1)} · ${n} ${n === 1 ? "review" : "reviews"}`,
  reviews: "Reviews",
  noReviews: "No reviews yet.",
  writeReview: "Write a review",
  yourRating: "Your rating",
  reviewPlaceholder: "How did it work for you? (optional)",
  submitReview: "Submit review",
  reviewSaved: "Thanks for your review!",
  reviewNeedOwn: "Buy or claim this skill to leave a review.",
  screenshots: "Screenshots",
  anonymous: "Anonymous",
  installHintAccount: "Unzip into ~/.claude/skills/ and restart Claude Code to use it.",
  viewDetails: "View",
  rateIt: "Review",

  categoryDescription: {
    development: "Coding, debugging, testing, deployment",
    documents: "Word, PDF, spreadsheets, slides",
    writing: "Articles, copy, translation, editing",
    marketing: "SEO, social media, advertising",
    design: "Images, UI, brand assets",
    ecommerce: "Listings, customer service, sales scripts",
    data: "Analysis, research, reports",
    productivity: "Calendar, notes, personal workflows",
  },
  apiErrors: {
    400: "Please check what you entered and try again.",
    401: "Incorrect email or password.",
    403: "Please buy this skill first.",
    404: "Not found.",
    409: "This email is already registered. Please log in instead.",
    429: "Too many attempts. Please try again in 15 minutes.",
    503: "This payment method isn't available yet.",
  },
};

export const DICTS: Record<Locale, Dict> = { zh, en };

export function dict(locale: Locale): Dict {
  return DICTS[locale];
}

/** 分类名和描述：英文界面用英文名，英文描述没有时退回数据库里的中文描述 */
export function categoryName(c: { nameZh: string; nameEn: string }, locale: Locale): string {
  return locale === "en" ? c.nameEn : c.nameZh;
}
export function categoryDescription(c: { slug: string; description: string | null }, locale: Locale): string | null {
  return (locale === "en" && DICTS.en.categoryDescription[c.slug]) || c.description;
}

/** 前端显示接口报错：中文直接用后端文字，英文按状态码给英文提示 */
export function apiErrorMessage(locale: Locale, status: number, serverMsg?: string): string {
  if (locale === "zh") return serverMsg || zh.genericError;
  return en.apiErrors[status] ?? en.genericError;
}

type LocalizableSkill = {
  title: string;
  summary: string;
  description?: string;
  titleEn?: string | null;
  summaryEn?: string | null;
  descriptionEn?: string | null;
  titleZh?: string | null;
  summaryZh?: string | null;
};

/** Skill 的标题 / 介绍：英文界面优先用英文版，中文界面优先用中文版（如自动翻译的），没有就用原文 */
export function skillText<S extends LocalizableSkill>(s: S, locale: Locale) {
  const en = locale === "en";
  return {
    title: (en ? s.titleEn : s.titleZh) || s.title,
    summary: (en ? s.summaryEn : s.summaryZh) || s.summary,
    description: (en && s.descriptionEn) || s.description || "",
  };
}
