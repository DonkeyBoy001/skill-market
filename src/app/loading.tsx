/** 首页、使用指南、账户等页面切换时的通用加载占位（Skill 列表 / 详情页有各自更贴合的骨架） */
export default function Loading() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-live="polite">
      <div className="mx-auto h-10 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mx-auto h-5 w-1/2 rounded bg-zinc-100 dark:bg-zinc-900" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-40 rounded-xl border border-zinc-200 dark:border-zinc-800" />
        ))}
      </div>
    </div>
  );
}
