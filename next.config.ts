import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every screen is per-user and fetched from peak-backend on the client,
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
};

export default nextConfig;
