import { createUmamiProxy } from "@/lib/analytics/umami-proxy";

const proxy = createUmamiProxy({
  upstreamUrl: process.env.UMAMI_INTERNAL_URL ?? "http://umami:3000",
  fetch: (...args) => fetch(...args),
});

async function handler(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return proxy(request, path);
}

// Every method is routed here (D-58): Next would otherwise auto-answer OPTIONS with 204 instead of 404.
export {
  handler as GET,
  handler as POST,
  handler as PUT,
  handler as PATCH,
  handler as DELETE,
  handler as HEAD,
  handler as OPTIONS,
};
