# Skill Market

AI Agent Skills 商店：售卖官方自营 Skills，同时免费展示精选开源 Skills（保留署名）引流；后续开放第三方卖家入驻。

## 技术栈

| 层 | 选择 | 理由 |
| --- | --- | --- |
| 前端 + 后端 | **Next.js 16（App Router）+ React 19 + TypeScript** | 一个项目同时写页面和 API（Route Handlers），SEO 友好（商品页服务端渲染），部署简单 |
| 样式 | Tailwind CSS 4 | 开发快，暗色模式开箱即用 |
| 数据库 | **PostgreSQL 16** | 订单/支付需要事务；支持数组、JSON 字段 |
| ORM | Prisma 6 | 类型安全，迁移管理清晰 |
| 校验 | zod | API 入参校验 |
| 支付 | Stripe / 微信支付 / 支付宝（统一网关接口，目前为占位） | 见 `src/lib/payments` |

## 本地启动

```bash
cp .env.example .env
npm install
npm run db:up        # docker 启动 Postgres（或使用自己的 Postgres，改 DATABASE_URL）
npm run db:migrate   # 建表
npm run db:seed      # 写入 8 个分类、许可证、示例 Skills
npm run dev          # http://localhost:3000
```

其他命令：`npm test`（单元测试）、`npm run typecheck`、`npm run build`、`npm run db:studio`（可视化查看数据）。

### 开发时模拟登录和支付

- 登录尚未接入。开发环境在浏览器设置 cookie `dev_user_email=buyer@example.com`（或请求头 `x-dev-user-email`）即可模拟种子数据里的测试买家。
- 支付渠道没配置密钥时，开发环境自动走 **mock 渠道**：下单后跳转到 `/api/payments/mock/complete`，直接标记为已支付并发放下载权限。生产环境不会启用 mock。

## 自动收录开源 Skill（爬虫）

每天由 GitHub Actions（`.github/workflows/crawl-skills.yml`）运行一次 `npm run crawl`，结果出现在首页「热门推荐」「最新收录」。

- **来源**：只用 GitHub 官方 API（仓库搜索 + 文件树）和 raw 文件，不抓网页；按 topic（`claude-skills`、`agent-skills` 等）找最近 30 天有更新、star ≥ 20 的仓库，外加固定的 `anthropics/skills`。
- **授权**：只收 MIT / Apache-2.0 / BSD / ISC / CC-BY-4.0 / CC0 等允许再分发的协议；Skill 目录自带 LICENSE 或在 SKILL.md 里声明了 license 时以它为准，认不出就不收。GPL 等 copyleft、无协议、source-available（如 anthropics/skills 的 docx/pdf/pptx/xlsx）一律跳过。保存上游仓库、路径、commit、作者、版权行和 LICENSE 全文，详情页展示署名。
- **去重**：同一上游路径只对应一条；内容指纹相同（别人复制的）只收第一次；仓库没有新 push 就跳过。上游删除的 Skill 自动下架。
- **分类**：按关键词自动归入 8 个分类，规则在 `src/lib/crawler/classify.ts`，可直接改关键词表。
- **配置**：只需在 GitHub 仓库 Settings → Secrets and variables → Actions 添加 secret `DATABASE_URL`。可选 Variables：`CRAWL_MIN_STARS`（默认 20）、`CRAWL_AUTO_PUBLISH`（设为 `0` 则新收录的先进「待审核」，不在网站显示）。
- 本地运行：`npm run crawl -- --dry-run`（只打印不写库）、`npm run crawl -- --repo owner/name`（只抓一个仓库）。

## 目录结构

```
prisma/
  schema.prisma        数据模型
  migrations/          迁移
  seed.ts              初始数据
src/
  app/                 页面与 API
    page.tsx           首页
    skills/            列表页、详情页
    orders/[orderNo]/  订单页
    api/               REST API（见 docs/ARCHITECTURE.md）
  components/          UI 组件
  lib/
    db.ts              Prisma 客户端
    catalog.ts         商品查询
    orders.ts          下单、支付履约（幂等）
    licensing.ts       开源许可证上架规则
    money.ts           金额格式化、抽成拆分
    auth.ts            当前用户（占位）
    payments/          支付网关：stripe / wechat / alipay / mock
    crawler/           自动抓取开源 Skill（GitHub API）
scripts/crawl-skills.ts  抓取入口（npm run crawl）
.github/workflows/     定时任务（每天抓取一次）
tests/                 单元测试
```

架构说明、数据模型和后续路线见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。
