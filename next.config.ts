import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 让 Prisma 等服务端依赖不被打包进客户端
  serverExternalPackages: ["@prisma/client"],
  devIndicators: false,
};

export default nextConfig;
