import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Cho phép truy cập dev server từ tên miền khác (ví dụ môi trường preview).
  allowedDevOrigins: ["*"],
};

export default nextConfig;
