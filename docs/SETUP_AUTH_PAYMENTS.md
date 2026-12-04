# 开通登录和真实收款（给站长的操作清单）

所有密钥只填在 **Render 控制台 → skill-market-us → Environment**，不要发到聊天、邮件或提交进代码库。
填完点 Save，Render 会自动重新部署。

## 1. GitHub 登录（约 3 分钟）

1. 打开 GitHub → 右上角头像 → Settings → Developer settings → **OAuth Apps** → New OAuth App。
2. 填写：
   - Application name：`Skill Market`
   - Homepage URL：`https://skill-market-us.onrender.com`
   - Authorization callback URL：`https://skill-market-us.onrender.com/api/auth/github/callback`
3. 创建后复制 **Client ID**，再点 Generate a new client secret 复制 **Client secret**。
4. 在 Render Environment 添加：
   - `GITHUB_CLIENT_ID` = Client ID
   - `GITHUB_CLIENT_SECRET` = Client secret

不填这两项也能用：登录页只显示邮箱注册 / 登录。

## 2. Stripe 收款（银行卡 + 支付宝 + 微信支付）

建议先用 **测试模式（Test mode）** 走一遍，确认无误再换成正式密钥。

1. Stripe 控制台 → Settings → **Payment methods**：打开 Cards、**Alipay**、**WeChat Pay**。
   收银台会按买家所在地自动展示可用的支付方式，国内买家可以直接用支付宝 / 微信扫码。
2. Developers → **API keys**：复制 Secret key（测试模式是 `sk_test_` 开头，正式是 `sk_live_` 开头）。
3. Developers → **Webhooks** → Add endpoint：
   - Endpoint URL：`https://skill-market-us.onrender.com/api/webhooks/stripe`
   - 事件选择：`checkout.session.completed`、`checkout.session.async_payment_succeeded`、`checkout.session.async_payment_failed`
   - 创建后复制 **Signing secret**（`whsec_` 开头）。
4. 在 Render Environment 添加：
   - `STRIPE_SECRET_KEY` = Secret key
   - `STRIPE_WEBHOOK_SECRET` = Signing secret
5. 部署完成后，注册一个账号买一个付费 Skill。测试模式可用卡号 `4242 4242 4242 4242`（任意未来日期和 CVC）。
   付款后跳回订单页应显示「已支付」，「我的账户」里出现该 Skill。

## 3. 正式开张

确认测试支付正常后：

1. 把 Stripe 的两个密钥换成正式模式的（正式模式下要重新建一次 Webhook，拿新的 Signing secret）。
2. 在 Render Environment **删除 `DEMO_MODE`**：关闭游客账号和顶部的「演示站」提示条。
3. 确认 `NEXT_PUBLIC_SITE_URL` 是网站实际地址（以后换自有域名时，这里和 GitHub 回调地址、Stripe Webhook 地址都要一起改）。

## 说明

- 订单金额沿用 Skill 定价的币种（目前是人民币）。Stripe 对单笔最低金额有要求（约 0.5 美元等值），定价不要太低。
- 买家付款后会同时通过两条路确认：Stripe 的 Webhook 回调，以及买家跳回订单页时主动查询。两条都是幂等的，不会重复发货。
- 直连微信支付 / 支付宝接口（不经过 Stripe）需要国内商户资质，代码里保留了占位，需要时再接。
