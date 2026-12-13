# 灵搜小店

精选 AI 账号与订阅服务的数字商品小店。前台面向游客购买、订单查询与交付查看；后台管理商品、规格、库存、订单、邮件记录与站点设置。默认「模拟支付宝支付 + 未配置邮箱降级」，拿到资质后可在后台切换真实支付和邮件配置，无需改业务代码。

## 在线预览（本地）

- 前台：<http://localhost:3000>
- 后台：<http://localhost:3000/admin>
- 后台账号：`admin`，密码见 `.env.local` 中的 `ADMIN_PASSWORD`

## 功能

### 前台

- 极光玻璃风格首页：动态光晕、网格、颗粒、Logo 描边；当前只保留主视觉与「简单三步」，商品已独立成页（首页后续改版）
- 全部商品页 `/products`：独立路由，标题区 + 件数徽章 + 分类筛选 + 商品卡片；首页的「开始选购」直接跳这里
- 商品分类筛选：按后台分类切换「全部 / Muse AI / Plus成品」，带数量角标
- 商品卡片：3D 倾斜、主题色光晕、库存状态、价格与规格数量
- 商品详情：分类标识、规格选择、数量、收件邮箱、醒目购买警告、可折叠购买须知时间轴
- 游客下单：无需注册；下单后生成唯一 12 位查询口令，订单页清晰展示并可一键复制
- 支付宝（当前模拟）：二维码 + 倒计时 + 「模拟支付成功」；切换到真实支付宝后复用同一页面
- 自动发货：付款后从库存取交付内容，展示在订单页并提供逐份/全部复制
- 邮件留底：交付内容同步发送到买家邮箱，邮件内附带查单方式；未启用邮箱时只记录不发送，后台配置后立即生效
- 客服支持：后台可配置 QQ / 微信 / 邮箱 / Telegram；导航栏「客服」按钮点击下拉展示渠道，订单页底部也有「联系支持」弹窗
- 我的订单：本机订单保存、状态批量刷新；支持「订单号 + 查询口令」或「订单号 + 下单邮箱」跨设备查询
- 代理分销：`/r/:入口码`（代理推广码或价位码）**落地即「全部商品」页**（不走首页），展示代理客户价并归因；`/join` 邀请码开通、邮箱验证码登录；主站默认展示最高价，商品详情可输入优惠码即时调价
- 代理推广后台：概览、订单、排行榜、客户价、客户、提现、联系方式七个模块
- 邀请制代理：一码一账号，代理账号与管理员账号完全分离；普通前台不展示登录/注册入口
- 白天 / 夜间模式：像素日夜开关（可点击/拖动，带开关音效）+ 液体墨迹 View Transition 换肤
- 全站响应式，中文文案，i18n 字典已预留多语言扩展位

### 后台

- 独立登录页与 JWT 会话（HttpOnly Cookie，7 天，Proxy 保护 `/admin`）
- 侧栏可收起为图标模式，并用 Cookie 记住收起状态；整体字号偏大、两栏间距更紧凑
- 内容区自适应铺满、始终贴紧侧栏，宽屏下不再居中留白
- 总览：今日成交额/订单、待发货、可售库存、近 7 天成交、库存水位、最近订单
- 商品管理：新建、编辑、上下架、复制、删除（有订单时保护）、排序、主题色
- 分类管理：独立分类页，支持新建、改名、改 slug、排序、删除；每个商品必须选择分类
- 后台确认弹窗：删除、清空库存、取消/退款等统一使用 AlertDialog，不再是浏览器原生 confirm
- 后台路由切换：轻量淡入 + 轻微上浮 + 顶部扫光，不阻塞导航和接口请求
- 商品图：直接填写 URL 或上传图片，存放于 `storage/uploads`（随项目备份）
- 购买须知编辑：醒目警告（每行一条）+ 可增删排序的「标题 + 内容」条目
- 规格管理：每个商品独立规格，价格/划线价/限购/自动或人工发货/上下架
- 库存管理：按规格批量导入（`---` 分隔多份）、状态筛选、内容展开预览、删除可售库存、清空可售
- 订单管理：状态标签筛选、订单号/邮箱/商品搜索、分页
- 订单详情：手动确认收款、手动发货、编辑交付内容、重发邮件、取消/退款、管理备注
- 邮件记录：发送状态统计、收件人、对应订单、HTML 邮件实时预览
- 邮件服务：后台直接管理 SMTP，支持测试发信；授权码加密入库
- 站点设置：首页公告、四渠道客服联系方式、管理员密码修改、服务状态、备份命令
- 所有后台页面与操作均有服务端鉴权

