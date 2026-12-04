export function SearchBox({ defaultValue, hidden = {}, className = "" }: { defaultValue?: string; hidden?: Record<string, string | undefined>; className?: string }) {
  return (
    <form action="/skills" className={className}>
      {Object.entries(hidden).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <input
        name="q"
        defaultValue={defaultValue}
        placeholder="搜索 Skills"
        className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm outline-none focus:border-zinc-400 focus:bg-white dark:border-zinc-800 dark:bg-zinc-900 dark:focus:border-zinc-600"
      />
    </form>
  );
}
