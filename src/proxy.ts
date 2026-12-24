import { NextResponse, type NextRequest } from "next/server";
import { isUnknownProjectPath, UNKNOWN_PROJECT_REWRITE } from "@/lib/unknown-project";

// next.config.ts inlines PROJECT_SLUGS at build time from content/projects/*.mdx (D-54).
const knownSlugs = (process.env.PROJECT_SLUGS ?? "").split(",").filter(Boolean);

export function proxy(request: NextRequest): NextResponse {
  if (isUnknownProjectPath(request.nextUrl.pathname, knownSlugs)) {
    return NextResponse.rewrite(new URL(UNKNOWN_PROJECT_REWRITE, request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: "/projects/:slug/:path*" };
