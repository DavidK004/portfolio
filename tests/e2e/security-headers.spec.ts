import { expect, test } from "@playwright/test";

const EXPECTED = {
  "content-security-policy":
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

test("OPS-07: responses carry the security headers, without HSTS before launch", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers).toMatchObject(EXPECTED);
  expect(headers).not.toHaveProperty("strict-transport-security");
});

test("OPS-07: a proxied unknown-project 404 carries the security headers", async ({ request }) => {
  const response = await request.get("/projects/does-not-exist");
  expect(response.status()).toBe(404);
  expect(response.headers()).toMatchObject(EXPECTED);
});

test("OPS-07: launch build sends HSTS", { tag: "@launch" }, async ({ request }) => {
  const response = await request.get("/");
  expect(response.headers()).toMatchObject(EXPECTED);
  expect(response.headers()["strict-transport-security"]).toBe("max-age=31536000; includeSubDomains");
});
