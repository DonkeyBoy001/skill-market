import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 让 Prisma 等服务端依赖不被打包进客户端
  serverExternalPackages: ["@prisma/client"],
  devIndicators: false,
  experimental: {
    // 浏览器里记住刚看过的动态页面 30 秒：返回上一页、来回切换分类时直接用，不用再等服务器
    // （登录、购买、写评价后都是整页刷新，不会看到旧数据）
    staleTimes: { dynamic: 30 },
  },
};

export default nextConfig;
