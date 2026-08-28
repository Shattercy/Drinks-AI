# API 说明

`POST /api/recommend` 是推荐接口的预留入口。下一阶段将接收场景、预算、人数、食物和口味参数，先用 `lib/recommendation.ts` 完成规则筛选，再用 `lib/ai.ts` 生成推荐理由。

接口应仅在服务端读取 `OPENAI_API_KEY`，不能将该密钥暴露给浏览器。
