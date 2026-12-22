import { Prisma, type SkillSource } from "@prisma/client";
import { db } from "./db";
import { normalizeQuery, parseQuery, splitPhrases, termPattern, withSpellingFixes, type SearchTerm } from "./search-query";

export type SkillSort = "latest" | "popular";
type Filter = { category?: string; source?: SkillSource; sort?: SkillSort; take: number };

/**
 * 热度：本站下载量 + 上游仓库 star（都取对数）。star 是整个仓库的，不是单个 Skill 的，
 * 所以下载量权重更高；自营 Skill 没有 star，靠下载量也能排上来。
 */
const POPULARITY = Prisma.sql`(ln(1 + COALESCE(a."stars", 0)) + 2 * ln(1 + s."downloadCount"))`;
const NEWEST = Prisma.sql`s."publishedAt" DESC NULLS LAST, s."createdAt" DESC, s."id"`;

// 参与匹配的文字。标题里带上 slug，搜英文原名也能找到
const TITLE = Prisma.sql`concat_ws(' ', s."title", s."titleEn", s."titleZh", replace(s."slug", '-', ' '))`;
const SUMMARY = Prisma.sql`concat_ws(' ', s."summary", s."summaryEn", s."summaryZh")`;
const LABELS = Prisma.sql`concat_ws(' ', c."nameZh", c."nameEn", (
  SELECT string_agg(t."name", ' ') FROM "SkillTag" st JOIN "Tag" t ON t."id" = st."tagId" WHERE st."skillId" = s."id"))`;

function baseFilter({ category, source }: Filter): Prisma.Sql {
  return Prisma.sql`s."status" = 'PUBLISHED'
    ${category ? Prisma.sql`AND c."slug" = ${category}` : Prisma.empty}
    ${source ? Prisma.sql`AND s."source" = ${source}::"SkillSource"` : Prisma.empty}`;
}

/** 一个词在一条 Skill 上的得分，0 = 没匹配。标题 > 简介 > 分类和标签 > 详情；同义词打折且不查详情 */
function termScore(term: SearchTerm, typo: boolean): Prisma.Sql {
  const own = termPattern(term.text);
  const parts = [
    Prisma.sql`CASE WHEN d.title ~* ${own} THEN 10 WHEN d.summary ~* ${own} THEN 5 WHEN d.labels ~* ${own} THEN 3 WHEN d.body ~* ${own} THEN 1 ELSE 0 END`,
  ];
  if (term.synonyms.length) {
    const syn = term.synonyms.map(termPattern).join("|");
    parts.push(Prisma.sql`CASE WHEN d.title ~* ${syn} THEN 8 WHEN d.summary ~* ${syn} THEN 4 WHEN d.labels ~* ${syn} THEN 2 ELSE 0 END`);
  }
  // 拼写容错只对 4 个字母以上的英文词有意义
  if (typo && /^[a-z]{4,}$/.test(term.text)) {
    parts.push(Prisma.sql`CASE WHEN word_similarity(${term.text}, d.title) >= 0.45 THEN 6 * word_similarity(${term.text}, d.title)
      WHEN word_similarity(${term.text}, d.summary) >= 0.45 THEN 3 * word_similarity(${term.text}, d.summary) ELSE 0 END`);
  }
  return Prisma.sql`GREATEST(${Prisma.join(parts)})::float8`;
}

async function run(q: string, terms: SearchTerm[], f: Filter, loose: boolean): Promise<string[]> {
  const scores = terms.map((t) => termScore(t, loose));
  const hit = Prisma.join(terms.map((_, i) => Prisma.sql`m.scores[${i + 1}::int] > 0`), loose ? " OR " : " AND ");
  const total = Prisma.sql`(SELECT sum(x) + 10 * count(*) FILTER (WHERE x > 0) FROM unnest(m.scores) x)`;
  // 标题完整包含整句时排最前
  const phrase = Prisma.sql`CASE WHEN strpos(lower(m.title), ${q}) > 0 THEN 10 ELSE 0 END`;
  const order =
    f.sort === "latest"
      ? NEWEST
      : f.sort === "popular"
        ? Prisma.sql`m.popularity DESC, ${NEWEST}`
        : Prisma.sql`${total} + ${phrase} DESC, m.popularity DESC, ${NEWEST}`;
  const rows = await db.$queryRaw<{ id: string }[]>`
    WITH d AS (
      SELECT s."id", ${TITLE} AS title, ${SUMMARY} AS summary, ${LABELS} AS labels, concat_ws(' ', s."description", s."descriptionEn") AS body,
        ${POPULARITY} AS popularity
      FROM "Skill" s JOIN "Category" c ON c."id" = s."categoryId" LEFT JOIN "Attribution" a ON a."skillId" = s."id"
      WHERE ${baseFilter(f)}
    ), m AS MATERIALIZED (
      SELECT d."id", d.title, d.popularity, ARRAY[${Prisma.join(scores)}] AS scores FROM d
    )
    SELECT s."id" FROM m JOIN "Skill" s ON s."id" = m."id"
    WHERE ${hit} ORDER BY ${order} LIMIT ${f.take}`;
  return rows.map((r) => r.id);
}

/**
 * 搜索，返回排好序的 Skill id。先要求每个词都匹配；一个都没有时放宽：
 * 把词组拆开、匹配任意一个词即可，并允许英文拼错（approximate = true，页面会提示是相近结果）。
 */
export async function searchSkillIds(q: string, f: Filter): Promise<{ ids: string[]; approximate: boolean }> {
  const terms = parseQuery(q);
  const phrase = normalizeQuery(q);
  const ids = await run(phrase, terms, f, false);
  if (ids.length) return { ids, approximate: false };
  return { ids: await run(phrase, withSpellingFixes(splitPhrases(terms)), f, true), approximate: true };
}

/**
 * 不搜索时按热度排序的 Skill id。star 是整个仓库的，大合集里每个 Skill 分数都一样，
 * 所以同一仓库从第 2 个起每个依次减 1 分（约等于 star 少到 1/e），避免一个仓库刷屏。
 */
export async function popularSkillIds(f: Filter): Promise<string[]> {
  const rows = await db.$queryRaw<{ id: string }[]>`
    WITH p AS (
      SELECT s."id", ${POPULARITY} AS popularity,
        row_number() OVER (PARTITION BY COALESCE(a."upstreamRepo", s."id") ORDER BY ${POPULARITY} DESC, ${NEWEST}) AS nth
      FROM "Skill" s JOIN "Category" c ON c."id" = s."categoryId" LEFT JOIN "Attribution" a ON a."skillId" = s."id"
      WHERE ${baseFilter(f)}
    )
    SELECT s."id" FROM p JOIN "Skill" s ON s."id" = p."id"
    ORDER BY p.popularity - (p.nth - 1) DESC, ${NEWEST} LIMIT ${f.take}`;
  return rows.map((r) => r.id);
}
