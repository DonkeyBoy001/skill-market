import { PrismaClient } from "@prisma/client";

// Skill 压缩包（fileData）默认不查出来，避免列表/详情页把文件读进内存；下载时用 select: { fileData: true } 单独取
const createClient = () => new PrismaClient({ omit: { skillVersion: { fileData: true } } });
const globalForPrisma = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

// 开发环境热更新时复用同一个连接，避免连接数耗尽
export const db = globalForPrisma.prisma ?? createClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
