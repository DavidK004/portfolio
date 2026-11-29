import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { securityHeaderRoutes } from "./src/lib/security-headers.ts";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async headers() {
    return securityHeaderRoutes(process.env);
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Runtime 404s for unknown slugs stay in the bounded in-memory cache instead of filling the disk (D-47).
  experimental: { isrFlushToDisk: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX();

export default withMDX(nextConfig);
