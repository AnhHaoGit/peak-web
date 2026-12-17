import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every screen is per-user and fetched from this app's API on the client,
  // so there is nothing for Cache Components / prerendering to cache.
  cacheComponents: false,
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: { unoptimized: true },
  async headers() {
    return [
      {
        // always fetch the newest service worker
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
    ];
  },
};

export default nextConfig;
