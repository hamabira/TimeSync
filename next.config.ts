import type { NextConfig } from "next";

if (process.env.NODE_ENV === "development") {
  import("@opennextjs/cloudflare").then(({ initOpenNextCloudflareForDev }) => {
    initOpenNextCloudflareForDev().catch((error) => {
      console.error("Failed to initialize Cloudflare dev platform", error);
    });
  });
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    serverActions: {
      bodySizeLimit: 128 * 1024,
    },
    webpackBuildWorker: false,
  },
  reactCompiler: true,
};

export default nextConfig;