## AI 雷达

前台两个模块，导航入口在 logo 右侧（移动端在底部导航）：

- `/radar`：AI 动态。顶部信息卡（条数 / 产品线 / 产品线雷达图）+ 产品线筛选；条目按「序号 / 账号栏 / 正文」三栏排布，正文支持 @提及、#标签、链接、`引用 @xxx` 引用卡与「查看原文」中英切换，配图 1~4 张按张数自适应排版并可点开大图左右翻页；每页 20 条「加载更多」在原地追加
- `/radar/codex`：Codex 重置。信息卡内含最新公告与实时倒计时 + 进度环（上游有「预告重置」时优先显示预告倒计时，到点后转为「等待官方确认」），下面三张统计卡（距平均间隔 / 累计重置 / 近 30 天）、重置日历（热力图）与历次公告记录（每页 12 条，「再看 N 条」在当前位置追加，不跳路由）
- 两个页签用滑块切换（带过渡动画），页面内容依次淡入
- 顶部信息卡鼠标移上去有跟随光标的品牌色高光（`hero-glow.tsx`），雷达图节点悬停会放大并浮出名称

后台 `/admin/radar` 分三个页签：动态（只读列表 + 筛选 + 手动同步 + 每行「详情」弹窗预览全文/配图/原文）、重置记录（统计卡 + 只读列表）、分类与账号（厂商分类可拖拽排序、追踪账号只读）。三个页签的标题与子导航放在 `radar/layout.tsx` 里常驻，切换时滑块跟随、布局不重排；数据以上游同步为主，增删改界面暂时收起（服务端 action 保留，`/admin/radar/new`、`/admin/radar/[id]` 等编辑路由仍可通过地址访问）。图片放在 `public/radar/avatars`、`public/radar/media` 与 `public/radar/vendors`（六个模型的官方 logo，SVG 内联成组件 `vendor-logos.tsx`），随项目一起部署。

### 数据表

| 表名 | 说明 | 主要字段 |
| --- | --- | --- |
| `radar_categories` | 厂商分类 | `slug` 唯一标识、`name` 展示名、`color` 主题色、`sort` 排序、`enabled` 是否前台展示 |
| `radar_authors` | 追踪账号 | `handle` X 用户名（唯一）、`name` 显示名、`role_zh` / `role_en` 职位、`company` 机构、`avatar` 头像路径、`category_id` 归属分类、`sort`、`enabled` |
| `radar_posts` | 动态条目 | `external_id` 外部去重 ID、`author_id`、`category_id`、`post_category` 内容类型、`title`、`lead` 导语、`body` 中文正文、`original_text` 原文、`tags` 标签数组、`media_url` / `media_kind` / `media_width` / `media_height` 首图、`media_items` 多图数组（`[{url,kind,width,height}]`）、`original_url` 原帖、`published_at` 发布时间、`status` 发布状态、`featured` 精选、`views`、`sort` |
| `codex_resets` | 重置记录 | `external_id` 外部去重 ID、`type`（regular 全员重置 / banked 重置卡）、`text` 公告原文、`url` 公告链接、`announced_at` 公告时间、`observed` 是否已生效 |

批量导入参考站数据（可重复执行，按唯一键 upsert）：

```bash
pnpm db:radar
```

### 数据同步

