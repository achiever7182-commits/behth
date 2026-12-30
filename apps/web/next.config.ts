import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@islamic-ai/shared-types", "@islamic-ai/ui"],
  poweredByHeader: false,
  async rewrites() {
    const apiTarget = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(
      "://localhost:",
      "://127.0.0.1:",
    );
    return [
      {
        source: "/api/v1/videos/:path*",
        destination: `${apiTarget}/api/v1/videos/:path*`,
      },
    ];
  },
};

export default nextConfig;
