/** 切换分类、搜索、点「全部」时立刻显示的骨架屏，避免点击后页面没反应 */
export default function Loading() {
  return (
    <div className="flex animate-pulse flex-col gap-6 md:flex-row md:gap-10" aria-busy="true" aria-live="polite">
      <div className="flex gap-1.5 md:w-52 md:flex-col">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-9 w-24 shrink-0 rounded-lg bg-zinc-100 md:w-full dark:bg-zinc-900" />
        ))}
      </div>
      <div className="grid flex-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="flex h-48 flex-col gap-3 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
            <div className="h-3 w-20 rounded bg-zinc-100 dark:bg-zinc-900" />
            <div className="h-5 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
            <div className="h-4 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
            <div className="h-4 w-4/5 rounded bg-zinc-100 dark:bg-zinc-900" />
          </div>
        ))}
      </div>
    </div>
  );
}
