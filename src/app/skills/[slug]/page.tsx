import Link from "next/link";
import { notFound } from "next/navigation";
import { BuyButton } from "@/components/BuyButton";
import { CopyCommand } from "@/components/CopyButton";
import { Icon } from "@/components/Icons";
import { Markdown } from "@/components/Markdown";
import { compactNumber, SkillCard, SourceBadge, sourceLabel } from "@/components/SkillCard";
import { ReviewForm } from "@/components/ReviewForm";
import { getViewer } from "@/lib/auth";
import { getSkill, listRelated } from "@/lib/catalog";
import { db } from "@/lib/db";
import { imageUrl } from "@/lib/images";
import { listReviews } from "@/lib/reviews";
import { categoryName, skillText } from "@/lib/i18n";
import { getDict } from "@/lib/i18n-server";
import { formatPrice, skillPrice } from "@/lib/money";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const [skill, { locale, t }] = await Promise.all([getSkill((await params).slug), getDict()]);
  if (!skill) return { title: t.notFoundTitle, robots: { index: false } };
  const text = skillText(skill, locale);
  const description = text.summary.slice(0, 160);
  const url = `/skills/${encodeURIComponent(skill.slug)}`;
  const coverImg = skill.images.find((i) => i.kind === "COVER");
  const images = coverImg ? [{ url: imageUrl(coverImg.id), width: coverImg.width ?? undefined, height: coverImg.height ?? undefined }] : undefined;
  return {
    title: text.title,
    description,
    keywords: [categoryName(skill.category, locale), ...skill.tags.map((x) => x.tag.name)],
    alternates: { canonical: url },
    openGraph: { type: "article", title: text.title, description, url, images },
    twitter: { card: images ? "summary_large_image" : "summary", title: text.title, description, images },
  };
}

