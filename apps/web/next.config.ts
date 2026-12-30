import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@islamic-ai/shared-types", "@islamic-ai/ui"],
  poweredByHeader: false,
};

export default nextConfig;
