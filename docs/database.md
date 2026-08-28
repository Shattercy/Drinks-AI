# 数据库说明

`database/schema.sql` 定义五张表：酒款、用户、用户偏好、推荐历史和酒款反馈。JSONB 字段保留口味与场景等灵活数据，避免 MVP 过早拆分过多关联表。

生产接入前需要根据匿名访问或登录访问方式，补充对应的 Supabase RLS policies。
