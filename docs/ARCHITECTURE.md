# 架构说明

## 总体

单个 Next.js 应用，前端页面（服务端渲染）和后端 API 在同一个项目里，数据存在 PostgreSQL。
v1 只需要部署一个 Web 服务 + 一个数据库；Skill 压缩包后续放对象存储（Cloudflare R2 或阿里云 OSS）。

```
浏览器 ──> Next.js（页面 + /api/*）──> PostgreSQL
                    │
                    ├──> 支付渠道：Stripe / 微信支付 / 支付宝（回调打到 /api/webhooks/*）
                    └──> 对象存储（Skill zip，下载时发签名 URL）—— 待接入
```

## 数据模型

| 模型 | 作用 |
| --- | --- |
| `User` | 用户，角色 BUYER / SELLER / ADMIN |
| `Seller` | 卖家。v1 只有一个官方卖家（`isOfficial`），但所有 Skill 都挂在 Seller 下，开放市场时不用改表；`commissionBps` 是平台抽成 |
| `Category` | 分类，支持两级。顶级 8 类：编程开发、文档与办公、写作与内容、营销与增长、设计与创意、电商与销售、数据与研究、效率与个人 |
| `Tag` / `SkillTag` | 标签，按类型区分：工具、语言、来源、难度 |
| `Skill` | 商品。`source` 区分 OFFICIAL（自营）/ OPEN_SOURCE（开源精选）/ THIRD_PARTY（第三方）；价格以「分」存整数 |
| `SkillVersion` | 每个发布版本的压缩包（对象存储 key、sha256） |
| `License` | 许可证字典（SPDX ID），字段决定能否上架 |
| `Attribution` | 开源 Skill 的上游仓库、路径、commit、作者、版权声明、LICENSE 快照 |
| `Order` / `OrderItem` | 订单与订单行；订单行保存价格快照和平台/卖家分账金额 |
| `Payment` | 一次支付尝试，记录渠道、渠道交易号、回调原文 |
| `Entitlement` | 用户对 Skill 的使用权，下载前校验 |
| `Download` / `Review` | 下载记录、评价 |

### 许可证规则（`src/lib/licensing.ts`）

- MIT / Apache-2.0 / BSD / CC-BY：可以展示和分发，必须保留署名。
- GPL / AGPL（copyleft）和无许可证：不上架。
- 开源 Skill 一律免费，收费只针对自营和第三方卖家的原创作品。
- 注意：`anthropics/skills` 仓库里 docx/pdf/pptx/xlsx 文档类 Skills 是 source-available 授权，不是 Apache-2.0，不能收录。

## API

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/categories` | 顶级分类及 Skill 数量 |
| GET | `/api/skills?category=&source=&q=` | Skill 列表 |
| GET | `/api/skills/:slug` | Skill 详情（含署名、最新版本） |
| POST | `/api/skills/:slug/claim` | 领取免费 Skill |
| POST | `/api/checkout` | `{ skillIds, provider }` 下单并发起支付，返回支付动作（跳转 / 二维码 / client secret） |
| POST | `/api/webhooks/:provider` | 支付回调（stripe / wechat / alipay），验签后幂等履约 |
| GET | `/api/download/:slug` | 校验权益后返回下载地址（对象存储待接入） |
| GET | `/api/payments/mock/complete` | 仅开发环境：模拟支付成功 |

## 支付流程

1. 前端调 `/api/checkout`，后端创建 `Order`（PENDING）和 `Payment`（CREATED），调用渠道下单。
2. 前端按返回的 `action` 跳转支付宝 / 展示微信二维码 / 打开 Stripe。
3. 渠道回调 `/api/webhooks/:provider`，网关验签解析，`fulfillPayment` 在一个事务里把订单置为 PAID 并发放 `Entitlement`。重复回调不会重复发放。

每个渠道实现 `PaymentGateway` 接口（`src/lib/payments/types.ts`），接入时只需补各自文件里的 TODO。

## 后续路线

1. **登录**：Auth.js（邮箱魔法链接 + GitHub），国内用户加微信登录。
2. **支付接入**：先支付宝 + 微信（国内用户），再 Stripe（海外）。
3. **对象存储**：Skill zip 上传 / 签名下载。
4. **后台**：管理员上架 Skill、导入开源 Skill（自动抓取 LICENSE 和署名）。
5. **开放市场**：卖家入驻审核、Stripe Connect / 人工结算、`commissionBps` 分账。
