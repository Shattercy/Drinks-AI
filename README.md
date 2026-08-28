# 选酒指南 AI

选酒指南 AI 是一个用于验证 AI 选酒需求的 MVP Demo。用户可按饮酒场景、预算、人数、食物搭配和口味偏好获得选酒建议；本阶段仅交付项目骨架与静态 UI。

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