- 后台 `/admin/radar` 工具栏「同步」：拉取上游最新动态、账号、重置记录与配图，写库后刷新页面（同样受 10 分钟冷却限制）
- 前台 `/radar`、`/radar/codex` **不提供手动刷新**，右上角只显示「x 分钟前更新」；数据完全由服务端定时同步与访问兜底维持
- 同步间隔统一为 **10 分钟**：`SYNC_COOLDOWN_MS` 定义在 `src/lib/radar-sync.ts`，前台刷新与后台同步接口共用同一份冷却判断，10 分钟内重复触发会提示剩余等待时间，不重复请求上游
- **自动同步**：`src/instrumentation.ts` 在服务启动时注册定时器，启动 20 秒后先补一次，之后每 10 分钟检查一次，距上次同步超过间隔就自动拉取，无需人工点击
- **访问兜底**：`/radar`、`/radar/codex` 渲染前会调用 `ensureFreshRadar()`，数据过期则先同步再出页面（最多等 8 秒，超时先渲染旧数据、同步在后台继续）；同步失败后 5 分钟内不重试，避免上游故障时每次访问都卡住
- **动态与 Codex 各自独立**：两块有各自的同步时间戳（`radar.lastSyncAt` / `radar.codexSyncAt`），`syncRadarPosts()` 与 `syncCodexResets()` 各自 try/catch。动态要翻十几页、还要逐张下图片，经常几十秒甚至超时；Codex 只有一次 GET。以前两者塞在同一个 `try` 里，动态一抛错 Codex 就完全不跑，表现就是「来源站都重置了，我们这边还挂着上一轮」。现在 Codex 先跑、先落库，动态失败不影响它，也不会被动态的冷却拖住
- 同步实现见 `src/lib/radar-sync.ts`：cursor 翻页拉动态，按 `external_id` 去重；已存在的条目只更新内容，不改后台设置的 `status` / `featured` / `sort`。同一条动态的多张配图并行下载
- Codex 统计口径不自己推算：同步时把上游 `stats.avg_interval_days` / `total` / `last_reset_at` 原样存进 `settings` 表 `radar.codexStats`，前台直接读；只有没同步过才退化成按历史间隔估算
- **预告重置**：上游 `/api/v1/radar/codex` 除 `resets` 外还有一个 `scheduled_reset`（公告已发、时间未到，带 `scheduled_for`）。同步时存进 `settings` 表 `radar.codexScheduled`，前台用它做倒计时
  - 清理判据看时间线而不是 id：`scheduled_reset` 只是一条公告，真正生效后 `resets` 里出现的是**另一条 id**，所以不能拿「预告 id 是否已入库」来判断。现在是「上游置空 / 官方 `last_reset_at` 已到预告时间之后 / 预告 id 意外出现在 `resets` 里」三者任一即清
  - 读取侧还有一层兜底（`getCodexOverview()`）：预告到点超过 6 小时、或本地已有不早于预告时间的正式重置，都不再当作预告展示。即使同步失败导致 `settings` 残留，前台也不会一直挂着「预告重置」
  - 同步时会自检上游 `resets` 条数与本地条数，对不上打 `[radar] Codex 重置条数不一致` 警告日志
- 命令行同步（可接 crontab）：`pnpm db:sync`
- 新图片优先复用 `public/radar` 下随项目打包的那批，没有才下载到 `storage/uploads/radar`（通过 `/uploads/...` 访问）

## 技术栈

- Next.js 16（App Router / Turbopack / Server Actions / Proxy）
- React 19 + TypeScript + Tailwind CSS 4
- shadcn/ui（Radix UI）后台组件；Motion 前台动效
- Drizzle ORM + MySQL 8（全链路 UTC 存储，北京时间展示）
- Nodemailer（SMTP）、qrcode、jose、bcryptjs、Zod

## 目录结构

