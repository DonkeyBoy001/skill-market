import Link from "next/link";
import type { listCategories } from "@/lib/catalog";

export function CategoryGrid({ categories }: { categories: Awaited<ReturnType<typeof listCategories>> }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/skills?category=${c.slug}`}
          className="flex flex-col gap-1 rounded-xl border border-zinc-200 p-4 transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
        >
          <div className="text-2xl">{c.icon}</div>
          <div className="mt-1 font-medium">{c.nameZh}</div>
          <div className="text-xs leading-relaxed text-zinc-500">{c.description}</div>
          <div className="mt-auto pt-2 text-xs text-zinc-400">{c._count.skills} 个</div>
        </Link>
      ))}
    </div>
  );
}
