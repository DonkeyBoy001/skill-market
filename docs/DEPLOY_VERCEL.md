# 部署到 Vercel（免费 Hobby 版）

网站代码不变，数据库继续用 Neon。`vercel.json` 已配置好：

- 函数区域 `iad1`（美国东部华盛顿，离 Neon us-east-1 最近）。如果 Neon 项目在 us-west-2，改成 `pdx1`。
- 构建命令 `scripts/vercel-build.sh`：只有 Production 部署才跑 `prisma migrate deploy` 和示例数据，
  Preview 部署（PR 预览网址）不动数据库结构。

## 环境变量（Vercel → 项目 → Settings → Environment Variables）

密钥只在 Vercel 后台填，不要发到聊天里，也不要提交到代码库。

| 变量 | 环境 | 说明 |
| --- | --- | --- |
| `DATABASE_URL` | Production + Preview | Neon 连接串（和 Render 上用的同一个，直连地址，不带 `-pooler`） |
| `ADMIN_PASSWORD` | Production | 后台 /admin 口令，至少 8 位 |
| `NEXT_PUBLIC_SITE_URL` | Production | 网站正式地址，`https://skill-market-mu.vercel.app`（已填好） |
| `DEMO_MODE` | Production + Preview | `1`（已填好）；正式收款前删除 |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Production | 可选，配了 Stripe 才需要 |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Production | 可选，GitHub 登录 |

Node 版本在 Settings → Build and Deployment → Node.js Version 选 22.x。

改完环境变量要 Redeploy 一次才生效。

## 换地址后要一起改的地方

- GitHub OAuth App 的 Homepage URL 和回调地址：`<新地址>/api/auth/github/callback`
- Stripe Webhook 地址：`<新地址>/api/webhooks/stripe`（会生成新的 `STRIPE_WEBHOOK_SECRET`）

## 限制

- Hobby 版只能非商用。正式开始卖之前要升级 Pro（$20/月）或换别的托管。
- 单次请求最多 4.5 MB：后台上传 Skill 文件和截图时，一次总量别超过 4 MB，多的分几次保存。