```
src/
  app/
    (shop)/            前台布局：首页、products（全部商品）、products/[slug]、订单列表、订单详情
    (agent-shop)/r/    代理专属价店铺（落地即全部商品页）与代理商品详情
    (agent)/promote/   代理推广后台（登录后）
    (admin)/admin/     后台页面（登录页在 app/admin/login）
    join/              邀请码开通 / 代理邮箱验证码登录
    api/               下单、查单、归因、代理上传与导出、支付回调
    robots.ts          搜索引擎抓取规则
    sitemap.ts         动态商品 sitemap
  components/
    site/              前台组件（Hero、商品卡、结账、订单、须知…）
    agent/             代理后台壳、推广卡片、二维码上传
    join/              代理开通/登录表单
    admin/             后台组件（Shell、商品表单、库存导入、徽章…）
    ui/                shadcn/ui 基础组件
  db/                  Drizzle 连接与 schema
  lib/
    actions/           后台 Server Actions（鉴权在每个 action 内复核）
    auth/              后台会话与登录校验
    admin-data.ts      后台查询
    orders.ts          下单、锁库存、支付、发货、查单核心逻辑
    payment/           支付渠道抽象（mock / alipay 占位）
    mail/              SMTP 发信 + 邮件 HTML 模板
  i18n/                中文字典与语言注册（预留多语言）
  lib/seo.ts           站点 URL、canonical、JSON-LD 与 OG 配置
public/
  logo.png             品牌 Logo（Organization 结构化数据）
  og-image.png         1200×630 社交分享图
  products/            初始商品图
scripts/               迁移、种子、数据库导出
drizzle/               迁移 SQL 与快照
storage/uploads/       后台上传图片（运行时生成）
```

## 本地开发

要求：Node.js >= 20、pnpm 10、MySQL 8。

```bash
pnpm install

# 1. 准备环境变量
cp .env.example .env.local
# 修改 DATABASE_URL、ADMIN_PASSWORD、AUTH_SECRET

# 2. 建库 + 迁移 + 种子数据（自动创建数据库）
pnpm db:setup

# 3. 启动
pnpm dev
```

默认地址 <http://localhost:3000>。种子会创建 3 个商品（Muse AI、Muse AI Token、GPT Plus 成品号）、对应规格与演示库存，并创建管理员账号。

### 常用脚本

| 命令 | 说明 |
| --- | --- |
| `pnpm dev` | 本地开发 |
| `pnpm build` / `pnpm start` | 生产构建 / 本地启动验证（线上请使用 standalone） |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript 类型检查 |
| `pnpm db:generate` | 修改 schema 后生成迁移 |
| `pnpm db:migrate` | 执行迁移（线上同样执行） |
| `pnpm db:seed` | 创建/更新管理员，空库时写入初始商品（可重复执行） |
| `pnpm db:export` | 导出完整数据库到 `backups/lsoshop-时间.sql` |
| `pnpm db:studio` | Drizzle Studio 可视化管理数据 |

数据库约定：全部 24 张表、262 个字段都带中文 `COMMENT`（表和列均有注释），`SHOW CREATE TABLE` / Navicat / DataGrip 里可直接看到字段含义。drizzle-orm 0.45 不支持列注释，注释只在数据库层维护，`pnpm db:generate` 不会因此产生迁移。

## 代理系统（一期）

### 角色与入口

| 角色 | 入口 | 登录 |
|---|---|---|
| 普通客户 | `/`（首页）→ `/products`（全部商品） | 不需要账号，直接购买系统价 |
| 代理客户 | `/r/:代理码` 或 `/r/:价位码` | 不需要账号，落地即商品页，展示代理客户价并归因 |
| 代理本人 | `/join` 开通 / 登录 | 邮箱验证码，进入 `/promote` |
| 管理员 | `/admin` | 管理员账号密码（独立 Cookie） |

普通前台、导航和订单页不展示登录注册；`/join`、`/promote`、`/r/*` 均为 `noindex`。

### 代理开通

1. 管理员在 **后台 → 代理** 创建邀请码，复制 `/join?invite=...` 开通链接。
2. 代理填写邀请码 + 邮箱，收验证码后开通；每个邀请码只能开通一个账号。
3. 验证码 10 分钟有效，60 秒重发间隔，单码最多尝试 5 次；邮件使用后台已配置的 SMTP。
4. 代理登录态存放在独立 `lso_affiliate` HttpOnly Cookie，与管理员 `lso_admin` 完全分离。

### 归因和价格

