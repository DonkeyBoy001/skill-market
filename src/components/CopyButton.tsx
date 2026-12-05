"use client";

import { useState } from "react";

/** 一行命令 + 复制按钮 */
export function CopyCommand({ command, copyLabel, copiedLabel }: { command: string; copyLabel: string; copiedLabel: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center gap-2 rounded-lg bg-zinc-900 py-2 pl-4 pr-2 font-mono text-[13px] text-zinc-100 dark:bg-zinc-900">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap">{command}</code>
      <button
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(command).catch(() => {});
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }}
        className="shrink-0 rounded-md border border-zinc-700 px-2.5 py-1 font-sans text-xs text-zinc-300 hover:border-zinc-400 hover:text-white"
      >
        {done ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
