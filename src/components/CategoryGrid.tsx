import Link from "next/link";
import { Icon } from "@/components/Icons";
import type { listCategories } from "@/lib/catalog";
import { categoryDescription, categoryName, type Dict, type Locale } from "@/lib/i18n";

export function CategoryGrid({ categories, locale, t }: { categories: Awaited<ReturnType<typeof listCategories>>; locale: Locale; t: Dict }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/skills?category=${c.slug}`}
          className="group flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 transition hover:-translate-y-0.5 hover:border-zinc-900 hover:shadow-sm dark:border-zinc-800 dark:hover:border-zinc-400"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 text-zinc-700 transition group-hover:bg-zinc-900 group-hover:text-white dark:bg-zinc-900 dark:text-zinc-300 dark:group-hover:bg-white dark:group-hover:text-zinc-900">
              <Icon name={c.slug} fallback={c.icon} />
            </span>
            <span className="text-xs tabular-nums text-zinc-400">{c._count.skills}</span>
          </div>
          <div>
            <div className="font-medium">{categoryName(c, locale)}</div>
            <div className="mt-0.5 text-xs leading-relaxed text-zinc-500">{categoryDescription(c, locale)}</div>
          </div>
        </Link>
      ))}
    </div>
  );
}
