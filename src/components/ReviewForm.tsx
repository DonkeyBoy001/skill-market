"use client";

import { useState } from "react";
import { apiErrorMessage, dict, type Locale } from "@/lib/i18n";

/** 评价表单：点星星打分 + 可选文字 */
export function ReviewForm({ slug, locale, initial }: { slug: string; locale: Locale; initial?: { rating: number; content: string | null } }) {
  const t = dict(locale);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rating) return;
    setBusy(true);
    setMsg(null);
    const content = String(new FormData(e.currentTarget).get("content") ?? "");
    try {
      const res = await fetch(`/api/skills/${slug}/reviews`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return setMsg({ ok: false, text: apiErrorMessage(locale, res.status, data.error) });
      setMsg({ ok: true, text: t.reviewSaved });
      setTimeout(() => window.location.reload(), 600);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-center gap-3 text-sm">
        <span className="text-zinc-500">{t.yourRating}</span>
        <div className="flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n}`}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              className={`px-0.5 text-2xl leading-none transition ${(hover || rating) >= n ? "text-zinc-900 dark:text-white" : "text-zinc-300 dark:text-zinc-700"}`}
            >
              ★
            </button>
          ))}
        </div>
      </div>
      <textarea
        name="content"
        defaultValue={initial?.content ?? ""}
        maxLength={1000}
        rows={3}
        placeholder={t.reviewPlaceholder}
        className="w-full rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-zinc-900 dark:border-zinc-800 dark:focus:border-zinc-400"
      />
      <div className="flex items-center gap-3">
        <button
          disabled={busy || !rating}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-40 dark:bg-white dark:text-zinc-900"
        >
          {t.submitReview}
        </button>
        {msg && <span className={`text-sm ${msg.ok ? "text-zinc-600" : "text-red-500"}`}>{msg.text}</span>}
      </div>
    </form>
  );
}
