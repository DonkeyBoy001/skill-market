#!/usr/bin/env bash
# Vercel 构建脚本（vercel.json 里的 buildCommand 调用）。
# 只有正式环境（Production）才执行数据库迁移和写入示例数据：
# 预览部署（Preview，比如每个 PR 自动生成的预览网址）共用同一个 Neon 数据库，不能让它们改表结构。
set -euo pipefail

if [ "${VERCEL_ENV:-}" = "production" ]; then
  echo "[vercel-build] production: prisma migrate deploy + seed"
  npx prisma migrate deploy
  npm run db:seed
else
  echo "[vercel-build] ${VERCEL_ENV:-local}: skip migrate/seed"
fi

npm run build
