import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { securityHeaderRoutes } from "./src/lib/security-headers.ts";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // AVIF first: about 40% smaller than WebP for the gallery and cover screenshots, which decides mobile LCP (D-48).
  images: { formats: ["image/avif", "image/webp"] },
  async headers() {
    return securityHeaderRoutes(process.env);
  },
  cacheComponents: true,
  partialPrefetching: true,
  // Next's filesystem ISR cache minus not-found responses, so unknown slugs can't fill the disk (D-47).
  cacheHandler: fileURLToPath(new URL("./src/server/isr-cache-handler.ts", import.meta.url)),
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
