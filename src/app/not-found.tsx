import Link from "next/link";
import { getDict } from "@/lib/i18n-server";

export default async function NotFound() {
  const { t } = await getDict();
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <div className="text-5xl font-bold tracking-tight text-zinc-200 dark:text-zinc-800">404</div>
      <h1 className="text-xl font-bold">{t.pageNotFound}</h1>
      <p className="text-sm text-zinc-500">{t.pageNotFoundHint}</p>
      <div className="mt-2 flex gap-3">
        <Link href="/" className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900">
          {t.backHome}
        </Link>
        <Link href="/skills" className="rounded-lg border border-zinc-200 px-4 py-2 text-sm hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400">
          {t.browseAll}
        </Link>
      </div>
    </div>
  );
}
