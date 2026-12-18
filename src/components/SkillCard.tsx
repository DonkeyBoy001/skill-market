import type { Category, Currency, License, SkillSource } from "@prisma/client";
import { Icon } from "@/components/Icons";
import { IntentLink } from "@/components/IntentLink";
import { imageUrl } from "@/lib/images";
import { categoryName, skillText, type Dict, type Locale } from "@/lib/i18n";
import { formatPrice, skillPrice } from "@/lib/money";

type Props = {
  skill: {
    slug: string;
    title: string;
    summary: string;
    titleEn?: string | null;
    summaryEn?: string | null;
    priceUsdCents?: number | null;
    source: SkillSource;
    priceCents: number;
    currency: Currency;
    category: Category;
    license: License;
    seller: { displayName: string };
    attribution?: { stars: number; upstreamRepo: string } | null;
    images?: { id: string }[];
    titleZh?: string | null;
    summaryZh?: string | null;
    ratingAvg?: number | null;
    ratingCount?: number;
  };
  showCategory?: boolean;
  locale: Locale;
  t: Dict;
};

export function sourceLabel(source: SkillSource, t: Dict): string {
  return { OFFICIAL: t.sourceOfficial, OPEN_SOURCE: t.sourceOpenSource, THIRD_PARTY: t.sourceThirdParty }[source];
}

/** 1234 → 1.2k */
export function compactNumber(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}k` : String(n);
}

export function SourceBadge({ source, t }: { source: SkillSource; t: Dict }) {
  const official = source === "OFFICIAL";
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
        official ? "bg-zinc-900 text-white dark:bg-white dark:text-zinc-900" : "border border-zinc-200 text-zinc-500 dark:border-zinc-700"
      }`}
    >
      {sourceLabel(source, t)}
    </span>
  );
}

export function SkillCard({ skill, showCategory = true, locale, t }: Props) {
  const free = skill.priceCents === 0;
  const text = skillText(skill, locale);
  const price = skillPrice(skill, locale);
  const author = skill.attribution?.upstreamRepo.replace("https://github.com/", "").split("/")[0] ?? skill.seller.displayName;
  return (
    <IntentLink
      href={`/skills/${skill.slug}`}
      className="group flex flex-col gap-3 overflow-hidden rounded-xl border border-zinc-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-400"
    >
      {skill.images?.[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl(skill.images[0].id)}
          alt=""
          loading="lazy"
          className="-mx-5 -mt-5 mb-1 aspect-[1200/630] w-[calc(100%+2.5rem)] max-w-none border-b border-zinc-100 object-cover dark:border-zinc-900"
        />
      )}
      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400">
        {showCategory ? (
          <span className="flex items-center gap-1.5">
            <Icon name={skill.category.slug} fallback={skill.category.icon} className="h-3.5 w-3.5" />
            {categoryName(skill.category, locale)}
          </span>
        ) : (
          <span />
        )}
        <SourceBadge source={skill.source} t={t} />
      </div>
      <div className="flex flex-col gap-1.5">
        <h3 className="font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{text.title}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-zinc-500">{text.summary}</p>
      </div>
      <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3 text-sm dark:border-zinc-900">
        <span className={free ? "text-zinc-500" : "font-semibold"}>{formatPrice(price.cents, price.currency, locale)}</span>
        <span className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
          <span className="truncate">{author}</span>
          {(skill.ratingCount ?? 0) > 0 && skill.ratingAvg ? (
            <span className="shrink-0 tabular-nums text-zinc-600 dark:text-zinc-300">★ {skill.ratingAvg.toFixed(1)} ({skill.ratingCount})</span>
          ) : (
            skill.attribution && skill.attribution.stars > 0 && <span className="shrink-0 tabular-nums">{t.starsShort(compactNumber(skill.attribution.stars))}</span>
          )}
        </span>
      </div>
    </IntentLink>
  );
}
