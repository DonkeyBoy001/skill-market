"use client";

import { useState } from "react";
import { apiErrorMessage, dict, type Locale } from "@/lib/i18n";

const input =
  "w-full rounded-lg border border-zinc-200 bg-transparent px-3 py-2.5 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:focus:border-zinc-400";

export function LoginForm({ next, githubEnabled, error, locale }: { next: string; githubEnabled: boolean; error?: string; locale: Locale }) {
  const t = dict(locale);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [msg, setMsg] = useState<string | null>(error ?? null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(Object.fromEntries(form)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg(apiErrorMessage(locale, res.status, data.error));
      window.location.href = next;
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 rounded-lg bg-zinc-100 p-1 text-sm dark:bg-zinc-900">
        {(["login", "register"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => (setMode(m), setMsg(null))}
            className={`rounded-md py-1.5 ${mode === m ? "bg-white font-medium shadow-sm dark:bg-zinc-800" : "text-zinc-500"}`}
          >
            {m === "login" ? t.login : t.register}
          </button>
        ))}
      </div>

      {githubEnabled && (
        <>
          <a
            href={`/api/auth/github?next=${encodeURIComponent(next)}`}
            className="flex items-center justify-center gap-2 rounded-lg border border-zinc-200 px-4 py-2.5 text-sm font-medium transition hover:border-zinc-900 dark:border-zinc-800 dark:hover:border-zinc-400"
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="currentColor">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
            {t.withGithub(mode === "login" ? t.login : t.register)}
          </a>
          <div className="flex items-center gap-3 text-xs text-zinc-400">
            <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />{t.orEmail}
            <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
          </div>
        </>
      )}

      <form onSubmit={submit} className="flex flex-col gap-3">
        {mode === "register" && <input name="name" placeholder={t.nicknameOptional} maxLength={50} className={input} />}
        <input name="email" type="email" required placeholder={t.email} autoComplete="email" className={input} />
        <input
          name="password"
          type="password"
          required
          minLength={mode === "register" ? 8 : undefined}
          placeholder={mode === "register" ? t.passwordNew : t.password}
          autoComplete={mode === "register" ? "new-password" : "current-password"}
          className={input}
        />
        <button
          disabled={busy}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
        >
          {busy ? t.pleaseWait : mode === "login" ? t.login : t.registerAndLogin}
        </button>
      </form>
      {msg && <p className="text-sm text-red-500">{msg}</p>}
    </div>
  );
}
