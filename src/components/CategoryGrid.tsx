import Link from "next/link";
import type { listCategories } from "@/lib/catalog";
import { categoryDescription, categoryName, type Dict, type Locale } from "@/lib/i18n";

export function CategoryGrid({ categories, locale, t }: { categories: Awaited<ReturnType<typeof listCategories>>; locale: Locale; t: Dict }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/skills?category=${c.slug}`}
          className="flex flex-col gap-1 rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
        >
          <div className="text-2xl">{c.icon}</div>
          <div className="mt-1 font-medium">{categoryName(c, locale)}</div>
          <div className="text-xs leading-relaxed text-zinc-500">{categoryDescription(c, locale)}</div>
          <div className="mt-auto pt-2 text-xs text-zinc-400">{t.countSuffix(c._count.skills)}</div>
        </Link>
      ))}
    </div>
  );
}
