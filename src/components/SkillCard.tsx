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
};

export const SOURCE_LABEL: Record<SkillSource, string> = {
  OFFICIAL: "官方",
  OPEN_SOURCE: "开源",
  THIRD_PARTY: "第三方",
};

export function SkillCard({ skill }: Props) {
  return (
    <Link
      href={`/skills/${skill.slug}`}
      className="flex flex-col gap-2 rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600"
    >
      <div className="flex items-center gap-2 text-xs text-zinc-500">
        <span className="rounded bg-zinc-100 px-1.5 py-0.5 dark:bg-zinc-800">{SOURCE_LABEL[skill.source]}</span>
        <span>{skill.category.nameZh}</span>
      </div>
      <h3 className="font-medium">{skill.title}</h3>
      <p className="line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">{skill.summary}</p>
      <div className="mt-auto flex items-center justify-between pt-2 text-sm">
        <span className="font-semibold">{formatPrice(skill.priceCents, skill.currency)}</span>
        <span className="text-xs text-zinc-500">{skill.source === "OPEN_SOURCE" ? skill.license.spdxId : skill.seller.displayName}</span>
      </div>
    </Link>
  );
}