- 访问 `/r/:代理码` 或 `/r/:价位码`（可带 `?src=wechat`）**直接进入代理店铺的商品页**（没有中间首页）；店铺内链接保持当前入口码，刷新仍保留优惠。导航「全部商品」在代理链接下指向 `/r/:入口码`，主站下指向 `/products`。
- 入口码在新增的 AI 雷达导航里同样保留：头部「AI雷达」、移动端底部「AI雷达」、页内「AI 动态 / Codex 重置」页签、厂商筛选 pill 全部带 `?ref=码`（`src/lib/agent-ref.ts` 的 `withAgentRef()` 负责合并 query 与 hash）；直接访问 `/radar` 时不追加任何参数。
- 主站未登录且没有优惠码时，按**划线原价**展示和成交；没有划线原价则按系统售价。商品详情可手动输入优惠码，服务端校验后即时显示代理价和节省金额。
- 已登录代理在主站可按自己的代理价购买（代理自购）。
- 新生成的价位码为 6 位，并与代理推广码全局去重；旧 8 位价位码继续兼容，已分享链接不会失效。
- 代理客户价按**商品规格**保存；未单独设置时回退代理主价，再回退系统价。
- 代理价边界：`当前系统售价 ≤ 代理客户价 ≤ 划线原价`（无划线原价则最高为系统售价）；不能低于管理员设置的代理成本价。
- 下单服务端重新校验当前提交的优惠码并计算价格，不信任客户端金额，也不读取历史归因 Cookie 定价；同时保存系统价、成本价、代理价、推广码、价位码和 `src` 快照。
- 代理自购（下单邮箱 = 代理邮箱，或登录代理使用自己的码）标记为 `self`，不返佣。
- 自动发货订单付款后结算佣金；人工发货订单发货后结算；退款/关闭撤销未提现佣金。
- 同一客户邮箱永久绑定首位代理；会员到期不会解除绑定。

### 代理后台

登录后进入 `/promote`：

- 概览：开张引导、佣金/客户统计、待打款、推广码/二维码、推广规则、推广效果趋势与分码统计
  - 推广效果面板（`src/components/agent/promo-effect-panel.tsx`）：服务端一次取回今天 / 7 / 30 / 90 天四份数据，切换周期纯客户端完成，只改地址栏 `?days=`（`history.replaceState`），不重新请求、不跳锚点、不回页面顶部
  - 趋势图（`promo-effect-chart.tsx`）用 `pathLength={1}` + `stroke-dasharray` 做描边生长，数据点延迟淡入；Y 轴按峰值取整到好看刻度，整段周期无数据时显示空状态而不是一条贴底直线；点图例可单独聚焦某条线
  - 每日明细默认在数据稀疏时只显示「有数据」的天，零值行降透明度、不画条形；底部渐隐提示可继续滚动；移动端隐藏条形让 5 列直接排下
- 订单：客户单 / 自购单、时间筛选、CSV 导出、订单详情
- 排行榜：按动态商品筛选，销售额/单数，今日/本周/本月/全部
- 客户价：分类 + 规格级价格、价位码创建/启用/分享
- 客户：搜索、状态筛选、备注
- 提现：¥50 起（后台可调）、支付宝人工打款、单笔 pending 限制
- 联系方式：微信/二维码/QQ/Telegram，独立于平台客服

### 测试验证码收件箱

真实 SMTP 关闭时，代理验证码仍会写入 `affiliate_email_codes`。管理员可打开：

`http://localhost:3000/admin/dev/codes`

- 直接读取最新验证码，支持按邮箱筛选、复制、5 秒自动刷新
- 内置 2FA / 邮件正文解析器，粘贴文本即可提取 6 位验证码
- 生产环境默认 404；如确需在生产测试，显式设置 `ALLOW_TEST_CODE_INBOX=1`

### 代理数据表

`affiliates`、`affiliate_invites`、`affiliate_email_codes`、`price_codes`、`affiliate_pricing`、`affiliate_clicks`、`customer_bindings`、`commissions`、`withdrawals`；订单与商品规格增加推广/成本快照字段。迁移文件位于 `drizzle/`，执行 `pnpm db:migrate`。

