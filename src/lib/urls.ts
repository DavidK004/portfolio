export function isHttpsUrl(value: string): value is `https://${string}` {
  return value.startsWith("https://");
}
