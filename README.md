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
| 登录 | 邮箱密码 + GitHub OAuth，自建会话（库里只存 token 哈希） | 见 `src/lib/session.ts` |
| 支付 | Stripe Checkout（银行卡 / 支付宝 / 微信支付）；直连微信 / 支付宝接口为占位 | 见 `src/lib/payments` |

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

- 登录：访问 `/login` 用邮箱注册即可。开发环境也可在浏览器设置 cookie `dev_user_email=buyer@example.com`（或请求头 `x-dev-user-email`）模拟种子数据里的测试买家。
- 支付渠道没配置密钥时，开发环境自动走 **mock 渠道**：下单后跳转到 `/api/payments/mock/complete`，直接标记为已支付并发放下载权限。生产环境不会启用 mock。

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
    auth.ts            当前用户（真实会话，开发/演示模式下可模拟）
    session.ts         登录会话 cookie
    password.ts        密码哈希（scrypt）
    payments/          支付网关：stripe / wechat / alipay / mock
tests/                 单元测试
```

架构说明、数据模型和后续路线见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。上线前配置登录和收款见 [docs/SETUP_AUTH_PAYMENTS.md](docs/SETUP_AUTH_PAYMENTS.md)。
