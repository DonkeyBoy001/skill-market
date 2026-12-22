"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Initial = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: string;
  price: number;
  currency: "CNY" | "USD";
  priceUsd?: number;
  titleEn: string;
  summaryEn: string;
  descriptionEn: string;
  coverId?: string;
  screenshotIds: string[];
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  nextVersion: string;
  latestVersion?: string;
};

const input = "w-full rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-800";

/** 新建 / 编辑官方 Skill。新建时名称、简介可留空，自动取 SKILL.md 里的 name / description。 */
export function SkillForm({ categories, initial }: { categories: { slug: string; name: string }[]; initial: Initial | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isNew = !initial;
  const [currency, setCurrency] = useState(initial?.currency ?? "CNY");

  const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const form = new FormData(e.currentTarget);
      // Vercel 免费版单次请求最多 4.5 MB，超了会直接报错，这里先提示
      let total = 0;
      for (const v of form.values()) if (v instanceof File) total += v.size;
      if (total > MAX_UPLOAD_BYTES) {
        return setError(`这次上传的文件一共 ${(total / 1024 / 1024).toFixed(1)} MB，超过 4 MB 上限。请分几次保存（比如先传 Skill 文件，再分批传截图）。`);
      }
      const res = await fetch("/api/admin/skills", { method: "POST", body: form });
      const data = await res.json().catch(() => ({ error: `保存失败（${res.status}）` }));
      if (!res.ok) return setError(data.error ?? "保存失败");
      router.push("/admin");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      {initial && <input type="hidden" name="id" value={initial.id} />}

      <Field label={isNew ? "Skill 文件" : "上传新版本（可选）"} hint="整个 Skill 文件夹压缩成 .zip，或只传一个 SKILL.md。文件只存数据库，付款后才能下载。">
        <input name="file" type="file" accept=".zip,.md" required={isNew} className="text-sm" />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="版本号">
          <input name="version" defaultValue={initial?.nextVersion ?? "1.0.0"} className={input} />
        </Field>
        <Field label="更新说明（可选）">
          <input name="changelog" className={input} placeholder="这个版本改了什么" />
        </Field>
      </div>

      <Field label="名称" hint={isNew ? "留空则用 SKILL.md 里的 name" : undefined}>
        <input name="title" defaultValue={initial?.title} required={!isNew} className={input} />
      </Field>
      <Field label="网址名" hint="出现在链接里，如 /skills/xhs-copywriter。只能用小写字母、数字、连字符。">
        <input name="slug" defaultValue={initial?.slug} required={!isNew} pattern="[a-z0-9]+(-[a-z0-9]+)*" className={input} />
      </Field>
      <Field label="一句话介绍" hint={isNew ? "留空则用 SKILL.md 里的 description" : undefined}>
        <input name="summary" defaultValue={initial?.summary} required={!isNew} maxLength={200} className={input} />
      </Field>
      <Field label="详情介绍（支持 Markdown）" hint="给买家看的介绍：能做什么、适合谁、效果示例。不会公开 SKILL.md 正文。">
        <textarea name="description" defaultValue={initial?.description} required={!isNew} rows={10} className={input} />
      </Field>

      <details open={Boolean(initial?.titleEn || initial?.summaryEn || initial?.descriptionEn)} className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
        <summary className="cursor-pointer text-sm font-medium">英文版（可选，给海外买家看）</summary>
        <div className="mt-4 flex flex-col gap-5">
          <p className="text-xs text-zinc-400">网站切到 English 时显示这里的内容；不填就显示上面的中文。</p>
          <Field label="英文名称">
            <input name="titleEn" defaultValue={initial?.titleEn} maxLength={80} className={input} />
          </Field>
          <Field label="英文一句话介绍">
            <input name="summaryEn" defaultValue={initial?.summaryEn} maxLength={200} className={input} />
          </Field>
          <Field label="英文详情介绍（支持 Markdown）">
            <textarea name="descriptionEn" defaultValue={initial?.descriptionEn} rows={6} className={input} />
          </Field>
        </div>
      </details>

      <div className="grid gap-5 sm:grid-cols-4">
        <Field label="分类">
          <select name="category" defaultValue={initial?.category ?? ""} required className={input}>
            <option value="" disabled>请选择</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </Field>
        <Field label="价格（0 为免费）">
          <input name="price" type="number" min="0" step="0.01" defaultValue={initial?.price ?? 0} required className={input} />
        </Field>
        <Field label="币种">
          <select name="currency" value={currency} onChange={(e) => setCurrency(e.target.value as "CNY" | "USD")} className={input}>
            <option value="CNY">人民币 ¥</option>
            <option value="USD">美元 $</option>
          </select>
        </Field>
        {currency === "CNY" && (
          <Field label="美元价格（可选）" hint="英文界面显示并按美元收款；不填则收人民币">
            <input name="priceUsd" type="number" min="0" step="0.01" defaultValue={initial?.priceUsd} placeholder="如 4.99" className={input} />
          </Field>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="封面图（可选）" hint="建议 1200×630，PNG / JPG / WebP，不超过 1 MB。上传新的会替换旧的。">
          {initial?.coverId && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={`/api/images/${initial.coverId}`} alt="" className="aspect-[1200/630] w-full rounded-lg border border-zinc-200 object-cover dark:border-zinc-800" />
          )}
          <input name="cover" type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="text-sm" />
          {initial?.coverId && (
            <span className="flex items-center gap-2 text-xs text-zinc-500">
              <input type="checkbox" name="removeCover" value="1" /> 删除封面
            </span>
          )}
        </Field>
        <Field label="效果截图（可选，最多 6 张）" hint="可一次选多张，会追加在已有截图后面。">
          {initial && initial.screenshotIds.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {initial.screenshotIds.map((id) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={id} src={`/api/images/${id}`} alt="" className="aspect-video w-full rounded border border-zinc-200 object-cover dark:border-zinc-800" />
              ))}
            </div>
          )}
          <input name="screenshots" type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" className="text-sm" />
          {initial && initial.screenshotIds.length > 0 && (
            <span className="flex items-center gap-2 text-xs text-zinc-500">
              <input type="checkbox" name="clearScreenshots" value="1" /> 清空已有截图
            </span>
          )}
        </Field>
      </div>

      <Field label="状态">
        <select name="status" defaultValue={initial?.status ?? "PUBLISHED"} className={input}>
          <option value="PUBLISHED">上架</option>
          <option value="DRAFT">草稿（不公开）</option>
          <option value="ARCHIVED">下架</option>
        </select>
      </Field>

      {error && <p className="text-sm text-red-500">{error}</p>}
      <button
        disabled={busy}
        className="self-start rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50 dark:bg-white dark:text-zinc-900"
      >
        {busy ? "保存中…" : "保存"}
      </button>
    </form>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-zinc-400">{hint}</span>}
    </label>
  );
}