export default async function SkillPage({ params }: { params: Promise<{ slug: string }> }) {
  // 互不依赖的查询并行发出，减少到数据库的来回次数
  const [skill, { locale, t }, viewer] = await Promise.all([getSkill((await params).slug), getDict(), getViewer()]);
  if (!skill) notFound();
  const attr = skill.attribution;
  const text = skillText(skill, locale);
  const price = skillPrice(skill, locale);
  const [related, reviews, owned] = await Promise.all([
    listRelated(skill.categoryId, skill.id),
    listReviews(skill.id),
    viewer ? db.entitlement.findUnique({ where: { userId_skillId: { userId: viewer.id, skillId: skill.id } } }) : null,
  ]);
  const myReview = viewer ? reviews.find((r) => r.userId === viewer.id) : undefined;
  const cover = skill.images.find((i) => i.kind === "COVER");
  const shots = skill.images.filter((i) => i.kind === "SCREENSHOT");
  const repoPath = attr?.upstreamRepo.replace("https://github.com/", "");
  const latest = skill.versions[0];
  // 开源 Skill：用 degit 只拉取 Skill 所在的子目录，放进 Claude Code 的个人 Skills 文件夹。
  // 本站已存了整理好的 zip（如精选 Skill）时，让用户下载 zip，不走 degit
  const installCmd = attr && repoPath && !latest?.fileSize ? `npx degit ${repoPath}/${attr.upstreamPath ?? ""} ~/.claude/skills/${skill.slug}`.replace("/ ~", " ~") : null;

  return (
    <div className="flex flex-col gap-6">
      <nav className="text-sm text-zinc-400">
        <Link href="/skills" className="hover:text-zinc-900 dark:hover:text-white">{t.navAll}</Link>
        <span className="mx-2">/</span>
        <Link href={`/skills?category=${skill.category.slug}`} className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-white">
          <Icon name={skill.category.slug} fallback={skill.category.icon} className="h-3.5 w-3.5" />
          {categoryName(skill.category, locale)}
        </Link>
      </nav>

      <div className="grid gap-10 md:grid-cols-[1fr_280px]">
        <article className="flex min-w-0 flex-col gap-6">
          <header className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <SourceBadge source={skill.source} t={t} />
              {attr && attr.stars > 0 && <span className="tabular-nums">{t.starsShort(compactNumber(attr.stars))} GitHub</span>}
              {skill.ratingCount > 0 && skill.ratingAvg && (
                <a href="#reviews" className="tabular-nums text-zinc-600 hover:underline dark:text-zinc-300">★ {t.ratingShort(skill.ratingAvg, skill.ratingCount)}</a>
              )}
            </div>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{text.title}</h1>
            <p className="text-lg text-zinc-500">{text.summary}</p>
            {skill.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {skill.tags.map((t) => (
                  <span key={t.tagId} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                    {t.tag.name}
                  </span>
                ))}
              </div>
            )}
          </header>

          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={imageUrl(cover.id)} alt={text.title} className="aspect-[1200/630] w-full rounded-xl border border-zinc-200 object-cover dark:border-zinc-800" />
          )}

          <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
            <h2 className="font-semibold">{t.install}</h2>
            <p className="text-sm text-zinc-500">
              {installCmd ? t.installOpenSource : skill.priceCents > 0 ? t.installPaid : t.installFree}
            </p>
            <CopyCommand command={installCmd ?? `~/.claude/skills/${skill.slug}/`} copyLabel={t.copy} copiedLabel={t.copied} />
            <Link href="/guide" className="text-sm text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-white">
              {t.guide} →
            </Link>
          </section>

          <Markdown>{text.description}</Markdown>

          {shots.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">{t.screenshots}</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {shots.map((s) => (
                  <a key={s.id} href={imageUrl(s.id)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-zinc-200 hover:border-zinc-900 dark:border-zinc-800">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={imageUrl(s.id)} alt="" loading="lazy" className="aspect-video w-full object-cover" />
                  </a>
                ))}
              </div>
            </section>
          )}

          <section id="reviews" className="flex scroll-mt-24 flex-col gap-4">
            <div className="flex items-baseline gap-3">
              <h2 className="text-lg font-semibold">{t.reviews}</h2>
              {skill.ratingCount > 0 && skill.ratingAvg && (
                <span className="text-sm text-zinc-500">★ {t.ratingShort(skill.ratingAvg, skill.ratingCount)}</span>
              )}
            </div>
            {owned ? (
              <ReviewForm slug={skill.slug} locale={locale} initial={myReview && { rating: myReview.rating, content: myReview.content }} />
            ) : (
              <p className="text-sm text-zinc-400">{t.reviewNeedOwn}</p>
            )}
            {reviews.length === 0 ? (
              <p className="text-sm text-zinc-500">{t.noReviews}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-zinc-100 dark:divide-zinc-900">
                {reviews.map((r) => (
                  <li key={r.id} className="flex flex-col gap-1 py-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="tracking-tight">{"★".repeat(r.rating)}<span className="text-zinc-300 dark:text-zinc-700">{"★".repeat(5 - r.rating)}</span></span>
                      <span className="text-zinc-500">{r.author ?? t.anonymous}</span>
                      <span className="text-xs text-zinc-400">{new Date(r.createdAt).toLocaleDateString(locale === "en" ? "en-US" : "zh-CN")}</span>
                    </div>
                    {r.content && <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">{r.content}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {attr && (
            <section className="rounded-xl bg-zinc-50 p-5 text-sm dark:bg-zinc-900">
              <h2 className="mb-3 font-semibold">{t.attribution}</h2>
              <dl className="grid grid-cols-[6rem_1fr] gap-y-1.5 text-zinc-600 dark:text-zinc-400">
                <dt className="text-zinc-400">{t.upstreamRepo}</dt>
                <dd className="break-all">
                  <a className="underline underline-offset-2" href={attr.upstreamRepo} target="_blank" rel="noreferrer">
                    {attr.upstreamRepo.replace("https://github.com/", "")}
                  </a>
                  {attr.upstreamPath && ` / ${attr.upstreamPath}`}
                </dd>
                {attr.authors.length > 0 && (
                  <>
                    <dt className="text-zinc-400">{t.author}</dt>
                    <dd>{attr.authors.join("、")}</dd>
                  </>
                )}
                {attr.copyrightNotice && (
                  <>
                    <dt className="text-zinc-400">{t.copyright}</dt>
                    <dd>{attr.copyrightNotice}</dd>
                  </>
                )}
                {attr.stars > 0 && (
                  <>
                    <dt className="text-zinc-400">{t.stars}</dt>
                    <dd>{attr.stars.toLocaleString()}</dd>
                  </>
                )}
                <dt className="text-zinc-400">{t.license}</dt>
                <dd>
                  {attr.license.url ? (
                    <a className="underline underline-offset-2" href={attr.license.url} target="_blank" rel="noreferrer">
                      {attr.license.name}
                    </a>
                  ) : (
                    attr.license.name
                  )}
                </dd>
              </dl>
            </section>
          )}
        </article>

        <aside className="flex h-fit flex-col gap-4 rounded-xl border border-zinc-200 p-5 md:sticky md:top-20 dark:border-zinc-800">
          <div className="text-2xl font-bold">
            {formatPrice(price.cents, price.currency, locale)}
          </div>
          {owned ? (
            <a
              href={`/api/download/${skill.slug}`}
              className="rounded-lg bg-zinc-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900"
            >
              {t.download}
            </a>
          ) : (
            <BuyButton skillId={skill.id} slug={skill.slug} free={skill.priceCents === 0} locale={locale} />
          )}
          {attr && (
            <a
              href={`${attr.upstreamRepo}${attr.upstreamPath ? `/tree/${attr.upstreamCommit ?? "HEAD"}/${attr.upstreamPath}` : ""}`}
              target="_blank"
              rel="noreferrer"
              className="text-center text-sm text-zinc-500 underline underline-offset-2 hover:text-zinc-900 dark:hover:text-white"
            >
              {t.viewOnGithub}
            </a>
          )}
          <dl className="grid grid-cols-2 gap-y-2 border-t border-zinc-100 pt-4 text-sm dark:border-zinc-900">
            <dt className="text-zinc-400">{t.source}</dt>
            <dd>{sourceLabel(skill.source, t)}</dd>
            <dt className="text-zinc-400">{t.author}</dt>
            <dd className="break-all">{attr?.authors.length ? attr.authors.join("、") : skill.seller.displayName}</dd>
            <dt className="text-zinc-400">{t.version}</dt>
            <dd>{latest?.version ?? "-"}</dd>
            <dt className="text-zinc-400">{t.license}</dt>
            <dd>{skill.license.spdxId === "PROPRIETARY" ? t.commercialLicense : skill.license.spdxId}</dd>
            <dt className="text-zinc-400">{t.downloads}</dt>
            <dd>{skill.downloadCount}</dd>
          </dl>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-6 border-t border-zinc-100 pt-8 dark:border-zinc-900">
          <h2 className="mb-4 text-lg font-semibold">{t.related}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((s) => (
              <SkillCard key={s.id} skill={s} showCategory={false} locale={locale} t={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
