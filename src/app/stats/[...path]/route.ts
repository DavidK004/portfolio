import { createUmamiProxy } from "@/lib/analytics/umami-proxy";

const proxy = createUmamiProxy({
  upstreamUrl: process.env.UMAMI_INTERNAL_URL ?? "http://umami:3000",
  fetch: (...args) => fetch(...args),
});

async function handler(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return proxy(request, path);
}

export { handler as GET, handler as POST, handler as PUT, handler as PATCH, handler as DELETE };
