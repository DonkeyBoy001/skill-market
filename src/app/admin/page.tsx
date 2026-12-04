import Link from "next/link";
import { adminEnabled, isAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/money";

export const dynamic = "force-dynamic";
export const metadata = { title: "管理后台", robots: { index: false } };

const STATUS_LABEL = { DRAFT: "草稿", IN_REVIEW: "审核中", PUBLISHED: "已上架", ARCHIVED: "已下架" } as const;

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!adminEnabled()) {
    return (
      <Shell>
        <p className="text-zinc-500">
          后台还没开启。在 Render 控制台的 Environment 里添加 <code>ADMIN_PASSWORD</code>（至少 8 位），保存后重新部署即可。
        </p>
      </Shell>
    );
  }
  if (!(await isAdmin())) {
    const { error } = await searchParams;
    return (
      <Shell>
        <form action="/api/admin/login" method="post" className="flex max-w-sm flex-col gap-3">
          <input name="password" type="password" required placeholder="后台口令" className={input} autoFocus />
          <button className={primary}>登录</button>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </form>
      </Shell>
    );
  }

  const skills = await db.skill.findMany({
    where: { source: "OFFICIAL" },
    orderBy: { updatedAt: "desc" },
    include: { category: true, versions: { where: { isLatest: true }, select: { version: true, fileSize: true } } },
  });

  return (
    <Shell
      actions={
        <>
          <Link href="/admin/skills/new" className={primary}>新建 Skill</Link>
          <form action="/api/admin/logout" method="post">
            <button className="text-sm text-zinc-400 hover:text-zinc-900 dark:hover:text-white">退出</button>
          </form>
        </>
      }
    >
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 text-zinc-400 dark:border-zinc-800">
          <tr>
            <th className="py-2 font-normal">名称</th>
            <th className="py-2 font-normal">分类</th>
            <th className="py-2 font-normal">价格</th>
            <th className="py-2 font-normal">版本</th>
            <th className="py-2 font-normal">状态</th>
            <th className="py-2 font-normal">下载</th>
          </tr>
        </thead>
        <tbody>
          {skills.map((s) => (
            <tr key={s.id} className="border-b border-zinc-100 dark:border-zinc-900">
              <td className="py-2.5">
                <Link href={`/admin/skills/${s.id}`} className="font-medium underline-offset-2 hover:underline">{s.title}</Link>
              </td>
              <td className="py-2.5 text-zinc-500">{s.category.nameZh}</td>
              <td className="py-2.5">{formatPrice(s.priceCents, s.currency)}</td>
              <td className="py-2.5 text-zinc-500">
                {s.versions[0]?.version ?? "-"}
                {s.versions[0] && !s.versions[0].fileSize && <span className="ml-1 text-amber-600">（无文件）</span>}
              </td>
              <td className="py-2.5">{STATUS_LABEL[s.status]}</td>
              <td className="py-2.5 text-zinc-500">{s.downloadCount}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {skills.length === 0 && <p className="text-zinc-500">还没有官方 Skill，点右上角「新建 Skill」。</p>}
    </Shell>
  );
}

function Shell({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <h1 className="text-2xl font-bold tracking-tight">管理后台</h1>
        <div className="ml-auto flex items-center gap-4">{actions}</div>
      </div>
      {children}
    </div>
  );
}

const input = "rounded-lg border border-zinc-200 bg-transparent px-3 py-2 text-sm dark:border-zinc-800";
const primary = "rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900";
