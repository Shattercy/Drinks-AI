# 选酒指南AI V4.5.2

[手机体验版](https://xuanjiu-v452-beta.vercel.app/) · [补丁说明与验收记录](docs/v4.5.2-release.md)

用一句话描述场景、预算和口味，确认识别出的条件，再比较酒款。可以先试试「想喝赛松，苦度不要太高」。

## 本版更新

- 识别赛松、斯佩赛和雪莉桶，区分「最好」「必须」和「不要」。主推荐和替代酒遵守相同的硬性条件。
- 分开处理精确度数、近似范围和酒精度上限。确认页显示实际范围，酒款卡片区分包装核实值、系列参考值和未知值。
- 展示未识别的条件，补充小众酒款的推荐依据和风味筛选统计。合格候选不足时只展示符合条件的酒款。

## 本地体验

使用 Node.js 22，在项目根目录依次运行 `npm ci` 和 `npm run dev`，访问 [本地首页](http://localhost:3000/)。本地推荐无需模型密钥。使用 AI 酒友时请参照 `.env.example` 在服务端配置 DeepSeek，切勿提交密钥。

测试记录保存在当前设备的浏览器中。参考价格不代表实时售价。仅供成年人体验。

## 历史版本资料

## V4.2 本地内部体验版

- [产品说明书](docs/V4.2-product-manual.html)可直接用浏览器打开，内含场景图、选酒示例、推荐规则、个人记录和反馈流程。
- [内部验收报告](docs/V4.2-internal-qa-report.md)收录新增 35 款酒的来源、49 组实际输入与输出、独立模型验证和生产构建限制。
- 当前酒库 218 款，经典配方 13 款。可从首页说一句话直接找酒，也可以打开 [逛酒款](http://localhost:3210/catalog)。聊天和本地找酒分开。
- 在项目根目录运行 `npm.cmd run dev -- -p 3210`，打开 [本地首页](http://localhost:3210/) 或 [自然语言测试台](http://localhost:3210/dev/nlp-playground)。后者只在开发模式可用。旧端口的本地浏览记录不会跨端口自动迁移。
- 验证依次运行 `npm.cmd test`、`npm.cmd run typecheck`、`npm.cmd run lint`、`npm.cmd run test:report -- --markdown`。先停止开发服务再单独运行 `npm.cmd run build`，避免共用构建缓存。

## V4.1 基础功能与聊天配置

新增购买渠道、调酒台、DeepSeek 服务端接口及可确认的本地记忆。详见 [V4.1 交付报告](docs/V4.1-report.md)。本地找酒和13款经典配方不需要密钥；私人酒友需在服务端配置 `DEEPSEEK_API_KEY`，可通过 `DEEPSEEK_MODEL` 选择模型（默认 `deepseek-flash`）。不要把密钥写入前端、localStorage 或 Git。

### 验收 DeepSeek 私人酒友

1. 在项目根目录的 `.env.local` 设置 `DEEPSEEK_API_KEY`，并设置 `DEEPSEEK_MODEL=deepseek-flash`。重启开发服务器后，打开 `/assistant` 发送一条问题。通过校验的实时回复会显示「DeepSeek 实时生成」。
2. 保持本地服务器运行，另开一个终端执行 `npm.cmd run test:deepseek:live`（其他系统用 `npm run test:deepseek:live`）。默认连接 `http://localhost:3000`。使用 3210 端口时先运行 `$env:DEEPSEEK_TEST_URL='http://localhost:3210'`。这个独立命令发送八组测试问题，汇报实际模型、耗时和可用的 Token 用量。未配置密钥时显示 `SKIP`。
3. 在 EdgeOne Makers 的项目设置中打开环境管理，选择 Preview，在该环境下设置同名变量并重新部署 Preview。可在当前终端设置 `DEEPSEEK_TEST_URL` 为控制台生成的完整 HTTPS 预览链接，再运行同一验收命令。预览参数留在本机终端；无需上传 `.env.local`。

聊天请求最多携带最近六轮问题与已返回的酒款 ID。长期记忆由用户主动保存，并在本次授权时参与推荐。服务端只向模型提供相关的有限记录与筛选后的候选。

路由：`/`、`/ai`、`/mixology`、`/assistant`、`/profile`、`/dev/user-testing`。测试数据保存在本设备，支持 JSON 导出。购买链接只打开已核实的官网，不代表商品有货或完成交易。

## V4 历史版本

现有项目已升级为“精准找酒 + 宝藏发现 + 场景约束”测试原型，包含 183 款测试酒库、分类筛选、自然语言规则解析、基于熟悉酒款的临时偏好画像和本地反馈记录。完整交付、数据边界、回归结果及当前构建环境阻塞见 [V4 报告](docs/V4-report.md)。

本地规则模式不需要配置 OpenAI / Supabase 环境变量。Windows PowerShell 可使用 `npm.cmd run dev`。验证命令：`npm.cmd test`、`npm.cmd run typecheck`、`npm.cmd run lint`、`npm.cmd run build`。当前测试运行器使用 Node.js 24 的测试隔离开关，复现本轮检查请使用 Node.js 24；不要同时运行 dev 与 build。

以下保留初始版本说明供追溯，不代表 V4 功能完成状态。

Wine AI 是一个用于验证 AI 选酒需求的 MVP Demo。用户可按饮酒场景、预算、人数、食物搭配和口味偏好获得选酒建议；本阶段仅交付项目骨架与静态 UI。

## 技术栈

- Next.js 15、TypeScript、App Router、Tailwind CSS
- 轻量 shadcn/ui 兼容组件（`components/ui`）
- Next.js API Routes / Server Actions（预留）
- Supabase PostgreSQL、OpenAI API（预留）

## 运行方式

1. 安装 Node.js LTS（建议 Node.js 20.9 或更高版本）。
2. 在项目根目录运行 `npm install`。
3. 复制环境变量：PowerShell 使用 `Copy-Item .env.example .env.local`。
4. 执行 `npm run dev`，浏览器打开 `http://localhost:3000`。

## 环境变量

在 `.env.local` 中填写：

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
OPENAI_API_KEY=
```

不要将 `.env.local` 提交到版本控制。

## 数据库

在 Supabase SQL Editor 执行 `database/schema.sql` 创建表结构。所有表已启用 RLS；接入鉴权时再按访问模型添加 policy。

## 当前范围

- 已完成：首页、`/ai` 静态选酒表单、`/profile` 与 `/wine/[id]` 路由占位、Mock 酒款和数据库结构。
- 未完成：真实 API 调用、OpenAI 调用、Supabase 数据读写、用户身份和推荐结果交互。

详见 `docs/product.md`、`docs/database.md` 和 `docs/api.md`。
