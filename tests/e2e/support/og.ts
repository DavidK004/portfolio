import { expect, type APIRequestContext, type Page } from "@playwright/test";

const DETAIL_PATH = "/projects/portfolio";

/** Width and height from a PNG's IHDR chunk (bytes 16–23). */
export function pngSize(bytes: Buffer): { width: number; height: number } {
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

// Build A has no SITE_URL, so metadataBase is the placeholder origin; Build B sets SITE_URL to the test server.
export async function expectWorkingOgImage(page: Page, request: APIRequestContext, origin: string) {
  await page.goto(DETAIL_PATH);
  await expect(page).toHaveTitle("Portfolio · David Katrinka");
  const content = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect(content).toBeTruthy();
  const imageUrl = new URL(content!);
  expect(imageUrl.origin).toBe(origin);
  // The same path is served by the test server, whatever the origin.
  const response = await request.get(imageUrl.pathname + imageUrl.search);
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/^image\/png/);
  expect(pngSize(await response.body())).toEqual({ width: 1200, height: 630 });
}