## SEO 与收录

- 公开路由：`/`、`/products`、`/products/[slug]`
- 旧商品地址 `/p/:slug` 永久跳转到 `/products/:slug`
- `/products?ref=码` 与 `/products` 内容相同，前者 `noindex` 且 canonical 指向 `/products`，避免代理链接产生重复收录
- 私有路由（`/orders`、`/order/[orderNo]`、`/admin/*`、`/api/*`）全部 `noindex`，并同步发送 `X-Robots-Tag`
- 自动生成 `/sitemap.xml` 与 `/robots.txt`，sitemap 包含首页、全部商品页与在售商品
- 首页、全部商品页、商品页输出 canonical、Open Graph、Twitter Card
- 输出 `Organization` / `WebSite` / `Product` / `BreadcrumbList` JSON-LD
- `SITE_URL` 必须是正式 HTTPS 域名，线上才会允许搜索引擎收录

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | `mysql://用户:密码@127.0.0.1:3306/lsoshop` |
| `SITE_URL` | 站点地址，用于邮件链接和支付回调，线上填 `https://你的域名` |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 首次 `db:seed` 时创建后台账号；改密码后重新 seed 会重置 |
| `AUTH_SECRET` | JWT 签名密钥，线上必须更换：`openssl rand -hex 32` |
| `PAYMENT_MODE` | `mock` / `alipay`；**仅首次部署兜底**，正式配置在后台「设置 → 支付渠道」 |
| `ALIPAY_APP_ID` 等 | 支付宝初始 / 兜底配置；后台配置优先级更高（私钥加密存储） |
| `ORDER_EXPIRE_MINUTES` | 未支付订单超时时间，默认 15 分钟 |
| `MAIL_HOST` 等 | 邮件初始 / 兜底配置；更推荐在后台「设置 → 邮件服务」管理（优先级更高、密码加密） |
| `MAIL_FROM` | 发件人名称与地址 |
| `UPLOAD_DIR` | 商品图存储目录，默认 `./storage/uploads` |

## 支付与邮件接入

### 支付宝

支持两种模式，登录后台「设置 → 支付渠道」切换：

- **模拟支付**：订单页展示占位二维码 +「模拟支付成功」按钮，完整走通下单、发货、邮件与查询流程；
- **支付宝当面付**：真实收款，扫码支付成功后由异步通知自动发货。

切换到真实收款只需在后台填四项，保存即生效，**不用改代码也不用重启**：

1. `App ID`（开放平台应用详情页的 16 位数字）；
2. `应用私钥`（支付宝密钥工具生成，支持单行 base64 或完整 PEM，入库前 AES-GCM 加密）；
3. `支付宝公钥`（注意是「支付宝公钥」，不是「应用公钥」，填错会导致验签失败、订单不自动发货）；
4. `网关地址`（沙箱 `https://openapi-sandbox.dl.alipaydev.com/gateway.do`，上线换正式网关）。

异步通知地址默认由 `SITE_URL` 拼成 `/api/payment/alipay/notify`，必须是公网可访问的 HTTPS 地址（支付宝无法回调 http / localhost），需要时可在后台覆盖。

保存后点「测试支付宝连通性」自检：会向支付宝查询一个不存在的测试订单，验证网关、AppID 与签名，**不产生任何真实交易**。

链路：`alipay.trade.precreate` 预下单拿 `qr_code` → 买家扫码 → 异步通知验签 → 校验 `trade_status` 与金额 → 幂等标记已支付 → 自动发货。订单、锁库存、发货、邮件逻辑均复用现有流程。

### 邮件

登录后台，进入「设置 → 邮件服务」，填写：

- SMTP 服务器（如 `smtp.qiye.aliyun.com`）
- 端口与加密方式（465 SSL，或 587 STARTTLS）
- 发件邮箱与授权码
- 发件人显示（可带品牌名）
- 勾选「启用真实发信」后保存

