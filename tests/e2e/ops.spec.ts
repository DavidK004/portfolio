import { expect, test } from "@playwright/test";

test("OPS-03: pages expose the build commit in meta[name=version]", async ({ page }) => {
  const expectedVersion = process.env.SOURCE_COMMIT?.trim().toLowerCase() || "dev";
  await page.goto("/");
  await expect(page.locator('meta[name="version"]')).toHaveAttribute("content", expectedVersion);
});
