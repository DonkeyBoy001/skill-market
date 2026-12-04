/**
 * 极简 GitHub REST 客户端：只用官方 API + raw.githubusercontent.com，不抓网页。
 * - 带 User-Agent；有 GITHUB_TOKEN 时带上（GitHub Actions 里自动提供，5000/1000 次每小时）
 * - 每次请求之间留间隔；搜索接口单独限速（30 次/分钟）
 * - 配额快用完时停止，不硬撞限流
 */
const API = "https://api.github.com";
const UA = "skill-market-crawler (+https://github.com/DonkeyBoy001/skill-market)";

export class RateLimitError extends Error {}

export type GhRepo = {
  full_name: string;
  html_url: string;
  owner: { login: string };
  name: string;
  description: string | null;
  fork: boolean;
  archived: boolean;
  disabled?: boolean;
  default_branch: string;
  stargazers_count: number;
  pushed_at: string;
  license: { spdx_id: string | null } | null;
  topics?: string[];
};

export type GhTreeEntry = { path: string; type: "blob" | "tree" | "commit"; sha: string; size?: number };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class GitHub {
  private lastCall = 0;
  private lastSearch = 0;
  apiCalls = 0;

  constructor(
    private token = process.env.GITHUB_TOKEN,
    private minGapMs = 250,
  ) {}

  private headers(extra: Record<string, string> = {}) {
    return {
      "User-Agent": UA,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...extra,
    };
  }

  private async throttle(isSearch: boolean) {
    const gap = isSearch ? 2500 : this.minGapMs;
    const last = isSearch ? this.lastSearch : this.lastCall;
    const wait = last + gap - Date.now();
    if (wait > 0) await sleep(wait);
    if (isSearch) this.lastSearch = Date.now();
    this.lastCall = Date.now();
  }

  async api<T>(path: string, params: Record<string, string | number> = {}, accept?: string): Promise<T | null> {
    const url = new URL(API + path);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const isSearch = path.startsWith("/search/");
    for (let attempt = 0; attempt < 3; attempt++) {
      await this.throttle(isSearch);
      this.apiCalls++;
      const res = await fetch(url, { headers: this.headers(accept ? { Accept: accept } : {}) });
      if (res.status === 404 || res.status === 409 || res.status === 451) return null; // 不存在 / 空仓库 / 法律原因下架
      const remaining = Number(res.headers.get("x-ratelimit-remaining") ?? "1000");
      if (res.status === 403 || res.status === 429) {
        const retryAfter = Number(res.headers.get("retry-after") ?? "0");
        const reset = Number(res.headers.get("x-ratelimit-reset") ?? "0") * 1000;
        const waitMs = retryAfter ? retryAfter * 1000 : remaining === 0 ? reset - Date.now() : 60_000;
        if (waitMs > 90_000) throw new RateLimitError(`GitHub 限流，需等待 ${Math.round(waitMs / 1000)} 秒，本次先停止`);
        await sleep(Math.max(waitMs, 1000));
        continue;
      }
      if (res.status >= 500) {
        await sleep(2000 * (attempt + 1));
        continue;
      }
      if (!res.ok) throw new Error(`GitHub API ${res.status} ${path}: ${(await res.text()).slice(0, 200)}`);
      if (remaining < 20 && !isSearch) throw new RateLimitError("GitHub API 配额即将用完，本次先停止");
      return accept === "application/vnd.github.sha" ? ((await res.text()) as T) : ((await res.json()) as T);
    }
    throw new Error(`GitHub API 多次重试失败：${path}`);
  }

  /** 读取仓库里某个文件的原始内容（不占 API 配额）。超过 maxBytes 的文件不读。 */
  async raw(repo: string, ref: string, path: string, maxBytes = 200_000): Promise<string | null> {
    await this.throttle(false);
    const url = `https://raw.githubusercontent.com/${repo}/${ref}/${path.split("/").map(encodeURIComponent).join("/")}`;
    const res = await fetch(url, { headers: { "User-Agent": UA } });
    if (!res.ok) return null;
    const text = await res.text();
    return text.length > maxBytes ? null : text;
  }

  searchRepos(q: string, sort: "updated" | "stars", perPage = 50) {
    return this.api<{ items: GhRepo[] }>("/search/repositories", { q, sort, order: "desc", per_page: perPage });
  }

  getRepo(fullName: string) {
    return this.api<GhRepo>(`/repos/${fullName}`);
  }

  headSha(fullName: string, branch: string) {
    return this.api<string>(`/repos/${fullName}/commits/${encodeURIComponent(branch)}`, {}, "application/vnd.github.sha");
  }

  getTree(fullName: string, sha: string) {
    return this.api<{ tree: GhTreeEntry[]; truncated: boolean }>(`/repos/${fullName}/git/trees/${sha}`, { recursive: 1 });
  }

  /** 仓库 LICENSE 全文（GitHub 识别出的那个文件） */
  async repoLicenseText(fullName: string): Promise<string | null> {
    const r = await this.api<{ content: string; encoding: string }>(`/repos/${fullName}/license`);
    return r?.encoding === "base64" ? Buffer.from(r.content, "base64").toString("utf8") : null;
  }
}
