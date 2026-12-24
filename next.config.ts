import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readProjectSlugs } from "./src/lib/project-slugs.ts";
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
  // Inlined into src/proxy.ts, which rewrites any other /projects/<slug> to the prerendered 404 (D-54).
  env: {
    PROJECT_SLUGS: readProjectSlugs(path.join(path.dirname(fileURLToPath(import.meta.url)), "content/projects")).join(
      ",",
    ),
  },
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
