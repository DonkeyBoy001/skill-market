import Link from "next/link";
import type { Category, Currency, License, SkillSource } from "@prisma/client";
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
  };
  showCategory?: boolean;
  locale: Locale;
  t: Dict;
};

export function sourceLabel(source: SkillSource, t: Dict): string {
  return { OFFICIAL: t.sourceOfficial, OPEN_SOURCE: t.sourceOpenSource, THIRD_PARTY: t.sourceThirdParty }[source];
}

export function SkillCard({ skill, showCategory = true, locale, t }: Props) {
  const free = skill.priceCents === 0;
  const text = skillText(skill, locale);
  const price = skillPrice(skill, locale);
  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="group flex flex-col gap-2 rounded-xl border border-zinc-200 p-5 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
    >
      {showCategory && (
        <div className="text-xs text-zinc-400">
          {skill.category.icon} {categoryName(skill.category, locale)}
        </div>
      )}
      <h3 className="font-medium leading-snug">{text.title}</h3>
      <p className="line-clamp-2 text-sm leading-relaxed text-zinc-500">{text.summary}</p>
      <div className="mt-auto flex items-center justify-between pt-3 text-sm">
        <span className={free ? "text-emerald-600 dark:text-emerald-400" : "font-semibold"}>{formatPrice(price.cents, price.currency, locale)}</span>
        <span className="text-xs text-zinc-400">
          {sourceLabel(skill.source, t)} · {skill.source === "OPEN_SOURCE" ? skill.license.spdxId : skill.seller.displayName}
        </span>
      </div>
    </Link>
  );
}