保存后立即生效，可直接在下方发送测试邮件。每封发货邮件都会在后台「邮件」页留底。授权码使用 AES-256-GCM 加密后写入数据库，导出 SQL 时不会出现明文。

首次部署也可以先用环境变量初始化，再执行 `pnpm db:seed`：

```env
MAIL_HOST=smtp.qiye.aliyun.com
MAIL_PORT=465
MAIL_SECURE=true
MAIL_USER=你的邮箱
MAIL_PASSWORD=授权码
MAIL_FROM="灵搜小店 <你的邮箱>"
```

seed 只写入缺失的配置，不会覆盖后台已经保存的值。旧版 `SMTP_*` 变量仍兼容。未启用时状态为「未配置邮箱」，仅记录内容，买家仍可在订单页查看交付内容。

## 查询凭证与客服支持

### 订单查询口令

每笔订单创建时会生成一个唯一的 12 位查询口令（数据库只保存 SHA-256 哈希）。付款完成后，订单页会展示「订单查询凭证」，可以一键复制：

- 订单号 + 查询口令
- 订单号 + 下单邮箱

两种方式都可以在「我的订单」页查询同一笔订单；邮件交付内容里也附带了查单方式。

### 客服渠道

后台「设置 → 站点内容 → 联系支持」可以填写 QQ、微信、邮箱、Telegram，四项互相独立：

- 只显示已填写的渠道，未填写的不会出现
- 前台导航栏会显示「客服」按钮，点击后在按钮下方弹出渠道列表
- 订单详情页底部也会显示「联系支持」入口
- 点击后弹窗按 QQ / 微信 / 邮箱 / Telegram 顺序展示，并支持复制联系方式
- 邮箱支持直接唤起邮件客户端，Telegram 支持跳转 `t.me`

## 数据库备份与上线

### 导出 / 导入

```bash
pnpm db:export
# 生成 backups/lsoshop-YYYYMMDD-HHMMSS.sql

# 线上导入
mysql -u用户 -p 数据库名 < backups/lsoshop-20260101-120000.sql
```

商品图片位于 `storage/uploads`，请与 SQL 备份、`.env.local` 一起备份。

### 部署建议（Node 服务器）

```bash
pnpm install
pnpm db:migrate        # 线上建表 / 升级
pnpm build
pnpm start             # 或使用 PM2 / systemd 守护
```

`next.config.ts` 已开启 `output: "standalone"`，也可以只部署 `.next/standalone`：

```bash
cp -r .next/static .next/standalone/.next/static
cp -r public .next/standalone/public
cp -r storage .next/standalone/storage
node .next/standalone/server.js
```

线上注意：

- `SITE_URL` 改为 https 域名；
- 更换 `AUTH_SECRET`；
- 确保 MySQL、`storage/uploads` 可写；
- 使用 Nginx/Caddy 反向代理并启用 HTTPS；
- 备份数据库与上传目录；
- 邮件配置随数据库迁移；如果线上更换了 `AUTH_SECRET`，需要在后台重新填写一次邮箱授权码（旧密文无法解密）。

## 已预留 / 后续迭代

- **客户账号**：当前采用游客购买 + 订单口令/邮箱查询，不建普通用户表；如后续需要跨设备账号体系，再单独设计登录与订单归属。
- **多语言**：`src/i18n/` 为字典注册模式，目前只有 `zh-CN`。新增语言时复制 `zh-CN.ts` 翻译，在 `index.ts` 注册 locale，并将 `I18nProvider` 的 locale 接入路由即可。
- **真实支付宝**：支付渠道抽象与异步通知路由已留好。
- **真实邮件**：后台配置 SMTP 即启用。

## 设计说明

前台使用「极光 + 玻璃 + 光晕 + 微交互」的视觉体系：背景持续漂移的极光、细网格与颗粒，商品卡 3D 倾斜和流光边框，商品图悬浮与轨道环，状态切换和支付倒计时的动效保持克制，保证信息可读。后台采用更安静的 shadcn 风格：固定侧栏、数据卡片、状态徽章，强调效率与清晰度。全站支持日夜模式与移动端。
