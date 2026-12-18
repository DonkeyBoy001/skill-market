/**
 * 点开 Skill 卡片后立刻显示的骨架屏。
 * 详情页要现查数据库，没有它时点击后页面会"卡住"一两秒没有任何反应，用户以为没点中会重复点。
 * 有了 loading.tsx，Next.js 也会提前预取这个骨架，点击瞬间就能切换过来。
 */
export default function Loading() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-live="polite">
      <div className="h-4 w-40 rounded bg-zinc-100 dark:bg-zinc-900" />
      <div className="grid gap-10 md:grid-cols-[1fr_280px]">
        <div className="flex flex-col gap-4">
          <div className="h-4 w-24 rounded-full bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-9 w-2/3 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-5 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-5 w-4/5 rounded bg-zinc-100 dark:bg-zinc-900" />
          <div className="mt-2 h-32 rounded-xl border border-zinc-200 dark:border-zinc-800" />
          <div className="h-4 w-full rounded bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-4 w-11/12 rounded bg-zinc-100 dark:bg-zinc-900" />
          <div className="h-4 w-3/4 rounded bg-zinc-100 dark:bg-zinc-900" />
        </div>
        <div className="flex h-fit flex-col gap-4 rounded-xl border border-zinc-200 p-5 dark:border-zinc-800">
          <div className="h-7 w-20 rounded bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-10 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
          <div className="h-24 rounded bg-zinc-100 dark:bg-zinc-900" />
        </div>
      </div>
    </div>
  );
}
