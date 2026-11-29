import type { MetadataRoute } from "next";
import { robotsRules } from "@/lib/indexing";

export default function robots(): MetadataRoute.Robots {
  return robotsRules({ ALLOW_INDEXING: process.env.ALLOW_INDEXING, SITE_URL: process.env.SITE_URL });
}
