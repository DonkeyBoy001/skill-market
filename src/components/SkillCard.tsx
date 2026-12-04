import Link from "next/link";
import type { Category, Currency, License, SkillSource } from "@prisma/client";
import { formatPrice } from "@/lib/money";

type Props = {
  skill: {
    slug: string;
    title: string;
    summary: string;
    source: SkillSource;
    priceCents: number;
    currency: Currency;
    category: Category;
    license: License;
    seller: { displayName: string };
  };
  showCategory?: boolean;
};

export const SOURCE_LABEL: Record<SkillSource, string> = {
  OFFICIAL: "官方",
  OPEN_SOURCE: "开源",
  THIRD_PARTY: "第三方",
};

export function SkillCard({ skill, showCategory = true }: Props) {
  const free = skill.priceCents === 0;
  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="group flex flex-col gap-2 rounded-xl border border-zinc-200 p-5 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
    >
      {showCategory && (
        <div className="text-xs text-zinc-400">
          {skill.category.icon} {skill.category.nameZh}
        </div>
      )}
      <h3 className="font-medium leading-snug">{skill.title}</h3>
      <p className="line-clamp-2 text-sm leading-relaxed text-zinc-500">{skill.summary}</p>
      <div className="mt-auto flex items-center justify-between pt-3 text-sm">
        <span className={free ? "text-emerald-600 dark:text-emerald-400" : "font-semibold"}>{formatPrice(skill.priceCents, skill.currency)}</span>
        <span className="text-xs text-zinc-400">
          {SOURCE_LABEL[skill.source]} · {skill.source === "OPEN_SOURCE" ? skill.license.spdxId : skill.seller.displayName}
        </span>
      </div>
    </Link>
  );
}
